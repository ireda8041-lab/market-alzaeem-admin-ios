"use client";

import { useEffect, useRef, useCallback } from "react";
import { getAccessToken } from "@/lib/auth-client";

type EventHandler = (data: Record<string, unknown>) => void;

const MAX_RETRIES = 10;
const BASE_DELAY = 1000;
const MAX_DELAY = 30000;

function getBackoffDelay(attempt: number): number {
  const delay = Math.min(BASE_DELAY * Math.pow(2, attempt), MAX_DELAY);
  return delay + Math.random() * 1000;
}

export function useRealtime(event: string, handler: EventHandler) {
  const handlerRef = useRef<EventHandler>(handler);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<number | undefined>(undefined);
  const mountedRef = useRef(true);
  const retryCountRef = useRef(0);

  handlerRef.current = handler;

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    const token = getAccessToken();
    if (!token) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";
    const ws = new WebSocket(`${wsUrl}?token=${token}`);
    wsRef.current = ws;

    ws.onopen = () => {
      retryCountRef.current = 0;
      ws.send(JSON.stringify({ type: "subscribe", channel: "user" }));
    };

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        if (data.event === event) {
          handlerRef.current(data.data || {});
        }
      } catch {}
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      if (retryCountRef.current < MAX_RETRIES) {
        const delay = getBackoffDelay(retryCountRef.current);
        retryCountRef.current++;
        reconnectRef.current = window.setTimeout(connect, delay);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [event]);

  useEffect(() => {
    mountedRef.current = true;
    retryCountRef.current = 0;
    connect();

    return () => {
      mountedRef.current = false;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);
}
