# Market Al Zaeem — Project Context

## GitHub Secrets Required for Deploy

Add these secrets in GitHub repo → Settings → Secrets and variables → Actions:

| Secret | Description | Example |
|--------|-------------|---------|
| `VPS_HOST` | VPS IP address | `185.123.45.67` |
| `VPS_USER` | SSH username | `root` |
| `VPS_SSH_KEY` | SSH private key (full PEM) | `-----BEGIN OPENSSH PRIVATE KEY-----\n...` |
| `SLACK_WEBHOOK_URL` | Slack incoming webhook | `https://hooks.slack.com/services/...` |

`GITHUB_TOKEN` is auto-provided by GitHub Actions.

## First-time VPS Setup

```bash
# On fresh Ubuntu 22.04+ VPS (as root):
sudo bash scripts/vps-setup.sh
```

Then edit `/var/www/market-alzaeem/.env` with production values.

## Architecture

- **Next.js 16** app on port 3000 (Docker)
- **WebSocket** server on port 3001
- **PostgreSQL 16** on port 5432
- **Redis 7** on port 6379
- **Nginx** reverse proxy on ports 80/443
- All exposed on `127.0.0.1` only; nginx proxies to Docker

## Tests

```bash
npm run test        # vitest (unit)
npm run test:e2e    # playwright (E2E)
npm run build       # next build
```
