#!/bin/bash
# ================================================
# Market Al Zaeem — Test Notification Script
# ================================================
# Usage: bash scripts/test-notification.sh [--api]
#   --api : Test via admin API (requires server running)
#
# Steps:
#   1. Reads Firebase config from .env
#   2. Validates that all values are present
#   3. Sends a test notification via Node.js + Firebase Admin
#   4. (Optional) Tests the admin API endpoint
# ================================================
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
info()  { echo -e "${CYAN}[INFO]${NC}  $1"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
err()   { echo -e "${RED}[ERROR]${NC} $1"; }

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"
cd "$ROOT_DIR"

echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  Market Al Zaeem — Test Notification${NC}"
echo -e "${CYAN}============================================${NC}"
echo ""

# --------------------------------------------------
# 1. Validate .env exists
# --------------------------------------------------
if [ ! -f "$ENV_FILE" ]; then
  err ".env file not found at $ENV_FILE"
  err "Run: cp .env.example .env  then fill in Firebase values."
  exit 1
fi

# Source .env file (handle it safely without sourcing blindly)
source_env() {
  set -a
  # Read .env line by line, ignoring comments and empties
  while IFS= read -r line; do
    # Skip comments and empty lines
    [[ "$line" =~ ^#.*$ ]] && continue
    [[ -z "$line" ]] && continue
    # Export the variable
    export "$line" 2>/dev/null || true
  done < "$ENV_FILE"
  set +a
}

source_env

# --------------------------------------------------
# 2. Validate Firebase env vars
# --------------------------------------------------
info "Validating Firebase environment variables..."

PROJECT_ID="${FIREBASE_PROJECT_ID:-}"
CLIENT_EMAIL="${FIREBASE_CLIENT_EMAIL:-}"
PRIVATE_KEY="${FIREBASE_PRIVATE_KEY:-}"

VALID=true

if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = '""' ] || [ "$PROJECT_ID" = "''" ]; then
  err "FIREBASE_PROJECT_ID is not set"
  VALID=false
else
  ok "FIREBASE_PROJECT_ID = $PROJECT_ID"
fi

if [ -z "$CLIENT_EMAIL" ] || [ "$CLIENT_EMAIL" = '""' ] || [ "$CLIENT_EMAIL" = "''" ]; then
  err "FIREBASE_CLIENT_EMAIL is not set"
  VALID=false
else
  ok "FIREBASE_CLIENT_EMAIL = $CLIENT_EMAIL"
fi

if [ -z "$PRIVATE_KEY" ] || [ "$PRIVATE_KEY" = '""' ] || [ "$PRIVATE_KEY" = "''" ]; then
  err "FIREBASE_PRIVATE_KEY is not set"
  VALID=false
else
  KEY_LEN=${#PRIVATE_KEY}
  if echo "$PRIVATE_KEY" | grep -q "YOUR_PRIVATE_KEY"; then
    warn "FIREBASE_PRIVATE_KEY still has placeholder value"
    VALID=false
  else
    ok "FIREBASE_PRIVATE_KEY found ($KEY_LEN characters)"
  fi
fi

if [ "$VALID" = false ]; then
  err "Firebase credentials are incomplete. Edit $ENV_FILE and try again."
  err "See docs/firebase-setup.md for instructions."
  exit 1
fi
echo ""

# --------------------------------------------------
# 3. Create and run Node.js test script
# --------------------------------------------------
info "Running Firebase Admin SDK test via Node.js..."

# Clean up private key: remove surrounding quotes if present
CLEAN_KEY="$PRIVATE_KEY"
CLEAN_KEY="${CLEAN_KEY%\"}"
CLEAN_KEY="${CLEAN_KEY#\"}"
CLEAN_KEY="${CLEAN_KEY%\'}"
CLEAN_KEY="${CLEAN_KEY#\'}"

# Create a temporary test script
TEST_SCRIPT="$ROOT_DIR/.firebase-test-temp.js"
cleanup() { rm -f "$TEST_SCRIPT"; }
trap cleanup EXIT

cat > "$TEST_SCRIPT" <<SCRIPT
const admin = require("firebase-admin");

const projectId = "$PROJECT_ID";
const clientEmail = "$CLIENT_EMAIL";
const privateKey = "$CLEAN_KEY".replace(/\\\\n/g, "\\n");

console.log("Project ID:", projectId);
console.log("Client Email:", clientEmail);
console.log("Private Key length:", privateKey.length, "chars");
console.log("Private Key starts with:", privateKey.substring(0, 40) + "...");
console.log("Private Key ends with: ..." + privateKey.substring(privateKey.length - 30));
console.log("");

// Validate private key format
if (!privateKey.includes("-----BEGIN PRIVATE KEY-----")) {
  console.error("ERROR: Private key missing BEGIN marker");
  process.exit(1);
}
if (!privateKey.includes("-----END PRIVATE KEY-----")) {
  console.error("ERROR: Private key missing END marker");
  process.exit(1);
}

// Try initializing Firebase Admin
try {
  // If already initialized (e.g. by Next.js), use existing
  if (admin.apps.length > 0) {
    console.log("Firebase Admin already initialized (using existing app)");
  } else {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
    console.log("Firebase Admin SDK initialized successfully!");
  }

  // Test with a non-existent token (we just want to validate credentials)
  admin.messaging().sendEachForMulticast({
    tokens: ["fake-test-token-do-not-send"],
    data: { title: "Test", body: "Connection test" },
  }).then((response) => {
    // Even if the token is invalid, if we reach here, credentials are valid
    console.log("");
    console.log("SDK connection: OK");
    console.log("Credentials: VALID");
    console.log("");
    console.log("SUCCESS: Firebase Admin SDK is configured correctly!");
    process.exit(0);
  }).catch((error) => {
    // If error is about invalid token (not about auth), that's fine
    if (error.code === "messaging/invalid-argument" ||
        error.code === "messaging/registration-token-not-registered") {
      console.log("");
      console.log("SDK connection: OK");
      console.log("Credentials: VALID");
      console.log("Error is expected (fake token):", error.code);
      console.log("");
      console.log("SUCCESS: Firebase Admin SDK is configured correctly!");
      process.exit(0);
    }
    // Real auth error
    console.error("");
    console.error("AUTH ERROR:", error.code, "-", error.message);
    console.error("FAILED: Firebase credentials are invalid.");
    process.exit(1);
  });
} catch (error) {
  console.error("");
  console.error("INIT ERROR:", error.message);
  console.error("FAILED: Could not initialize Firebase Admin.");
  process.exit(1);
}
SCRIPT

# Run the test script
if node "$TEST_SCRIPT"; then
  echo ""
  ok "Firebase Admin SDK test PASSED"
else
  echo ""
  err "Firebase Admin SDK test FAILED"
  echo ""
  info "Troubleshooting tips:"
  info "  1. Verify FIREBASE_PRIVATE_KEY starts with '-----BEGIN PRIVATE KEY-----'"
  info "  2. Make sure \\\\n is used for newlines (not actual newlines)"
  info "  3. Re-run: node scripts/generate-firebase-keys.js"
  info "  4. See docs/firebase-setup.md for step-by-step guide"
  exit 1
fi

# --------------------------------------------------
# 4. Optional: Test admin API
# --------------------------------------------------
echo ""
if [[ "${1:-}" == "--api" ]]; then
  info "Testing admin notification API..."
  API_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}/api/admin/notifications"

  # Try without auth first to test endpoint availability
  HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL" 2>/dev/null || echo "000")

  if [ "$HTTP_CODE" = "000" ]; then
    warn "API test skipped: Server not running (expected 000)"
    warn "Start the server first: npm run dev"
  elif [ "$HTTP_CODE" = "401" ]; then
    ok "API endpoint reachable (401 = auth required — expected)"
  elif [ "$HTTP_CODE" = "200" ]; then
    ok "API endpoint working (200)"
  else
    warn "API returned HTTP $HTTP_CODE (may need auth)"
  fi
else
  info "Skipping API test (add --api flag to test the API endpoint)"
  info "The server needs to be running for API tests."
fi

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  All tests completed${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
info "Notifications are ready to use!"
info "Next: Integrate mobile apps and test end-to-end."
