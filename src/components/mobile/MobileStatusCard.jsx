/**
 * Consistent Loading, Friendly Error (with Retry), and Empty states for mobile screens.
 */
export function MobileLoadingState({ message = "Loading..." }) {
  return (
    <div
      className="m-card"
      style={{
        textAlign: "center",
        padding: "32px 20px",
        display: "grid",
        gap: "10px",
        justifyItems: "center",
      }}
      role="status"
      aria-live="polite"
    >
      <div
        aria-hidden="true"
        style={{
          width: "32px",
          height: "32px",
          borderRadius: "50%",
          border: "3px solid #dbeafe",
          borderTopColor: "#2563eb",
          animation: "mSpin 0.8s linear infinite",
        }}
      />
      <p className="m-body" style={{ fontWeight: 600, color: "#0b2144" }}>
        {message}
      </p>
      <style>{`@keyframes mSpin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function MobileErrorState({
  title = "Something went wrong",
  message = "We could not load this right now. Please check your internet connection and try again.",
  onRetry,
  retryLabel = "Try Again",
}) {
  return (
    <div
      className="m-card"
      style={{
        borderColor: "#fecaca",
        background: "#fef2f2",
        padding: "20px 16px",
        display: "grid",
        gap: "12px",
      }}
      role="alert"
    >
      <div>
        <h2 className="m-h3" style={{ color: "#991b1b", marginBottom: "4px" }}>
          {title}
        </h2>
        <p className="m-support" style={{ color: "#7f1d1d", fontSize: "14px" }}>
          {message}
        </p>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="m-btn m-btn-danger m-btn-sm m-btn-full"
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export function MobileEmptyState({
  title = "Nothing here yet",
  message,
  action = null,
}) {
  return (
    <div
      className="m-card"
      style={{
        textAlign: "center",
        padding: "28px 18px",
        display: "grid",
        gap: "10px",
      }}
    >
      <h2 className="m-h3" style={{ color: "#0b2144" }}>
        {title}
      </h2>
      {message ? <p className="m-body">{message}</p> : null}
      {action ? <div style={{ marginTop: "4px" }}>{action}</div> : null}
    </div>
  );
}
