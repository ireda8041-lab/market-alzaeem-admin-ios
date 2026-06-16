import { useState } from "react";

interface ButtonLoadingProps {
  children: React.ReactNode;
  isLoading: boolean;
  loadingText?: string;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
}

function ButtonLoading({
  children,
  isLoading,
  loadingText = "جاري التنفيذ...",
  disabled = false,
  className = "",
  onClick
}: ButtonLoadingProps) {
  if (isLoading) {
    return (
      <span className={`inline-flex items-center gap-2 rounded-lg font-semibold border border-outline-variant/60 text-on-surface bg-surface-container-lowest px-5 py-2.5 ${className}`}>
        <span className="animate-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
        {loadingText}
      </span>
    );
  }

  if (onClick) {
    return (
      <button disabled={disabled} onClick={onClick} className={`inline-flex items-center gap-2 rounded-lg font-semibold transition-all ${className}`}>
        {children}
      </button>
    );
  }

  return <>{children}</>;
}

export default ButtonLoading;
export { ButtonLoading };