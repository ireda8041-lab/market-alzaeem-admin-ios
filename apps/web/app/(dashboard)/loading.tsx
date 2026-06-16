export default function DashboardLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "var(--surface-secondary)" }}>
      <div className="text-center space-y-4">
        <span className="inline-block w-10 h-10 border-4 rounded-full animate-spin" style={{ borderColor: "var(--border)", borderTopColor: "var(--brand)" }} />
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>جاري التحميل...</p>
      </div>
    </div>
  );
}
