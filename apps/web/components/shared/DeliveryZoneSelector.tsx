"use client";

import { useState, useEffect } from "react";

interface DeliveryZone {
  id: number;
  name: string;
  city: string | null;
  areas: string[] | Record<string, unknown>;
  deliveryFee: number;
  minOrder: number;
  estimatedDays: number | null;
}

interface DeliveryZoneSelectorProps {
  subtotal: number;
  currentDeliveryFee: number;
  onZoneSelect: (zoneId: number | null, deliveryFee: number) => void;
}

const fmt = (n: number) => n.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function DeliveryZoneSelector({ subtotal, currentDeliveryFee, onZoneSelect }: DeliveryZoneSelectorProps) {
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/delivery-zones")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setZones(d.data.zones);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleSelect(zoneId: string) {
    const id = zoneId ? parseInt(zoneId) : null;
    setSelectedId(id);
    if (id) {
      const zone = zones.find((z) => z.id === id);
      if (zone) {
        const fee = subtotal >= zone.minOrder ? zone.deliveryFee : zone.deliveryFee;
        onZoneSelect(id, fee);
      }
    } else {
      onZoneSelect(null, 0);
    }
  }

  const selectedZone = selectedId ? zones.find((z) => z.id === selectedId) : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">منطقة التوصيل</label>
        {loading && <span className="text-xs text-gray-400">جاري التحميل...</span>}
      </div>
      <select
        value={selectedId || ""}
        onChange={(e) => handleSelect(e.target.value)}
        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 bg-white appearance-none"
        disabled={loading}
      >
        <option value="">اختر المنطقة</option>
        {zones.map((zone) => (
          <option key={zone.id} value={zone.id} disabled={subtotal < zone.minOrder}>
            {zone.name} {zone.city ? `- ${zone.city}` : ""} {subtotal < zone.minOrder ? `(الحد الأدنى ${fmt(zone.minOrder)} ج.م)` : `(${fmt(zone.deliveryFee)} ج.م)`}
          </option>
        ))}
      </select>
      {selectedZone && (
        <div className="text-xs text-gray-500 space-y-1">
          {subtotal < selectedZone.minOrder && (
            <p className="text-amber-600">الحد الأدنى للطلب في هذه المنطقة {fmt(selectedZone.minOrder)} ج.م</p>
          )}
          {selectedZone.estimatedDays && (
            <p>الوقت المتوقع: {selectedZone.estimatedDays} يوم</p>
          )}
        </div>
      )}
    </div>
  );
}
