export const NOTIFICATION_TYPES = {
  ORDER_CREATED: { icon: 'shopping_cart', color: 'var(--primary)', label: 'طلب جديد' },
  ORDER_STATUS_CHANGED: { icon: 'local_shipping', color: 'var(--tertiary)', label: 'تحديث الطلب' },
  LOW_STOCK: { icon: 'inventory_2', color: '#ef4444', label: 'عجز بضاعة' },
  FINANCIAL_SETTLEMENT: { icon: 'account_balance_wallet', color: '#10b981', label: 'تسوية عهدة' },
  SUPPLIER_BILL: { icon: 'receipt_long', color: '#f59e0b', label: 'فاتورة مورد' },
  SYSTEM: { icon: 'settings', color: '#6b7280', label: 'النظام' },
  PROMOTION: { icon: 'campaign', color: '#ec4899', label: 'عرض ترويجي' },
  WALLET_CREDIT: { icon: 'account_balance', color: '#10b981', label: 'رصيد المحفظة' },
  REFERRAL_REWARD: { icon: 'redeem', color: '#8b5cf6', label: 'مكافأة دعوة' },
} as const;

export type NotificationTypeKey = keyof typeof NOTIFICATION_TYPES;

export function getNotificationTypeInfo(type: string) {
  return NOTIFICATION_TYPES[type as NotificationTypeKey] || NOTIFICATION_TYPES.SYSTEM;
}
