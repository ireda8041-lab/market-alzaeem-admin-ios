#!/bin/bash
# =============================================
# Market Al Zaeem - Deploy Script (Hostinger VPS)
# Usage: bash scripts/deploy.sh
# =============================================

set -euo pipefail

APP_DIR="/var/www/market-alzaeem"
WEB_DIR="$APP_DIR/apps/web"
LOG_DIR="/var/log/pm2"
BRANCH="main"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

echo "========================================"
echo "  Deploying Market Al Zaeem"
echo "  $TIMESTAMP"
echo "========================================"

# Error handler
error_exit() {
    echo "[ERROR] $1" >&2
    exit 1
}

# Ensure we're in the right directory
cd "$APP_DIR" || error_exit "Failed to change to $APP_DIR"

# Step 1: Pull latest code
echo ""
echo "[1/6] Pulling latest code from $BRANCH..."
git fetch origin "$BRANCH" || error_exit "Git fetch failed"
git reset --hard "origin/$BRANCH" || error_exit "Git reset failed"
echo "  -> $(git log -1 --oneline)"

# Step 2: Install dependencies
echo ""
echo "[2/6] Installing dependencies..."
cd "$WEB_DIR" || error_exit "Failed to change to $WEB_DIR"
npm ci --only=production || error_exit "npm ci failed"
npm ci --only=dev || error_exit "npm ci dev failed"

# Step 3: Generate Prisma client & run migrations
echo ""
echo "[3/7] Running Prisma migrations..."
npx prisma generate || error_exit "Prisma generate failed"
npx prisma migrate deploy || error_exit "Prisma migrate deploy failed"

# Apply full-text search index (tsvector for Product)
echo "  -> Applying full-text search index..."
PGPASSWORD="${POSTGRES_PASSWORD}" psql -h localhost -U market_alzaeem_user -d market_alzaeem -f "$WEB_DIR/scripts/fulltext-search.sql" || echo "  [WARN] Full-text search SQL skipped (may already exist)"

# Step 5: Build Next.js
echo ""
echo "[5/7] Building Next.js..."
npm run build || error_exit "Next.js build failed"

# Step 6: Restart PM2 (both web + WS server)
echo ""
echo "[6/7] Restarting PM2..."
mkdir -p "$LOG_DIR"
cd "$APP_DIR" || error_exit "Failed to change to $APP_DIR"
if pm2 list | grep -q "market-alzaeem"; then
    pm2 reload ecosystem.config.js --update-env || error_exit "PM2 reload failed"
else
    pm2 start ecosystem.config.js --update-env || error_exit "PM2 start failed"
fi
pm2 save || error_exit "PM2 save failed"

# Step 7: Reload Nginx
echo ""
echo "[7/7] Reloading Nginx..."
nginx -t || error_exit "Nginx config test failed"
systemctl reload nginx || error_exit "Nginx reload failed"

echo ""
echo "========================================"
echo "  Deployment complete!"
echo "========================================"
echo ""
echo "  Check logs: pm2 logs"
echo "  Monitor:    pm2 monit"
echo "  Status:     pm2 status"
echo "  Web logs:   pm2 logs market-alzaeem"
echo "  WS logs:    pm2 logs market-alzaeem-ws"
