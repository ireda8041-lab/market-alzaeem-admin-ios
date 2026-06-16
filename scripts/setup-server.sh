#!/bin/bash
# =============================================
# Market Al Zaeem - Initial Server Setup Script
# Run on fresh Hostinger VPS (Ubuntu 22.04 LTS)
# =============================================

set -euo pipefail

echo "========================================"
echo "  Market Al Zaeem - Server Setup"
echo "========================================"

# 1. System updates
echo ""
echo "[1] Updating system packages..."
apt update && apt upgrade -y
apt install -y curl wget git build-essential nginx certbot python3-certbot-nginx postgresql postgresql-contrib redis-server ufw

# 2. Install Node.js 22 LTS
echo ""
echo "[2] Installing Node.js 22 LTS..."
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
npm install -g pm2

# 3. Configure PostgreSQL
echo ""
echo "[3] Configuring PostgreSQL..."
systemctl enable postgresql
systemctl start postgresql

sudo -u postgres psql -c "CREATE USER market_alzaeem WITH PASSWORD 'change_this_password';"
sudo -u postgres psql -c "CREATE DATABASE market_alzaeem OWNER market_alzaeem;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE market_alzaeem TO market_alzaeem;"

echo "  ✅ PostgreSQL configured"
echo "  ⚠️  Update DATABASE_URL in .env"

# 4. Configure Firewall
echo ""
echo "[4] Configuring UFW firewall..."
ufw allow ssh
ufw allow http
ufw allow https
ufw --force enable

# 5. Clone project
echo ""
echo "[5] Cloning project..."
cd /var/www
git clone https://github.com/your-org/market-alzaeem.git
chown -R www-data:www-data /var/www/market-alzaeem

# 6. Configure Nginx
echo ""
echo "[6] Configuring Nginx..."
cp /var/www/market-alzaeem/apps/web/nginx.conf /etc/nginx/sites-available/marketalzaeem
ln -sf /etc/nginx/sites-available/marketalzaeem /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# 7. Configure SSL
echo ""
echo "[7] Configuring SSL with Let's Encrypt..."
certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com --non-interactive --agree-tos --email admin@marketalzaeem.com
systemctl enable certbot.timer

# 8. Setup PM2
echo ""
echo "[8] Setting up PM2..."
cd /var/www/market-alzaeem/apps/web
cp .env.example .env
npm ci
npx prisma generate
npm run build
pm2 start npm --name market-alzaeem -- start
pm2 save
pm2 startup systemd

# 9. Setup Redis
echo ""
echo "[9] Configuring Redis..."
systemctl enable redis-server
systemctl start redis-server

# 10. Setup Cron jobs
echo ""
echo "[10] Setting up cron jobs..."
crontab -l 2>/dev/null || true
echo "0 3 * * * /var/www/market-alzaeem/scripts/backup-db.sh" | crontab -
echo "0 4 * * 0 certbot renew --quiet" | crontab -

echo ""
echo "========================================"
echo "  Server setup completed!"
echo "========================================"
echo ""
echo "  Next steps:"
echo "  1. Edit /var/www/market-alzaeem/apps/web/.env"
echo "  2. Run: bash scripts/deploy.sh"
echo "  3. Visit: https://marketalzaeem.com"
echo ""
