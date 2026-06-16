"""
Build a comprehensive Excel catalog of all SKILL.md files in source-repos.
"""
import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

SKILLS_DIR = Path("D:/REDA/skywave/source-repos")
OUTPUT = Path("D:/REDA/skywave/exports/skywave_complete_catalog.xlsx")

HEADER_FILL = PatternFill(start_color="1A1A2E", end_color="1A1A2E", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=11)
CAT_FILLS = {
    "web-dev": PatternFill(start_color="E3F2FD", end_color="E3F2FD", fill_type="solid"),
    "design": PatternFill(start_color="F3E5F5", end_color="F3E5F5", fill_type="solid"),
    "seo": PatternFill(start_color="FFF3E0", end_color="FFF3E0", fill_type="solid"),
    "content": PatternFill(start_color="E8F5E9", end_color="E8F5E9", fill_type="solid"),
    "automation": PatternFill(start_color="FFEBEE", end_color="FFEBEE", fill_type="solid"),
    "backend": PatternFill(start_color="E0F7FA", end_color="E0F7FA", fill_type="solid"),
    "security": PatternFill(start_color="FFCDD2", end_color="FFCDD2", fill_type="solid"),
    "mobile": PatternFill(start_color="F1F8E9", end_color="F1F8E9", fill_type="solid"),
    "devops": PatternFill(start_color="ECEFF1", end_color="ECEFF1", fill_type="solid"),
    "business": PatternFill(start_color="FFF8E1", end_color="FFF8E1", fill_type="solid"),
    "data": PatternFill(start_color="E1F5FE", end_color="E1F5FE", fill_type="solid"),
    "testing": PatternFill(start_color="FCE4EC", end_color="FCE4EC", fill_type="solid"),
    "other": PatternFill(start_color="F5F5F5", end_color="F5F5F5", fill_type="solid"),
}

CAT_KEYWORDS = {
    "web-dev": ["react", "next", "vue", "angular", "svelte", "frontend", "tailwind", "css", "html", "ui", "ux", "landing", "web", "component"],
    "design": ["design", "figma", "wireframe", "prototype", "sketch", "brand", "visual", "typography", "color", "layout", "impeccable"],
    "seo": ["seo", "aeo", "geo", "schema", "rank", "search", "keyword", "meta", "snippet", "e-e-a-t", "entity"],
    "content": ["content", "blog", "article", "writing", "copy", "email", "newsletter", "social", "editorial", "story"],
    "automation": ["automation", "workflow", "n8n", "mcp", "agent", "playwright", "puppeteer", "browser", "cron", "schedule"],
    "backend": ["backend", "api", "server", "database", "graphql", "rest", "fastapi", "django", "express", "nestjs", "laravel"],
    "security": ["security", "owasp", "auth", "privacy", "gdpr", "encrypt", "audit", "vulnerability", "pentest", "hardening"],
    "mobile": ["mobile", "react-native", "flutter", "swift", "kotlin", "ios", "android", "expo"],
    "devops": ["devops", "docker", "kubernetes", "ci", "cd", "deploy", "terraform", "aws", "cloud", "vercel", "netlify"],
    "business": ["business", "c-level", "ceo", "cto", "cfo", "marketing", "product", "pm", "compliance", "legal", "hr", "sales"],
    "data": ["data", "analytics", "ml", "ai", "machine-learning", "python", "rag", "llm", "database", "sql", "pandas"],
    "testing": ["test", "qa", "e2e", "unit", "integration", "tdd", "playwright", "cypress", "jest", "vitest"],
}

def categorize(name: str, desc: str) -> str:
    text = f"{name} {desc}".lower()
    for cat, keywords in CAT_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            return cat
    return "other"

def get_frontmatter_line(path: Path, key: str) -> str:
    try:
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        for line in content.split("\n"):
            line = line.strip()
            if line.startswith(f"{key}:"):
                return line.split(":", 1)[1].strip().strip('"').strip("'")
    except Exception:
        return ""
    return ""

def main():
    wb = Workbook()
    
    # Sheet 1: All Skills
    ws = wb.active
    ws.title = "All Skills"
    headers = ["#", "Name", "Description", "Category", "Source Repo", "Path"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=h)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center")
    
    skills_data = []
    for repo_dir in sorted(SKILLS_DIR.iterdir()):
        if not repo_dir.is_dir():
            continue
        for skill_dir in repo_dir.rglob("SKILL.md"):
            name = get_frontmatter_line(skill_dir, "name")
            desc = get_frontmatter_line(skill_dir, "description")
            if not name:
                name = skill_dir.parent.name
            rel_path = skill_dir.relative_to(SKILLS_DIR)
            cat = categorize(name, desc)
            skills_data.append({
                "name": name,
                "desc": desc[:200] if desc else "",
                "category": cat,
                "repo": repo_dir.name,
                "path": str(rel_path),
            })
    
    # Sort by category then name
    skills_data.sort(key=lambda x: (x["category"], x["name"]))
    
    for i, s in enumerate(skills_data, 1):
        row = i + 1
        ws.cell(row=row, column=1, value=i)
        ws.cell(row=row, column=2, value=s["name"])
        ws.cell(row=row, column=3, value=s["desc"])
        ws.cell(row=row, column=4, value=s["category"])
        ws.cell(row=row, column=5, value=s["repo"])
        ws.cell(row=row, column=6, value=s["path"])
        
        fill = CAT_FILLS.get(s["category"], CAT_FILLS["other"])
        for col in range(1, 7):
            ws.cell(row=row, column=col).fill = fill
    
    # Column widths
    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 35
    ws.column_dimensions["C"].width = 70
    ws.column_dimensions["D"].width = 15
    ws.column_dimensions["E"].width = 20
    ws.column_dimensions["F"].width = 60
    
    # Freeze pane
    ws.freeze_panes = "A2"
    
    # Sheet 2: Summary
    ws2 = wb.create_sheet("Summary")
    ws2.cell(row=1, column=1, value="Metric").font = Font(bold=True)
    ws2.cell(row=1, column=2, value="Value").font = Font(bold=True)
    
    summary = [
        ("Total SKILL.md Files", len(skills_data)),
        ("Source Repositories", len(list(SKILLS_DIR.iterdir()))),
    ]
    cat_counts = {}
    for s in skills_data:
        cat_counts[s["category"]] = cat_counts.get(s["category"], 0) + 1
    for cat, count in sorted(cat_counts.items()):
        summary.append((f"  - {cat}", count))
    
    for i, (k, v) in enumerate(summary, 2):
        ws2.cell(row=i, column=1, value=k)
        ws2.cell(row=i, column=2, value=v)
    
    ws2.column_dimensions["A"].width = 30
    ws2.column_dimensions["B"].width = 15
    
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(OUTPUT))
    print(f"Catalog saved: {OUTPUT}")
    print(f"Total skills: {len(skills_data)}")

if __name__ == "__main__":
    main()
