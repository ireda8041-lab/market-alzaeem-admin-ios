# Firebase Setup — Market Al Zaeem Quickstart

> **Goal**: Get push notifications working in 10 minutes

---

## 1. Create Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com/)
2. Click **Create a project** → name it `Market Al Zaeem` → disable Analytics → **Create**
3. Note your **Project ID** (e.g. `market-alzaeem`)

## 2. Create Service Account Key

1. ⚙️ **Project Settings** → **Service Accounts** tab
2. Click **Generate New Private Key** → **Generate**
3. Rename the downloaded JSON to `service-account.json` and **move to `apps/web/`**

## 3. Update `.env`

Set these in `apps/web/.env`:

```bash
FIREBASE_PROJECT_ID="your-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...full key...\n-----END PRIVATE KEY-----\n"
NEXT_PUBLIC_FCM_VAPID_KEY="BBBBBB...VAPID...key"
```

> **⚠️ IMPORTANT**: `FIREBASE_PRIVATE_KEY` must be on ONE line with `\n` as literal escape sequences.

Or use the helper:
```bash
node apps/web/scripts/generate-firebase-keys.js
```

## 4. Add Android App (customer_app)

1. **Project Overview** → **+ Add app** → **Android**
2. Package name: `com.marketalzaeem.customer` (check `android/app/build.gradle.kts`)
3. Download `google-services.json` → save to `apps/mobile_workspace/customer_app/android/app/`

Repeat for **admin_app** (package: `com.marketalzaeem.admin`):
→ `apps/mobile_workspace/admin_app/android/app/google-services.json`

## 5. Add iOS App (customer_app only)

1. **+ Add app** → **iOS**
2. Bundle ID: `com.marketalzaeem.customer` (check `ios/Runner.xcodeproj`)
3. Download `GoogleService-Info.plist` → save to `apps/mobile_workspace/customer_app/ios/Runner/`

## 6. Test

```bash
# Validate setup
bash apps/web/scripts/setup-firebase.sh

# Send test notification
bash apps/web/scripts/test-notification.sh

# Or test via API
curl -X POST http://localhost:3000/api/admin/notifications \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{"title":"Test","body":"Hello!","type":"ORDER_CREATED"}'
```

## 7. Verify logs

```
Firebase Admin SDK initialized
Notification sent successfully: 1 success, 0 failures
```

---

## File Locations

| Platform | File | Path |
|----------|------|------|
| Server | `.env` | `apps/web/.env` |
| Server | `service-account.json` | `apps/web/` (optional) |
| Android | `google-services.json` | `apps/mobile_workspace/*/android/app/` |
| iOS | `GoogleService-Info.plist` | `apps/mobile_workspace/customer_app/ios/Runner/` |

## Troubleshooting

90% of issues are caused by a **malformed private key** in `.env`:

- ✅ `FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n"` (one line, `\n` escapes)
- ❌ Multi-line value
- ❌ Missing `\n` escapes
- ❌ Using single quotes around key

Run `node scripts/generate-firebase-keys.js` to fix automatically.
