# Claude Code Configuration for SkyWave

## Skill Discovery Paths

This project provides the SkyWave master skill. Claude Code automatically discovers skills from:
- `~/.claude/skills/` (user-level)
- `.claude/skills/` (project-level)

## Recommended Setup

```bash
# Install SkyWave as a user-level skill
mkdir -p ~/.claude/skills/skywave
cp D:\REDA\skywave\SKILL.md ~/.claude/skills/skywave/SKILL.md

# Or install as project-level (run from project root)
mkdir -p .claude/skills/skywave
cp D:\REDA\skywave\SKILL.md .claude/skills/skywave/SKILL.md
```
