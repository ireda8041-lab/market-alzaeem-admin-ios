/**
 * Market Al Zaeem — Firebase Key Generator
 * ==========================================
 * Usage: node scripts/generate-firebase-keys.js
 *
 * Prompts for Firebase Console values and writes them to .env.
 * Handles private key \n escaping automatically.
 *
 * Requirements: Node.js >= 18
 * No npm dependencies needed (uses built-in readline).
 */

const fs = require("fs");
const path = require("path");
const readline = require("readline");

const ROOT_DIR = path.resolve(__dirname, "..");
const ENV_FILE = path.join(ROOT_DIR, ".env");
const ENV_EXAMPLE = path.join(ROOT_DIR, ".env.example");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

function color(s, code) {
  return `\x1b[${code}m${s}\x1b[0m`;
}
const green = (s) => color(s, 32);
const cyan = (s) => color(s, 36);
const yellow = (s) => color(s, 33);
const red = (s) => color(s, 31);
const bold = (s) => color(s, 1);

function validatePrivateKey(key) {
  if (!key || key.trim().length === 0) {
    return "Private key is empty";
  }
  if (!key.includes("-----BEGIN PRIVATE KEY-----")) {
    return 'Private key must start with "-----BEGIN PRIVATE KEY-----"';
  }
  if (!key.includes("-----END PRIVATE KEY-----")) {
    return 'Private key must end with "-----END PRIVATE KEY-----"';
  }
  // Extract the base64 part
  const base64Match = key.match(
    /-----BEGIN PRIVATE KEY-----[\s\n]*([\s\S]*?)[\s\n]*-----END PRIVATE KEY-----/
  );
  if (!base64Match) {
    return "Could not parse private key content";
  }
  const base64Content = base64Match[1].replace(/\s/g, "");
  if (base64Content.length < 20) {
    return "Private key content seems too short";
  }
  return null;
}

function normalizePrivateKey(key) {
  // Remove surrounding quotes if any
  let cleaned = key.trim().replace(/^["']|["']$/g, "");

  // If it already has literal \n, keep them (they'll be stored as-is,
  // and the app code uses .replace(/\\n/g, "\n") to convert at runtime)
  if (cleaned.includes("\\n")) {
    return cleaned;
  }

  // Replace actual newlines with \n escape sequences
  cleaned = cleaned.replace(/\n/g, "\\n");

  return cleaned;
}

async function readExistingEnv() {
  if (!fs.existsSync(ENV_FILE)) {
    return {};
  }
  const content = fs.readFileSync(ENV_FILE, "utf-8");
  const vars = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const eqIndex = trimmed.indexOf("=");
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    // Remove surrounding quotes
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

function isFirebaseKey(value) {
  return (
    value &&
    value !== '""' &&
    value !== "''" &&
    value !== "" &&
    !value.includes("your-") &&
    !value.includes("YOUR_")
  );
}

async function promptFirebaseValue(currentEnv, key, label, secret = false) {
  const current = currentEnv[key] || "";
  const alreadySet = isFirebaseKey(current);

  if (alreadySet) {
    const display =
      secret && current.length > 20
        ? current.slice(0, 20) + "..."
        : current;
    const answer = await question(
      `${label} ${green(`(current: ${display})`)}\n` +
        `  ${yellow("Press Enter to keep or type new value")}: `
    );
    return answer.trim() || current;
  }

  if (current && current !== '""') {
    console.log(yellow(`  Current value (will be kept): ${current}`));
  }

  const value = await question(`  ${bold(label)}: `);
  return value.trim();
}

async function main() {
  console.clear();
  console.log(cyan("=========================================="));
  console.log(cyan("  Market Al Zaeem — Firebase Key Generator"));
  console.log(cyan("=========================================="));
  console.log("");
  console.log(
    "This helper walks you through adding Firebase credentials to .env"
  );
  console.log("");
  console.log(yellow("Before you start:"));
  console.log("  1. Go to https://console.firebase.google.com/");
  console.log("  2. Select your project → Project Settings → Service Accounts");
  console.log('  3. Click "Generate New Private Key"');
  console.log("  4. Download the JSON file — keep it safe!");
  console.log("  5. Have the JSON file ready to copy values from");
  console.log("");

  const proceed = await question(
    yellow("Ready to proceed?") + " You'll need the downloaded JSON file (y/N): "
  );
  if (!proceed.toLowerCase().startsWith("y")) {
    console.log(red("Aborted."));
    rl.close();
    process.exit(0);
  }

  // Read current .env
  let currentEnv = {};
  try {
    currentEnv = await readExistingEnv();
  } catch {
    // .env may not exist yet
  }

  console.log(cyan("\n--- Firebase Credentials ---\n"));

  // 1. Project ID
  const projectId = await promptFirebaseValue(
    currentEnv,
    "FIREBASE_PROJECT_ID",
    "FIREBASE_PROJECT_ID"
  );

  // 2. Client Email
  const clientEmail = await promptFirebaseValue(
    currentEnv,
    "FIREBASE_CLIENT_EMAIL",
    "FIREBASE_CLIENT_EMAIL"
  );

  // 3. Private Key
  const currentKey = currentEnv["FIREBASE_PRIVATE_KEY"] || "";
  const keyAlreadySet = isFirebaseKey(currentKey);

  let privateKey;
  if (keyAlreadySet) {
    console.log(
      `FIREBASE_PRIVATE_KEY ${green("(current: " + currentKey.slice(0, 30) + "…)")}`
    );
    const answer = await question(
      `  ${yellow("Press Enter to keep or type new key")}: `
    );
    privateKey = answer.trim() || currentKey;
  } else {
    console.log(yellow("  FIREBASE_PRIVATE_KEY: Paste the full private key"));
    console.log(
      yellow(
        "  (including BEGIN/END lines — we'll handle the \\n escaping for you)"
      )
    );
    console.log(yellow("  End with Ctrl+Z (Windows) or Ctrl+D (Mac/Linux) on a new line"));
    console.log(yellow("  Or paste a single line with \\n escapes already in place"));
    console.log("");

    const lines = [];
    console.log("  Paste your key now, then press Enter twice:");
    rl.setPrompt("");
    let blankCount = 0;
    for await (const line of rl) {
      if (line.trim() === "") {
        blankCount++;
        if (blankCount >= 1) break;
      } else {
        blankCount = 0;
        lines.push(line);
      }
    }

    if (lines.length > 0) {
      privateKey = normalizePrivateKey(lines.join("\n"));
    } else {
      // Try single-line input
      privateKey = await question("  Private key (one line with \\n): ");
      privateKey = privateKey.trim();
    }
  }

  console.log("");

  // Validate
  console.log(cyan("--- Validating ---\n"));
  let hasError = false;

  if (!projectId) {
    console.log(red("✗ FIREBASE_PROJECT_ID is required"));
    hasError = true;
  } else {
    console.log(green("✓ FIREBASE_PROJECT_ID"));
  }

  if (!clientEmail) {
    console.log(red("✗ FIREBASE_CLIENT_EMAIL is required"));
    hasError = true;
  } else if (!clientEmail.includes("@")) {
    console.log(red("✗ FIREBASE_CLIENT_EMAIL doesn't look like an email"));
    hasError = true;
  } else {
    console.log(green("✓ FIREBASE_CLIENT_EMAIL"));
  }

  if (!privateKey) {
    console.log(red("✗ FIREBASE_PRIVATE_KEY is required"));
    hasError = true;
  } else {
    const validationError = validatePrivateKey(
      privateKey.replace(/\\n/g, "\n")
    );
    if (validationError) {
      console.log(red(`✗ FIREBASE_PRIVATE_KEY: ${validationError}`));
      hasError = true;
    } else {
      console.log(green("✓ FIREBASE_PRIVATE_KEY (valid format)"));
    }
  }

  if (hasError) {
    console.log(red("\n✗ Validation failed. Please re-run the script."));
    rl.close();
    process.exit(1);
  }

  console.log(green("\n✓ All validations passed!"));

  // 4. Optional: FCM VAPID Key
  console.log(cyan("\n--- Optional: Web Push (VAPID) ---"));
  console.log("Needed only for web push notifications in browsers.");
  console.log("Get it from: Project Settings → Cloud Messaging → Web Push certificate");
  const vapidKey = await promptFirebaseValue(
    currentEnv,
    "NEXT_PUBLIC_FCM_VAPID_KEY",
    "NEXT_PUBLIC_FCM_VAPID_KEY",
    true
  );

  // 5. Optional: Storage Bucket
  console.log(cyan("\n--- Optional: Storage ---"));
  const storageBucket = await promptFirebaseValue(
    currentEnv,
    "FIREBASE_STORAGE_BUCKET",
    "FIREBASE_STORAGE_BUCKET"
  );

  // Write to .env
  console.log(cyan("\n--- Writing to .env ---\n"));

  let envContent = "";
  if (fs.existsSync(ENV_FILE)) {
    envContent = fs.readFileSync(ENV_FILE, "utf-8");
  } else {
    // Create from .env.example if available
    if (fs.existsSync(ENV_EXAMPLE)) {
      envContent = fs.readFileSync(ENV_EXAMPLE, "utf-8");
      console.log(yellow("(Created from .env.example template)"));
    }
  }

  // Helper to upsert a variable in env content
  function upsertEnv(content, key, value) {
    const encoded = value.includes(" ") || value.includes("\n") || value.includes("\\n")
      ? `"${value}"`
      : value;
    const regex = new RegExp(`^${key}=.*$`, "m");
    if (regex.test(content)) {
      return content.replace(regex, `${key}=${encoded}`);
    }
    // Add at the end of Firebase section or end of file
    const fbSectionMatch = content.match(/# FIREBASE CLOUD MESSAGING[\s\S]*?(?=\n#|\n$|$)/);
    if (fbSectionMatch) {
      const insertPos = fbSectionMatch.index + fbSectionMatch[0].length;
      return content.slice(0, insertPos) + `\n${key}=${encoded}` + content.slice(insertPos);
    }
    return content + `\n${key}=${encoded}`;
  }

  envContent = upsertEnv(envContent, "FIREBASE_PROJECT_ID", projectId);
  envContent = upsertEnv(envContent, "FIREBASE_CLIENT_EMAIL", clientEmail);
  envContent = upsertEnv(envContent, "FIREBASE_PRIVATE_KEY", privateKey);
  if (vapidKey) {
    envContent = upsertEnv(envContent, "NEXT_PUBLIC_FCM_VAPID_KEY", vapidKey);
  }
  if (storageBucket) {
    envContent = upsertEnv(envContent, "FIREBASE_STORAGE_BUCKET", storageBucket);
  }

  fs.writeFileSync(ENV_FILE, envContent, "utf-8");
  console.log(green(`✓ Written to ${ENV_FILE}`));

  console.log(cyan("\n--- Next Steps ---"));
  console.log("  1. Restart your dev server");
  console.log("  2. Check app logs for: Firebase Admin SDK initialized");
  console.log("  3. Run:  curl http://localhost:3000/api/admin/notifications");
  console.log("  4. Run the test script: bash scripts/test-notification.sh");
  console.log("");

  rl.close();
}

main().catch((err) => {
  console.error(red("Error:"), err);
  rl.close();
  process.exit(1);
});
