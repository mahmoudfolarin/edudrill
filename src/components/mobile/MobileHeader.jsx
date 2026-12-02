import { Link } from "react-router-dom";

/**
 * Sticky, accessible top header for EduDrill mobile pages.
 * Ensures back buttons and actions meet 44x44px touch target requirements.
 */
export default function MobileHeader({
  title,
  subtitle,
  backTo,
  onBack,
  backLabel = "Go back",
  rightAction = null,
}) {
  return (
    <header className="m-header">
      <div className="m-header-left">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="m-icon-btn"
            aria-label={backLabel}
          >
            <span aria-hidden="true">←</span>
          </button>
        ) : backTo ? (
          <Link to={backTo} className="m-icon-btn" aria-label={backLabel}>
            <span aria-hidden="true">←</span>
          </Link>
        ) : null}

        <div className="m-header-title-wrap">
          <h1 className="m-header-title">{title}</h1>
          {subtitle ? <p className="m-header-subtitle">{subtitle}</p> : null}
        </div>
      </div>

      {rightAction ? <div style={{ flexShrink: 0 }}>{rightAction}</div> : null}
    </header>
  );
}
