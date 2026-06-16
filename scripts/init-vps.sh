#!/bin/bash
# First-time Hostinger VPS setup for Market Al Zaeem
# Run: ssh root@YOUR_VPS_IP 'bash -s' < scripts/init-vps.sh

set -e

echo "==> Updating system packages..."
apt update && apt upgrade -y

echo "==> Installing Docker + Compose..."
if ! command -v docker &>/dev/null; then
    curl -fsSL https://get.docker.com | sh
    systemctl enable docker
    systemctl start docker
fi

if ! command -v docker compose &>/dev/null; then
    apt install -y docker-compose-plugin
fi

echo "==> Installing Certbot for SSL..."
apt install -y certbot python3-certbot-nginx

echo "==> Configuring firewall..."
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> Setting up swap (2GB)..."
if ! swapon --show | grep -q /swapfile; then
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile
    swapon /swapfile
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Creating application directory..."
mkdir -p /opt/market-alzaeem

echo "==> Initial setup complete!"
echo "Next steps:"
echo "  1. Run: ./deploy.sh"
echo "  2. Edit /opt/market-alzaeem/.env with real secrets"
echo "  3. Run: certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com"
