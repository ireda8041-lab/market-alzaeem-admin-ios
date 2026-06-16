"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { XIcon } from "@/components/ui/icons";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  submitLabel?: string;
  onSubmit?: () => void | Promise<void>;
  loading?: boolean;
  danger?: boolean;
}

export default function Modal({ open, onClose, title, children, size = "md", submitLabel, onSubmit, loading, danger }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
      window.addEventListener("keydown", handleEsc);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleEsc);
      };
    }
  }, [open, onClose]);

  if (!open) return null;

  const sizeClasses: Record<string, string> = {
    sm: "modal-sm", md: "", lg: "modal-lg", xl: "modal-xl", full: "!max-w-[95vw]",
  };

  return (
    <div ref={overlayRef} className="modal-overlay" dir="rtl"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}>
      <div className={`modal ${sizeClasses[size]}`}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button onClick={onClose} className="btn btn-ghost btn-icon">
            <XIcon size={20} />
          </button>
        </div>
        <div className="modal-body">
          {children}
        </div>
        {(submitLabel || onSubmit) && (
          <div className="modal-footer">
            <button onClick={onClose} className="btn btn-secondary">إلغاء</button>
            <button onClick={onSubmit} disabled={loading}
              className={`btn ${danger ? "btn-danger" : "btn-primary"}`}>
              {loading ? (<>جاري... <span className="spinner spinner-sm"></span></>) : submitLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, loading }: {
  open: boolean; onClose: () => void; onConfirm: () => void | Promise<void>;
  title: string; message: string; loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      submitLabel="تأكيد" onSubmit={onConfirm} loading={loading} danger>
      <p className="text-gray-600 text-sm">{message}</p>
    </Modal>
  );
}
