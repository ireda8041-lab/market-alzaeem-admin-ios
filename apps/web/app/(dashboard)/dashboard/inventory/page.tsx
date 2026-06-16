"use client";

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import Modal from "@/components/dashboard/Modal";
import { useToast } from "@/components/ui/toast";
import { PackageIcon, RefreshCwIcon, ClipboardListIcon } from "@/components/ui/icons";
import { StatusBadge } from "@/components/dashboard";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

function MaterialIcon({ icon, className = "", fill = false }: { icon: string; className?: string; fill?: boolean }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontVariationSettings: fill ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24" : undefined, fontSize: "1.25rem", lineHeight: 1, verticalAlign: "middle" }}
    >
      {icon}
    </span>
  );
}

interface InventoryItem {
  id: number; quantity: number; reservedQty: number;
  product: { id: number; name: string; slug: string; sku: string | null; price: number; imageUrl: string | null; minStockAlert: number; isActive: boolean };
  branch: { id: number; name: string };
}

export default function InventoryPage() {
  const { addToast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [branches, setBranches] = useState<{ id: number; name: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAllBranches, setShowAllBranches] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Transfer modal
  const [transferModal, setTransferModal] = useState(false);
  const [transferItem, setTransferItem] = useState<InventoryItem | null>(null);
  const [transferQty, setTransferQty] = useState("");
  const [toBranchId, setToBranchId] = useState("");

  // History modal
  const [historyModal, setHistoryModal] = useState(false);
  const [historyProduct, setHistoryProduct] = useState<string | null>(null);
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    authFetch("/api/admin/branches").then(r => r.json()).then(d => {
      if (d.success) setBranches(d.data.branches || []);
    }).catch((e) => { console.error("Dashboard error:", e); addToast("فشل تحميل الفروع", "error"); });
  }, []);

  useEffect(() => { setPage(1); }, [selectedBranch, search]);
  useEffect(() => { fetchInventory(); }, [selectedBranch, page]);

  async function fetchInventory() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedBranch) params.set("branchId", selectedBranch);
      if (search) params.set("search", search);
      params.set("page", String(page));
      params.set("limit", "50");

      const res = await authFetch(`/api/admin/inventory?${params}`);
      const d = await res.json();
      if (d.success) { setInventory(d.data.inventory || d.data.branches || []); setTotalPages(d.data.pagination?.totalPages || 1); }
    } catch { addToast("فشل تحميل المخزون", "error"); }
    setLoading(false);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (selectedBranch) params.set("branchId", selectedBranch);
      const res = await authFetch(`/api/admin/inventory/export?${params}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `inventory-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      addToast("تم تصدير المخزون", "success");
    } catch { addToast("فشل التصدير", "error"); }
    setExporting(false);
  }

  async function adjustStock(productId: number, branchId: number, quantity: number) {
    await authFetch("/api/admin/inventory", {
      method: "POST",
      body: JSON.stringify({ productId, branchId, quantity }),
    });
    fetchInventory();
  }

  async function handleTransfer() {
    if (!transferItem || !transferQty || !toBranchId) return;
    const qty = parseInt(transferQty);
    if (qty <= 0 || qty > transferItem.quantity) return;
    try {
      await authFetch("/api/admin/inventory", {
        method: "PATCH",
        body: JSON.stringify({
          productId: transferItem.product.id,
          fromBranchId: transferItem.branch.id,
          toBranchId: parseInt(toBranchId),
          quantity: qty,
        }),
      });
      setTransferModal(false);
      setTransferItem(null);
      setTransferQty("");
      setToBranchId("");
      fetchInventory();
    } catch (err) { console.error("Dashboard error:", err); addToast("فشل تحويل المخزون", "error"); }
  }

  const columns = [
    { key: "product", label: "المنتج", render: (row: InventoryItem) => (
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-surface-container-low rounded-lg overflow-hidden shrink-0">
          <DashboardImage src={row.product?.imageUrl} className="w-full h-full object-cover" icon="inventory_2" />
        </div>
        <div>
          <p className="font-medium text-on-surface text-sm">{row.product?.name}</p>
          <p className="text-[10px] text-on-surface-variant">{row.product?.sku || "-"}</p>
        </div>
      </div>
    )},
    { key: "branch", label: "الفرع", render: (row: InventoryItem) => (
      <span className="text-sm text-on-surface-variant">{row.branch?.name}</span>
    )},
    { key: "price", label: "السعر", render: (row: InventoryItem) => (
      <span className="text-sm">{(row.product?.price || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
    )},
    { key: "quantity", label: "المخزون", sortable: true, render: (row: InventoryItem) => {
      const isLow = row.quantity <= row.product?.minStockAlert;
      return (
        <div className="flex items-center gap-2">
          <div className="flex-1 max-w-[80px]">
            <div className="h-1.5 bg-surface-container rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${isLow ? "bg-danger" : "bg-success"} transition-all`}
                style={{ width: `${Math.min(100, (row.quantity / Math.max(1, row.product?.minStockAlert || 10) / 3) * 100)}%` }} />
            </div>
          </div>
          <span className={`text-sm font-medium ${isLow ? "text-danger" : "text-on-surface"}`}>{row.quantity}</span>
        </div>
      );
    }},
    { key: "available", label: "متاح", render: (row: InventoryItem) => {
      const av = (row.quantity ?? 0) - (row.reservedQty ?? 0);
      return <span className={`text-sm ${av <= 0 ? "text-danger" : "text-on-surface-variant"}`}>{av.toLocaleString("ar-EG")}</span>;
    }},
    { key: "status", label: "الحالة", render: (row: InventoryItem) => (
      <StatusBadge status={row.product?.isActive ? "ACTIVE" : "INACTIVE"} />
    )},
    { key: "actions", label: "إجراءات", render: (row: InventoryItem) => (
      <div className="flex gap-1.5">
        <button onClick={() => adjustStock(row.product.id, row.branch.id, row.quantity + 5)}
          className="btn btn-ghost btn-sm text-primary" title="إضافة ٥ قطع">+٥</button>
        <button onClick={() => adjustStock(row.product.id, row.branch.id, Math.max(0, row.quantity - 5))}
          className="btn btn-ghost btn-sm text-danger" title="خصم ٥ قطع">-٥</button>
        <button onClick={() => { setTransferItem(row); setTransferQty(String(row.quantity)); setToBranchId(""); setTransferModal(true); }}
          className="btn btn-ghost btn-sm" title="تحويل مخزون"><RefreshCwIcon size={24} className="inline-block align-middle" /></button>
        <button onClick={async () => {
          setHistoryProduct(row.product.name);
          setHistoryLoading(true);
          setHistoryModal(true);
          try {
            const res = await authFetch(`/api/admin/inventory/history?productId=${row.product.id}&limit=20`);
            const d = await res.json();
            if (d.success) setHistoryItems(d.data.movements || []);
          } catch (e) { console.error("Dashboard error:", e); addToast("فشل تحميل سجل الحركات", "error"); setHistoryItems([]); }
          setHistoryLoading(false);
        }} className="btn btn-ghost btn-sm" title="سجل الحركات"><ClipboardListIcon size={24} className="inline-block align-middle" /></button>
      </div>
    )},
  ];

  const statColorMap: Record<string, { bg: string; text: string; trendBg: string }> = {
    primary: { bg: "bg-primary/10", text: "text-primary", trendBg: "bg-primary/5" },
    tertiary: { bg: "bg-tertiary/10", text: "text-tertiary", trendBg: "bg-tertiary/5" },
    secondary: { bg: "bg-secondary/10", text: "text-secondary", trendBg: "bg-secondary/5" },
  };
  const statCards = [
    { icon: "inventory", label: "إجمالي المنتجات", value: inventory.length.toLocaleString("ar-EG"), trend: "+12%", color: "primary" },
    { icon: "warning", label: "مخزون منخفض", value: inventory.filter(i => i.quantity <= i.product?.minStockAlert).length.toString(), trend: `${inventory.filter(i => i.quantity <= i.product?.minStockAlert).length} تنبيه`, color: "tertiary" },
    { icon: "swap_horiz", label: "عمليات النقل اليوم", value: "0", color: "secondary" },
    { icon: "payments", label: "قيمة المخزون الكلية", value: `${inventory.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0).toLocaleString("ar-EG", { minimumFractionDigits: 2 })} ج.م`, color: "primary" },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {loading && inventory.length === 0 ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="skeleton h-8 w-48" />
            <div className="skeleton h-10 w-32" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="card p-6"><div className="skeleton h-12 w-full" /></div>)}
          </div>
          <div className="table-wrap">
            <div className="overflow-x-auto">
              <table className="w-full"><tbody>{[1, 2, 3, 4].map(r => (
                <tr key={r}>{[1, 2, 3, 4, 5, 6].map(c => <td key={c}><div className="skeleton-cell h-4 w-20" /></td>)}</tr>
              ))}</tbody></table>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h2 className="font-headline text-2xl font-bold text-on-surface">إدارة المخزون</h2>
              <div className="relative group">
                <button className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-xl border border-outline-variant/40 hover:bg-surface-container-high transition-colors text-sm">
                  <MaterialIcon icon="location_on" className="text-primary" />
                  <span className="font-medium">
                    {selectedBranch ? branches.find(b => b.id.toString() === selectedBranch)?.name || "كل الفروع" : "كل الفروع"}
                  </span>
                  <MaterialIcon icon="expand_more" className="text-on-surface-variant" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <div className="relative w-full">
                <MaterialIcon icon="search" className="absolute right-3 top-1/2 -translate-y-1/2 text-outline" />
                <input type="text" placeholder="البحث عن منتج، كود، أو فئة..." value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchInventory()}
                  className="w-full bg-surface-container-lowest border border-outline-variant/60 rounded-full py-2 pr-10 pl-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-sm" />
              </div>
              <button onClick={handleExport} disabled={exporting} className="flex items-center gap-2 px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary/5 transition-colors font-bold text-sm">
                <MaterialIcon icon="download" />
                <span>تصدير CSV</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {statCards.map((card, idx) => (
<div key={idx} className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
                 <div className="flex items-center justify-between mb-4">
                   <div className={`${statColorMap[card.color]?.bg || "bg-primary/10"} p-2 rounded-lg`}>
                     <MaterialIcon icon={card.icon} className={`${statColorMap[card.color]?.text || "text-primary"}`} />
                   </div>
                   {card.trend && <span className={`${statColorMap[card.color]?.text || "text-primary"} font-bold text-xs ${statColorMap[card.color]?.trendBg || "bg-primary/5"} px-2 py-1 rounded`}>{card.trend}</span>}
                 </div>
                <h3 className="text-on-surface-variant text-sm mb-1">{card.label}</h3>
                <p className="text-2xl font-bold text-on-surface">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/40 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-outline-variant/40 flex justify-between items-center bg-surface-container-low/30">
              <div className="flex gap-4">
                <button className="px-4 py-2 rounded-lg bg-surface font-bold text-sm border border-outline-variant/60 hover:bg-surface-container-high transition-all">الكل</button>
                <button className="px-4 py-2 rounded-lg text-on-surface-variant font-medium text-sm hover:text-primary transition-all">أغذية</button>
                <button className="px-4 py-2 rounded-lg text-on-surface-variant font-medium text-sm hover:text-primary transition-all">إلكترونيات</button>
                <button className="px-4 py-2 rounded-lg text-on-surface-variant font-medium text-sm hover:text-primary transition-all">منظفات</button>
              </div>
              <div className="flex gap-2">
                <button className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg transition-colors">
                  <MaterialIcon icon="filter_list" />
                </button>
                <button className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg transition-colors">
                  <MaterialIcon icon="sort" />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead>
                  <tr className="bg-surface-container-low/50 text-secondary text-sm border-b border-outline-variant/40">
                    <th className="px-6 py-4 font-semibold">المنتج</th>
                    <th className="px-6 py-4 font-semibold">الفرع</th>
                    <th className="px-6 py-4 font-semibold text-center">سعر الوحدة</th>
                    <th className="px-6 py-4 font-semibold">مستوى المخزون</th>
                    <th className="px-6 py-4 font-semibold text-center">الكمية المتاحة</th>
                    <th className="px-6 py-4 font-semibold text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 6 }).map((__, j) => (
                          <td key={j} className="px-6 py-5"><div className="skeleton-cell h-4 w-20" /></td>
                        ))}
                      </tr>
                    ))
                  ) : inventory.length === 0 ? (
                    <tr><td colSpan={6}>
                      <div className="empty-state py-8">
                        <MaterialIcon icon="inventory_2" className="text-4xl text-on-surface-variant/40" />
                        <div className="empty-state-text">{selectedBranch ? "لا توجد منتجات في هذا الفرع" : "اختر فرعاً لعرض المخزون"}</div>
                      </div>
                    </td></tr>
                  ) : (
                    inventory.map((row) => {
                      const isLow = row.quantity <= row.product?.minStockAlert;
                      const available = (row.quantity ?? 0) - (row.reservedQty ?? 0);
                      const maxDisplay = Math.max(row.product?.minStockAlert * 5 || 100, row.quantity);
                      const pct = Math.min(100, Math.round((row.quantity / maxDisplay) * 100));
                      return (
                        <tr key={row.id} className="hover:bg-surface-container-low/40 transition-colors group">
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-surface-container-high overflow-hidden border border-outline-variant/40 shrink-0">
                                <DashboardImage src={row.product?.imageUrl} className="w-full h-full object-cover" icon="inventory_2" />
                              </div>
                              <div>
                                <div className="font-bold text-on-surface flex items-center gap-2">
                                  {row.product?.name}
                                  {isLow && <MaterialIcon icon="report" fill className="text-tertiary" />}
                                </div>
                                <div className="text-xs text-on-surface-variant">ID: {row.product?.sku || `PRD-${row.product?.id}`}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <span className="text-sm">{row.branch?.name}</span>
                          </td>
                          <td className="px-6 py-5 text-center font-bold">
                            {(row.product?.price || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م
                          </td>
                          <td className="px-6 py-5">
                            <div className="w-32">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-[10px] font-bold text-on-surface-variant">{pct}%</span>
                              </div>
                              <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${isLow ? "bg-tertiary" : "bg-primary"}`} style={{ width: `${Math.max(2, pct)}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-center">
                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${isLow ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : "bg-surface-container-high text-on-surface"}`}>
                              {available <= 0 ? "نفذ الكمية" : `${available.toLocaleString("ar-EG")} وحدة`}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex justify-center gap-2">
                              <button onClick={() => { setTransferItem(row); setTransferQty(String(row.quantity)); setToBranchId(""); setTransferModal(true); }}
                                className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded-lg transition-all" title="نقل">
                                <MaterialIcon icon="move_up" />
                              </button>
                              <button onClick={() => adjustStock(row.product.id, row.branch.id, row.quantity + 5)}
                                className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded-lg transition-all" title="تعديل">
                                <MaterialIcon icon="edit_square" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-6 border-t border-outline-variant/40 flex justify-between items-center bg-surface-container-low/20">
              <p className="text-sm text-on-surface-variant">عرض 1-{Math.min(inventory.length, 50)} من أصل {totalPages * 50 || inventory.length} منتج</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-outline-variant/60 hover:bg-surface-container-high transition-all disabled:opacity-50">
                  <MaterialIcon icon="chevron_right" />
                </button>
                {Array.from({ length: Math.min(totalPages, 3) }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)}
                    className={`px-4 py-2 rounded-lg text-sm font-bold ${page === i + 1 ? "bg-primary text-on-primary" : "text-on-surface-variant hover:bg-surface-container-high border border-outline-variant/60"}`}>
                    {i + 1}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-lg border border-outline-variant/60 hover:bg-surface-container-high transition-all disabled:opacity-50">
                  <MaterialIcon icon="chevron_left" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Stock Transfer Modal */}
      <Modal open={transferModal} onClose={() => setTransferModal(false)}
        title="تحويل مخزون بين الفروع" size="sm"
        submitLabel="تحويل" onSubmit={handleTransfer}
        loading={false}>
        <div className="space-y-4">
          <div className="bg-surface-container-low rounded-xl p-3">
            <p className="text-sm text-on-surface-variant">المنتج: <span className="font-semibold text-on-surface">{transferItem?.product?.name}</span></p>
            <p className="text-sm text-on-surface-variant">من فرع: <span className="font-semibold text-on-surface">{transferItem?.branch?.name}</span></p>
            <p className="text-sm text-on-surface-variant">المخزون الحالي: <span className="font-semibold text-on-surface">{transferItem?.quantity}</span></p>
          </div>
          <div className="form-group">
            <label className="form-label">الكمية المراد تحويلها</label>
            <input type="number" value={transferQty} onChange={(e) => setTransferQty(e.target.value)}
              className="input" min="1" max={transferItem?.quantity || 0} />
          </div>
          <div className="form-group">
            <label className="form-label">إلى الفرع</label>
            <select value={toBranchId} onChange={(e) => setToBranchId(e.target.value)} className="select">
              <option value="">اختر الفرع</option>
              {branches.filter((b) => b.id !== transferItem?.branch?.id).map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      <Modal open={historyModal} onClose={() => setHistoryModal(false)}
        title={`سجل حركات المخزون - ${historyProduct || ""}`} size="lg"
        submitLabel="" onSubmit={() => {}} loading={false}>
        {historyLoading ? (
          <div className="text-center py-8 text-on-surface-variant">جاري التحميل...</div>
        ) : historyItems.length === 0 ? (
          <div className="empty-state"><MaterialIcon icon="clipboard_list" className="text-3xl text-on-surface-variant/40" /><div className="empty-state-text">لا توجد حركات لهذا المنتج</div></div>
        ) : (
          <div className="overflow-y-auto max-h-80">
            <table className="w-full">
              <thead className="table-head"><tr>
                <th className="text-right p-2 text-xs">التاريخ</th>
                <th className="text-right p-2 text-xs">الإجراء</th>
                <th className="text-right p-2 text-xs">بواسطة</th>
                <th className="text-right p-2 text-xs">التفاصيل</th>
              </tr></thead>
              <tbody className="table-body">
                {historyItems.map((item: any) => (
                  <tr key={item.id}>
                    <td className="p-2 text-xs text-on-surface-variant">{new Date(item.createdAt).toLocaleDateString("ar-EG")}</td>
                    <td className="p-2 text-xs">
                      <span className={`badge ${item.action === "INVENTORY_ADJUSTED" ? "badge-warning" : "badge-info"}`}>
                        {item.action === "INVENTORY_ADJUSTED" ? "تعديل" : "تحويل"}
                      </span>
                    </td>
                    <td className="p-2 text-xs text-on-surface-variant">{item.changedBy}</td>
                    <td className="p-2 text-xs text-on-surface-variant">
                      {item.newValue ? JSON.stringify(item.newValue).slice(0, 60) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
