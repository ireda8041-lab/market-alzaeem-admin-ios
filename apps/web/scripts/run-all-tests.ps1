param(
  [string]$WebDir = "D:\blogs\elzaeem supermarket\market-alzaeem\apps\web"
)

$ErrorActionPreference = "Stop"
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
$Host.UI.RawUI.ForegroundColor = "Cyan"
Write-Host "=== MARKET AL-ZAEEM INTEGRATION TEST ===" -ForegroundColor Yellow
Write-Host ""

# Kill existing processes on ports 3000, 3001
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Start WS Server in background job
$wsJob = Start-Job -Name "ws-server" -ScriptBlock {
  param($d)
  Set-Location $d
  $env:JWT_ACCESS_SECRET = "change-me-to-a-random-secret-at-least-32-characters-long"
  $env:WS_PORT = "3001"
  $env:NODE_ENV = "development"
  npx tsx server/ws-server.ts
} -ArgumentList $WebDir

# Start Next.js dev server in background job
$nextJob = Start-Job -Name "next-dev" -ScriptBlock {
  param($d)
  Set-Location $d
  npx next dev -p 3000
} -ArgumentList $WebDir

Write-Host "Waiting for servers to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

# Check if servers are running
$wsRunning = $false
$nextRunning = $false
for ($i = 0; $i -lt 10; $i++) {
  $connections = netstat -ano 2>$null | Select-String ":3001 "
  if ($connections) { $wsRunning = $true }

  $connections2 = netstat -ano 2>$null | Select-String ":3000 "
  if ($connections2) { $nextRunning = $true }

  if ($wsRunning -and $nextRunning) { break }
  Start-Sleep -Seconds 2
}

Write-Host "WS Server running: $wsRunning" -ForegroundColor $(if($wsRunning){"Green"}else{"Red"})
Write-Host "Next.js running:   $nextRunning" -ForegroundColor $(if($nextRunning){"Green"}else{"Red"})

if (-not ($wsRunning -and $nextRunning)) {
  Write-Host "Servers failed to start. Checking job status..." -ForegroundColor Red
  Receive-Job -Name "ws-server" -ErrorAction SilentlyContinue
  Receive-Job -Name "next-dev" -ErrorAction SilentlyContinue
  exit 1
}

# Check job status
$wsStatus = Receive-Job -Name "ws-server" -Keep -ErrorAction SilentlyContinue
if ($wsStatus) { Write-Host "WS Output: $wsStatus" -ForegroundColor Gray }

Write-Host ""
Write-Host "Running WebSocket integration test..." -ForegroundColor Yellow

# Run the test
Set-Location $WebDir
npx tsx scripts/test-realtime.mjs
$testResult = $LASTEXITCODE

Write-Host ""
if ($testResult -eq 0) {
  Write-Host "=== ALL TESTS PASSED ===" -ForegroundColor Green
} else {
  Write-Host "=== TESTS FAILED ===" -ForegroundColor Red
}

# Cleanup jobs (don't stop them - user might want to continue testing)
# Stop-Job $wsJob -ErrorAction SilentlyContinue
# Stop-Job $nextJob -ErrorAction SilentlyContinue

exit $testResult
