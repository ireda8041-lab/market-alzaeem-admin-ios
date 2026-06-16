type EventHandler = (event: RealtimeEvent) => void;

export interface RealtimeEvent {
  event: string;
  data: Record<string, unknown>;
  channel?: string;
  userId?: number;
}

class EventBus {
  private handlers = new Map<string, Set<EventHandler>>();
  private globalHandlers = new Set<EventHandler>();

  on(event: string, handler: EventHandler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);
    return () => this.handlers.get(event)?.delete(handler);
  }

  onAny(handler: EventHandler) {
    this.globalHandlers.add(handler);
    return () => this.globalHandlers.delete(handler);
  }

  emit(event: RealtimeEvent) {
    const handlers = this.handlers.get(event.event);
    if (handlers) {
      handlers.forEach((h) => h(event));
    }
    this.globalHandlers.forEach((h) => h(event));
  }

  removeAll() {
    this.handlers.clear();
    this.globalHandlers.clear();
  }
}

export const eventBus = new EventBus();

export const REALTIME_EVENTS = {
  ORDER_NEW: "order.new",
  ORDER_STATUS_CHANGED: "order.status_changed",
  ORDER_ASSIGNED: "order.assigned",
  INVENTORY_LOW: "inventory.low_stock",
  INVENTORY_UPDATE: "inventory.updated",
  NOTIFICATION_NEW: "notification.new",
  WALLET_UPDATED: "wallet.updated",
  ANALYTICS_UPDATE: "analytics.update",
  DELIVERY_AGENT_UPDATE: "delivery.agent_update",
  BANNER_UPDATE: "banner.updated",
  FINANCIAL_SETTLEMENT: "financial.settlement",
  SUPPLIER_BILL: "supplier.bill",
};
