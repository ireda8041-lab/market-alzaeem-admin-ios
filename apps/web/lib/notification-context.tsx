'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { authFetch } from '@/lib/auth-client';

interface NotificationItem {
  id: number;
  title: string;
  body: string;
  type: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

let _realtimeEventSource: EventSource | null = null;
let _wsConnection: WebSocket | null = null;

function connectRealtime(onEvent: (event: string, data: Record<string, unknown>) => void) {
  const token = document.cookie
    .split('; ')
    .find((r) => r.startsWith('auth_token='))
    ?.split('=')[1];

  if (!token) return () => {};

  function tryWs(wsUrl: string): WebSocket | null {
    try {
      const ws = new WebSocket(wsUrl);
      _wsConnection = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'subscribe', channel: 'admin' }));
        ws.send(JSON.stringify({ type: 'subscribe', channel: 'all' }));
      };

      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data.event && data.data) {
            onEvent(data.event, data.data);
          }
        } catch { /* ignore */ }
      };

      ws.onclose = () => {
        _wsConnection = null;
        setTimeout(() => connectRealtime(onEvent), 5000);
      };

      ws.onerror = () => {
        ws.close();
      };

      return ws;
    } catch {
      return null;
    }
  }

  const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

  // In dev, connect directly to WS server port since Nginx proxy isn't available
  if (isDev) {
    const ws = tryWs(`${protocol}//localhost:3001?token=${token}`);
    if (ws) return () => { ws.close(); _wsConnection = null; };
  }

  // Try through the same host's /ws path (via Nginx proxy in production)
  const ws = tryWs(`${protocol}//${window.location.host}/ws?token=${token}`);
  if (ws) return () => { ws.close(); _wsConnection = null; };

  // WebSocket failed, fall back to SSE
  try {
    const sseUrl = `/api/realtime/stream?token=${token}`;
    const es = new EventSource(sseUrl);
    _realtimeEventSource = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event && data.data) {
          onEvent(data.event, data.data);
        }
      } catch { /* ignore */ }
    };

    es.onerror = () => {
      es.close();
      _realtimeEventSource = null;
    };

    return () => {
      es.close();
      _realtimeEventSource = null;
    };
  } catch {
    return () => {};
  }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await authFetch('/api/notifications/my?limit=10');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data.notifications || []);
        setUnreadCount(data.data.unreadCount || 0);
      }
    } catch {
      setError('فشل تحميل الإشعارات');
    } finally {
      setLoading(false);
    }
  }, []);

  const playNotificationSound = useCallback(() => {
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/sounds/notification.wav');
      }
      audioRef.current.play().catch(() => {});
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    refresh();

    const cleanup = connectRealtime((event, data) => {
      if (event === 'order.new' || event === 'notification.new' || event === 'order.status_changed') {
        refresh();
        if (event === 'order.new') {
          playNotificationSound();
        }
      }
    });

    const interval = setInterval(refresh, 60000);

    return () => {
      clearInterval(interval);
      cleanup();
    };
  }, [refresh, playNotificationSound]);

  const markAsRead = useCallback(async (id: number) => {
    try {
      await authFetch('/api/notifications/my', {
        method: 'PATCH',
        body: JSON.stringify({ id }),
      });
      setNotifications(prev => prev.filter(n => n.id !== id));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // silent
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await authFetch('/api/notifications/my', {
        method: 'PATCH',
        body: JSON.stringify({ markAllRead: true }),
      });
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      // silent
    }
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, loading, error, markAsRead, markAllAsRead, refresh }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
