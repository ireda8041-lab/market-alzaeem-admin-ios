import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage } from "http";
import jwt from "jsonwebtoken";
import { eventBus, REALTIME_EVENTS, RealtimeEvent } from "../lib/realtime/event-bus";

const WS_PORT = parseInt(process.env.WS_PORT || "3001", 10);
const JWT_SECRET = process.env.JWT_ACCESS_SECRET || "";

interface ClientInfo {
  userId: number;
  role: string;
  branchId: number | null;
  subscriptions: Set<string>;
  isAlive: boolean;
}

const clients = new Map<WebSocket, ClientInfo>();

function authenticate(token: string): { userId: number; role: string; branchId: number | null } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      userId: number;
      role: string;
      branchId: number | null;
    };
    return payload;
  } catch {
    return null;
  }
}

function sendMessage(ws: WebSocket, message: object) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastToSubscribers(channel: string, event: string, data: Record<string, unknown>) {
  const message = { event, data, timestamp: new Date().toISOString() };
  clients.forEach((info, ws) => {
    if (info.isAlive && info.subscriptions.has(channel)) {
      sendMessage(ws, message);
    }
  });
}

function broadcastToRole(roles: string[], event: string, data: Record<string, unknown>) {
  const message = { event, data, timestamp: new Date().toISOString() };
  clients.forEach((info, ws) => {
    if (info.isAlive && roles.includes(info.role)) {
      sendMessage(ws, message);
    }
  });
}

function broadcastToUser(userId: number, event: string, data: Record<string, unknown>) {
  const message = { event, data, timestamp: new Date().toISOString() };
  clients.forEach((info, ws) => {
    if (info.isAlive && info.userId === userId) {
      sendMessage(ws, message);
    }
  });
}

function broadcastToAdmins(event: string, data: Record<string, unknown>) {
  broadcastToRole(
    ["SUPER_ADMIN", "ADMIN", "MANAGER", "BRANCH_MANAGER", "INVENTORY_MANAGER", "ACCOUNTANT"],
    event,
    data
  );
}

function broadcastToBranchManagers(branchId: number, event: string, data: Record<string, unknown>) {
  const message = { event, data, timestamp: new Date().toISOString() };
  clients.forEach((info, ws) => {
    if (!info.isAlive) return;
    if (["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(info.role)) {
      sendMessage(ws, message);
    } else if (info.branchId === branchId) {
      sendMessage(ws, message);
    }
  });
}

function handleAuth(ws: WebSocket, token: string): boolean {
  const user = authenticate(token);
  if (!user) {
    sendMessage(ws, { event: "auth_error", data: { message: "Invalid token" } });
    ws.close(4001, "Authentication failed");
    return false;
  }
  clients.set(ws, {
    userId: user.userId,
    role: user.role,
    branchId: user.branchId,
    subscriptions: new Set(["global"]),
    isAlive: true,
  });
  sendMessage(ws, { event: "auth_success", data: { userId: user.userId, role: user.role } });
  return true;
}

function handleHttpPost(req: http.IncomingMessage, res: http.ServerResponse) {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    try {
      const payload = JSON.parse(body);
      if (!payload.event) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: "Missing 'event' field" }));
        return;
      }
      eventBus.emit({
        event: payload.event,
        data: payload.data || {},
        channel: payload.channel,
        userId: payload.userId,
      });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true }));
    } catch (e) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: "Invalid JSON" }));
    }
  });
}

function startWSServer() {
  const server = http.createServer((req, res) => {
    if (req.method === "POST" && req.url === "/emit") {
      handleHttpPost(req, res);
    } else {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("WebSocket server running. Use POST /emit or WebSocket.");
    }
  });

  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    let authenticated = false;

    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const token = url.searchParams.get("token");

    if (token) {
      authenticated = handleAuth(ws, token);
    }

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (!authenticated && msg.type === "auth") {
          authenticated = handleAuth(ws, msg.token);
          return;
        }

        if (!authenticated) {
          sendMessage(ws, { event: "auth_required", data: { message: "Please authenticate" } });
          return;
        }

        const client = clients.get(ws);
        if (!client) return;

        switch (msg.type) {
          case "subscribe":
            if (msg.channel) {
              client.subscriptions.add(msg.channel);
              sendMessage(ws, {
                event: "subscribed",
                data: { channel: msg.channel },
              });
            }
            break;

          case "unsubscribe":
            if (msg.channel) {
              client.subscriptions.delete(msg.channel);
              sendMessage(ws, {
                event: "unsubscribed",
                data: { channel: msg.channel },
              });
            }
            break;

          case "ping":
            sendMessage(ws, { event: "pong", data: { timestamp: Date.now() } });
            break;

          default:
            sendMessage(ws, {
              event: "error",
              data: { message: `Unknown message type: ${msg.type}` },
            });
        }
      } catch {
        sendMessage(ws, { event: "error", data: { message: "Invalid JSON" } });
      }
    });

    ws.on("pong", () => {
      const client = clients.get(ws);
      if (client) client.isAlive = true;
    });

    ws.on("close", () => {
      clients.delete(ws);
    });

    ws.on("error", () => {
      clients.delete(ws);
    });

    if (!token) {
      sendMessage(ws, {
        event: "auth_required",
        data: { message: "Send auth message with token" },
      });
    }
  });

  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      const client = clients.get(ws as WebSocket);
      if (client && !client.isAlive) {
        clients.delete(ws as WebSocket);
        ws.terminate();
        return;
      }
      if (client) {
        client.isAlive = false;
      }
      ws.ping();
    });
  }, 30000);

  wss.on("close", () => {
    clearInterval(heartbeat);
  });

  server.listen(WS_PORT, () => {
    console.log(`[WS Server] Real-time WebSocket server running on port ${WS_PORT}`);
  });

  eventBus.onAny((event: RealtimeEvent) => {
    if (event.channel === "admin") {
      broadcastToAdmins(event.event, event.data);
    } else if (event.channel === "branch" && event.data.branchId) {
      broadcastToBranchManagers(event.data.branchId as number, event.event, event.data);
    } else if (event.channel === "user" && event.userId) {
      broadcastToUser(event.userId, event.event, event.data);
    } else if (event.channel === "all") {
      broadcastToSubscribers(event.channel, event.event, event.data);
    }
  });
}

startWSServer();

export { broadcastToUser, broadcastToAdmins, broadcastToSubscribers, broadcastToBranchManagers };
