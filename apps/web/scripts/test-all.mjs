/**
 * Comprehensive integration test for Market Al-Zaeem real-time system.
 * Starts servers, runs WS protocol tests, tests SSE, tests cross-process emit.
 */
import { spawn } from "child_process";
import http from "http";
import { WebSocket } from "ws";
import jwt from "jsonwebtoken";

const WEB_DIR = process.cwd();
const JWT_SECRET = "change-me-to-a-random-secret-at-least-32-characters-long";

// ── Helpers ──────────────────────────────────────────
function createToken(overrides = {}) {
  return jwt.sign(
    { userId: overrides.userId ?? 1, role: overrides.role ?? "SUPER_ADMIN", branchId: overrides.branchId ?? null },
    JWT_SECRET,
    { expiresIn: "1h" }
  );
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function waitForPort(port, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(`http://localhost:${port}`, (res) => { res.resume(); resolve(); });
        req.on("error", reject);
        req.setTimeout(2000, () => { req.destroy(); reject(new Error("timeout")); });
      });
      return true;
    } catch { await wait(500); }
  }
  return false;
}

// ── Test Suite ───────────────────────────────────────
const PASSED = [];
const FAILED = [];

function test(name, fn) {
  return { name, fn };
}

async function runTest(t) {
  try {
    await t.fn();
    PASSED.push(t.name);
    console.log(`  ✓ ${t.name}`);
  } catch (err) {
    FAILED.push(t.name);
    console.log(`  ✗ ${t.name}: ${err.message}`);
  }
}

// ── Server Management ────────────────────────────────
let wsProcess, nextProcess;

async function startServers() {
  const isWin = process.platform === "win32";

  console.log("Starting WS server...");
  wsProcess = spawn(isWin ? "cmd" : "npx", isWin ? ["/c", "npx", "tsx", "server/ws-server.ts"] : ["tsx", "server/ws-server.ts"], {
    cwd: WEB_DIR,
    env: { ...process.env, JWT_ACCESS_SECRET: JWT_SECRET, WS_PORT: "3001", NODE_ENV: "development" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  wsProcess.stdout.on("data", d => process.stdout.write(`  [WS] ${d}`));
  wsProcess.stderr.on("data", d => process.stderr.write(`  [WS-ERR] ${d}`));

  console.log("Starting Next.js dev server...");
  nextProcess = spawn(isWin ? "cmd" : "npx", isWin ? ["/c", "npx", "next", "dev", "-p", "3000"] : ["next", "dev", "-p", "3000"], {
    cwd: WEB_DIR,
    env: { ...process.env, JWT_ACCESS_SECRET: JWT_SECRET },
    stdio: ["ignore", "pipe", "pipe"],
  });
  nextProcess.stdout.on("data", d => process.stdout.write(`  [Next] ${d}`));
  nextProcess.stderr.on("data", d => process.stderr.write(`  [Next-ERR] ${d}`));

  console.log("Waiting for servers...");
  const wsUp = await waitForPort(3001, 20000);
  const nextUp = await waitForPort(3000, 30000);
  if (!wsUp) throw new Error("WS server failed to start");
  if (!nextUp) throw new Error("Next.js server failed to start");
  console.log("Both servers ready.\n");
}

function stopServers() {
  if (wsProcess) { wsProcess.kill(); wsProcess = null; }
  if (nextProcess) { nextProcess.kill(); nextProcess = null; }
}

// ── WS Protocol Tests ────────────────────────────────
function wsTest(label, urlOrCb, steps) {
  return test(`WS: ${label}`, () => new Promise((resolve, reject) => {
    const url = typeof urlOrCb === "function" ? urlOrCb() : urlOrCb;
    const ws = new WebSocket(url);
    const received = [];
    let stepIndex = 0;
    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error(`Timeout after ${received.map(r => r.event).join(", ")}`));
    }, 15000);

    ws.on("open", () => {
      if (steps.length > 0 && steps[0].expect.length === 0 && steps[0].action) {
        stepIndex = 1;
        steps[0].action(ws);
      }
    });

    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      received.push(msg);

      while (stepIndex < steps.length) {
        const step = steps[stepIndex];
        const allMatch = step.expect.every(e => received.some(r => r.event === e));
        if (!allMatch) break;
        stepIndex++;
        if (step.action) setTimeout(() => step.action(ws), 50);
      }

      if (stepIndex >= steps.length) {
        clearTimeout(timeout);
        ws.close();
        resolve();
      }
    });

    ws.on("error", (err) => { clearTimeout(timeout); reject(err); });
    ws.on("close", (code) => {
      if (stepIndex < steps.length) {
        clearTimeout(timeout);
        reject(new Error(`Closed early (${code}) after ${received.map(r => r.event).join(", ")}`));
      }
    });
  }));
}

// ── SSE Test ─────────────────────────────────────────
function sseTest() {
  return test("SSE: stream connection", () => new Promise((resolve, reject) => {
    const token = createToken({ userId: 1, role: "SUPER_ADMIN" });
    const req = http.get(`http://localhost:3000/api/realtime/stream?token=${token}`, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`SSE returned status ${res.statusCode}`));
        return;
      }
      let data = "";
      const t = setTimeout(() => {
        res.destroy();
        if (data.includes("event: connected")) {
          resolve();
        } else {
          reject(new Error(`SSE: no connected event. Got: ${data.substring(0, 100)}`));
        }
      }, 5000);

      res.on("data", (chunk) => { data += chunk.toString(); });
      res.on("error", (err) => { clearTimeout(t); reject(err); });
    });
    req.on("error", reject);
  }));
}

// ── Cross-Process Emit Test ──────────────────────────
function crossProcessEmitTest() {
  return test("Cross-process: emit from HTTP → receive via WS", () => new Promise((resolve, reject) => {
    // Connect WS client and subscribe
    const token = createToken({ userId: 5, role: "SUPER_ADMIN" });
    const ws = new WebSocket(`ws://localhost:3001?token=${token}`);
    let subscribed = false;
    let receivedEvent = false;
    const timeout = setTimeout(() => {
      ws.close();
      if (!subscribed) reject(new Error("Never subscribed"));
      else if (!receivedEvent) reject(new Error("Never received broadcast event"));
      else reject(new Error("Timeout"));
    }, 10000);

    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.event === "auth_success") {
        ws.send(JSON.stringify({ type: "subscribe", channel: "admin" }));
      }
      if (msg.event === "subscribed") {
        subscribed = true;
        // Now emit via HTTP to WS server
        const postData = JSON.stringify({
          event: "test.cross_process",
          data: { message: "Hello from Next.js process!" },
          channel: "admin",
        });
        const req = http.request({
          hostname: "localhost", port: 3001, path: "/emit", method: "POST",
          headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(postData) },
        }, (res) => {
          let body = "";
          res.on("data", c => body += c);
          res.on("end", () => {
            if (res.statusCode !== 200) reject(new Error(`Emit API returned ${res.statusCode}: ${body}`));
          });
        });
        req.on("error", reject);
        req.write(postData);
        req.end();
      }
      if (msg.event === "test.cross_process") {
        receivedEvent = true;
        clearTimeout(timeout);
        ws.close();
        resolve();
      }
    });
    ws.on("error", reject);
  }));
}

// ── Main ─────────────────────────────────────────────
async function main() {
  console.log("╔══════════════════════════════════════════════╗");
  console.log("║   MARKET AL-ZAEEM  INTEGRATION  TEST  SUITE  ║");
  console.log("╚══════════════════════════════════════════════╝\n");

  try {
    await startServers();
  } catch (err) {
    console.error(`Failed to start servers: ${err.message}`);
    stopServers();
    process.exit(1);
  }

  const tests = [
    wsTest("URL auto-auth → subscribe → ping", WS_URL + "?token=" + createToken({ role: "SUPER_ADMIN" }), [
      { expect: ["auth_success"], action: (ws) => ws.send(JSON.stringify({ type: "subscribe", channel: "admin" })) },
      { expect: ["subscribed"], action: (ws) => ws.send(JSON.stringify({ type: "ping" })) },
      { expect: ["pong"] },
    ]),
    wsTest("Message auth → subscribe → ping", WS_URL, [
      { expect: ["auth_required"], action: (ws) => ws.send(JSON.stringify({ type: "auth", token: createToken({ role: "ADMIN" }) })) },
      { expect: ["auth_success"], action: (ws) => ws.send(JSON.stringify({ type: "subscribe", channel: "admin" })) },
      { expect: ["subscribed"], action: (ws) => ws.send(JSON.stringify({ type: "ping" })) },
      { expect: ["pong"] },
    ]),
    wsTest("Customer auth → subscribe → ping", WS_URL + "?token=" + createToken({ role: "CUSTOMER" }), [
      { expect: ["auth_success"], action: (ws) => ws.send(JSON.stringify({ type: "subscribe", channel: "user" })) },
      { expect: ["subscribed"], action: (ws) => ws.send(JSON.stringify({ type: "ping" })) },
      { expect: ["pong"] },
    ]),
    wsTest("Invalid token rejection", WS_URL + "?token=bad-token", [
      { expect: ["auth_error"] },
    ]),
    wsTest("Subscribe → unsubscribe → subscribe", WS_URL + "?token=" + createToken({ role: "MANAGER" }), [
      { expect: ["auth_success"], action: (ws) => ws.send(JSON.stringify({ type: "subscribe", channel: "all" })) },
      { expect: ["subscribed"], action: (ws) => ws.send(JSON.stringify({ type: "unsubscribe", channel: "all" })) },
      { expect: ["unsubscribed"], action: (ws) => ws.send(JSON.stringify({ type: "subscribe", channel: "branch" })) },
      { expect: ["subscribed"] },
    ]),
    sseTest(),
    crossProcessEmitTest(),
  ];

  for (const t of tests) {
    await runTest(t);
  }

  stopServers();

  console.log("\n" + "═".repeat(55));
  console.log(`  RESULTS: ${PASSED.length} passed, ${FAILED.length} failed`);
  console.log("═".repeat(55));
  if (FAILED.length === 0) {
    console.log("  ✓ ALL TESTS PASSED");
    process.exit(0);
  } else {
    console.log(`  ✗ FAILED: ${FAILED.join(", ")}`);
    process.exit(1);
  }
}

const WS_URL = "ws://localhost:3001";
main().catch(err => { console.error(err); stopServers(); process.exit(1); });
