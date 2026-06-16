export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`card ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="card-header">
      <h3 className="card-header-title">{title}</h3>
      {subtitle && <p className="stat-label" style={{ marginTop: "0.25rem" }}>{subtitle}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, description }: { icon?: React.ReactNode; title: string; description: string }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <div className="empty-state-text">{description}</div>
      {title && <p className="font-medium mt-2" style={{ color: "var(--text-secondary)" }}>{title}</p>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`skeleton ${className}`} />
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Badge({ children, variant = "default" }: { children: React.ReactNode; variant?: "success" | "error" | "warning" | "info" | "default" }) {
  const colors: Record<string, string> = {
    success: "badge-success",
    error: "badge-danger",
    warning: "badge-warning",
    info: "badge-info",
    default: "badge-neutral",
  };

  return (
    <span className={`badge ${colors[variant]}`}>
      {children}
    </span>
  );
}

export function DataTable({
  columns,
  data,
  loading,
  emptyMessage = "لا توجد بيانات",
}: {
  columns: { key: string; label: string; render?: (row: Record<string, unknown>, index: number) => React.ReactNode }[];
  data: Record<string, unknown>[];
  loading?: boolean;
  emptyMessage?: string;
}) {
  if (loading) {
    return <SkeletonTable rows={5} cols={columns.length} />;
  }

  return (
    <div className="table-wrap">
      <div className="overflow-x-auto" dir="rtl">
        <table className="w-full">
          <thead className="table-head">
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="table-body">
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <div className="empty-state">
                    <div className="empty-state-icon">📭</div>
                    <div className="empty-state-text">{emptyMessage}</div>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((col) => (
                    <td key={col.key} className="text-sm">
                      {col.render ? col.render(row, idx) : String(row[col.key] ?? "")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const statAccentMap: Record<string, string> = {
  success: "stat-card-accent-green",
  warning: "stat-card-accent-amber",
  info: "stat-card-accent-blue",
  purple: "stat-card-accent-purple",
  danger: "stat-card-accent-rose",
  rose: "stat-card-accent-rose",
};

export function StatCard({ label, value, icon, color = "stat-card-accent-green", prefix = "", suffix = "" }: {
  label: string; value: string | number; icon?: React.ReactNode; color?: string; prefix?: string; suffix?: string;
}) {
  const accentClass = statAccentMap[color] || color;

  return (
    <div className={`stat-card ${accentClass}`}>
      <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--brand) 10%, transparent)", color: "var(--brand)" }}>{icon}</div>
      <div className="stat-value">{prefix}{typeof value === "number" ? value.toLocaleString("ar-EG") : value}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function Pagination({ page, totalPages, onPageChange }: {
  page: number; totalPages: number; onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      {Array.from({ length: totalPages }, (_, i) => (
        <button
          key={i}
          onClick={() => onPageChange(i + 1)}
          className={`pagination-btn ${page === i + 1 ? "pagination-btn-active" : ""}`}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}
