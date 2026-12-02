import { Link, useLocation } from "react-router-dom";
import useMobile from "../../hooks/useMobile";

function getActiveExamFromPath(pathname) {
  const match = pathname.match(/\/dashboard\/([^/]+)/);
  if (match && match[1]) return match[1].toLowerCase();
  try {
    const saved = localStorage.getItem("edudrill_last_exam");
    if (saved) return saved.toLowerCase();
  } catch {
    // ignore storage errors
  }
  return "waec";
}

function shouldHideBottomNav(pathname) {
  if (
    pathname === "/" ||
    pathname === "/onboarding" ||
    pathname === "/activate" ||
    pathname === "/activation" ||
    pathname === "/exams"
  ) {
    return true;
  }
  if (pathname.startsWith("/admin")) return true;
  // Hide on active distraction-free modes (Classroom room, Lesson reader, CBT, Practice, Past Paper)
  if (/\/learn\/\d+(\/|$)/.test(pathname)) return true;
  if (/\/lesson\//.test(pathname)) return true;
  if (/\/cbt(\/|$)/.test(pathname)) return true;
  if (/\/practice(\/|$)/.test(pathname)) return true;
  if (/\/past-questions\/[^/]+\/[^/]+\/[^/]+/.test(pathname)) return true;
  return false;
}

/**
 * Persistent 5-tab mobile bottom navigation:
 * Home | Learn | Practice | AI Tutor | Profile
 * Rendered only on mobile viewports (<768px) and outside active test/lesson rooms.
 */
export default function MobileBottomNav() {
  const { isMobile } = useMobile(768);
  const { pathname } = useLocation();

  if (!isMobile || shouldHideBottomNav(pathname)) {
    return null;
  }

  const exam = getActiveExamFromPath(pathname);

  const isHome = pathname === `/dashboard/${exam}`;
  const isLearn =
    pathname.includes("/learn") || pathname.includes("/subjects");
  const isPractice = pathname.includes("/past-questions");
  const isTutor = pathname.includes("/ai-tutor");
  const isProfile = pathname.startsWith("/profile") || pathname.endsWith("/profile");

  const items = [
    {
      label: "Home",
      to: `/dashboard/${exam}`,
      active: isHome,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 10v10a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V10" />
        </svg>
      ),
    },
    {
      label: "Learn",
      to: `/dashboard/${exam}/learn`,
      active: isLearn,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      ),
    },
    {
      label: "Practice",
      to: `/dashboard/${exam}/past-questions`,
      active: isPractice,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      ),
    },
    {
      label: "AI Tutor",
      to: `/dashboard/${exam}/ai-tutor`,
      active: isTutor,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      label: "Profile",
      to: `/dashboard/${exam}/profile`,
      active: isProfile,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" />
        </svg>
      ),
    },
  ];

  return (
    <nav className="m-bottom-nav" aria-label="Main mobile navigation">
      {items.map((item) => (
        <Link
          key={item.label}
          to={item.to}
          className={`m-bottom-nav-item ${item.active ? "active" : ""}`}
          aria-current={item.active ? "page" : undefined}
        >
          {item.icon}
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
