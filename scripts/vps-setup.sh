#!/bin/bash
set -euo pipefail

# ============================================
# Market Al Zaeem — VPS Initial Setup
# سوق الزعيم — تجهيز السيرفر لأول مرة
# ============================================
# Run ONCE on a fresh Ubuntu 22.04+ VPS
# Run as root or with sudo
# Usage: sudo bash scripts/vps-setup.sh
# ============================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()  { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1"; }

DOMAIN="${DOMAIN:-marketalzaeem.com}"
APP_DIR="${APP_DIR:-/var/www/market-alzaeem}"
GIT_REPO="https://github.com/${GITHUB_REPOSITORY:-anomalyco/market-alzaeem.git}"

# --- 1. System update & deps ---
log "Updating system packages..."
apt-get update -qq && apt-get upgrade -y -qq

log "Installing Docker + dependencies..."
apt-get install -y -qq \
    ca-certificates curl gnupg git ufw \
    certbot python3-certbot-nginx

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | tee /etc/apt/keyrings/docker.asc > /dev/null
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
apt-get update -qq
apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin

# --- 2. Clone repo ---
log "Cloning repository to $APP_DIR..."
mkdir -p "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
    cd "$APP_DIR" && git pull --ff-only
else
    git clone "$GIT_REPO" "$APP_DIR"
fi

# --- 3. Firewall ---
log "Configuring firewall (UFW)..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# --- 4. Create .env file ---
if [ ! -f "$APP_DIR/.env" ]; then
    warn "Creating .env from template — YOU MUST EDIT IT!"
    cp "$APP_DIR/.env.example" "$APP_DIR/.env"
    warn ">>> Edit $APP_DIR/.env with your production values! <<<"
else
    log ".env already exists — skipping"
fi

# --- 5. SSL certificate ---
log "Obtaining SSL certificate for $DOMAIN..."
certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos -m "admin@$DOMAIN" || {
    warn "SSL cert failed — run manually: certbot --nginx -d $DOMAIN"
}

# --- 6. Pull images & start ---
log "Starting Docker services..."
cd "$APP_DIR"
docker compose pull
docker compose up -d

# --- 7. Database migration ---
log "Running database migrations..."
docker compose run --rm app npx prisma migrate deploy || {
    warn "Migration failed — check DATABASE_URL in .env"
}

# --- 8. Verify ---
sleep 10
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "https://$DOMAIN/api/health" 2>/dev/null || echo "000")
if [ "$HTTP_CODE" = "200" ]; then
    log "✅ Deployment successful! https://$DOMAIN"
else
    err "Health check returned HTTP $HTTP_CODE"
    err "Check logs: docker compose logs app"
fi

echo ""
echo "============================================"
echo "  Setup complete!"
echo "============================================"
echo ""
echo "  Website:  https://$DOMAIN"
echo "  App dir:  $APP_DIR"
echo "  .env:     $APP_DIR/.env"
echo ""
echo "  Next steps:"
echo "   1. Edit $APP_DIR/.env with real values"
echo "   2. Run: docker compose restart"
echo "   3. Verify: curl https://$DOMAIN/api/health"
echo "   4. Add GitHub secrets (see AGENTS.md)"
echo ""
