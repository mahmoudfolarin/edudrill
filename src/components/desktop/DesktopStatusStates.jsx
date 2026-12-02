export function DesktopLoadingCard({
  title = "Loading...",
  message = "Please wait while EduDrill prepares your information.",
}) {
  return (
    <div
      className="d-card"
      style={{
        textAlign: "center",
        padding: "40px 24px",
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
          width: "36px",
          height: "36px",
          borderRadius: "50%",
          border: "3px solid #dbeafe",
          borderTopColor: "#2563eb",
          animation: "dSpin 0.8s linear infinite",
        }}
      />
      <h2 className="d-h3">{title}</h2>
      <p className="d-support">{message}</p>
      <style>{`@keyframes dSpin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function DesktopErrorCard({
  title = "We couldn't load your information",
  message = "Your internet connection or the server may be temporarily unavailable. Please try again.",
  onRetry,
  action = null,
}) {
  return (
    <div
      className="d-card"
      style={{
        borderColor: "#fecaca",
        background: "#fef2f2",
        padding: "28px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "20px",
        flexWrap: "wrap",
      }}
      role="alert"
    >
      <div style={{ maxWidth: "600px" }}>
        <h2 className="d-h3" style={{ color: "#991b1b", marginBottom: "4px" }}>
          {title}
        </h2>
        <p className="d-body" style={{ color: "#7f1d1d" }}>
          {message}
        </p>
      </div>
      <div style={{ display: "flex", gap: "10px" }}>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="d-btn d-btn-danger">
            Try Again
          </button>
        ) : null}
        {action}
      </div>
    </div>
  );
}

export function DesktopEmptyCard({
  title = "Nothing here yet",
  message,
  action = null,
}) {
  return (
    <div
      className="d-card"
      style={{
        textAlign: "center",
        padding: "44px 24px",
        display: "grid",
        gap: "12px",
        justifyItems: "center",
      }}
    >
      <h2 className="d-h3">{title}</h2>
      {message ? (
        <p className="d-body" style={{ maxWidth: "480px" }}>
          {message}
        </p>
      ) : null}
      {action ? <div style={{ marginTop: "6px" }}>{action}</div> : null}
    </div>
  );
}
