# -*- coding: utf-8 -*-
from __future__ import annotations

import argparse
import csv
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

import requests
from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "exports" / "skillsmp_catalog_professional.xlsx"
OUTPUT_DIR = ROOT / "downloaded-skills"
MANIFEST_PATH = ROOT / "exports" / "skillsmp_download_manifest.csv"


@dataclass(frozen=True)
class SkillRow:
    skill_id: str
    name: str
    author: str
    repo: str
    github_url: str
    path: str
    branch: str
    stars: int
    description: str


def safe_name(value: str, fallback: str = "unknown") -> str:
    value = (value or "").strip() or fallback
    value = re.sub(r"[^A-Za-z0-9._-]+", "-", value)
    value = re.sub(r"-{2,}", "-", value).strip("-._")
    return value[:120] or fallback


def load_catalog(limit: int | None = None) -> list[SkillRow]:
    wb = load_workbook(CATALOG_PATH, read_only=True)
    ws = wb["Skills_Index"]
    headers = [cell.value for cell in ws[1]]
    index = {name: pos + 1 for pos, name in enumerate(headers)}
    rows: list[SkillRow] = []

    for row_idx in range(2, ws.max_row + 1):
        def val(column: str):
            return ws.cell(row_idx, index[column]).value

        rows.append(
            SkillRow(
                skill_id=str(val("id") or ""),
                name=str(val("name") or ""),
                author=str(val("author") or ""),
                repo=str(val("repo") or ""),
                github_url=str(val("github_url") or ""),
                path=str(val("path") or "SKILL.md"),
                branch=str(val("branch") or "main"),
                stars=int(val("stars") or 0),
                description=str(val("description") or ""),
            )
        )
        if limit and len(rows) >= limit:
            break
    return rows


def raw_url_for(row: SkillRow) -> str | None:
    parsed = urlparse(row.github_url)
    if parsed.netloc.lower() != "github.com":
        return None

    parts = [part for part in parsed.path.strip("/").split("/") if part]
    if len(parts) < 2:
        return None

    owner, repo = parts[0], parts[1]
    branch = row.branch or "main"
    extra_path = ""

    if len(parts) >= 5 and parts[2] in {"tree", "blob"}:
        branch = parts[3] or branch
        extra_path = "/".join(parts[4:])

    skill_path = row.path or "SKILL.md"
    if extra_path and not extra_path.endswith(skill_path):
        full_path = f"{extra_path.rstrip('/')}/{skill_path.lstrip('/')}"
    elif extra_path:
        full_path = extra_path
    else:
        full_path = skill_path

    return f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{full_path}"


def output_paths(row: SkillRow) -> tuple[Path, Path]:
    repo = safe_name(row.repo.replace("/", "__"))
    skill = safe_name(f"{row.name}__{row.skill_id}")
    folder = OUTPUT_DIR / repo / skill
    return folder / "SKILL.md", folder / "metadata.json"


def download_one(row: SkillRow, session: requests.Session, force: bool = False) -> dict:
    skill_file, metadata_file = output_paths(row)
    raw_url = raw_url_for(row)

    if not raw_url:
        return {"id": row.skill_id, "name": row.name, "status": "failed", "raw_url": "", "file": str(skill_file), "error": "unsupported github url"}

    if skill_file.exists() and skill_file.stat().st_size > 0 and not force:
        return {"id": row.skill_id, "name": row.name, "status": "skipped", "raw_url": raw_url, "file": str(skill_file), "error": ""}

    try:
        response = session.get(raw_url, timeout=30)
        if response.status_code != 200:
            return {
                "id": row.skill_id,
                "name": row.name,
                "status": "failed",
                "raw_url": raw_url,
                "file": str(skill_file),
                "error": f"HTTP {response.status_code}",
            }

        content = response.text
        if "name:" not in content[:2000] and "# " not in content[:2000]:
            return {
                "id": row.skill_id,
                "name": row.name,
                "status": "failed",
                "raw_url": raw_url,
                "file": str(skill_file),
                "error": "downloaded content does not look like a skill",
            }

        skill_file.parent.mkdir(parents=True, exist_ok=True)
        skill_file.write_text(content, encoding="utf-8", newline="\n")
        metadata_file.write_text(
            json.dumps(
                {
                    "id": row.skill_id,
                    "name": row.name,
                    "author": row.author,
                    "repo": row.repo,
                    "stars": row.stars,
                    "description": row.description,
                    "github_url": row.github_url,
                    "raw_url": raw_url,
                    "path": row.path,
                    "branch": row.branch,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
            newline="\n",
        )
        return {"id": row.skill_id, "name": row.name, "status": "downloaded", "raw_url": raw_url, "file": str(skill_file), "error": ""}
    except Exception as exc:
        return {"id": row.skill_id, "name": row.name, "status": "failed", "raw_url": raw_url, "file": str(skill_file), "error": str(exc)}


def write_manifest(results: list[dict]) -> None:
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    with MANIFEST_PATH.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["id", "name", "status", "raw_url", "file", "error"])
        writer.writeheader()
        writer.writerows(results)


def main() -> int:
    parser = argparse.ArgumentParser(description="Download SkillsMP SKILL.md files from the local catalog export.")
    parser.add_argument("--limit", type=int, default=None, help="Optional number of catalog rows to process.")
    parser.add_argument("--workers", type=int, default=16, help="Parallel download workers.")
    parser.add_argument("--force", action="store_true", help="Re-download existing files.")
    args = parser.parse_args()

    rows = load_catalog(args.limit)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    started = time.time()
    results: list[dict] = []
    session_factory = requests.Session

    def task(row: SkillRow) -> dict:
        session = session_factory()
        session.headers.update({"User-Agent": "Codex SkillsMP downloader"})
        return download_one(row, session, force=args.force)

    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as executor:
        futures = [executor.submit(task, row) for row in rows]
        for index, future in enumerate(as_completed(futures), start=1):
            result = future.result()
            results.append(result)
            if index % 100 == 0 or index == len(rows):
                counts = {status: sum(1 for item in results if item["status"] == status) for status in {"downloaded", "skipped", "failed"}}
                print(f"{index}/{len(rows)} downloaded={counts.get('downloaded', 0)} skipped={counts.get('skipped', 0)} failed={counts.get('failed', 0)}")
            if index % 1000 == 0:
                write_manifest(sorted(results, key=lambda item: (item["status"], item["name"], item["id"])))

    write_manifest(sorted(results, key=lambda item: (item["status"], item["name"], item["id"])))
    elapsed = time.time() - started
    print(f"done rows={len(rows)} seconds={elapsed:.1f} output={OUTPUT_DIR} manifest={MANIFEST_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
