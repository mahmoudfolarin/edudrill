import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import useMobile from "../../hooks/useMobile";
import edudrillLogo from "../../assets/edudrill_logo.jpg";

/**
 * Consistent Desktop Navigation Shell (collapsible left sidebar + unified topbar + breadcrumbs).
 * Renders children transparently on mobile (<768px) so mobile layouts stay untouched.
 */
export default function DesktopShell({
  exam = "waec",
  title = "EduDrill",
  activeSection = "dashboard",
  breadcrumbs = [],
  wide = false,
  headerActions = null,
  children,
}) {
  const { isMobile } = useMobile(768);
  const { pathname } = useLocation();
  const activeExam = (exam || "waec").toLowerCase();
  const examLabel = activeExam.toUpperCase();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("edudrill_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("edudrill_sidebar_collapsed", String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  const studentName = (() => {
    try {
      const raw = localStorage.getItem("student_data");
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.name || "Student";
    } catch {
      return "Student";
    }
  })();

  if (isMobile) {
    return <>{children}</>;
  }

  const navGroups = [
    {
      label: "Study",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          icon: "🏠",
          to: `/dashboard/${activeExam}`,
          match: pathname === `/dashboard/${activeExam}`,
        },
        {
          id: "classroom",
          label: "Classroom",
          icon: "📚",
          to: `/dashboard/${activeExam}/learn`,
          match:
            pathname.includes("/learn") || pathname.includes("/subjects"),
        },
        {
          id: "subjects",
          label: "All Subjects",
          icon: "🗂️",
          to: `/dashboard/${activeExam}/subjects`,
          match: pathname === `/dashboard/${activeExam}/subjects`,
        },
      ],
    },
    {
      label: "Exam Prep",
      items: [
        {
          id: "practice",
          label: "Practice Questions",
          icon: "✏️",
          to: `/dashboard/${activeExam}/practice`,
          match: pathname.includes("/practice"),
        },
        {
          id: "past-questions",
          label: "Past Questions",
          icon: "📄",
          to: `/dashboard/${activeExam}/past-questions`,
          match: pathname.includes("/past-questions"),
        },
        {
          id: "cbt",
          label: "CBT Tests",
          icon: "⏱️",
          to: `/dashboard/${activeExam}/cbt`,
          match: pathname.includes("/cbt"),
        },
      ],
    },
    {
      label: "Progress & Help",
      items: [
        {
          id: "ai-tutor",
          label: "AI Tutor",
          icon: "🤖",
          to: `/dashboard/${activeExam}/ai-tutor`,
          match: pathname.includes("/ai-tutor"),
        },
        {
          id: "performance",
          label: "Performance",
          icon: "📊",
          to: `/dashboard/${activeExam}/performance`,
          match: pathname.includes("/performance"),
        },
        {
          id: "bookmarks",
          label: "Bookmarks",
          icon: "🔖",
          to: `/dashboard/${activeExam}/bookmarks`,
          match: pathname.includes("/bookmarks"),
        },
        {
          id: "profile",
          label: "Profile & Settings",
          icon: "⚙️",
          to: `/dashboard/${activeExam}/profile`,
          match: pathname.includes("/profile"),
        },
      ],
    },
  ];

  return (
    <div className="d-app-shell">
      <aside
        className={`d-sidebar ${collapsed ? "collapsed" : ""}`}
        aria-label="Main Navigation"
      >
        <div className="d-sidebar-brand">
          <Link to="/" className="d-brand-link" title="EduDrill Home">
            <img src={edudrillLogo} alt="EduDrill" className="d-brand-logo" />
            <div className="d-brand-text">
              <strong>EduDrill</strong>
              <span>{examLabel} Mode</span>
            </div>
          </Link>

          <button
            type="button"
            className="d-collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <nav className="d-sidebar-nav" aria-label="Study Sections">
          {navGroups.map((group) => (
            <div key={group.label} style={{ display: "grid", gap: "2px", marginBottom: "6px" }}>
              <div className="d-nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const isActive = activeSection
                  ? activeSection === item.id
                  : item.match;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    className={`d-nav-item ${isActive ? "active" : ""}`}
                    aria-label={item.label}
                    aria-current={isActive ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className="d-nav-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="d-nav-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="d-sidebar-footer">
          <div className="d-sidebar-footer-card">
            <div style={{ fontWeight: 700, color: "#0B2144", marginBottom: "4px" }}>
              Preparing for {examLabel}
            </div>
            <Link
              to="/exams"
              style={{ fontSize: "12.5px", fontWeight: 700, color: "#2563EB", textDecoration: "none" }}
            >
              Switch Examination →
            </Link>
          </div>
        </div>
      </aside>

      <div className="d-main-column">
        <header className="d-topbar">
          <div className="d-topbar-left">
            <Link
              to="/exams"
              className="d-topbar-exam-pill"
              title="Click to switch examination"
            >
              <span>Exam: {examLabel}</span>
              <span aria-hidden="true" style={{ fontSize: "11px" }}>▾</span>
            </Link>
            <h1 className="d-topbar-title">{title}</h1>
          </div>

          <div className="d-topbar-right">
            {headerActions}
            <Link
              to={`/dashboard/${activeExam}/profile`}
              className="d-user-pill"
              title="Open Profile & Settings"
            >
              <span className="d-user-avatar" aria-hidden="true">
                {studentName.charAt(0).toUpperCase()}
              </span>
              <span>Hello, {studentName}</span>
            </Link>
          </div>
        </header>

        <main className={`d-workspace ${wide ? "d-workspace--wide" : ""}`}>
          {breadcrumbs.length > 0 && (
            <nav className="d-breadcrumbs" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <span key={`${crumb.label}-${index}`} style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                    {index > 0 && <span aria-hidden="true">›</span>}
                    {isLast || !crumb.to ? (
                      <strong>{crumb.label}</strong>
                    ) : (
                      <Link to={crumb.to}>{crumb.label}</Link>
                    )}
                  </span>
                );
              })}
            </nav>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
