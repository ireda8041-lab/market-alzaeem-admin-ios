$ErrorActionPreference = "Stop"

$SourceRoot = if ($env:SKYWAVE_SOURCE_REPOS) { $env:SKYWAVE_SOURCE_REPOS } else { "D:\REDA\skywave\source-repos" }
$CatalogScript = if ($env:SKYWAVE_CATALOG_SCRIPT) {
    $env:SKYWAVE_CATALOG_SCRIPT
} else {
    "C:\Users\h REDA\.codex\skills\skywave\scripts\build_world_class_skill_catalog.py"
}

New-Item -ItemType Directory -Force -Path $SourceRoot | Out-Null

$Repositories = @(
    @{ Url = "https://github.com/openai/skills.git"; Dir = "openai__skills" },
    @{ Url = "https://github.com/alirezarezvani/claude-skills.git"; Dir = "alirezarezvani__claude-skills" },
    @{ Url = "https://github.com/sickn33/antigravity-awesome-skills.git"; Dir = "sickn33__antigravity-awesome-skills" },
    @{ Url = "https://github.com/mattpocock/skills.git"; Dir = "mattpocock__skills" },
    @{ Url = "https://github.com/mxyhi/ok-skills.git"; Dir = "mxyhi__ok-skills" }
)

foreach ($Repository in $Repositories) {
    $Target = Join-Path $SourceRoot $Repository.Dir
    if (Test-Path -LiteralPath (Join-Path $Target ".git")) {
        Write-Host "Updating $($Repository.Dir)"
        git -C $Target pull --ff-only
    } elseif (Test-Path -LiteralPath $Target) {
        Write-Warning "Skipping existing non-git path: $Target"
    } else {
        Write-Host "Cloning $($Repository.Url)"
        git clone --depth 1 $Repository.Url $Target
    }
}

python $CatalogScript
