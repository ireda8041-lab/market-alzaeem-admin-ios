#!/bin/bash
# =============================================
# Market Al Zaeem - Database Backup Script
# Run via cron: 0 3 * * * /var/www/market-alzaeem/scripts/backup-db.sh
# =============================================

set -euo pipefail

BACKUP_DIR="/var/backups/market-alzaeem"
DB_NAME="market_alzaeem"
DB_USER="postgres"
RETENTION_DAYS=30
DATE=$(date '+%Y-%m-%d_%H-%M-%S')

mkdir -p "$BACKUP_DIR"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting PostgreSQL backup..."

pg_dump -U "$DB_USER" -d "$DB_NAME" \
  --format=custom \
  --compress=9 \
  --file="${BACKUP_DIR}/${DB_NAME}_${DATE}.dump" \
  --verbose 2>&1 | tail -5

gzip -f "${BACKUP_DIR}/${DB_NAME}_${DATE}.dump"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup created: ${BACKUP_DIR}/${DB_NAME}_${DATE}.dump.gz"

# Upload to Cloudflare R2 / S3 if configured
if [ -n "${R2_BUCKET:-}" ] && [ -n "${R2_ACCESS_KEY:-}" ] && [ -n "${R2_SECRET_KEY:-}" ]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Uploading to R2..."
  aws s3 cp "${BACKUP_DIR}/${DB_NAME}_${DATE}.dump.gz" "s3://${R2_BUCKET}/database-backups/" \
    --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" \
    --region auto
fi

# Clean old backups
find "$BACKUP_DIR" -name "${DB_NAME}_*.dump.gz" -mtime +$RETENTION_DAYS -delete
find "$BACKUP_DIR" -name "${DB_NAME}_*.dump" -mtime +$RETENTION_DAYS -delete

echo "[$(date '+%Y-%m-%d %H:%M:%S')] Backup completed. Files older than ${RETENTION_DAYS} days cleaned."
echo "  Total backups: $(find "$BACKUP_DIR" -name '*.dump.gz' | wc -l)"
echo "  Total size: $(du -sh "$BACKUP_DIR" | cut -f1)"
