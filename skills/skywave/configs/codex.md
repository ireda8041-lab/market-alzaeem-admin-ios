# Codex Configuration for SkyWave

## Discovery

Codex discovers skills from `~/.codex/skills/` and `.agents/skills/`.

## Installation

```bash
# Install globally
mkdir -p ~/.codex/skills/skywave
cp D:\REDA\skywave\SKILL.md ~/.codex/skills/skywave/SKILL.md
cp -r D:\REDA\skywave\references ~/.codex/skills/skywave/references

# Or project-level
mkdir -p .agents/skills/skywave
cp D:\REDA\skywave\SKILL.md .agents/skills/skywave/SKILL.md
```

## Auto-Activation

Place the following in your `codex.config.yaml` to auto-activate SkyWave:

```yaml
skills:
  auto_load:
    - skywave
  default_skill: skywave
```
