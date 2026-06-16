import Link from "next/link";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = "inventory_2", title, description, actionLabel, actionHref, onAction }: EmptyStateProps) {
  return (
    <div className="empty-state animate-fade-in">
      <span className="material-symbols-outlined empty-state-icon" style={{ fontSize: "4rem" }}>
        {icon}
      </span>
      <h3 className="text-xl font-bold mb-2">{title}</h3>
      {description && <p className="empty-state-text">{description}</p>}
      {(actionLabel && actionHref) ? (
        <div className="empty-state-action">
          <Link href={actionHref} className="btn btn-primary">
            {actionLabel}
          </Link>
        </div>
      ) : (actionLabel && onAction) ? (
        <div className="empty-state-action">
          <button onClick={onAction} className="btn btn-primary">
            {actionLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
