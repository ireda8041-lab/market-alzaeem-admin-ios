#!/bin/bash
# =============================================
# Market Al Zaeem — Database Backup Script
# Run via cron (daily @ 2 AM):
#   0 2 * * * /var/www/market-alzaeem/apps/web/scripts/backup-db.sh
# =============================================
# يقوم هذا السكريبت بعمل نسخة احتياطية من قاعدة البيانات
# مع التشفير والرفع إلى R2/S3 والاحتفاظ بآخر 7 أيام
# =============================================

set -euo pipefail

BACKUP_DIR="/var/backups/market-alzaeem"
DB_NAME="market_alzaeem"
DB_USER="market_alzaeem_user"
DB_HOST="localhost"
DB_PORT="5432"
RETENTION_DAYS=7
DATE=$(date '+%Y-%m-%d_%H-%M-%S')
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${DATE}.dump.gz"
ENCRYPTED_FILE="${BACKUP_FILE}.gpg"
LOG_FILE="${BACKUP_DIR}/backup.log"

R2_BUCKET="${R2_BUCKET:-}"
R2_ACCOUNT_ID="${R2_ACCOUNT_ID:-}"
R2_ACCESS_KEY_ID="${R2_ACCESS_KEY_ID:-}"
R2_SECRET_ACCESS_KEY="${R2_SECRET_ACCESS_KEY:-}"
BACKUP_ENCRYPTION_KEY="${BACKUP_ENCRYPTION_KEY:-}"
SLACK_WEBHOOK_URL="${SLACK_WEBHOOK_URL:-}"
DISCORD_WEBHOOK_URL="${DISCORD_WEBHOOK_URL:-}"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"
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
      title="Backup Successful"
    else
      color="danger"
      title="Backup Failed"
    fi

    curl -s -o /dev/null -X POST "$webhook_url" \
      -H "Content-Type: application/json" \
      -d "{
        \"attachments\": [{
          \"color\": \"$color\",
          \"title\": \"$title\",
          \"text\": \"$message\",
          \"footer\": \"Market Al Zaeem Backup\",
          \"ts\": $(date +%s)
        }]
      }" 2>/dev/null || true
}

log "========================================="
log "Starting PostgreSQL backup"

mkdir -p "$BACKUP_DIR"

log "Dumping database: $DB_NAME"
PGPASSWORD="${PGPASSWORD:-}" pg_dump \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  --format=custom \
  --compress=9 \
  --no-owner \
  --no-acl \
  --verbose \
  2>> "$LOG_FILE" | gzip > "$BACKUP_FILE"

if [ ! -f "$BACKUP_FILE" ] || [ ! -s "$BACKUP_FILE" ]; then
  log "ERROR: Backup file is empty or missing"
  send_notification "failure" "Backup failed: backup file is empty or missing for $DB_NAME"
  exit 1
fi

BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
log "Backup created: $BACKUP_FILE ($BACKUP_SIZE)"

if [ -n "$BACKUP_ENCRYPTION_KEY" ]; then
  log "Encrypting backup..."
  if command -v gpg &>/dev/null; then
    gpg --symmetric --batch --passphrase "$BACKUP_ENCRYPTION_KEY" \
      -o "$ENCRYPTED_FILE" "$BACKUP_FILE" 2>>"$LOG_FILE"
    rm -f "$BACKUP_FILE"
    log "Encrypted: $ENCRYPTED_FILE"
    BACKUP_FILE="$ENCRYPTED_FILE"
  else
    log "WARNING: gpg not found, skipping encryption"
  fi
fi

if [ -n "$R2_BUCKET" ] && [ -n "$R2_ACCESS_KEY_ID" ] && [ -n "$R2_SECRET_ACCESS_KEY" ]; then
  log "Uploading to R2 bucket: $R2_BUCKET"
  if command -v aws &>/dev/null; then
    aws s3 cp "$BACKUP_FILE" "s3://${R2_BUCKET}/database-backups/" \
      --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" \
      --region auto \
      2>>"$LOG_FILE"
    log "Upload to R2 complete"
  else
    log "WARNING: aws CLI not found, skipping R2 upload"
  fi
else
  log "R2 not configured, skipping offsite upload"
fi

log "Cleaning backups older than ${RETENTION_DAYS} days..."
DELETED=$(find "$BACKUP_DIR" -name "${DB_NAME}_*.dump.gz" -o -name "${DB_NAME}_*.dump.gz.gpg" \
  -mtime +$RETENTION_DAYS -delete -print | wc -l)
log "Deleted $DELETED old backup(s)"

REMAINING=$(find "$BACKUP_DIR" -name "${DB_NAME}_*.dump.gz" -o -name "${DB_NAME}_*.dump.gz.gpg" | wc -l)
TOTAL_SIZE=$(du -sh "$BACKUP_DIR" | cut -f1)
log "Backup complete — $REMAINING backups, total size: $TOTAL_SIZE"
log "========================================="

send_notification "success" "Backup completed — ${BACKUP_SIZE}, ${REMAINING} backups retained"