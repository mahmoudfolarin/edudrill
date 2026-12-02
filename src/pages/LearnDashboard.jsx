import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import DesktopShell from "../components/desktop/DesktopShell";
import "../styles/classroom.css";
import {
  fetchLearnDashboard,
  getStudentKey,
  getStudentDisplayName,
} from "../utils/classroomApi";
import { LearningStateBadge } from "../components/ClassroomMessageCards";
import { isProductActivated, FREE_SUBJECTS } from "../components/ActivationLock";

const EXAMS = ["waec", "jamb", "neco", "gce"];

export default function LearnDashboard() {
  const { isMobile } = useMobile();
  const { exam = "waec" } = useParams();
  const navigate = useNavigate();
  const activeExam = exam.toLowerCase();
  const studentKey = getStudentKey();
  const studentName = getStudentDisplayName();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subjectQuery, setSubjectQuery] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetchLearnDashboard({ studentKey, exam: activeExam });
      setData(res);
    } catch (err) {
      setError(err.message || "Unable to load your Learn dashboard right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam]);

  const continueSession = data?.continueSession;
  const subjects = (data?.subjects || []).filter((s) =>
    s.name.toLowerCase().includes(subjectQuery.trim().toLowerCase()),
  );
  const recentSessions = data?.recentSessions || [];
  const recommendedRevision = data?.recommendedRevision || [];
  const progress = data?.progressSummary || {};

  const content = (
    <main className="cls-shell" style={isMobile ? undefined : { minHeight: "auto", background: "transparent" }}>
      {isMobile && (
      <header className="cls-topbar">
        <div className="cls-topbar-left">
          <Link to={`/dashboard/${activeExam}`} className="cls-back-btn">
            ← Dashboard
          </Link>
          <Link to="/" className="cls-brand-chip">
            <div className="cls-brand-mark">E</div>
            <div>
              <strong style={{ display: "block", fontSize: "14px" }}>EduDrill AI Classroom</strong>
              <span style={{ fontSize: "11.5px", color: "#64748B" }}>Interactive Learning Hub</span>
            </div>
          </Link>
        </div>

        <div className="cls-topbar-right">
          <span className="cls-exam-pill">{activeExam.toUpperCase()}</span>
          <Link to={`/dashboard/${activeExam}/learn/insights`} className="cls-btn cls-btn-outline cls-btn-sm">
            Learning Insights
          </Link>
        </div>
      </header>
      )}

      <div className="cls-container" style={isMobile ? undefined : { padding: 0, maxWidth: "none" }}>
        {loading && (
          <div className="cls-card" style={{ textAlign: "center", padding: "48px 20px" }}>
            <div className="cls-thinking-bar" style={{ margin: "0 auto 10px" }}>
              <span className="cls-pulse-dot" />
              Loading your classroom...
            </div>
            <p style={{ color: "#64748B", margin: 0, fontSize: "14px" }}>
              Retrieving your recent lessons and learning progress.
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="cls-error-banner">
            <span>{error}</span>
            <button type="button" onClick={loadDashboard} className="cls-btn cls-btn-outline cls-btn-sm">
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* SCREEN A TOP CARD: CONTINUE LEARNING */}
            <section className="cls-continue-hero" aria-label="Continue Learning">
              <div>
                <div className="cls-continue-eyebrow">
                  <span>CONTINUE LEARNING</span>
                  <span>·</span>
                  <span>Welcome, {studentName}</span>
                </div>

                {continueSession ? (
                  <>
                    <h1>{continueSession.topic_title}</h1>
                    <p style={{ marginBottom: "10px" }}>
                      <strong>{continueSession.subject_name}</strong> ({continueSession.exam.toUpperCase()}) · Part{" "}
                      {continueSession.current_part_index} of {continueSession.total_parts_estimated}
                      {continueSession.last_section_title ? ` — ${continueSession.last_section_title}` : ""}
                    </p>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <LearningStateBadge state={continueSession.learning_state} />
                      <span style={{ fontSize: "12.5px", color: "#64748B" }}>
                        {continueSession.sections_completed || 0} teaching section
                        {continueSession.sections_completed === 1 ? "" : "s"} completed
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <h1>Start your private AI-guided lesson</h1>
                    <p>
                      Your AI teacher introduces each concept step by step, checks your understanding in your own words, and adapts whenever you need another angle.
                    </p>
                  </>
                )}
              </div>

              <div style={{ flexShrink: 0, display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {continueSession ? (
                  <Link
                    to={`/dashboard/${continueSession.exam}/subjects/${continueSession.subject_slug}/learn/${continueSession.topic_id}`}
                    className="cls-btn cls-btn-primary"
                  >
                    Continue Learning →
                  </Link>
                ) : (
                  <Link
                    to={`/dashboard/${activeExam}/subjects/english-language/learn`}
                    className="cls-btn cls-btn-primary"
                  >
                    Start with English Language →
                  </Link>
                )}
              </div>
            </section>

            {/* AVAILABLE EXAMINATIONS + LEARNING PROGRESS */}
            <div className="cls-grid-2">
              <section className="cls-card">
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563EB", letterSpacing: "0.7px", textTransform: "uppercase" }}>
                  AVAILABLE EXAMINATIONS
                </span>
                <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#0B2144", margin: "6px 0 12px" }}>
                  Choose Examination Syllabus
                </h2>
                <div className="cls-exam-tabs">
                  {EXAMS.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => navigate(`/dashboard/${ex}/learn`)}
                      className={`cls-exam-tab ${activeExam === ex ? "active" : ""}`}
                    >
                      {ex.toUpperCase()}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: "13px", color: "#64748B", margin: "12px 0 0" }}>
                  All subjects below load verified {activeExam.toUpperCase()} topics and subtopics.
                </p>
              </section>

              <section className="cls-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563EB", letterSpacing: "0.7px", textTransform: "uppercase" }}>
                      LEARNING PROGRESS
                    </span>
                    <h2 style={{ fontSize: "17px", fontWeight: 800, color: "#0B2144", margin: "6px 0 4px" }}>
                      Concept Understanding Snapshot
                    </h2>
                  </div>
                  <Link to={`/dashboard/${activeExam}/learn/insights`} className="cls-btn cls-btn-outline cls-btn-sm">
                    Full Insights →
                  </Link>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "8px", marginTop: "12px" }}>
                  <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: "10px", padding: "10px" }}>
                    <strong style={{ display: "block", fontSize: "20px", color: "#15803D" }}>
                      {progress.demonstrated_understanding || 0}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#166534", fontWeight: 600 }}>Demonstrated</span>
                  </div>
                  <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: "10px", padding: "10px" }}>
                    <strong style={{ display: "block", fontSize: "20px", color: "#B45309" }}>
                      {progress.developing_understanding || 0}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#92400E", fontWeight: 600 }}>Developing</span>
                  </div>
                  <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: "10px", padding: "10px" }}>
                    <strong style={{ display: "block", fontSize: "20px", color: "#1D4ED8" }}>
                      {progress.learning || 0}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#1E40AF", fontWeight: 600 }}>In Progress</span>
                  </div>
                  <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "10px", padding: "10px" }}>
                    <strong style={{ display: "block", fontSize: "20px", color: "#DC2626" }}>
                      {(progress.needs_clarification || 0) + (progress.requires_revision || 0)}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#991B1B", fontWeight: 600 }}>Needs Revision</span>
                  </div>
                </div>
              </section>
            </div>

            {/* RECOMMENDED REVISION AREAS */}
            {recommendedRevision.length > 0 && (
              <section style={{ marginTop: "24px" }}>
                <div className="cls-section-head">
                  <div>
                    <h2>Recommended Revision Areas</h2>
                    <span>Concepts where you requested clarification or had difficulty</span>
                  </div>
                </div>
                <div className="cls-grid-3">
                  {recommendedRevision.map((item) => (
                    <Link
                      key={item.id}
                      to={`/dashboard/${item.exam}/subjects/${item.subject_slug}/learn/${item.topic_id}`}
                      className="cls-card cls-card-hover"
                      style={{ borderColor: "#FECACA" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span className="cls-exam-pill" style={{ background: "#FEF2F2", borderColor: "#FECACA", color: "#DC2626" }}>
                          {item.exam.toUpperCase()} · {item.subject_name || item.subject_slug}
                        </span>
                        <LearningStateBadge state={item.learning_state} />
                      </div>
                      <strong style={{ fontSize: "15px", color: "#0B2144", marginBottom: "4px" }}>
                        {item.concept_name}
                      </strong>
                      <span style={{ fontSize: "12.5px", color: "#64748B", marginBottom: "10px" }}>
                        Topic: {item.topic_title}
                      </span>
                      <span style={{ marginTop: "auto", fontSize: "13px", fontWeight: 700, color: "#DC2626" }}>
                        Revise in Classroom →
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* RECENTLY STUDIED TOPICS */}
            {recentSessions.length > 0 && (
              <section style={{ marginTop: "24px" }}>
                <div className="cls-section-head">
                  <div>
                    <h2>Recently Studied Topics</h2>
                    <span>Pick up right where you paused</span>
                  </div>
                </div>
                <div className="cls-grid-3">
                  {recentSessions.map((sess) => (
                    <Link
                      key={sess.id}
                      to={`/dashboard/${sess.exam}/subjects/${sess.subject_slug}/learn/${sess.topic_id}`}
                      className="cls-card cls-card-hover"
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#2563EB", textTransform: "uppercase" }}>
                          {sess.exam} · {sess.subject_name}
                        </span>
                        <LearningStateBadge state={sess.learning_state} />
                      </div>
                      <h3 style={{ margin: "0 0 6px", fontSize: "15.5px", fontWeight: 800, color: "#0B2144" }}>
                        {sess.topic_title}
                      </h3>
                      <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#64748B" }}>
                        Part {sess.current_part_index} · {sess.sections_completed} section{sess.sections_completed === 1 ? "" : "s"} studied
                      </p>
                      <span style={{ marginTop: "auto", fontSize: "13px", fontWeight: 700, color: "#2563EB" }}>
                        Resume Lesson →
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* SUBJECTS & TOPIC BROWSING */}
            <section style={{ marginTop: "28px" }}>
              <div className="cls-section-head" style={{ flexWrap: "wrap" }}>
                <div>
                  <h2>Browse {activeExam.toUpperCase()} Subjects &amp; Topics</h2>
                  <span>Select a subject to explore its syllabus topics</span>
                </div>
                <input
                  type="search"
                  value={subjectQuery}
                  onChange={(e) => setSubjectQuery(e.target.value)}
                  placeholder="Search subjects..."
                  style={{
                    padding: "9px 14px",
                    borderRadius: "10px",
                    border: "1px solid #CBD5E1",
                    fontSize: "13.5px",
                    minWidth: "220px",
                    background: "#FFFFFF",
                  }}
                />
              </div>

              <div className="cls-grid-3">
                {subjects.map((sub) => {
                  const isAllowed = isProductActivated() || FREE_SUBJECTS.includes(sub.slug);
                  return (
                    <Link
                      key={sub.id}
                      to={isAllowed ? `/dashboard/${activeExam}/subjects/${sub.slug}/learn` : "/activate"}
                      className="cls-card cls-card-hover"
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#64748B" }}>
                          {sub.subject_group}
                        </span>
                        <span className={`cls-state-badge ${isAllowed ? "cls-state-badge--green" : "cls-state-badge--red"}`}>
                          {isAllowed ? "Available" : "Activation Required"}
                        </span>
                      </div>
                      <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 800, color: "#0B2144" }}>
                        {sub.name}
                      </h3>
                      <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#64748B" }}>
                        {sub.topicsStarted > 0
                          ? `${sub.topicsStarted} topic${sub.topicsStarted === 1 ? "" : "s"} started`
                          : "Browse syllabus topics"}
                      </p>
                      <span style={{ marginTop: "auto", fontSize: "13px", fontWeight: 700, color: "#2563EB" }}>
                        {isAllowed ? "Browse Topics →" : "Activate Access →"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );

  if (isMobile) return content;

  return (
    <DesktopShell
      exam={activeExam}
      title={`${activeExam.toUpperCase()} Classroom Hub`}
      activeSection="classroom"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: "Classroom" },
      ]}
      headerActions={
        <Link to={`/dashboard/${activeExam}/learn/insights`} className="d-btn d-btn-secondary d-btn-sm">
          Learning Insights
        </Link>
      }
    >
      {content}
    </DesktopShell>
  );
}
