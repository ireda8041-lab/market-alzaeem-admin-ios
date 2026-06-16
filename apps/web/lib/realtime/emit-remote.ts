const WS_SERVER_URL = process.env.WS_SERVER_URL || "http://localhost:3001";

export async function emitToWSServer(payload: {
  event: string;
  data: Record<string, unknown>;
  channel?: string;
  userId?: number;
}): Promise<boolean> {
  if (process.env.NODE_ENV === "test") return true;
  try {
    const res = await fetch(`${WS_SERVER_URL}/emit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.warn(`[emit-remote] WS server returned ${res.status}`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[emit-remote] Failed to reach WS server:`, err);
    return false;
  }
}
