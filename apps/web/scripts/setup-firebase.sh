#!/bin/bash
# ================================================
# Market Al Zaeem — Firebase Setup Script
# ================================================
# Usage: bash scripts/setup-firebase.sh
# This script checks prerequisites, installs deps,
# generates a dev service account, and validates env.
# ================================================
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
info()  { echo -e "${CYAN}[INFO]${NC}  $1"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
err()   { echo -e "${RED}[ERROR]${NC} $1"; }

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  Market Al Zaeem — Firebase Setup${NC}"
echo -e "${CYAN}============================================${NC}"
echo ""

# --------------------------------------------------
# 1. Check Firebase CLI
# --------------------------------------------------
info "Checking Firebase CLI..."
if command -v firebase &>/dev/null; then
  FIREBASE_VERSION=$(firebase --version 2>/dev/null || echo "unknown")
  ok "Firebase CLI found (v$FIREBASE_VERSION)"
else
  warn "Firebase CLI not found."
  info "Install it: npm install -g firebase-tools"
  info "Or download: https://firebase.google.com/docs/cli"
  echo ""
  read -rp "Continue without Firebase CLI? (y/N) " SKIP_FB
  if [[ ! "$SKIP_FB" =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi
echo ""

# --------------------------------------------------
# 2. Check firebase-admin dependency
# --------------------------------------------------
info "Checking firebase-admin package..."
if grep -q '"firebase-admin"' package.json 2>/dev/null; then
  ok "firebase-admin found in package.json"
else
  warn "firebase-admin NOT in package.json. Installing..."
  npm install firebase-admin
  ok "firebase-admin installed"
fi
echo ""

# --------------------------------------------------
# 3. Check/create firebase.json
# --------------------------------------------------
FIREBASE_JSON="$ROOT_DIR/firebase.json"
if [ -f "$FIREBASE_JSON" ]; then
  ok "firebase.json exists"
else
  info "Creating firebase.json..."
  cat > "$FIREBASE_JSON" <<'EOF'
{
  "projectId": "market-alzaeem",
  "storageBucket": "market-alzaeem.firebasestorage.app",
  "locationId": "us-central"
}
EOF
  ok "firebase.json created (edit projectId for your project)"
fi
echo ""

# --------------------------------------------------
# 4. Check .env file
# --------------------------------------------------
ENV_FILE="$ROOT_DIR/.env"
ENV_EXAMPLE="$ROOT_DIR/.env.example"

if [ -f "$ENV_FILE" ]; then
  ok ".env file exists"
else
  warn ".env file missing. Creating from .env.example..."
  if [ -f "$ENV_EXAMPLE" ]; then
    cp "$ENV_EXAMPLE" "$ENV_FILE"
    warn "Please edit .env with your Firebase credentials"
  else
    err ".env.example not found either!"
    exit 1
  fi
fi
echo ""

# --------------------------------------------------
# 5. Validate Firebase env vars
# --------------------------------------------------
info "Validating Firebase environment variables..."

FB_PROJECT=$(grep -E '^FIREBASE_PROJECT_ID=' "$ENV_FILE" 2>/dev/null | cut -d= -f2 | tr -d '"'"'" || true)
FB_EMAIL=$(grep -E '^FIREBASE_CLIENT_EMAIL=' "$ENV_FILE" 2>/dev/null | cut -d= -f2 | tr -d '"'"'" || true)
FB_KEY=$(grep -E '^FIREBASE_PRIVATE_KEY=' "$ENV_FILE" 2>/dev/null | cut -d= -f2 | tr -d '"'"'" || true)

VALID=true
if [ -z "$FB_PROJECT" ] || [ "$FB_PROJECT" = "\"\"" ] || [ "$FB_PROJECT" = "''" ] || [ "$FB_PROJECT" = "your-firebase-project-id" ]; then
  warn "FIREBASE_PROJECT_ID is not set"
  VALID=false
else
  ok "FIREBASE_PROJECT_ID = $FB_PROJECT"
fi

if [ -z "$FB_EMAIL" ] || [ "$FB_EMAIL" = "\"\"" ] || [ "$FB_EMAIL" = "''" ] || echo "$FB_EMAIL" | grep -q "your-project"; then
  warn "FIREBASE_CLIENT_EMAIL is not set"
  VALID=false
else
  ok "FIREBASE_CLIENT_EMAIL = $FB_EMAIL"
fi

if [ -z "$FB_KEY" ] || [ "$FB_KEY" = "\"\"" ] || [ "$FB_KEY" = "''" ] || echo "$FB_KEY" | grep -q "YOUR_PRIVATE_KEY"; then
  warn "FIREBASE_PRIVATE_KEY is not set"
  VALID=false
else
  KEY_LEN=${#FB_KEY}
  ok "FIREBASE_PRIVATE_KEY found ($KEY_LEN chars)"
fi
echo ""

# --------------------------------------------------
# 6. Generate sample service account (dev only)
# --------------------------------------------------
if [ "$VALID" = false ]; then
  echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${YELLOW}  Generate a DEV service account file?${NC}"
  echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo "This creates a placeholder JSON file."
  echo "For real credentials, use the Firebase Console."
  echo ""
  read -rp "Create dev service-account.json? (y/N) " CREATE_SA

  if [[ "$CREATE_SA" =~ ^[Yy]$ ]]; then
    SA_FILE="$ROOT_DIR/service-account.dev.json"
    cat > "$SA_FILE" <<EOF
{
  "type": "service_account",
  "project_id": "${FB_PROJECT:-your-firebase-project-id}",
  "private_key_id": "dev-placeholder-key-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\\nDEVELOPMENT_PLACEHOLDER\\n-----END PRIVATE KEY-----\\n",
  "client_email": "${FB_EMAIL:-firebase-adminsdk@${FB_PROJECT:-project}.iam.gserviceaccount.com}",
  "client_id": "123456789",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk%40${FB_PROJECT:-project}.iam.gserviceaccount.com"
}
EOF
    ok "Created $SA_FILE (REPLACE with real credentials before production)"
  fi
fi
echo ""

# --------------------------------------------------
# 7. Summary
# --------------------------------------------------
echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  Setup Complete${NC}"
echo -e "${CYAN}============================================${NC}"
echo ""

if [ "$VALID" = true ]; then
  ok "Firebase appears configured in .env"
  info "Run scripts/test-notification.sh to verify"
else
  warn "Firebase credentials are missing or incomplete."
  echo ""
  echo "Next steps:"
  echo "  1. Go to https://console.firebase.google.com/"
  echo "  2. Create or select your project"
  echo "  3. Project Settings → Service Accounts"
  echo "  4. Generate New Private Key"
  echo "  5. Copy values into .env"
  echo "  6. Run this script again to validate"
  echo ""
  read -rp "Open Firebase Console now? (y/N) " OPEN_CONSOLE
  if [[ "$OPEN_CONSOLE" =~ ^[Yy]$ ]]; then
    if command -v xdg-open &>/dev/null; then
      xdg-open "https://console.firebase.google.com/"
    elif command -v open &>/dev/null; then
      open "https://console.firebase.google.com/"
    else
      echo "Open: https://console.firebase.google.com/"
    fi
  fi
fi
echo ""
info "For detailed setup instructions, see docs/firebase-setup.md"
