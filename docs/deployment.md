# Market Al Zaeem - Deployment Guide

## Hostinger VPS Setup

### 1. Initial Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Install Certbot for SSL
sudo apt install -y certbot python3-certbot-nginx
```

### 2. PostgreSQL Setup

```bash
# Switch to postgres user
sudo -u postgres psql

# In psql:
CREATE USER market_alzaeem_user WITH PASSWORD 'strong_password';
CREATE DATABASE market_alzaeem;
GRANT ALL PRIVILEGES ON DATABASE market_alzaeem TO market_alzaeem_user;
\q
```

### 3. Application Deployment

```bash
# Create app directory
sudo mkdir -p /var/www/market-alzaeem
sudo chown -R $USER:$USER /var/www/market-alzaeem

# Clone and deploy
cd /var/www/market-alzaeem
git clone <repo-url> .
cd apps/web

# Copy env
cp .env.example .env
# Edit .env with production values

npm ci
npx prisma generate
npx prisma migrate deploy
npx tsx ../../scripts/seed.ts

npm run build

# Start with PM2
pm2 start ecosystem.config.json
pm2 save
pm2 startup
```

### 4. Nginx Configuration

```bash
sudo cp nginx.conf /etc/nginx/sites-available/market-alzaeem
sudo ln -s /etc/nginx/sites-available/market-alzaeem /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. SSL Setup

```bash
sudo certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com
```

### 6. Daily Backup Cron

```bash
# Add to crontab (run daily at 2 AM)
0 2 * * * /var/www/market-alzaeem/scripts/backup-db.sh
```

## Production Checklist

### Prerequisites
- [ ] Hostinger VPS with Ubuntu 22.04+
- [ ] Domain `marketalzaeem.com` pointing to VPS IP
- [ ] Node.js 22, PostgreSQL 16, Nginx, PM2, Certbot installed
- [ ] Redis installed (optional, for caching)

### First-Time Setup
```bash
# Full server setup
bash <(curl -s https://raw.githubusercontent.com/market-alzaeem/main/scripts/setup-server.sh)

# Or manually:
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs postgresql postgresql-contrib nginx certbot python3-certbot-nginx redis-server
sudo npm install -g pm2
```

### Database Setup
```bash
sudo -u postgres psql -c "CREATE USER market_alzaeum_user WITH PASSWORD 'strong_password';"
sudo -u postgres psql -c "CREATE DATABASE market_alzaeum;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE market_alzaeum TO market_alzaeum_user;"
```

### Environment Variables

```
DATABASE_URL="postgresql://user:password@localhost:5432/market_alzaeem"
JWT_ACCESS_SECRET="strong_random_secret"
JWT_REFRESH_SECRET="strong_random_secret"
ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="30d"
NEXT_PUBLIC_APP_URL="https://marketalzaeem.com"
NEXT_PUBLIC_API_URL="https://marketalzaeem.com/api"

# Firebase Cloud Messaging
FIREBASE_PROJECT_ID="..."
FIREBASE_CLIENT_EMAIL="..."
FIREBASE_PRIVATE_KEY="..."

# Upload Provider (local | r2)
UPLOAD_PROVIDER="local"
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET_NAME="elzaeem-uploads"
R2_PUBLIC_URL=""

# Payment Gateway (tap | moyasar)
TAP_API_KEY=""
TAP_SECRET_KEY=""
TAP_BASE_URL="https://api.tap.company"
TAP_WEBHOOK_SECRET=""
MOYASAR_API_KEY=""
MOYASAR_SECRET_KEY=""
MOYASAR_BASE_URL="https://api.moyasar.com"
MOYASAR_WEBHOOK_SECRET=""

# Redis
REDIS_URL="redis://localhost:6379"

# Sentry
NEXT_PUBLIC_SENTRY_DSN=""

# Deployment
NODE_ENV="production"
```

### Deploy Steps
```bash
cd /var/www/market-alzaeem/apps/web
cp .env.example .env
# Edit .env with production values

npm ci
npx prisma generate
npx prisma migrate deploy
npm run build

pm2 start ecosystem.config.json
pm2 save
pm2 startup

sudo cp nginx.conf /etc/nginx/sites-available/market-alzaeem
sudo ln -s /etc/nginx/sites-available/market-alzaeem /etc/nginx/sites-enabled/
sudo certbot --nginx -d marketalzaeem.com -d www.marketalzaeem.com
```

### CI/CD Pipeline
The GitHub Actions workflow (`.github/workflows/deploy.yml`) automatically:
1. Builds on push to `main`
2. SCPs build artifacts to VPS
3. Runs `scripts/deploy.sh` (migrate → build → reload PM2 → health check)
4. Notifies Slack on success/failure

### Monitoring
```bash
# PM2 logs
pm2 logs market-alzaeem

# Nginx access logs
sudo tail -f /var/log/nginx/market-alzaeem.access.log

# Automated daily backup at 2 AM
0 2 * * * /var/www/market-alzaeem/scripts/backup-db.sh
```
