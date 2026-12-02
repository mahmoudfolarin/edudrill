import { useEffect } from "react";
import { Link } from "react-router-dom";

/**
 * Accessible mobile bottom sheet dialog container.
 */
export default function MobileSheet({
  open,
  onClose,
  title,
  children,
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="m-sheet-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="m-sheet">
        <div className="m-sheet-handle" aria-hidden="true" />
        <div className="m-sheet-header">
          <h2 className="m-h3" style={{ color: "var(--m-navy)" }}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="m-icon-btn"
            aria-label="Close panel"
          >
            ✕
          </button>
        </div>
        <div className="m-sheet-body">{children}</div>
      </div>
    </div>
  );
}

/**
 * Replaces abrupt alert("Not yet Activated") dialogs with a friendly explanation and direct link.
 */
export function MobileLockSheet({ open, onClose, subjectName }) {
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title="Unlock This Subject"
    >
      <div style={{ display: "grid", gap: "14px" }}>
        <div className="m-alert m-alert-info">
          <strong>{subjectName || "This content"}</strong> is currently locked on your account.
        </div>
        <p className="m-body">
          Activate your EduDrill access to unlock all subjects, past question years, full CBT mock exams, and unlimited AI Classroom lessons.
        </p>
        <p className="m-support">
          Free subjects already available without activation: English Language, Mathematics, and Civic Education.
        </p>
        <div style={{ display: "grid", gap: "10px", marginTop: "4px" }}>
          <Link
            to="/activate"
            className="m-btn m-btn-primary m-btn-full"
            onClick={onClose}
          >
            Activate My EduDrill
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="m-btn m-btn-outline m-btn-full"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </MobileSheet>
  );
}

/**
 * Replaces native browser window.confirm() with a clean mobile confirmation sheet.
 */
export function MobileConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Yes, Continue",
  cancelLabel = "Cancel",
  danger = false,
}) {
  return (
    <MobileSheet open={open} onClose={onClose} title={title}>
      <div style={{ display: "grid", gap: "16px" }}>
        <p className="m-body">{message}</p>
        <div style={{ display: "grid", gap: "10px" }}>
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onConfirm?.();
            }}
            className={`m-btn m-btn-full ${danger ? "m-btn-danger" : "m-btn-primary"}`}
          >
            {confirmLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="m-btn m-btn-outline m-btn-full"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </MobileSheet>
  );
}
