export function MaterialIcon({ icon, className = "", size = 24 }: { icon: string; className?: string; size?: number }) {
  return (
    <span className={`material-symbols-outlined text-[${size}px] leading-none ${className}`} style={{ fontSize: size }}>
      {icon}
    </span>
  );
}
