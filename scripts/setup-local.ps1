param(
  [string]$PostgresPassword = "postgres"
)

Write-Host "🔧 Market Al Zaeem - Local Development Setup" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# 1. Install PostgreSQL if not present
$pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue
if (-not $pgService) {
  Write-Host "📦 Installing PostgreSQL 16..." -ForegroundColor Yellow
  
  # Try Chocolatey first
  $choco = Get-Command choco -ErrorAction SilentlyContinue
  if ($choco) {
    & choco install postgresql16 --params "/Password:$PostgresPassword" -y --force
  } else {
    # Try winget
    & winget install -e --id PostgreSQL.PostgreSQL --accept-package-agreements --silent
  }
  
  Start-Sleep -Seconds 5
  $pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue
}

if (-not $pgService) {
  Write-Host "❌ PostgreSQL installation failed. Install manually from:" -ForegroundColor Red
  Write-Host "   https://www.enterprisedb.com/downloads/postgres-postgresql-downloads" -ForegroundColor Red
  Write-Host "   Then run this script again." -ForegroundColor Red
  exit 1
}

Write-Host "✅ PostgreSQL installed: $($pgService.Name)" -ForegroundColor Green

# 2. Start PostgreSQL if not running
if ($pgService.Status -ne "Running") {
  Start-Service -Name $pgService.Name
  Write-Host "✅ PostgreSQL started" -ForegroundColor Green
}

# 3. Get PostgreSQL path
$pgBin = (Get-ItemProperty -Path "HKLM:\SOFTWARE\PostgreSQL\*" -ErrorAction SilentlyContinue).BaseDirectory
if (-not $pgBin) {
  $pgBin = "C:\Program Files\PostgreSQL\16\bin"
}

$env:Path += ";$pgBin"

# 4. Create database and user
Write-Host "🗄️  Creating database and user..." -ForegroundColor Yellow
try {
  # Create user if not exists
  & "$pgBin\psql.exe" -U postgres -c "DO \$\$ BEGIN IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'market_alzaeem_user') THEN CREATE ROLE market_alzaeem_user LOGIN PASSWORD '$PostgresPassword'; END IF; END \$\$;"
  
  # Create database if not exists
  & "$pgBin\psql.exe" -U postgres -c "SELECT 'CREATE DATABASE market_alzaeem OWNER market_alzaeem_user' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'market_alzaeem')\gexec"
  
  # Grant privileges
  & "$pgBin\psql.exe" -U postgres -d market_alzaeem -c "GRANT ALL ON SCHEMA public TO market_alzaeem_user; GRANT ALL PRIVILEGES ON DATABASE market_alzaeem TO market_alzaeem_user;"
  
  Write-Host "✅ Database ready" -ForegroundColor Green
} catch {
  Write-Host "⚠️  Database setup warning: $_" -ForegroundColor Yellow
}

# 5. Install npm dependencies
Write-Host "📦 Installing npm dependencies..." -ForegroundColor Yellow
Set-Location -Path "$PSScriptRoot\..\apps\web"
npm install

# 6. Run Prisma migration
Write-Host "🗃️  Running Prisma migrations..." -ForegroundColor Yellow
npx prisma generate
npx prisma migrate dev --name init

# 7. Seed database
Write-Host "🌱 Seeding database..." -ForegroundColor Yellow
npm run db:seed

# 8. Done!
Write-Host @"

✅ Setup Complete!
========================================

Next steps:
  1. cd apps/web
  2. npm run dev    (starts Next.js on http://localhost:3000)
  3. npm run test   (runs Vitest tests)
  4. npm run build  (production build)

Default login: Use the seeded admin credentials
Admin panel: http://localhost:3000/dashboard

"@ -ForegroundColor Green
