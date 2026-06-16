import http from "http";
import jwt from "jsonwebtoken";

const JWT_SECRET = "change-me-to-a-random-secret-at-least-32-characters-long";

const token = jwt.sign(
  { userId: 1, role: "SUPER_ADMIN", branchId: null },
  JWT_SECRET,
  { expiresIn: "1h" }
);

console.log(`Testing SSE at http://localhost:3000/api/realtime/stream?token=...${token.slice(-10)}`);
console.log("Connecting...");

const req = http.get(
  `http://localhost:3000/api/realtime/stream?token=${token}`,
  (res) => {
    console.log(`Status: ${res.statusCode} ${res.statusMessage}`);
    console.log(`Headers: ${JSON.stringify(res.headers)}`);

    let data = "";
    res.on("data", (chunk) => {
      data += chunk.toString();
      console.log(`SSE data: ${chunk.toString().trim()}`);
    });

    res.on("end", () => {
      console.log("SSE stream ended");
    });

    // Keep alive for 5 seconds then close
    setTimeout(() => {
      console.log("\nSSE test complete (5s elapsed)");
      req.destroy();
      process.exit(0);
    }, 5000);
  }
);

req.on("error", (err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
