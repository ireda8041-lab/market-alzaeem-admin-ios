# Gemini CLI Configuration for SkyWave

## Setup

```bash
# Create skills directory
mkdir -p ~/.gemini/skills/skywave

# Copy SkyWave files
cp D:\REDA\skywave\SKILL.md ~/.gemini/skills/skywave/SKILL.md
cp -r D:\REDA\skywave\references ~/.gemini/skills/skywave/references
```

## Usage

In Gemini CLI, reference the skill file:
```
@gemini use skill skywave
```

SkyWave will activate across all domains when invoked.
