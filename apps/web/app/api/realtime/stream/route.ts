import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import { eventBus } from "@/lib/realtime/event-bus";

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || "";

interface SseClient {
  userId: number;
  role: string;
  branchId: number | null;
  controller: ReadableStreamDefaultController;
  encoder: TextEncoder;
}

const sseClients = new Map<string, SseClient>();

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    return new Response(JSON.stringify({ error: "Missing token" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let payload: { userId: number; role: string; branchId: number | null };
  try {
    payload = jwt.verify(token, JWT_SECRET) as typeof payload;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid token" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const clientId = `${payload.userId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      sseClients.set(clientId, {
        userId: payload.userId,
        role: payload.role,
        branchId: payload.branchId,
        controller,
        encoder,
      });

      controller.enqueue(encoder.encode(`event: connected\ndata: {"userId":${payload.userId},"role":"${payload.role}"}\n\n`));

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(":keepalive\n\n"));
        } catch {
          clearInterval(keepAlive);
        }
      }, 15000);

      const unsubscribe = eventBus.onAny((event) => {
        try {
          if (event.userId && event.userId !== payload.userId) return;
          if (event.channel === "branch" && event.data.branchId && (event.data.branchId as number) !== payload.branchId) {
            if (!["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(payload.role)) return;
          }
          const sseData = JSON.stringify({ event: event.event, data: event.data, timestamp: new Date().toISOString() });
          controller.enqueue(encoder.encode(`data: ${sseData}\n\n`));
        } catch {}
      });

      request.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        unsubscribe();
        sseClients.delete(clientId);
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
