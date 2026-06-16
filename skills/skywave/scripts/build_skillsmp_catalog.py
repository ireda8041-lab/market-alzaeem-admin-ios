# -*- coding: utf-8 -*-
from __future__ import annotations

import re
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


BASE_URL = "https://skillsmp.com"
API_URL = f"{BASE_URL}/api/skills"
OUTPUT_PATH = Path(r"D:\REDA\skywave\exports\skillsmp_catalog_professional.xlsx")

SESSION = requests.Session()
SESSION.headers.update(
    {
        "User-Agent": "Mozilla/5.0 (compatible; Codex SkillsMP catalog builder)",
        "Accept": "application/json,text/html;q=0.9,*/*;q=0.8",
    }
)


def get_text(url: str) -> str:
    response = SESSION.get(url, timeout=45)
    response.raise_for_status()
    return response.text


def normalize_space(text: str) -> str:
    return " ".join((text or "").split())


def parse_count(text: str) -> int | None:
    match = re.search(r"([\d,.]+)\s*(k)?\s+skills", text, re.IGNORECASE)
    if not match:
        return None
    value = float(match.group(1).replace(",", ""))
    if match.group(2):
        value *= 1000
    return int(value)


def parse_categories() -> list[dict]:
    soup = BeautifulSoup(get_text(f"{BASE_URL}/categories"), "html.parser")
    rows = []
    current_domain = None
    seen = set()

    for anchor in soup.select('a[href^="/categories/"]'):
        href = anchor.get("href") or ""
        slug = href.rsplit("/", 1)[-1]
        if not slug or slug in seen:
            continue
        seen.add(slug)

        text = normalize_space(anchor.get_text(" ", strip=True))
        is_domain = text.startswith("$ cd ")
        if is_domain:
            current_domain = slug
            name = slug.replace("-", " ").title()
            count = None
            parent = ""
            kind = "domain"
        else:
            name_match = re.search(r"import\s+(.+?)\s+//", text)
            name = name_match.group(1).strip() if name_match else slug.replace("-", " ").title()
            count = parse_count(text)
            parent = current_domain or ""
            kind = "category"

        rows.append(
            {
                "slug": slug,
                "name": name,
                "kind": kind,
                "parent_domain": parent,
                "displayed_count": count,
                "url": f"{BASE_URL}/categories/{slug}",
            }
        )
    return rows


def parse_occupations() -> list[dict]:
    soup = BeautifulSoup(get_text(f"{BASE_URL}/occupations"), "html.parser")
    rows = []
    seen = set()

    for anchor in soup.select('a[href^="/occupations/"]'):
        href = anchor.get("href") or ""
        slug = href.rsplit("/", 1)[-1]
        if not slug or slug in seen:
            continue
        seen.add(slug)

        text = normalize_space(anchor.get_text(" ", strip=True))
        count = parse_count(text)
        name = re.sub(r"^#\s*\d+\s*", "", text)
        name = re.sub(r"[\d,.]+\s*k?\s+skills.*$", "", name, flags=re.IGNORECASE).strip()
        rows.append(
            {
                "slug": slug,
                "name": name or slug.replace("-", " ").title(),
                "displayed_count": count,
                "url": f"{BASE_URL}/occupations/{slug}",
            }
        )
    return rows


def fetch_page(params: dict, retries: int = 3) -> dict:
    for attempt in range(retries):
        try:
            response = SESSION.get(API_URL, params=params, timeout=45)
            response.raise_for_status()
            return response.json()
        except Exception:
            if attempt == retries - 1:
                raise
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError("unreachable")


def fetch_skill_filter(kind: str, slug: str, label: str, sort_by: str = "stars") -> tuple[list[dict], dict]:
    params = {"page": 1, "limit": 100, "sortBy": sort_by}
    if kind == "domain":
        params["domain"] = slug
    elif kind == "category":
        params["category"] = slug
    elif kind == "occupation":
        params["occupation"] = slug
    elif kind == "global":
        pass
    else:
        raise ValueError(kind)

    first = fetch_page(params)
    pagination = first.get("pagination", {})
    total_pages = int(pagination.get("totalPages") or 1)
    total_pages = min(total_pages, 12)
    rows = first.get("skills", [])

    for page in range(2, total_pages + 1):
        params["page"] = page
        data = fetch_page(params)
        rows.extend(data.get("skills", []))
        time.sleep(0.05)

    summary = {
        "kind": kind,
        "slug": slug,
        "label": label,
        "sort_by": sort_by,
        "returned_rows": len(rows),
        "api_total": pagination.get("total"),
        "api_total_all": pagination.get("totalAll"),
        "api_total_pages": pagination.get("totalPages"),
        "is_capped": bool(pagination.get("isCapped")),
        "max_results": pagination.get("maxResults"),
    }
    return rows, summary


def iso_from_timestamp(value) -> str:
    try:
        return datetime.fromtimestamp(int(value), tz=timezone.utc).strftime("%Y-%m-%d")
    except Exception:
        return str(value or "")


def repo_from_url(url: str) -> str:
    try:
        parts = urlparse(url).path.strip("/").split("/")
        return "/".join(parts[:2]) if len(parts) >= 2 else ""
    except Exception:
        return ""


def add_skill(skills: dict, skill: dict, source: str, sort_by: str) -> None:
    skill_id = skill.get("id") or f"{skill.get('author','')}/{skill.get('name','')}/{skill.get('githubUrl','')}"
    row = skills.setdefault(
        skill_id,
        {
            "id": skill_id,
            "name": skill.get("name", ""),
            "author": skill.get("author", ""),
            "description": skill.get("description", ""),
            "github_url": skill.get("githubUrl", ""),
            "repo": repo_from_url(skill.get("githubUrl", "")),
            "stars": skill.get("stars", 0),
            "forks": skill.get("forks", 0),
            "updated_at": iso_from_timestamp(skill.get("updatedAt")),
            "path": skill.get("path", ""),
            "branch": skill.get("branch", ""),
            "source_filters": set(),
            "source_sorts": set(),
        },
    )
    row["source_filters"].add(source)
    row["source_sorts"].add(sort_by)


def autosize(ws, widths: dict[int, int]) -> None:
    for idx, width in widths.items():
        ws.column_dimensions[get_column_letter(idx)].width = width


def style_header(ws, row: int = 1, fill: str = "1F4E78") -> None:
    for cell in ws[row]:
        cell.fill = PatternFill("solid", fgColor=fill)
        cell.font = Font(bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.freeze_panes = f"A{row + 1}"
    ws.auto_filter.ref = ws.dimensions


def append_sheet(wb: Workbook, title: str, headers: list[str], rows: list[list], widths: dict[int, int]) -> None:
    ws = wb.create_sheet(title)
    ws.append(headers)
    for row in rows:
        ws.append(row)
    style_header(ws)
    autosize(ws, widths)
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=True)


def main() -> None:
    categories = parse_categories()
    occupations = parse_occupations()

    skills: dict[str, dict] = {}
    fetch_summaries = []

    fetch_plan = [("global", "", "Global Top Stars", "stars"), ("global", "", "Global Recent", "recent")]
    for category in categories:
        fetch_plan.append((category["kind"], category["slug"], category["name"], "stars"))

    for index, (kind, slug, label, sort_by) in enumerate(fetch_plan, start=1):
        rows, summary = fetch_skill_filter(kind, slug, label, sort_by)
        fetch_summaries.append(summary)
        source = f"{kind}:{slug or 'all'}"
        for skill in rows:
            add_skill(skills, skill, source, sort_by)
        print(f"[{index}/{len(fetch_plan)}] {source} {sort_by}: {len(rows)} rows")

    skill_rows = []
    for row in sorted(skills.values(), key=lambda item: (-(int(item.get("stars") or 0)), item["name"])):
        skill_rows.append(
            [
                row["id"],
                row["name"],
                row["author"],
                row["repo"],
                row["stars"],
                row["forks"],
                row["updated_at"],
                row["description"],
                row["github_url"],
                row["path"],
                row["branch"],
                "; ".join(sorted(row["source_filters"])),
                "; ".join(sorted(row["source_sorts"])),
                len(row["source_filters"]),
            ]
        )

    wb = Workbook()
    overview = wb.active
    overview.title = "Overview"
    overview_rows = [
        ["Generated at", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")],
        ["Source", BASE_URL],
        ["API used", API_URL],
        ["Public API totalAll", fetch_summaries[0].get("api_total_all")],
        ["Public API cap", fetch_summaries[0].get("max_results")],
        ["Unique skills exported", len(skill_rows)],
        ["Category/domain filters scanned", len(categories)],
        ["Occupation pages indexed", len(occupations)],
        ["Important limitation", "SkillsMP reports far more skills than the public API allows in one query. Large filters are capped at 1,200 rows each, so this workbook contains the largest public filtered catalog collected from domain/category/global API calls plus full category and occupation indexes."],
    ]
    for item in overview_rows:
        overview.append(item)
    style_header(overview, row=1)
    autosize(overview, {1: 30, 2: 130})

    append_sheet(
        wb,
        "Skills_Index",
        ["id", "name", "author", "repo", "stars", "forks", "updated_at", "description", "github_url", "path", "branch", "source_filters", "source_sorts", "filter_count"],
        skill_rows,
        {1: 46, 2: 28, 3: 18, 4: 28, 5: 12, 6: 10, 7: 14, 8: 70, 9: 70, 10: 18, 11: 12, 12: 60, 13: 18, 14: 12},
    )

    category_rows = []
    summary_by_slug = {(s["kind"], s["slug"]): s for s in fetch_summaries}
    for category in categories:
        summary = summary_by_slug.get((category["kind"], category["slug"]), {})
        total_all = summary.get("api_total_all") or category["displayed_count"]
        capped = summary.get("is_capped")
        category_rows.append(
            [
                category["kind"],
                category["slug"],
                category["name"],
                category["parent_domain"],
                category["displayed_count"],
                total_all,
                summary.get("returned_rows", 0),
                "capped" if capped else "full_or_small",
                category["url"],
            ]
        )
    append_sheet(
        wb,
        "Categories",
        ["kind", "slug", "name", "parent_domain", "displayed_count", "api_total_all", "exported_rows", "coverage_status", "url"],
        category_rows,
        {1: 14, 2: 28, 3: 34, 4: 24, 5: 16, 6: 16, 7: 16, 8: 16, 9: 64},
    )

    occupation_rows = [[o["slug"], o["name"], o["displayed_count"], o["url"]] for o in occupations]
    append_sheet(
        wb,
        "Occupations",
        ["slug", "name", "displayed_count", "url"],
        occupation_rows,
        {1: 46, 2: 70, 3: 16, 4: 80},
    )

    fetch_rows = [
        [s["kind"], s["slug"], s["label"], s["sort_by"], s["returned_rows"], s["api_total"], s["api_total_all"], s["api_total_pages"], s["is_capped"], s["max_results"]]
        for s in fetch_summaries
    ]
    append_sheet(
        wb,
        "Fetch_Summary",
        ["kind", "slug", "label", "sort_by", "returned_rows", "api_total", "api_total_all", "api_total_pages", "is_capped", "max_results"],
        fetch_rows,
        {1: 14, 2: 28, 3: 34, 4: 12, 5: 16, 6: 14, 7: 16, 8: 16, 9: 12, 10: 12},
    )

    source_rows = [
        ["homepage", BASE_URL, "Marketplace homepage and global total"],
        ["categories", f"{BASE_URL}/categories", "All category/domain links and counts"],
        ["occupations", f"{BASE_URL}/occupations", "All occupation links and counts"],
        ["api_sample", f"{API_URL}?page=1&limit=5&sortBy=stars", "Public skills API sample and pagination metadata"],
    ]
    append_sheet(wb, "Sources", ["source", "url", "note"], source_rows, {1: 20, 2: 86, 3: 72})

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUTPUT_PATH)
    print(f"Saved {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
