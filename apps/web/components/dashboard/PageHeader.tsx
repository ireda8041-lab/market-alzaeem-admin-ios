interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

function PageHeader({
  title,
  subtitle,
  actions,
  className = ""
}: PageHeaderProps) {
  return (
    <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 ${className}`} dir="rtl">
      <div>
        <h1 className="font-headline text-4xl font-bold text-on-surface">{title}</h1>
        {subtitle && <p className="text-on-surface-variant font-body mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-3 items-center shrink-0">{actions}</div>}
    </div>
  );
}

export default PageHeader;
export { PageHeader };
