# SkyWave Validation Script
$root = "D:\REDA\skywave"
$errors = 0
$warnings = 0

Write-Host "SkyWave Integrity Checker" -ForegroundColor Cyan

function Check {
    param($Path, $Description, $IsCritical = $true)
    if (Test-Path $Path) {
        Write-Host "  OK $Description" -ForegroundColor Green
        return $true
    } else {
        if ($IsCritical) {
            Write-Host "  FAIL $Description (CRITICAL)" -ForegroundColor Red
            $script:errors++
        } else {
            Write-Host "  WARN $Description" -ForegroundColor Yellow
            $script:warnings++
        }
        return $false
    }
}

# Critical files
Write-Host "`nCore Files:" -ForegroundColor Cyan
Check -Path (Join-Path $root "SKILL.md") -Description "SKILL.md (master)"
Check -Path (Join-Path $root "AGENTS.md") -Description "AGENTS.md (agents)"
Check -Path (Join-Path $root "marketplace.json") -Description "marketplace.json"

# References
Write-Host "`nReference Playbooks:" -ForegroundColor Cyan
$refDir = Join-Path $root "references"
$expectedRefs = @(
    "seo-aeo-geo-complete.md","schema-entity-strategy.md","content-blog-system.md",
    "ui-ux-design.md","web-development.md","software-engineering.md",
    "security-privacy.md","performance-cwv.md","analytics-conversion.md",
    "automation-playbook.md","human-content-quality.md","mobile-development.md",
    "desktop-development.md","design-systems.md"
)
$foundRefs = @()
if (Test-Path $refDir) {
    $foundRefs = Get-ChildItem $refDir -Filter "*.md" | ForEach-Object { $_.Name }
}
foreach ($ref in $expectedRefs) {
    if ($foundRefs -contains $ref) {
        Write-Host "  OK $ref" -ForegroundColor Green
    } else {
        Write-Host "  WARN $ref missing" -ForegroundColor Yellow
        $script:warnings++
    }
}
Write-Host "  Found $($foundRefs.Count) reference files total" -ForegroundColor White

# Source repos
Write-Host "`nSource Repository Library:" -ForegroundColor Cyan
$sourceDir = Join-Path $root "source-repos"
if (Test-Path $sourceDir) {
    $repos = Get-ChildItem $sourceDir -Directory
    $total = 0
    foreach ($repo in $repos) {
        $count = (Get-ChildItem $repo.FullName -Recurse -Filter "SKILL.md" -ErrorAction SilentlyContinue | Measure-Object).Count
        $total += $count
        if ($count -gt 0) {
            Write-Host "  OK $($repo.Name) ($count skills)" -ForegroundColor Green
        } else {
            Write-Host "  WARN $($repo.Name) (0 skills)" -ForegroundColor Yellow
            $script:warnings++
        }
    }
    Write-Host "  Total: $total SKILL.md files across $($repos.Count) repos" -ForegroundColor White
} else {
    Write-Host "  FAIL source-repos directory" -ForegroundColor Red
    $errors++
}

# Configs
Write-Host "`nPlatform Configs:" -ForegroundColor Cyan
$configDir = Join-Path $root "configs"
if (Test-Path $configDir) {
    Get-ChildItem $configDir -File | ForEach-Object {
        Write-Host "  OK $($_.Name)" -ForegroundColor Green
    }
} else {
    Write-Host "  WARN configs directory missing" -ForegroundColor Yellow
    $warnings++
}

# SKILL.md validation
Write-Host "`nSKILL.md Validation:" -ForegroundColor Cyan
$skillPath = Join-Path $root "SKILL.md"
if (Test-Path $skillPath) {
    $content = Get-Content $skillPath -Raw
    $lineCount = ($content -split "`n").Count
    $sizeKB = [math]::Round((Get-Item $skillPath).Length / 1KB)
    Write-Host "  OK $lineCount lines, $sizeKB KB" -ForegroundColor Green
    
    if ($content -match "---") {
        Write-Host "  OK Frontmatter present" -ForegroundColor Green
    } else {
        Write-Host "  FAIL Frontmatter missing" -ForegroundColor Red
        $errors++
    }
    if ($content -match "name:") { Write-Host "  OK name field" -ForegroundColor Green }
    else { Write-Host "  FAIL name field missing" -ForegroundColor Red; $errors++ }
    if ($content -match "version:") { Write-Host "  OK version field" -ForegroundColor Green }
    else { Write-Host "  WARN version field missing" -ForegroundColor Yellow; $warnings++ }
}

# Summary
Write-Host "`n========================================" -ForegroundColor Cyan
if ($errors -eq 0 -and $warnings -eq 0) {
    Write-Host "RESULT: PERFECT - No issues" -ForegroundColor Green
} elseif ($errors -eq 0) {
    Write-Host "RESULT: GOOD - $warnings warnings" -ForegroundColor Yellow
} else {
    Write-Host "RESULT: $errors ERRORS, $warnings warnings" -ForegroundColor Red
}
Write-Host "========================================" -ForegroundColor Cyan
