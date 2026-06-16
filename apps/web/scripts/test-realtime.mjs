import { WebSocket } from "ws";
import jwt from "jsonwebtoken";

const WS_URL = "ws://localhost:3001";
const JWT_SECRET = "change-me-to-a-random-secret-at-least-32-characters-long";

function createToken(overrides = {}) {
  return jwt.sign(
    {
      userId: overrides.userId ?? 1,
      role: overrides.role ?? "SUPER_ADMIN",
      branchId: overrides.branchId ?? null,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    JWT_SECRET
  );
}

function testConnection(label, urlOrToken, steps, waitAfterMs = 1000) {
  return new Promise((resolve) => {
    const ws = typeof urlOrToken === "string" && urlOrToken.startsWith("ws")
      ? new WebSocket(urlOrToken)
      : new WebSocket(WS_URL);
    const received = [];
    let stepIndex = 0;
    const timeout = setTimeout(() => {
      ws.close();
      resolve({ label, passed: false, error: "Timeout", received, events: received.map(r => r.event) });
    }, 15000);

    function handleMessage(msg) {
      received.push(msg);
      console.log(`  [${label}] ← ${msg.event}${msg.data?.channel ? `(${msg.data.channel})` : ""}${msg.data?.message ? ` "${msg.data.message}"` : ""}`);

      while (stepIndex < steps.length) {
        const step = steps[stepIndex];
        const allMatch = step.expect.every(e => received.some(r => r.event === e));
        if (!allMatch) break;
        console.log(`  [${label}] ✓ ${step.name}`);
        stepIndex++;
        if (step.action) {
          const actionMsg = typeof step.action === "string" ? step.action : JSON.stringify(step.action);
          console.log(`  [${label}] → ${actionMsg}`);
          ws.send(typeof step.action === "string" ? step.action : JSON.stringify(step.action));
        }
      }

      if (stepIndex >= steps.length) {
        clearTimeout(timeout);
        setTimeout(() => {
          ws.close();
          resolve({ label, passed: true, received, events: received.map(r => r.event) });
        }, waitAfterMs);
      }
    }

    ws.on("open", () => {
      console.log(`  [${label}] ✓ Connected`);
      // Step 0 may need an initial action (e.g., send auth message)
      if (steps.length > 0 && steps[0].expect.length === 0) {
        const step = steps[0];
        console.log(`  [${label}] ✓ ${step.name}`);
        stepIndex++;
        if (step.action) {
          console.log(`  [${label}] → ${JSON.stringify(step.action)}`);
          ws.send(JSON.stringify(step.action));
        }
      }
    });

    ws.on("message", (raw) => {
      try { handleMessage(JSON.parse(raw.toString())); }
      catch { console.log(`  [${label}] ← (non-JSON: ${raw})`); }
    });

    ws.on("error", (err) => {
      clearTimeout(timeout);
      resolve({ label, passed: false, error: err.message, received, events: received.map(r => r.event) });
    });

    ws.on("close", (code) => {
      if (stepIndex < steps.length && steps.length > 0) {
        clearTimeout(timeout);
        resolve({ label, passed: false, error: `Closed early (code ${code})`, received, events: received.map(r => r.event) });
      }
    });
  });
}

async function main() {
  console.log("╔══════════════════════════════════════════════╗");
  console.log("║   MARKET AL-ZAEEM  REAL-TIME  WS  TEST      ║");
  console.log("╚══════════════════════════════════════════════╝");
  console.log(`WS Server: ${WS_URL}\n`);

  const results = [];

  // Test 1: Token in URL (auto-auth) + subscribe + ping
  console.log("── Test 1: URL token → auth → subscribe → ping ──");
  results.push(await testConnection(
    "Test 1",
    WS_URL + "?token=" + createToken({ userId: 5, role: "SUPER_ADMIN" }),
    [
      { name: "auth_success received", expect: ["auth_success"],
        action: { type: "subscribe", channel: "admin" } },
      { name: "subscribed to admin", expect: ["subscribed"],
        action: { type: "ping" } },
      { name: "pong received", expect: ["pong"] },
    ]
  ));

  // Test 2: Auth via message (no URL token)
  console.log("\n── Test 2: Message auth → subscribe → ping ──");
  results.push(await testConnection(
    "Test 2",
    WS_URL,
    [
      { name: "auth_required received", expect: ["auth_required"],
        action: { type: "auth", token: createToken({ userId: 10, role: "ADMIN" }) } },
      { name: "auth_success received", expect: ["auth_success"],
        action: { type: "subscribe", channel: "admin" } },
      { name: "subscribed", expect: ["subscribed"],
        action: { type: "ping" } },
      { name: "pong received", expect: ["pong"] },
    ]
  ));

  // Test 3: Customer role
  console.log("\n── Test 3: Customer URL token → subscribe → ping ──");
  results.push(await testConnection(
    "Test 3",
    WS_URL + "?token=" + createToken({ userId: 20, role: "CUSTOMER" }),
    [
      { name: "auth_success", expect: ["auth_success"],
        action: { type: "subscribe", channel: "user" } },
      { name: "subscribed", expect: ["subscribed"],
        action: { type: "ping" } },
      { name: "pong", expect: ["pong"] },
    ]
  ));

  // Test 4: Invalid token rejection
  console.log("\n── Test 4: Invalid token rejection ──");
  results.push(await testConnection(
    "Test 4",
    WS_URL + "?token=bad-token",
    [
      { name: "auth_error received", expect: ["auth_error"] },
    ]
  ));

  // Test 5: Subscribe to all + unsubscribe
  console.log("\n── Test 5: Subscribe all → unsubscribe ──");
  results.push(await testConnection(
    "Test 5",
    WS_URL + "?token=" + createToken({ userId: 30, role: "MANAGER" }),
    [
      { name: "auth_success", expect: ["auth_success"],
        action: { type: "subscribe", channel: "all" } },
      { name: "subscribed to all", expect: ["subscribed"],
        action: { type: "unsubscribe", channel: "all" } },
      { name: "unsubscribed", expect: ["unsubscribed"],
        action: { type: "subscribe", channel: "branch" } },
      { name: "subscribed to branch", expect: ["subscribed"] },
    ]
  ));

  console.log("\n" + "═".repeat(55));
  console.log("  RESULTS");
  console.log("═".repeat(55));
  let allPassed = true;
  for (const r of results) {
    const pass = r.passed && !r.error;
    if (!pass) allPassed = false;
    console.log(`  ${pass ? "✓" : "✗"} ${r.label}`);
    if (r.error) console.log(`    Error: ${r.error}`);
    console.log(`    Events: [${r.events?.join(", ") || "none"}]`);
  }
  console.log("═".repeat(55));
  console.log(allPassed ? "  ✓ ALL TESTS PASSED" : "  ✗ SOME TESTS FAILED");
  console.log("═".repeat(55));
  process.exit(allPassed ? 0 : 1);
}

main().catch(err => { console.error(err); process.exit(1); });
