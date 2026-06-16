#!/bin/bash
# =============================================
# Market Al Zaeem — Deploy Script (Hostinger VPS)
# USAGE: bash apps/web/scripts/deploy.sh [--no-git] [--branch main]
# =============================================

set -euo pipefail

APP_DIR="/var/www/market-alzaeem"
WEB_DIR="$APP_DIR/apps/web"
LOG_DIR="/var/log/pm2"
BRANCH="main"
SKIP_GIT=false
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

for arg in "$@"; do
  case $arg in
    --no-git) SKIP_GIT=true ;;
    --branch=*) BRANCH="${arg#*=}" ;;
  esac
done

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "========================================"
echo "  Market Al Zaeem — Deploy"
echo "  $TIMESTAMP"
echo "  Branch: $BRANCH"
echo "========================================"

error_exit() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
    send_notification "failure" "Deploy failed: $1"
    exit 1
}

send_notification() {
    local status=$1
    local message=$2
    local webhook_url="${SLACK_WEBHOOK_URL:-}"

    if [ -z "$webhook_url" ]; then
      webhook_url="${DISCORD_WEBHOOK_URL:-}"
    fi

    if [ -z "$webhook_url" ]; then
      return 0
    fi

    local color
    local title
    if [ "$status" = "success" ]; then
      color="good"
      title="Deploy Successful"
    else
      color="danger"
      title="Deploy Failed"
    fi

    local commit_msg
    commit_msg=$(git log -1 --oneline 2>/dev/null || echo "unknown")

    curl -s -o /dev/null -X POST "$webhook_url" \
      -H "Content-Type: application/json" \
      -d "{
        \"attachments\": [{
          \"color\": \"$color\",
          \"title\": \"$title\",
          \"text\": \"$message\nBranch: $BRANCH\nCommit: $commit_msg\",
          \"footer\": \"Market Al Zaeem Deploy\",
          \"ts\": $(date +%s)
        }]
      }" 2>/dev/null || true
}

echo ""
echo -e "${YELLOW}[0/8]${NC} Validating environment..."
cd "$WEB_DIR" || error_exit "Directory $WEB_DIR not found"

REQUIRED_VARS=(
  "DATABASE_URL"
  "JWT_ACCESS_SECRET"
  "JWT_REFRESH_SECRET"
  "NEXT_PUBLIC_APP_URL"
  "NODE_ENV"
)
MISSING_VARS=()
for var in "${REQUIRED_VARS[@]}"; do
  if [ -z "$(grep "^${var}=" .env 2>/dev/null | cut -d'=' -f2)" ]; then
    MISSING_VARS+=("$var")
  fi
done

if [ ${#MISSING_VARS[@]} -gt 0 ]; then
  echo -e "${RED}  Missing required variables: ${MISSING_VARS[*]}${NC}"
  echo "  Please set them in $WEB_DIR/.env"
  exit 1
fi
echo "  Environment OK"

command -v node >/dev/null 2>&1 || error_exit "Node.js is not installed"
command -v npm >/dev/null 2>&1 || error_exit "npm is not installed"
command -v pm2 >/dev/null 2>&1 || error_exit "PM2 is not installed"
echo "  Tools OK"

# Save current commit for rollback
PREVIOUS_COMMIT=$(git rev-parse HEAD 2>/dev/null || echo "")
BUILD_BACKUP_DIR="${WEB_DIR}/.deploy-backups"

if [ "$SKIP_GIT" = false ]; then
  echo ""
  echo -e "${YELLOW}[1/8]${NC} Pulling latest code from $BRANCH..."
  cd "$APP_DIR" || error_exit "Failed to cd to $APP_DIR"
  git fetch origin "$BRANCH" || error_exit "Git fetch failed"
  PREVIOUS_COMMIT=$(git rev-parse HEAD)
  git reset --hard "origin/$BRANCH" || error_exit "Git reset failed"
  echo "  Commit: $(git log -1 --oneline)"
else
  echo ""
  echo -e "${YELLOW}[1/8]${NC} Skipping git pull (--no-git)"
fi

echo ""
echo -e "${YELLOW}[2/8]${NC} Installing dependencies..."
cd "$WEB_DIR" || error_exit "Failed to cd to $WEB_DIR"
npm ci || error_exit "npm ci failed"
echo "  Dependencies installed"

echo ""
echo -e "${YELLOW}[3/8]${NC} Running Prisma..."
npx prisma generate || error_exit "Prisma generate failed"
npx prisma migrate deploy || error_exit "Prisma migrate deploy failed"
echo "  Migrations applied"

echo ""
echo -e "${YELLOW}[4/8]${NC} Building Next.js..."
if [ -d ".next" ]; then
  mkdir -p "$BUILD_BACKUP_DIR"
  cp -r ".next" "${BUILD_BACKUP_DIR}/.next-${TIMESTAMP}" || true
  echo "  Previous build backed up"
fi

npm run build || {
  echo -e "${RED}  Build failed — rolling back...${NC}"
  if [ -d "${BUILD_BACKUP_DIR}/.next-${TIMESTAMP}" ]; then
    rm -rf ".next"
    cp -r "${BUILD_BACKUP_DIR}/.next-${TIMESTAMP}" ".next"
    echo "  Rollback to previous build completed"
  fi
  if [ -n "$PREVIOUS_COMMIT" ] && [ "$SKIP_GIT" = false ]; then
    cd "$APP_DIR"
    git reset --hard "$PREVIOUS_COMMIT" || true
    echo "  Git rollback to $PREVIOUS_COMMIT"
  fi
  error_exit "Next.js build failed — rolled back"
}
echo "  Build complete"

echo ""
echo -e "${YELLOW}[5/8]${NC} Restarting PM2..."
mkdir -p "$LOG_DIR"
if pm2 list 2>/dev/null | grep -q "market-alzaeem"; then
  pm2 reload ecosystem.config.json --update-env || error_exit "PM2 reload failed"
  echo "  PM2 reloaded"
else
  pm2 start ecosystem.config.json --update-env || error_exit "PM2 start failed"
  echo "  PM2 started"
fi
pm2 save || error_exit "PM2 save failed"

echo ""
echo -e "${YELLOW}[6/8]${NC} Running health check..."
sleep 10
HEALTH=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 10 \
  http://127.0.0.1:3000/api/health 2>/dev/null || echo "000")

if [ "$HEALTH" = "200" ]; then
  echo -e "${GREEN}  Health check passed (HTTP $HEALTH)${NC}"
else
  echo -e "${RED}  Health check failed (HTTP $HEALTH)${NC}"
  echo "  Rolling back..."
  if [ -d "${BUILD_BACKUP_DIR}/.next-${TIMESTAMP}" ]; then
    rm -rf ".next"
    cp -r "${BUILD_BACKUP_DIR}/.next-${TIMESTAMP}" ".next"
    pm2 reload ecosystem.config.json --update-env || true
    echo "  Rollback completed"
  fi
  if [ -n "$PREVIOUS_COMMIT" ] && [ "$SKIP_GIT" = false ]; then
    cd "$APP_DIR"
    git reset --hard "$PREVIOUS_COMMIT" || true
  fi
  error_exit "Health check failed — rolled back"
fi

echo ""
echo -e "${YELLOW}[7/8]${NC} Reloading Nginx..."
nginx -t 2>/dev/null || error_exit "Nginx config test failed"
if command -v systemctl &>/dev/null; then
  systemctl reload nginx 2>/dev/null || echo "  Nginx reload skipped (not systemd)"
fi
echo "  Nginx OK"

echo ""
echo -e "${YELLOW}[8/8]${NC} Cleaning up old backups..."
find "$BUILD_BACKUP_DIR" -name ".next-*" -mtime +3 -delete 2>/dev/null || true
echo "  Done"

echo ""
echo "========================================"
echo -e "${GREEN}  Deployment Complete ✓${NC}"
echo "  $TIMESTAMP"
echo "========================================"
echo ""
echo "  Monitor:  pm2 monit"
echo "  Logs:     pm2 logs market-alzaeem"
echo "  Status:   pm2 status"

send_notification "success" "Deploy completed successfully"