import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import DesktopShell from "../components/desktop/DesktopShell";
import "../styles/classroom.css";
import {
  fetchLearningInsights,
  getStudentKey,
  formatSubjectLabel,
} from "../utils/classroomApi";
import { LearningStateBadge } from "../components/ClassroomMessageCards";

export default function LearningInsights() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject } = useParams();
  const studentKey = getStudentKey();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInsights = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetchLearningInsights({ studentKey, exam, subject });
      setData(res);
    } catch (err) {
      setError(err.message || "Unable to load learning insights.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam, subject]);

  const summary = data?.summary || {};
  const weakConcepts = data?.weakConcepts || [];
  const subjectProgress = data?.subjectProgress || [];
  const recentAssessments = data?.recentAssessments || [];
  const recentSessions = data?.recentSessions || [];

  const backTo = subject
    ? `/dashboard/${exam}/subjects/${subject}/learn`
    : `/dashboard/${exam}/learn`;

  const content = (
    <main className="cls-shell" style={isMobile ? undefined : { minHeight: "auto", background: "transparent" }}>
      {isMobile && (
      <header className="cls-topbar">
        <div className="cls-topbar-left">
          <Link to={backTo} className="cls-back-btn">
            ← Back to {subject ? formatSubjectLabel(subject) : "Learn"}
          </Link>
          <div className="cls-brand-chip">
            <div className="cls-brand-mark">E</div>
            <div>
              <strong style={{ display: "block", fontSize: "14px" }}>Learning Insights</strong>
              <span style={{ fontSize: "11.5px", color: "#64748B" }}>
                Concept Understanding &amp; Revision Tracker
              </span>
            </div>
          </div>
        </div>
        <div className="cls-topbar-right">
          <span className="cls-exam-pill">{exam.toUpperCase()}</span>
          <Link to={`/dashboard/${exam}/learn`} className="cls-btn cls-btn-outline cls-btn-sm">
            Learn Hub
          </Link>
        </div>
      </header>
      )}

      <div className="cls-container" style={isMobile ? undefined : { padding: 0, maxWidth: "none" }}>
        {loading && (
          <div className="cls-card" style={{ textAlign: "center", padding: "48px 20px" }}>
            <div className="cls-thinking-bar" style={{ margin: "0 auto" }}>
              <span className="cls-pulse-dot" />
              Compiling your learning insights...
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="cls-error-banner">
            <span>{error}</span>
            <button type="button" onClick={loadInsights} className="cls-btn cls-btn-outline cls-btn-sm">
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* OVERVIEW CARDS */}
            <section className="cls-grid-3" style={{ marginBottom: "24px" }}>
              <div className="cls-card">
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748B", textTransform: "uppercase" }}>
                  Topics &amp; Sections Studied
                </span>
                <div style={{ fontSize: "30px", fontWeight: 800, color: "#0B2144", margin: "6px 0 2px" }}>
                  {summary.topicsStudied || 0} topics
                </div>
                <span style={{ fontSize: "13px", color: "#475569" }}>
                  {summary.sectionsCompleted || 0} teaching sections completed across{" "}
                  {summary.subjectsStudied || 0} subject{summary.subjectsStudied === 1 ? "" : "s"}
                </span>
              </div>

              <div className="cls-card">
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#15803D", textTransform: "uppercase" }}>
                  Understanding Confirmed
                </span>
                <div style={{ fontSize: "30px", fontWeight: 800, color: "#15803D", margin: "6px 0 2px" }}>
                  {summary.demonstrated_understanding || 0} concepts
                </div>
                <span style={{ fontSize: "13px", color: "#475569" }}>
                  {summary.developing_understanding || 0} developing · {summary.assessmentsCompleted || 0} checks answered
                </span>
              </div>

              <div className="cls-card" style={{ borderColor: weakConcepts.length > 0 ? "#FECACA" : "#E2E8F0" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#DC2626", textTransform: "uppercase" }}>
                  Revision Priority
                </span>
                <div style={{ fontSize: "30px", fontWeight: 800, color: "#DC2626", margin: "6px 0 2px" }}>
                  {weakConcepts.length} concepts
                </div>
                <span style={{ fontSize: "13px", color: "#475569" }}>
                  {weakConcepts.length > 0
                    ? "Concepts needing clarification or another approach"
                    : "No flagged weak concepts yet."}
                </span>
              </div>
            </section>

            {/* UNDERSTANDING DISTRIBUTION (Meaningful visual bars, not misleading %) */}
            <section className="cls-card" style={{ marginBottom: "24px" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
                Concept Understanding Breakdown
              </h2>
              <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748B" }}>
                EduDrill tracks whether you can explain concepts in your own words—not just whether you opened a page.
              </p>

              <div style={{ display: "grid", gap: "10px" }}>
                {[
                  { key: "demonstrated_understanding", label: "Demonstrated understanding", count: summary.demonstrated_understanding || 0, color: "#16A34A", bg: "#F0FDF4" },
                  { key: "developing_understanding", label: "Developing understanding", count: summary.developing_understanding || 0, color: "#D97706", bg: "#FFFBEB" },
                  { key: "learning", label: "Currently learning", count: summary.learning || 0, color: "#2563EB", bg: "#EFF6FF" },
                  { key: "needs_clarification", label: "Needs clarification", count: summary.needs_clarification || 0, color: "#DC2626", bg: "#FEF2F2" },
                  { key: "requires_revision", label: "Requires revision", count: summary.requires_revision || 0, color: "#991B1B", bg: "#FEF2F2" },
                ].map((row) => {
                  const total = Math.max(summary.conceptsTracked || 1, 1);
                  const widthPct = summary.conceptsTracked ? Math.max(4, Math.round((row.count / total) * 100)) : 0;
                  return (
                    <div key={row.key} style={{ display: "grid", gridTemplateColumns: "210px 1fr 70px", alignItems: "center", gap: "12px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>{row.label}</span>
                      <div style={{ height: "10px", background: "#F1F5F9", borderRadius: "999px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${row.count > 0 ? widthPct : 0}%`, background: row.color, borderRadius: "999px" }} />
                      </div>
                      <strong style={{ fontSize: "13px", color: "#0B2144", textAlign: "right" }}>{row.count}</strong>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* WEAK CONCEPTS & REVISION RECOMMENDATIONS */}
            <section style={{ marginBottom: "24px" }}>
              <div className="cls-section-head">
                <div>
                  <h2>Weak Concepts &amp; Revision Recommendations</h2>
                  <span>Review these concepts directly with the AI teacher</span>
                </div>
              </div>

              {weakConcepts.length === 0 ? (
                <div className="cls-card">
                  <p style={{ margin: 0, fontSize: "14px", color: "#475569" }}>
                    No weak concepts flagged right now. Complete understanding checks inside any topic to build your personal revision list.
                  </p>
                </div>
              ) : (
                <div className="cls-grid-2">
                  {weakConcepts.map((wc) => (
                    <div key={wc.id} className="cls-card" style={{ borderColor: "#FECACA" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                        <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748B" }}>
                          {wc.exam.toUpperCase()} · {wc.subject_name || wc.subject_slug}
                        </span>
                        <LearningStateBadge state={wc.learning_state} />
                      </div>
                      <h3 style={{ margin: "0 0 4px", fontSize: "16px", fontWeight: 800, color: "#0B2144" }}>
                        {wc.concept_name}
                      </h3>
                      <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#64748B" }}>
                        Topic: {wc.topic_title}
                      </p>
                      {(wc.last_misconception || wc.last_assessment_feedback) && (
                        <div className="cls-subblock cls-subblock--red" style={{ marginTop: 0, marginBottom: "12px", fontSize: "13px", color: "#7F1D1D" }}>
                          {wc.last_misconception || wc.last_assessment_feedback}
                        </div>
                      )}
                      <Link
                        to={`/dashboard/${wc.exam}/subjects/${wc.subject_slug}/learn/${wc.topic_id}`}
                        className="cls-btn cls-btn-primary cls-btn-sm"
                      >
                        Revise in Classroom →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SUBJECT BREAKDOWN & RECENT HISTORY */}
            <div className="cls-grid-2">
              <section className="cls-card">
                <h2 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
                  Subjects Studied
                </h2>
                {subjectProgress.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#64748B" }}>
                    Start any subject in Classroom to see concept mastery across subjects.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {subjectProgress.map((sp) => (
                      <Link
                        key={`${sp.exam}-${sp.subject_slug}`}
                        to={`/dashboard/${sp.exam}/subjects/${sp.subject_slug}/learn`}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "10px",
                          border: "1px solid #E2E8F0",
                          textDecoration: "none",
                          color: "inherit",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <strong style={{ display: "block", fontSize: "14px", color: "#0B2144" }}>
                            {sp.subject_name} ({sp.exam.toUpperCase()})
                          </strong>
                          <span style={{ fontSize: "12.5px", color: "#64748B" }}>
                            {sp.demonstrated} demonstrated · {sp.developing} developing · {sp.needsAttention} need attention
                          </span>
                        </div>
                        <span style={{ color: "#2563EB", fontWeight: 700 }}>→</span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <section className="cls-card">
                <h2 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
                  Recent Learning History
                </h2>
                {recentSessions.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "#64748B" }}>
                    No recent sessions yet.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {recentSessions.slice(0, 6).map((sess) => (
                      <Link
                        key={sess.id}
                        to={`/dashboard/${sess.exam}/subjects/${sess.subject_slug}/learn/${sess.topic_id}`}
                        style={{
                          padding: "12px 14px",
                          borderRadius: "10px",
                          border: "1px solid #E2E8F0",
                          textDecoration: "none",
                          color: "inherit",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", fontSize: "14px", color: "#0B2144", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {sess.topic_title}
                          </strong>
                          <span style={{ fontSize: "12px", color: "#64748B" }}>
                            {sess.subject_name} · Part {sess.current_part_index}
                          </span>
                        </div>
                        <LearningStateBadge state={sess.learning_state} />
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* RECENT UNDERSTANDING CHECKS */}
            {recentAssessments.length > 0 && (
              <section className="cls-card" style={{ marginTop: "24px" }}>
                <h2 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
                  Recent Understanding Checks
                </h2>
                <div style={{ display: "grid", gap: "10px" }}>
                  {recentAssessments.slice(0, 6).map((a) => (
                    <div key={a.id} style={{ padding: "12px 14px", borderRadius: "10px", background: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginBottom: "4px" }}>
                        <strong style={{ fontSize: "13.5px", color: "#0B2144" }}>
                          {a.concept_name || a.topic_title} ({a.subject_name})
                        </strong>
                        <span
                          className={`cls-state-badge ${
                            a.verdict === "correct"
                              ? "cls-state-badge--green"
                              : a.verdict === "partial"
                                ? "cls-state-badge--amber"
                                : "cls-state-badge--red"
                          }`}
                        >
                          {a.verdict === "correct" ? "Understood" : a.verdict === "partial" ? "Partial" : "Needs another angle"}
                        </span>
                      </div>
                      <p style={{ margin: "0 0 4px", fontSize: "13px", color: "#334155" }}>
                        <strong>Q:</strong> {a.question_text}
                      </p>
                      <p style={{ margin: 0, fontSize: "12.5px", color: "#64748B" }}>
                        <strong>Feedback:</strong> {a.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );

  if (isMobile) return content;

  const crumbs = [
    { label: "Dashboard", to: `/dashboard/${exam}` },
    { label: "Classroom", to: `/dashboard/${exam}/learn` },
    ...(subject
      ? [{ label: formatSubjectLabel(subject), to: `/dashboard/${exam}/subjects/${subject}/learn` }]
      : []),
    { label: "Learning Insights" },
  ];

  return (
    <DesktopShell
      exam={exam}
      title="Learning Insights & Revision Tracker"
      activeSection="classroom"
      breadcrumbs={crumbs}
      headerActions={
        <Link to={backTo} className="d-btn d-btn-secondary d-btn-sm">
          ← Back to {subject ? formatSubjectLabel(subject) : "Classroom"}
        </Link>
      }
    >
      {content}
    </DesktopShell>
  );
}
