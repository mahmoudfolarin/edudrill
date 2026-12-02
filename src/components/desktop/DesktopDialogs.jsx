import { useEffect } from "react";
import { Link } from "react-router-dom";

export function DesktopModal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="d-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="d-modal">
        <div className="d-modal-header">
          <h2 className="d-h3">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="d-btn d-btn-secondary d-btn-sm"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>
        <div className="d-modal-body">{children}</div>
      </div>
    </div>
  );
}

export function DesktopConfirmModal({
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
    <DesktopModal open={open} onClose={onClose} title={title}>
      <div style={{ display: "grid", gap: "20px" }}>
        <p className="d-body">{message}</p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button
            type="button"
            onClick={onClose}
            className="d-btn d-btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onConfirm?.();
            }}
            className={`d-btn ${danger ? "d-btn-danger" : "d-btn-primary"}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </DesktopModal>
  );
}

export function DesktopLockModal({ open, onClose, itemName }) {
  return (
    <DesktopModal open={open} onClose={onClose} title="Activate Access to Unlock">
      <div style={{ display: "grid", gap: "16px" }}>
        <div className="d-alert d-alert-info">
          <strong>{itemName || "This subject"}</strong> requires an active EduDrill license.
        </div>
        <p className="d-body">
          Without activation, you can still study free preview subjects: <strong>English Language</strong>, <strong>General Mathematics</strong>, and <strong>Civic Education</strong>.
        </p>
        <p className="d-support">
          Activating unlocks all WAEC, JAMB, NECO, and GCE subjects, full past question years, CBT tests, and unlimited AI Classroom tutoring.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "4px" }}>
          <button type="button" onClick={onClose} className="d-btn d-btn-secondary">
            Close
          </button>
          <Link to="/activate" onClick={onClose} className="d-btn d-btn-primary">
            Activate EduDrill →
          </Link>
        </div>
      </div>
    </DesktopModal>
  );
}
