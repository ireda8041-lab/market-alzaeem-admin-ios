from __future__ import annotations

import csv
import os
import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter


DEFAULT_SOURCE_ROOT = Path(r"D:\REDA\skywave\source-repos")
DEFAULT_EXPORT_DIR = Path(r"D:\REDA\skywave\exports")

REPOSITORIES = {
    "openai__skills": {
        "url": "https://github.com/openai/skills",
        "tier": "official",
        "use_for": "Codex-native skills, installation standards, official examples",
    },
    "alirezarezvani__claude-skills": {
        "url": "https://github.com/alirezarezvani/claude-skills",
        "tier": "broad-production-pack",
        "use_for": "engineering, product, marketing, compliance, business operations",
    },
    "sickn33__antigravity-awesome-skills": {
        "url": "https://github.com/sickn33/antigravity-awesome-skills",
        "tier": "large-catalog",
        "use_for": "broad discovery, bundles, workflows, comparison before selective activation",
    },
    "mattpocock__skills": {
        "url": "https://github.com/mattpocock/skills",
        "tier": "senior-engineering",
        "use_for": "small composable engineering workflows and practical code-review discipline",
    },
    "mxyhi__ok-skills": {
        "url": "https://github.com/mxyhi/ok-skills",
        "tier": "curated-community",
        "use_for": "curated AI coding agent skills and practical workflow additions",
    },
}


@dataclass(frozen=True)
class SkillRecord:
    repo_dir: str
    repo_tier: str
    repo_url: str
    skill_name: str
    description: str
    category: str
    relative_path: str
    absolute_path: str


def parse_frontmatter(text: str) -> dict[str, str]:
    if not text.startswith("---"):
        return {}
    end = text.find("\n---", 3)
    if end == -1:
        return {}
    block = text[3:end].strip()
    values: dict[str, str] = {}
    for line in block.splitlines():
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        key = key.strip().lower()
        value = value.strip().strip('"').strip("'")
        if key in {"name", "description"}:
            values[key] = value
    return values


def fallback_description(text: str) -> str:
    for line in text.splitlines():
        clean = line.strip()
        if not clean or clean.startswith("#") or clean == "---" or ":" in clean[:40]:
            continue
        return clean[:240]
    return ""


def category_for(path: Path, name: str, description: str) -> str:
    haystack = " ".join([str(path).lower(), name.lower(), description.lower()])
    rules = [
        ("security", ["security", "auth", "threat", "vulnerability", "privacy", "hardening"]),
        ("ui-ux-frontend", ["frontend", "ui", "ux", "react", "next", "tailwind", "design", "figma"]),
        ("seo-content-growth", ["seo", "aeo", "geo", "content", "blog", "copy", "marketing", "growth"]),
        ("backend-api-data", ["backend", "api", "database", "postgres", "sql", "migration", "server"]),
        ("testing-qa", ["test", "qa", "playwright", "cypress", "e2e", "regression"]),
        ("devops-release", ["deploy", "ci", "cd", "docker", "kubernetes", "terraform", "release"]),
        ("automation-agents", ["automation", "workflow", "agent", "mcp", "browser", "n8n"]),
        ("docs-media", ["doc", "pdf", "slides", "spreadsheet", "image", "transcribe", "speech"]),
        ("product-strategy", ["product", "saas", "strategy", "discovery", "roadmap", "analytics"]),
    ]
    for category, needles in rules:
        if any(needle in haystack for needle in needles):
            return category
    return "general"


def read_skill(skill_path: Path, repo_dir: str, source_root: Path) -> SkillRecord:
    text = skill_path.read_text(encoding="utf-8", errors="replace")
    meta = parse_frontmatter(text)
    fallback_name = skill_path.parent.name
    skill_name = meta.get("name") or fallback_name
    description = meta.get("description") or fallback_description(text)
    repo_meta = REPOSITORIES.get(repo_dir, {})
    relative_path = str(skill_path.relative_to(source_root)).replace("\\", "/")
    return SkillRecord(
        repo_dir=repo_dir,
        repo_tier=repo_meta.get("tier", "external"),
        repo_url=repo_meta.get("url", ""),
        skill_name=skill_name,
        description=description,
        category=category_for(skill_path, skill_name, description),
        relative_path=relative_path,
        absolute_path=str(skill_path),
    )


def autosize(ws) -> None:
    for column in ws.columns:
        width = 12
        for cell in column:
            value = "" if cell.value is None else str(cell.value)
            width = max(width, min(70, len(value) + 2))
        ws.column_dimensions[get_column_letter(column[0].column)].width = width


def style_header(ws) -> None:
    fill = PatternFill("solid", fgColor="16324F")
    font = Font(color="FFFFFF", bold=True)
    for cell in ws[1]:
        cell.fill = fill
        cell.font = font
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions


def write_workbook(records: list[SkillRecord], source_root: Path, export_dir: Path) -> Path:
    export_dir.mkdir(parents=True, exist_ok=True)
    output = export_dir / "world_class_skill_sources.xlsx"
    wb = Workbook()

    summary = wb.active
    summary.title = "Summary"
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    category_counts = Counter(record.category for record in records)
    repo_counts = Counter(record.repo_dir for record in records)
    unique_names = {record.skill_name.lower().strip() for record in records if record.skill_name}
    summary_rows = [
        ("Generated UTC", now),
        ("Source root", str(source_root)),
        ("Repositories scanned", len(repo_counts)),
        ("SKILL.md files scanned", len(records)),
        ("Approx unique skill names", len(unique_names)),
        ("Policy", "Use as external source library; activate selectively by phase, never all at once."),
    ]
    for row in summary_rows:
        summary.append(row)
    summary.append(())
    summary.append(("Category", "Count"))
    for category, count in sorted(category_counts.items()):
        summary.append((category, count))
    autosize(summary)

    repos_ws = wb.create_sheet("Repositories")
    repos_ws.append(["RepoDir", "Tier", "URL", "SkillMdCount", "UseFor"])
    for repo_dir, count in sorted(repo_counts.items()):
        meta = REPOSITORIES.get(repo_dir, {})
        repos_ws.append([repo_dir, meta.get("tier", "external"), meta.get("url", ""), count, meta.get("use_for", "")])
    style_header(repos_ws)
    autosize(repos_ws)

    skills_ws = wb.create_sheet("Skills")
    skills_ws.append(["RepoDir", "Tier", "Category", "SkillName", "Description", "RelativePath", "AbsolutePath", "RepoURL"])
    for record in sorted(records, key=lambda r: (r.category, r.repo_dir, r.skill_name.lower(), r.relative_path)):
        skills_ws.append([
            record.repo_dir,
            record.repo_tier,
            record.category,
            record.skill_name,
            record.description,
            record.relative_path,
            record.absolute_path,
            record.repo_url,
        ])
    style_header(skills_ws)
    autosize(skills_ws)

    routing_ws = wb.create_sheet("SkyWave_Routing")
    routing_ws.append(["Phase", "Default source priority", "Use when"])
    routing_rows = [
        ("discovery", "openai__skills, mattpocock__skills, alirezarezvani__claude-skills", "Clarify scope, create plans, choose small focused bundles."),
        ("ui-ux", "mattpocock__skills, alirezarezvani__claude-skills, sickn33__antigravity-awesome-skills", "Public sites, UI polish, product surfaces, design systems."),
        ("implementation", "openai__skills, mattpocock__skills, alirezarezvani__claude-skills", "Codex-native implementation patterns and practical engineering workflows."),
        ("security-hardening", "openai__skills, alirezarezvani__claude-skills, sickn33__antigravity-awesome-skills", "Auth, API hardening, threat modeling, privacy, secure release."),
        ("seo-content-growth", "alirezarezvani__claude-skills, sickn33__antigravity-awesome-skills, mxyhi__ok-skills", "SEO, AEO, GEO, blog, content, schema, growth workflows."),
        ("validation-release", "openai__skills, mattpocock__skills, sickn33__antigravity-awesome-skills", "Lint, tests, build, QA, release gates, PR discipline."),
        ("automation-agents", "sickn33__antigravity-awesome-skills, alirezarezvani__claude-skills, openai__skills", "MCP, browser automation, workflows, agent systems."),
    ]
    for row in routing_rows:
        routing_ws.append(row)
    style_header(routing_ws)
    autosize(routing_ws)

    policy_ws = wb.create_sheet("Activation_Policy")
    policy_ws.append(["Rule", "Reason"])
    policy_rows = [
        ("Do not install every discovered skill as active Codex skills.", "Thousands of always-visible skill descriptions can slow startup and reduce routing quality."),
        ("Use the source library for discovery, then load only the specific SKILL.md needed for the current phase.", "Keeps context small and preserves phase discipline."),
        ("Prefer installed Codex skills first when they already cover the task.", "Native installed skills are already visible to Codex and easier to activate."),
        ("Prefer OpenAI official skills for Codex mechanics and format decisions.", "Highest compatibility with Codex skill conventions."),
        ("Prefer curated external packs only when they add missing domain depth.", "Avoids duplicate or lower-signal instructions."),
        ("Never run scripts from external repos without inspection.", "External code may be outdated, unsafe, or incompatible with the local project."),
    ]
    for row in policy_rows:
        policy_ws.append(row)
    style_header(policy_ws)
    autosize(policy_ws)

    for ws in wb.worksheets:
        if ws.max_row > 1 and ws.title != "Summary":
            style_header(ws)
    wb.save(output)
    return output


def write_csv(records: list[SkillRecord], export_dir: Path) -> Path:
    export_dir.mkdir(parents=True, exist_ok=True)
    output = export_dir / "world_class_skill_sources.csv"
    with output.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.writer(handle)
        writer.writerow(["RepoDir", "Tier", "Category", "SkillName", "Description", "RelativePath", "AbsolutePath", "RepoURL"])
        for record in sorted(records, key=lambda r: (r.repo_dir, r.relative_path)):
            writer.writerow([
                record.repo_dir,
                record.repo_tier,
                record.category,
                record.skill_name,
                record.description,
                record.relative_path,
                record.absolute_path,
                record.repo_url,
            ])
    return output


def main() -> None:
    source_root = Path(os.environ.get("SKYWAVE_SOURCE_REPOS", DEFAULT_SOURCE_ROOT))
    export_dir = Path(os.environ.get("SKYWAVE_EXPORT_DIR", DEFAULT_EXPORT_DIR))
    if not source_root.exists():
        raise SystemExit(f"Source root not found: {source_root}")

    records: list[SkillRecord] = []
    for repo_path in sorted(path for path in source_root.iterdir() if path.is_dir()):
        for skill_path in repo_path.rglob("SKILL.md"):
            if re.search(r"[/\\](node_modules|\.git)[/\\]", str(skill_path)):
                continue
            records.append(read_skill(skill_path, repo_path.name, source_root))

    workbook = write_workbook(records, source_root, export_dir)
    csv_path = write_csv(records, export_dir)
    print(f"Scanned {len(records)} SKILL.md files from {source_root}")
    print(f"Wrote {workbook}")
    print(f"Wrote {csv_path}")


if __name__ == "__main__":
    main()
