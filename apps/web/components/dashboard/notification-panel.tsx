'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useNotifications } from '@/lib/notification-context';
import { getNotificationTypeInfo } from '@/lib/notification-types';
import { Skeleton } from '@/components/ui/shared';

const MaterialIcon = ({ icon, className = '', style }: { icon: string; className?: string; style?: React.CSSProperties }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: '1.25rem', lineHeight: 1, ...style }}>{icon}</span>
);

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return 'منذ لحظات';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `منذ ${minutes} دقائق`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعات`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `منذ ${days} أيام`;
  return new Date(dateStr).toLocaleDateString('ar-EG');
}

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function NotificationPanel({ open, onClose }: NotificationPanelProps) {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const filtered = tab === 'unread'
    ? notifications
    : notifications;

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <div className="fixed top-0 left-0 h-full w-full max-w-sm bg-surface-container-lowest border-l border-outline-variant z-50 shadow-xl animate-slide-in-left overflow-hidden flex flex-col" style={{ animation: 'slide-in-left 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        <div className="flex items-center justify-between p-5 border-b border-outline-variant">
          <div className="flex items-center gap-3">
            <MaterialIcon icon="notifications" className="text-primary" />
            <h2 className="font-bold text-lg text-on-surface">الإشعارات</h2>
            {unreadCount > 0 && (
              <span className="badge badge-danger text-[10px]">{unreadCount}</span>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-container transition-colors text-on-surface-variant">
            <MaterialIcon icon="close" />
          </button>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-b border-outline-variant/50">
          <div className="flex gap-1 bg-surface-container rounded-lg p-1">
            <button onClick={() => setTab('all')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${tab === 'all' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>الكل</button>
            <button onClick={() => setTab('unread')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${tab === 'unread' ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>غير مقروء</button>
          </div>
          {notifications.length > 0 && (
            <button onClick={markAllAsRead} className="text-xs text-primary hover:underline font-medium">تحديد الكل كمقروء</button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {loading && filtered.length === 0 ? (
            <div className="p-5 space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><MaterialIcon icon="notifications_off" /></div>
              <div className="empty-state-text">لا توجد إشعارات</div>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/30">
              {filtered.map(n => {
                const typeInfo = getNotificationTypeInfo(n.type);
                return (
                  <button
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className="w-full text-right px-5 py-4 hover:bg-surface-container transition-colors group"
                  >
                    <div className="flex gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: `${typeInfo.color}15` }}>
                        <MaterialIcon icon={typeInfo.icon} style={{ color: typeInfo.color, fontSize: '1.125rem' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-bold text-on-surface truncate">{n.title}</span>
                          {!n.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                        </div>
                        <p className="text-xs text-on-surface-variant line-clamp-2">{n.body}</p>
                        <p className="text-[10px] text-on-surface-variant/60 mt-1">{timeAgo(n.createdAt)}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-outline-variant text-center">
          <Link href="/dashboard/notifications" onClick={onClose} className="text-sm text-primary font-bold hover:underline">
            عرض الكل
          </Link>
        </div>
      </div>
    </>
  );
}
