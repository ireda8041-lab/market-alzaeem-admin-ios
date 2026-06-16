"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { SearchIcon, ChevronDownIcon } from "@/components/ui/icons";

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: any, index: number) => React.ReactNode;
  filterable?: boolean;
  filterType?: "text" | "select" | "boolean";
  filterOptions?: { value: string; label: string }[];
  width?: string;
  editable?: boolean;
  editRender?: (row: any, onSave: (key: string, value: any) => void) => React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  loading?: boolean;
  emptyMessage?: string;
  page?: number;
  totalPages?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onRefresh?: () => void;
  selectable?: boolean;
  selectedIds?: number[];
  onSelectionChange?: (ids: number[]) => void;
  idField?: string;
  toolbar?: React.ReactNode;
  title?: string;
  subtitle?: string;
  onRowClick?: (row: any) => void;
  showRowNumbers?: boolean;
  density?: "compact" | "comfortable" | "roomy";
  exportable?: boolean;
  exportFileName?: string;
  footerSummary?: string;
  footerValue?: string;
  bulkActions?: React.ReactNode;
}

type DensityConfig = { py: string; textSize: string };
const DENSITY_MAP: Record<string, DensityConfig> = {
  compact: { py: "py-1.5", textSize: "text-xs" },
  comfortable: { py: "py-3", textSize: "text-sm" },
  roomy: { py: "py-4", textSize: "text-base" },
};

export default function DataTable({
  columns, data, loading, emptyMessage = "لا توجد بيانات",
  page = 1, totalPages, total, onPageChange, onRefresh,
  selectable, selectedIds = [], onSelectionChange, idField = "id",
  toolbar, title, subtitle, onRowClick,
  showRowNumbers = false, density = "comfortable",
  exportable = false, exportFileName = "تصدير",
  footerSummary, footerValue, bulkActions,
}: DataTableProps) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchColumn, setSearchColumn] = useState("");
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(columns.map((c) => c.key)));
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const columnMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(e.target as Node)) {
        setShowColumnMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filteredData = useMemo(() => {
    if (!searchTerm || !searchColumn) return data;
    return data.filter((row) => {
      const val = String(row[searchColumn] ?? "").toLowerCase();
      return val.includes(searchTerm.toLowerCase());
    });
  }, [data, searchTerm, searchColumn]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey]; const bVal = b[sortKey];
      if (aVal == null) return 1; if (bVal == null) return -1;
      if (typeof aVal === "number" && typeof bVal === "number") return sortDir === "asc" ? aVal - bVal : bVal - aVal;
      return sortDir === "asc"
        ? String(aVal).localeCompare(String(bVal), "ar")
        : String(bVal).localeCompare(String(aVal), "ar");
    });
  }, [filteredData, sortKey, sortDir]);

  const handleSort = useCallback((key: string) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }, [sortKey]);

  const toggleSelect = useCallback((id: number) => {
    const newIds = selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    onSelectionChange?.(newIds);
  }, [selectedIds, onSelectionChange]);

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.length === sortedData.length) onSelectionChange?.([]);
    else onSelectionChange?.(sortedData.map((r) => Number(r[idField])));
  }, [selectedIds, sortedData, onSelectionChange, idField]);

  const searchableColumns = columns.filter((c) => c.filterable !== false);
  const visibleCols = columns.filter((c) => visibleColumns.has(c.key));
  const densityCfg = DENSITY_MAP[density] || DENSITY_MAP.comfortable;

  const exportCSV = useCallback(() => {
    const headers = columns.map((c) => c.label);
    const rows = data.map((row) => columns.map((c) => {
      const val = row[c.key];
      return typeof val === "string" && val.includes(",") ? `"${val}"` : val ?? "";
    }));
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${exportFileName}.csv`; a.click();
    URL.revokeObjectURL(url);
  }, [columns, data, exportFileName]);

  return (
    <div className="card overflow-hidden">
      <div className="toolbar" style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {title && <h3 className="card-header-title">{title}</h3>}
            {subtitle && <p className="stat-label mt-1">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <button onClick={onRefresh} className="btn btn-ghost btn-sm" title="تحديث">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={loading ? "animate-spin" : ""}>
                  <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                </svg>
              </button>
            )}
            {exportable && (
              <button onClick={exportCSV} className="btn btn-ghost btn-sm" title="تصدير CSV">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </button>
            )}
            <div className="relative" ref={columnMenuRef}>
              <button onClick={() => setShowColumnMenu(!showColumnMenu)} className="btn btn-ghost btn-sm" title="إظهار/إخفاء الأعمدة">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
              </button>
              {showColumnMenu && (
                <div className="absolute left-0 top-full mt-1 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl z-40 p-2 min-w-[160px]">
                  {columns.map((col) => (
                    <label key={col.key} className="flex items-center gap-2 px-2 py-1.5 text-sm cursor-pointer hover:bg-surface-container rounded-lg text-on-surface">
                      <input type="checkbox" checked={visibleColumns.has(col.key)} className="checkbox"
                        onChange={() => {
                          const next = new Set(visibleColumns);
                          next.has(col.key) ? next.delete(col.key) : next.add(col.key);
                          setVisibleColumns(next);
                        }} />
                      {col.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
            {toolbar}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <SearchIcon size={16} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--on-surface-variant)" }} />
            <input type="text" placeholder="بحث..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)} className="input input-sm pr-9" />
          </div>
          {searchableColumns.length > 0 && (
             <select value={searchColumn ?? ""} onChange={(e) => setSearchColumn(e.target.value)} className="select text-sm py-2 w-32">
              <option value="">كل الأعمدة</option>
              {searchableColumns.map((col) => (<option key={col.key} value={col.key}>{col.label}</option>))}
            </select>
          )}
          {total !== undefined && (
            <span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>{total.toLocaleString("ar-EG")} إجمالي</span>
          )}
          <span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>{sortedData.length} نتيجة</span>
        </div>
        {selectedIds.length > 0 && bulkActions && (
          <div className="flex items-center gap-2 mt-2 p-2 bg-primary-fixed rounded-lg border border-primary/20">
            <span className="text-xs font-bold" style={{ color: "var(--on-primary-fixed)" }}>{selectedIds.length.toLocaleString("ar-EG")} محدد</span>
            {bulkActions}
          </div>
        )}
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full">
          <thead className="table-head sticky top-0 z-10">
            <tr>
              {showRowNumbers && <th className="w-12">#</th>}
              {selectable && (
                <th className="w-10">
                  <input type="checkbox" className="checkbox" checked={sortedData.length > 0 && selectedIds.length === sortedData.length} onChange={toggleSelectAll} />
                </th>
              )}
              {visibleCols.map((col) => (
                <th key={col.key} className={`${col.sortable ? "cursor-pointer select-none" : ""}`} style={col.width ? { width: col.width } : {}}>
                  <button onClick={() => col.sortable && handleSort(col.key)} className="flex items-center gap-1.5"
                    style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--on-surface-variant)" }}>
                    {col.label}
                    {col.sortable && (
                      <ChevronDownIcon size={14} className={`transition-transform ${sortKey === col.key ? (sortDir === "desc" ? "rotate-180" : "") : "opacity-30"}`} style={{ color: sortKey === col.key ? "var(--primary)" : "var(--on-surface-variant)" }} />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="table-body">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {selectable && <td><div className="skeleton h-4 w-4 rounded" /></td>}
                  {visibleCols.map((col) => (
                    <td key={col.key}><div className="skeleton h-4 w-3/4 rounded" /></td>
                  ))}
                </tr>
              ))
            ) : sortedData.length === 0 ? (
              <tr><td colSpan={visibleCols.length + (selectable ? 1 : 0) + (showRowNumbers ? 1 : 0)}>
                <div className="flex flex-col items-center py-16" style={{ color: "var(--on-surface-variant)" }}>
                  <div className="text-6xl mb-4 opacity-20">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  </div>
                  <p className="text-base font-medium mb-1" style={{ color: "var(--on-surface)" }}>{emptyMessage}</p>
                  <p className="text-xs">حاول تغيير معايير البحث أو الفلترة</p>
                </div>
              </td></tr>
            ) : (
              sortedData.map((row, idx) => {
                const rowId = Number(row[idField] ?? idx);
                return (
                  <tr key={String(rowId)} onClick={() => onRowClick?.(row)}
                    className={`hover:bg-surface-container-lowest transition-colors ${onRowClick ? "cursor-pointer" : ""} ${densityCfg.py}`}>
                    {showRowNumbers && <td className="text-xs px-2 text-center" style={{ color: "var(--on-surface-variant)" }}>{(page - 1) * 20 + idx + 1}</td>}
                    {selectable && (
                      <td onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" className="checkbox" checked={selectedIds.includes(rowId)} onChange={() => toggleSelect(rowId)} />
                      </td>
                    )}
                    {visibleCols.map((col) => (
                      <td key={col.key} className={densityCfg.textSize}>
                        {col.render ? col.render(row, idx) : String(row[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
            {footerSummary && (
              <tr className="bg-surface-variant font-medium border-t-2" style={{ borderColor: "var(--outline-variant)" }}>
                <td colSpan={visibleCols.length + (selectable ? 1 : 0) + (showRowNumbers ? 1 : 0) - (footerValue ? 1 : 0)}
                  className="text-sm px-4 py-3 text-left" style={{ color: "var(--on-surface)" }}>{footerSummary}</td>
                {footerValue && <td className="text-sm font-bold px-4 py-3" style={{ color: "var(--on-surface)" }}>{footerValue}</td>}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages && totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between px-4 py-3 border-t flex-wrap gap-2" style={{ borderColor: "var(--outline-variant)" }}>
          <span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>صفحة {page.toLocaleString("ar-EG")} من {totalPages.toLocaleString("ar-EG")}</span>
          <div className="flex gap-1">
            <button disabled={page === 1} onClick={() => onPageChange(page - 1)} className="pagination-btn" style={page === 1 ? { opacity: 0.3, cursor: "not-allowed" } : {}}>السابق</button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 7) pageNum = i + 1;
              else if (page <= 4) pageNum = i + 1;
              else if (page >= totalPages - 3) pageNum = totalPages - 6 + i;
              else pageNum = page - 3 + i;
              return (
                <button key={pageNum} onClick={() => onPageChange(pageNum)}
                  className={`pagination-btn ${page === pageNum ? "pagination-btn-active" : ""}`}>{pageNum.toLocaleString("ar-EG")}</button>
              );
            })}
            <button disabled={page === totalPages} onClick={() => onPageChange(page + 1)} className="pagination-btn" style={page === totalPages ? { opacity: 0.3, cursor: "not-allowed" } : {}}>التالي</button>
          </div>
          <select value={density} onChange={() => {}} className="select text-xs py-1 w-24 hidden">
            <option value="compact">مدمج</option>
            <option value="comfortable">مريح</option>
            <option value="roomy">واسع</option>
          </select>
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const colors: Record<string, string> = {
    PENDING: "badge-warning", ACCEPTED: "badge-info", PREPARING: "badge-info",
    READY: "badge-neutral", OUT_FOR_DELIVERY: "badge-info", DELIVERED: "badge-success",
    CANCELLED: "badge-danger", REJECTED: "badge-danger", RETURNED: "badge-warning",
    PAID: "badge-success", UNPAID: "badge-warning", REFUNDED: "badge-danger",
    PARTIALLY_PAID: "badge-warning", FAILED: "badge-danger",
    ACTIVE: "badge-success", INACTIVE: "badge-danger",
    true: "badge-success", false: "badge-danger",
  };
  const labels: Record<string, string> = {
    PENDING: "قيد الانتظار", ACCEPTED: "مقبول", PREPARING: "قيد التحضير",
    READY: "جاهز", OUT_FOR_DELIVERY: "قيد التوصيل", DELIVERED: "تم التوصيل",
    CANCELLED: "ملغي", REJECTED: "مرفوض", RETURNED: "مرتجع",
    PAID: "مدفوع", UNPAID: "غير مدفوع", REFUNDED: "مسترجع",
    PARTIALLY_PAID: "مدفوع جزئياً", FAILED: "فشل",
    ACTIVE: "نشط", INACTIVE: "غير نشط",
  };
  return (
    <span className={`badge ${colors[status] || "badge-neutral"}`}>
      {label || labels[status] || "غير معروف"}
    </span>
  );
}

export function EmptyState({ icon, title, description }: { icon?: React.ReactNode; title?: string; description: string }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      {title && <p className="text-sm font-medium mt-2" style={{ color: "var(--on-surface-variant)" }}>{title}</p>}
      <div className="empty-state-text">{description}</div>
    </div>
  );
}
