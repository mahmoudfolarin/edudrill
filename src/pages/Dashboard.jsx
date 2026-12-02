import { Link, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import useMobile from "../hooks/useMobile";
import MobileDashboard from "./mobile/MobileDashboard";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopEmptyCard } from "../components/desktop/DesktopStatusStates";
import { getUserIdentifier } from "../utils/userScope";
import { fetchLearnDashboard, getStudentKey } from "../utils/classroomApi";

function DesktopDashboard() {
  const { exam = "waec" } = useParams();
  const activeExam = exam.toLowerCase();
  const examName = activeExam.toUpperCase();

  const [performances, setPerformances] = useState([]);
  const [bookmarksCount, setBookmarksCount] = useState(0);
  const [continueSession, setContinueSession] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);

  const studentName = (() => {
    try {
      const raw = localStorage.getItem("student_data");
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.name ? parsed.name.split(" ")[0] : "Student";
    } catch {
      return "Student";
    }
  })();

  useEffect(() => {
    try {
      localStorage.setItem("edudrill_last_exam", activeExam);
    } catch {
      // ignore storage errors
    }

    const userId = getUserIdentifier();
    if (window.desktopApi) {
      window.desktopApi
        .getPerformance(userId)
        .then((data) => {
          setPerformances((data || []).filter((p) => p.exam === activeExam));
        })
        .catch((err) => console.error(err));

      window.desktopApi
        .getBookmarks(userId)
        .then((data) => {
          setBookmarksCount((data || []).filter((b) => b.exam === activeExam).length);
        })
        .catch((err) => console.error(err));
    } else {
      fetch(`/api/user/performance?userId=${encodeURIComponent(userId)}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setPerformances(data.filter((p) => p.exam === activeExam));
          }
        })
        .catch((err) => console.error(err));

      fetch(`/api/user/bookmarks?userId=${encodeURIComponent(userId)}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setBookmarksCount(data.filter((b) => b.exam === activeExam).length);
          }
        })
        .catch((err) => console.error(err));
    }

    fetchLearnDashboard({ studentKey: getStudentKey(), exam: activeExam })
      .then((res) => {
        if (res?.continueSession) setContinueSession(res.continueSession);
        if (Array.isArray(res?.recentSessions)) setRecentSessions(res.recentSessions);
      })
      .catch(() => { });
  }, [activeExam]);

  const testsCompleted = performances.length;
  const questionsPracticed = performances.reduce((acc, p) => acc + (p.total || 0), 0);
  const topicsFromTests = new Set(performances.map((p) => p.topic_id).filter(Boolean)).size;
  const topicsCompleted = Math.max(topicsFromTests, recentSessions.length);
  const overallPercentage =
    testsCompleted > 0
      ? Math.round(performances.reduce((acc, p) => acc + p.percentage, 0) / testsCompleted)
      : 0;

  const hasAnyProgress =
    testsCompleted > 0 || questionsPracticed > 0 || recentSessions.length > 0 || Boolean(continueSession);

  return (
    <DesktopShell
      exam={activeExam}
      title={`${examName} Dashboard`}
      activeSection="dashboard"
    >
      <div style={{ display: "grid", gap: "24px" }}>
        {/* B. Welcome & C. Learning Progress Summary */}
        <section
          className="d-card"
          style={{
            display: "grid",
            gap: "18px",
            background: "#FFFFFF",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px", flexWrap: "wrap" }}>
            <div style={{ maxWidth: "660px" }}>
              <span className="d-badge d-badge-blue" style={{ marginBottom: "8px" }}>
                Preparing for {examName}
              </span>
              <h2 className="d-h1" style={{ marginBottom: "6px" }}>
                Welcome back, {studentName}! Ready to continue your preparation?
              </h2>
              <p className="d-body">
                {hasAnyProgress
                  ? "Choose a subject, continue your lessons, or practise past examination questions."
                  : "You haven't started your preparation yet. Choose a subject to begin."}
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link to={`/dashboard/${activeExam}/subjects`} className="d-btn d-btn-primary">
                Browse Subjects →
              </Link>
              <Link to="/exams" className="d-btn d-btn-secondary">
                Switch Exam
              </Link>
            </div>
          </div>

          <div className="d-grid-4">
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "14px 16px" }}>
              <strong style={{ display: "block", fontSize: "24px", color: "#2563EB", lineHeight: 1.1 }}>
                {overallPercentage}%
              </strong>
              <span className="d-support" style={{ fontWeight: 600 }}>Average Test Score</span>
            </div>
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "14px 16px" }}>
              <strong style={{ display: "block", fontSize: "24px", color: "#0B2144", lineHeight: 1.1 }}>
                {questionsPracticed}
              </strong>
              <span className="d-support" style={{ fontWeight: 600 }}>Questions Practised</span>
            </div>
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "14px 16px" }}>
              <strong style={{ display: "block", fontSize: "24px", color: "#0B2144", lineHeight: 1.1 }}>
                {topicsCompleted}
              </strong>
              <span className="d-support" style={{ fontWeight: 600 }}>Topics Studied</span>
            </div>
            <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "14px 16px" }}>
              <strong style={{ display: "block", fontSize: "24px", color: "#0B2144", lineHeight: 1.1 }}>
                {testsCompleted} <span style={{ fontSize: "13px", color: "#64748B", fontWeight: 600 }}>({bookmarksCount} saved)</span>
              </strong>
              <span className="d-support" style={{ fontWeight: 600 }}>Tests Completed</span>
            </div>
          </div>
        </section>

        {/* D. Continue Learning (only shown when actual learning history exists) */}
        {continueSession && (
          <section
            style={{
              background: "#0B2144",
              color: "#FFFFFF",
              borderRadius: "16px",
              padding: "22px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "20px",
              flexWrap: "wrap",
            }}
            aria-label="Continue your last lesson"
          >
            <div>
              <span
                style={{
                  display: "inline-block",
                  background: "rgba(96, 165, 250, 0.22)",
                  color: "#DBEAFE",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  letterSpacing: "0.5px",
                  marginBottom: "8px",
                }}
              >
                CONTINUE LEARNING
              </span>
              <h2 style={{ margin: "0 0 4px 0", fontSize: "22px", fontWeight: 800, color: "#FFFFFF" }}>
                {continueSession.topic_title}
              </h2>
              <p style={{ margin: 0, fontSize: "14.5px", color: "#CBD5E1" }}>
                Subject: <strong style={{ color: "#FFFFFF" }}>{continueSession.subject_name}</strong> &middot; AI Classroom Part {continueSession.current_part_index || 1}
              </p>
            </div>

            <Link
              to={`/dashboard/${activeExam}/subjects/${continueSession.subject_slug}/learn/${continueSession.topic_id}`}
              className="d-btn d-btn-primary"
              style={{ minHeight: "46px", padding: "10px 22px" }}
            >
              Continue Learning →
            </Link>
          </section>
        )}

        {/* E. Prioritized Main Learning Actions */}
        <section style={{ display: "grid", gap: "12px" }}>
          <div>
            <h2 className="d-h2" style={{ marginBottom: "4px" }}>Start Studying</h2>
            <p className="d-support">Choose Classroom to learn topics, or practise past questions and tests.</p>
          </div>

          <div className="d-grid-3">
            <Link
              to={`/dashboard/${activeExam}/subjects`}
              className="d-card d-card-link"
              style={{ borderColor: "#BFDBFE", background: "#EFF6FF", display: "grid", gap: "10px" }}
            >
              <span className="d-badge d-badge-blue" style={{ width: "fit-content" }}>Start Here &middot; Learn</span>
              <h3 className="d-h3">Classroom</h3>
              <p className="d-body">Learn subjects and understand topics step by step.</p>
              <span style={{ color: "#1D4ED8", fontWeight: 800, fontSize: "14px", marginTop: "4px" }}>
                Open Subjects &amp; Classroom →
              </span>
            </Link>

            <Link
              to={`/dashboard/${activeExam}/practice`}
              className="d-card d-card-link"
              style={{ borderColor: "#BFDBFE", display: "grid", gap: "10px" }}
            >
              <span className="d-badge d-badge-blue" style={{ width: "fit-content" }}>Topic Practice</span>
              <h3 className="d-h3">Practice Questions</h3>
              <p className="d-body">Test your understanding with practice questions and answer hints.</p>
              <span style={{ color: "#2563EB", fontWeight: 800, fontSize: "14px", marginTop: "4px" }}>
                Start Practice →
              </span>
            </Link>

            <Link
              to={`/dashboard/${activeExam}/past-questions`}
              className="d-card d-card-link"
              style={{ borderColor: "#BFDBFE", display: "grid", gap: "10px" }}
            >
              <span className="d-badge d-badge-blue" style={{ width: "fit-content" }}>Real Papers</span>
              <h3 className="d-h3">Past Questions</h3>
              <p className="d-body">Practise questions from previous {examName} examinations.</p>
              <span style={{ color: "#2563EB", fontWeight: 800, fontSize: "14px", marginTop: "4px" }}>
                Browse Past Papers →
              </span>
            </Link>
          </div>

          {/* Secondary Actions */}
          <div className="d-grid-4">
            <Link to={`/dashboard/${activeExam}/cbt`} className="d-card d-card-link" style={{ display: "grid", gap: "6px", borderColor: "#FECACA" }}>
              <span className="d-badge d-badge-red" style={{ width: "fit-content" }}>Timed Exam</span>
              <h3 className="d-h3">CBT Tests</h3>
              <p className="d-support">Take timed examination simulations.</p>
            </Link>

            <Link to={`/dashboard/${activeExam}/ai-tutor`} className="d-card d-card-link" style={{ display: "grid", gap: "6px" }}>
              <span className="d-badge d-badge-blue" style={{ width: "fit-content" }}>Get Help</span>
              <h3 className="d-h3">AI Tutor</h3>
              <p className="d-support">Ask questions and get clear explanations.</p>
            </Link>

            <Link to={`/dashboard/${activeExam}/performance`} className="d-card d-card-link" style={{ display: "grid", gap: "6px" }}>
              <span className="d-badge d-badge-green" style={{ width: "fit-content" }}>Scores</span>
              <h3 className="d-h3">Performance</h3>
              <p className="d-support">Track your progress and review answers.</p>
            </Link>

            <Link to={`/dashboard/${activeExam}/bookmarks`} className="d-card d-card-link" style={{ display: "grid", gap: "6px" }}>
              <span className="d-badge d-badge-slate" style={{ width: "fit-content" }}>Saved ({bookmarksCount})</span>
              <h3 className="d-h3">Bookmarks</h3>
              <p className="d-support">Return to saved lessons and notes.</p>
            </Link>
          </div>
        </section>

        {/* Popular Subjects Quick Access */}
        <section style={{ display: "grid", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 className="d-h2">Popular {examName} Subjects</h2>
            <Link to={`/dashboard/${activeExam}/subjects`} className="d-btn d-btn-secondary d-btn-sm">
              See All Subjects →
            </Link>
          </div>

          <div className="d-grid-4">
            {[
              { name: "General Mathematics", slug: "general-mathematics" },
              { name: "English Language", slug: "english-language" },
              { name: "Biology", slug: "biology" },
              { name: "Chemistry", slug: "chemistry" },
            ].map((sub) => (
              <Link
                key={sub.slug}
                to={`/dashboard/${activeExam}/subjects/${sub.slug}`}
                className="d-card d-card-link"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "16px" }}
              >
                <div>
                  <strong style={{ display: "block", fontSize: "15px", color: "#0B2144" }}>{sub.name}</strong>
                  <span className="d-support">Learn &amp; Practise</span>
                </div>
                <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800 }}>→</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Activity (real data or clear empty state) */}
        <section style={{ display: "grid", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 className="d-h2">Recent Activity</h2>
            {performances.length > 0 && (
              <Link to={`/dashboard/${activeExam}/performance`} className="d-btn d-btn-secondary d-btn-sm">
                View Full History →
              </Link>
            )}
          </div>

          {performances.length === 0 ? (
            <DesktopEmptyCard
              title="No recent tests yet"
              message="Start learning a topic or complete a practice session to see your recent scores and progress here."
              action={
                <Link to={`/dashboard/${activeExam}/subjects`} className="d-btn d-btn-primary">
                  Choose a Subject to Begin →
                </Link>
              }
            />
          ) : (
            <div className="d-grid-3">
              {performances.slice(0, 3).map((perf, idx) => (
                <div key={perf.id || idx} className="d-card" style={{ display: "grid", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="d-badge d-badge-blue">{perf.type}</span>
                    <strong style={{ color: perf.percentage >= 50 ? "#15803D" : "#DC2626", fontSize: "16px" }}>
                      {perf.percentage}%
                    </strong>
                  </div>
                  <h3 className="d-h3" style={{ textTransform: "capitalize" }}>
                    {(perf.subject || examName).replace(/-/g, " ")}
                  </h3>
                  <p className="d-support">
                    Score: {perf.score} / {perf.total} &middot; {new Date(perf.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DesktopShell>
  );
}

export default function Dashboard() {
  const { isMobile } = useMobile();
  return isMobile ? <MobileDashboard /> : <DesktopDashboard />;
}
