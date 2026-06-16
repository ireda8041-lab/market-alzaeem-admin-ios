#!/bin/bash
set -e

echo "🚀 Market Al Zaeem - Server Setup"
echo "================================"

# Check root
if [ "$EUID" -ne 0 ]; then
  echo "Please run as root"
  exit 1
fi

# 1. System update
echo "📦 Updating system packages..."
apt update && apt upgrade -y

# 2. Install dependencies
echo "📦 Installing Node.js 22, PostgreSQL, Nginx, Redis..."
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs postgresql postgresql-contrib nginx certbot python3-certbot-nginx redis-server git
npm install -g pm2

# 3. PostgreSQL setup
echo "🗄️ Setting up PostgreSQL..."
sudo -u postgres psql -c "CREATE USER market_alzaeum_user WITH PASSWORD '$(openssl rand -base64 32)';" 2>/dev/null || echo "User may already exist"
sudo -u postgres psql -c "CREATE DATABASE market_alzaeum;" 2>/dev/null || echo "DB may already exist"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE market_alzaeum TO market_alzaeum_user;" 2>/dev/null || true

# 4. Create application directory
echo "📁 Creating application directory..."
mkdir -p /var/www/market-alzaeem
chown -R "$SUDO_USER:$SUDO_USER" /var/www/market-alzaeem

# 5. Create PM2 log directory
mkdir -p /var/log/pm2
chown -R "$SUDO_USER:$SUDO_USER" /var/log/pm2

# 6. Create backup directory
mkdir -p /var/backups/market-alzaeem

# 7. Configure firewall
echo "🛡️ Configuring firewall..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# 8. Configure Redis
echo "🔴 Configuring Redis..."
sed -i 's/supervised no/supervised systemd/' /etc/redis/redis.conf
systemctl enable redis-server
systemctl restart redis-server

# 9. Output info
echo ""
echo "✅ Server setup complete!"
echo "================================"
echo "Next steps:"
echo "1. Clone repo: git clone <repo> /var/www/market-alzaeem"
echo "2. Copy env: cp apps/web/.env.example apps/web/.env"
echo "3. Edit apps/web/.env with your settings"
echo "4. Run: cd apps/web && npm ci && npx prisma migrate deploy && npm run build"
echo "5. Run: pm2 start ecosystem.config.json && pm2 save"
echo "6. Run: sudo cp nginx.conf /etc/nginx/sites-available/market-alzaeem"
echo "7. Run: sudo certbot --nginx -d marketalzaeem.com"
