# SkyWave Professional Installation Script
# Detects available platforms and installs SkyWave accordingly

param(
    [string]$Target = "auto",
    [switch]$Force
)

$SkyWaveRoot = "D:\REDA\skywave"
$ConfigsRoot = Join-Path $SkyWaveRoot "configs"

Write-Host "╔══════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║      SkyWave Professional Installer      ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$targets = @{}

if ($Target -eq "auto") {
    # Auto-detect available platforms
    if (Test-Path "$env:USERPROFILE\.codex\skills") { $targets["codex"] = "~\.codex\skills" }
    if (Test-Path "$env:USERPROFILE\.claude\skills") { $targets["claude-code"] = "~\.claude\skills" }
    if (Test-Path "$env:USERPROFILE\.gemini\skills") { $targets["gemini-cli"] = "~\.gemini\skills" }
    if (Test-Path "$env:USERPROFILE\.cursor\skills") { $targets["cursor"] = "~\.cursor\skills" }
    if ($targets.Count -eq 0) {
        Write-Host "No AI coding platforms detected." -ForegroundColor Yellow
        Write-Host "Installing to default paths..."
        $targets["codex"] = "~\.codex\skills"
        New-Item -ItemType Directory -Path "$env:USERPROFILE\.codex\skills" -Force | Out-Null
        $targets["claude-code"] = "~\.claude\skills"
        New-Item -ItemType Directory -Path "$env:USERPROFILE\.claude\skills" -Force | Out-Null
    }
} else {
    $targets[$Target] = "~\.$Target\skills"
}

foreach ($platform in $targets.Keys) {
    $targetDir = $targets[$platform] -replace "^~", $env:USERPROFILE
    $skywaveDir = Join-Path $targetDir "skywave"
    
    Write-Host "[$platform] Installing to: $skywaveDir" -ForegroundColor Green
    
    # Create skill directory
    New-Item -ItemType Directory -Path $skywaveDir -Force | Out-Null
    
    # Copy SKILL.md
    Copy-Item -Path (Join-Path $SkyWaveRoot "SKILL.md") -Destination (Join-Path $skywaveDir "SKILL.md") -Force
    
    # Copy references
    $refTarget = Join-Path $skywaveDir "references"
    New-Item -ItemType Directory -Path $refTarget -Force | Out-Null
    Get-ChildItem (Join-Path $SkyWaveRoot "references") -Filter "*.md" | ForEach-Object {
        Copy-Item -Path $_.FullName -Destination (Join-Path $refTarget $_.Name) -Force
    }
    
    # Copy platform-specific config
    $configFile = Join-Path $ConfigsRoot "$platform.md"
    if (Test-Path $configFile) {
        Copy-Item -Path $configFile -Destination (Join-Path $skywaveDir "README-$platform.md") -Force
    }
    
    Write-Host "  ✓ SKILL.md installed" -ForegroundColor Green
    Write-Host "  ✓ $((Get-ChildItem (Join-Path $SkyWaveRoot 'references') -Filter '*.md').Count) references installed" -ForegroundColor Green
}

# Create AGENTS.md if applicable
Write-Host ""
Write-Host "Installing sub-agent definitions..." -ForegroundColor Cyan
$agentPath = "$env:USERPROFILE\.codex\agents"
if (Test-Path $agentPath) {
    Copy-Item -Path (Join-Path $SkyWaveRoot "AGENTS.md") -Destination (Join-Path $agentPath "skywave-agents.md") -Force
    Write-Host "  ✓ AGENTS.md installed to Codex" -ForegroundColor Green
}

Write-Host ""
Write-Host "╔══════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║        SkyWave Installation Complete      ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "Installed platforms: $($targets.Keys -join ', ')" -ForegroundColor White
Write-Host ""
Write-Host "Usage:" -ForegroundColor Yellow
Write-Host "  Say 'SkyWave', 'use skywave', or 'اشتغل بـ SkyWave' to activate" -ForegroundColor White
Write-Host "  Covers: web, mobile, desktop, backend, UI/UX, SEO/AEO/GEO," -ForegroundColor White
Write-Host "  schema, content, automation, security, performance, analytics, and more" -ForegroundColor White
