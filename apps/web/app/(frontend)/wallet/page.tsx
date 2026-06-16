"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { analytics } from "@/lib/analytics";
import Link from "next/link";
import { authFetch, getStoredUser, logoutSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

const MaterialIcon = ({ icon, className = "", style }: { icon: string; className?: string; style?: React.CSSProperties }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1, ...style }}>{icon}</span>
);

const txTypeLabels: Record<string, string> = {
  ORDER_PAYMENT: "دفع طلب", ORDER_REFUND: "استرجاع طلب", WITHDRAWAL: "سحب",
  REFERRAL_REWARD: "مكافأة إحالة", MANUAL_ADJUSTMENT: "تعديل يدوي", POINTS_EARNED: "نقاط مكتسبة",
  POINTS_REDEEM: "استبدال نقاط", CASHBACK: "كاش باك", TOPUP: "إيداع",
};

export default function WalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<any>(null);
  const [stats, setStats] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txPage, setTxPage] = useState(1);
  const [txTotal, setTxTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(true);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [referralCode, setReferralCode] = useState("");
  const [referralLoading, setReferralLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const u = getStoredUser<{ name?: string }>();
    if (u?.name) setUserName(u.name);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const h = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [dropdownOpen]);

  const fetchWallet = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/wallet");
      const j = await res.json();
      if (j.success) { setWallet(j.data.wallet); setStats(j.data.stats || []); }
    } catch {}
    setLoading(false);
  }, []);

  const fetchTx = useCallback(async (page = 1) => {
    setTxLoading(true);
    try {
      const res = await authFetch(`/api/wallet/transactions?page=${page}&limit=20`);
      const j = await res.json();
      if (j.success) { setTransactions(j.data.transactions || []); setTxTotal(j.data.total || 0); setTxPage(j.data.page || 1); }
    } catch {}
    setTxLoading(false);
  }, []);

  const fetchReferral = useCallback(async () => {
    setReferralLoading(true);
    try {
      const res = await authFetch("/api/referral", { method: "POST" });
      const j = await res.json();
      if (j.success) setReferralCode(j.data.code || "");
    } catch {}
    try {
      const res2 = await authFetch("/api/referral");
      const j2 = await res2.json();
      if (j2.success) setReferrals(j2.data.referrals || []);
    } catch {}
    setReferralLoading(false);
  }, []);

  useEffect(() => { fetchWallet(); fetchTx(1); fetchReferral(); }, [fetchWallet, fetchTx, fetchReferral]);

  const totalPointsEarned = stats.find((s: any) => s.type === "POINTS_EARNED")?._sum?.points || 0;
  const totalPointsRedeemed = stats.find((s: any) => s.type === "POINTS_REDEEM")?._sum?.points || 0;

  const shareReferral = async () => {
    const text = `استخدم كود الإحالة الخاص بي: ${referralCode} واحصل على مكافأة! سوق الزعيم`;
    analytics.share("product", "referral");
    if (navigator.share) {
      try { await navigator.share({ title: "كود إحالة سوق الزعيم", text }); } catch {}
    } else {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const txLimit = 20;
  const txPages = Math.ceil(txTotal / txLimit);

  const initials = userName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "م";

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }} dir="rtl">
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-outline-variant/60 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-extrabold" style={{ color: "var(--primary)" }}>سوق الزعيم</Link>
          <div className="flex items-center gap-3">
            <Link href="/products" className="text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>المنتجات</Link>
            <Link href="/track-order" className="text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>تتبع الطلب</Link>
            <div className="relative" ref={dropRef}>
              <button onClick={() => setDropdownOpen(!dropdownOpen)} className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: "var(--surface-container-highest)", color: "var(--primary)" }}>
                {initials}
              </button>
              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                  <div className="absolute left-0 top-full mt-2 w-52 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl z-50 overflow-hidden animate-scale-in">
                    <div className="p-3 border-b border-outline-variant/40">
                      <p className="text-sm font-bold">{userName || "عميل"}</p>
                    </div>
                    <Link href="/wallet" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface-container transition-colors" style={{ color: "var(--on-surface)" }}>
                      <MaterialIcon icon="account_balance_wallet" /> المحفظة
                    </Link>
                    <button onClick={() => { logoutSession(); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface-container transition-colors" style={{ color: "var(--on-surface)" }}>
                      <MaterialIcon icon="logout" /> تسجيل الخروج
                    </button>
                  </div>
                </>
              )}
            </div>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-1.5 rounded-lg hover:bg-surface-container-high">
              <MaterialIcon icon="menu" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: "var(--on-surface)" }}>المحفظة</h1>
            <p className="text-sm mt-1" style={{ color: "var(--on-surface-variant)" }}>إدارة رصيدك ونقاط الولاء وكود الإحالة</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1,2,3].map(i => <div key={i} className="card p-8"><div className="skeleton h-24 w-full" /></div>)}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card-gradient rounded-2xl p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium opacity-80">رصيد المحفظة</p>
                  <MaterialIcon icon="account_balance_wallet" className="text-2xl opacity-80" />
                </div>
                <p className="text-4xl font-bold mt-4 font-headline">
                  {(wallet?.balance || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2 })}<span className="text-lg opacity-80 mr-1">ج.م</span>
                </p>
                <p className="text-xs mt-2 opacity-70">الرصيد المتاح للاستخدام</p>
              </div>

              <div className="card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>نقاط الولاء</p>
                  <MaterialIcon icon="card_membership" className="text-2xl" style={{ color: "var(--warning)" }} />
                </div>
                <p className="text-3xl font-bold font-headline" style={{ color: "var(--on-surface)" }}>{wallet?.points || 0}</p>
                <p className="text-xs mt-2" style={{ color: "var(--on-surface-variant)" }}>
                  إجمالي النقاط: {totalPointsEarned.toLocaleString("ar-EG")} | تم الاستبدال: {totalPointsRedeemed.toLocaleString("ar-EG")}
                </p>
              </div>

              <div className="card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium" style={{ color: "var(--on-surface-variant)" }}>مكافآت الإحالة</p>
                  <MaterialIcon icon="share" className="text-2xl" style={{ color: "var(--primary)" }} />
                </div>
                <p className="text-3xl font-bold font-headline" style={{ color: "var(--on-surface)" }}>{referrals.length}</p>
                <p className="text-xs mt-2" style={{ color: "var(--on-surface-variant)" }}>عدد الإحالات الناجحة</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="card lg:col-span-2 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-outline-variant/40 flex items-center justify-between">
                  <h3 className="font-bold text-lg">آخر المعاملات</h3>
                  <span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>إجمالي {txTotal} معاملة</span>
                </div>
                <div className="divide-y divide-outline-variant/40">
                  {txLoading ? (
                    <div className="p-8 text-center text-sm" style={{ color: "var(--on-surface-variant)" }}>جاري التحميل...</div>
                  ) : transactions.length === 0 ? (
                    <div className="p-8 text-center text-sm" style={{ color: "var(--on-surface-variant)" }}>لا توجد معاملات بعد</div>
                  ) : (
                    transactions.map((tx: any) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-surface-container-lowest transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tx.amount > 0 ? "bg-success/10" : "bg-error/10"}`}>
                            <MaterialIcon icon={tx.amount > 0 ? "arrow_downward" : "arrow_upward"} className={tx.amount > 0 ? "text-success" : "text-error"} />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{txTypeLabels[tx.type] || tx.type}</p>
                            <p className="text-xs" style={{ color: "var(--on-surface-variant)" }}>
                              {tx.description ? `${tx.description} - ` : ""}
                              {new Date(tx.createdAt).toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                        </div>
                        <div className="text-left">
                          <p className={`text-sm font-bold ${tx.amount > 0 ? "text-success" : "text-error"}`}>
                            {tx.amount > 0 ? "+" : ""}{tx.amount.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} ج.م
                          </p>
                          {tx.points > 0 && <p className="text-xs" style={{ color: "var(--warning)" }}>+{tx.points} نقطة</p>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                {txPages > 1 && (
                  <div className="flex items-center justify-between p-4 border-t border-outline-variant/40">
                    <span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>صفحة {txPage} من {txPages}</span>
                    <div className="flex gap-1">
                      <button disabled={txPage <= 1} onClick={() => fetchTx(txPage - 1)} className="btn btn-ghost btn-sm">السابق</button>
                      <button disabled={txPage >= txPages} onClick={() => fetchTx(txPage + 1)} className="btn btn-ghost btn-sm">التالي</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="card rounded-2xl p-5">
                  <h3 className="font-bold text-lg mb-4">كود الإحالة</h3>
                  {referralLoading ? (
                    <div className="skeleton h-12 w-full rounded-lg" />
                  ) : (
                    <>
                      <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "var(--surface-container-high)", border: "2px dashed var(--outline-variant)" }}>
                        <code className="flex-1 text-center text-lg font-bold font-mono tracking-widest" style={{ color: "var(--primary)" }}>{referralCode || "------"}</code>
                        <button onClick={copyCode} className="btn btn-ghost btn-sm p-2" title="نسخ الكود">
                          <MaterialIcon icon={copied ? "check" : "content_copy"} className={copied ? "text-success" : ""} />
                        </button>
                      </div>
                      <button onClick={shareReferral} className="btn btn-primary w-full mt-3 justify-center gap-2">
                        <MaterialIcon icon="share" />
                        {copied ? "تم النسخ!" : "مشاركة الكود"}
                      </button>
                      <p className="text-xs mt-3 text-center" style={{ color: "var(--on-surface-variant)" }}>
                        شارك الكود مع أصدقائك واحصل على مكافأة لكل صديق يسجل باستخدام كودك
                      </p>
                    </>
                  )}
                </div>

                <div className="card rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg">الإحالات</h3>
                    <MaterialIcon icon="group" className="text-xl" style={{ color: "var(--primary)" }} />
                  </div>
                  {referralLoading ? (
                    <div className="skeleton h-16 w-full rounded-lg" />
                  ) : referrals.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--on-surface-variant)" }}>لم تقم بإحالة أي شخص بعد</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {referrals.map((r: any) => (
                        <div key={r.id} className="flex items-center justify-between py-1.5 border-b border-outline-variant/40 text-sm">
                          <span className="font-medium">{r.referred?.name || "عميل"}</span>
                          <span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>
                            {new Date(r.createdAt).toLocaleDateString("ar-EG")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card rounded-2xl p-5">
                  <h3 className="font-bold text-lg mb-3">طرق الدفع</h3>
                  <p className="text-sm mb-3" style={{ color: "var(--on-surface-variant)" }}>
                    يمكنك الدفع عن طريق البطاقات البنكية أو الدفع عند الاستلام
                  </p>
                  <Link href="/checkout" className="btn btn-secondary w-full justify-center gap-2 text-sm">
                    <MaterialIcon icon="credit_card" /> إدارة طرق الدفع
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
