import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileLearn from "./mobile/MobileLearn";
import { ActivationLock, FREE_SUBJECTS, isProductActivated } from "../components/ActivationLock";
import { LearningStateBadge } from "../components/ClassroomMessageCards";
import "../styles/classroom.css";
import {
  fetchClassroomTopics,
  getClassroomApiBase,
  getStudentKey,
  formatSubjectLabel,
} from "../utils/classroomApi";

const EXAMS = ["waec", "jamb", "neco", "gce"];

export default function Learn() {
  const { isMobile } = useMobile();
  const navigate = useNavigate();
  const { exam = "waec", subject } = useParams();
  const activeExam = exam.toLowerCase();
  const studentKey = getStudentKey();

  const [syllabus, setSyllabus] = useState(null);
  const [topics, setTopics] = useState([]);
  const [recentSessions, setRecentSessions] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const subjectName = syllabus?.subject_name || formatSubjectLabel(subject);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const base = getClassroomApiBase();
      const [topicsRes, subjectsRes] = await Promise.all([
        fetchClassroomTopics({ studentKey, exam: activeExam, subject }).catch(async (err) => {
          if (window.desktopApi) {
            const deskData = await window.desktopApi.getSyllabus(activeExam, subject);
            if (deskData && deskData.topics) {
              return {
                success: true,
                syllabus: deskData.syllabus,
                topics: (deskData.topics || []).map((t) => ({
                  ...t,
                  subtopic_count: t.subtopics?.length || 0,
                  lesson_count: t.lessons?.length || 0,
                  learning_state: "not_started",
                  sections_completed: 0,
                  weak_concept_count: 0,
                })),
                recentTopicSessions: [],
              };
            }
          }
          throw err;
        }),
        fetch(`${base}/api/exams/${activeExam}/subjects`)
          .then((r) => r.json())
          .then((d) => (d?.success ? d.subjects || [] : []))
          .catch(() => []),
      ]);

      setSyllabus(topicsRes.syllabus || null);
      setTopics(topicsRes.topics || []);
      setRecentSessions(topicsRes.recentTopicSessions || []);
      setAvailableSubjects(subjectsRes);
    } catch (err) {
      setError(err.message || "Unable to load topics for this subject.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeExam && subject) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, subject]);

  if (isMobile) {
    return <MobileLearn />;
  }

  const filteredTopics = topics.filter((topic) => {
    const matchesSearch =
      !searchQuery.trim() ||
      topic.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (topic.description || "").toLowerCase().includes(searchQuery.trim().toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === "in_progress") {
      return topic.learning_state !== "not_started";
    }
    if (statusFilter === "needs_revision") {
      return (
        topic.learning_state === "requires_revision" ||
        topic.learning_state === "needs_clarification" ||
        (topic.weak_concept_count || 0) > 0
      );
    }
    if (statusFilter === "not_started") {
      return topic.learning_state === "not_started";
    }
    return true;
  });

  const studiedCount = topics.filter((t) => t.learning_state !== "not_started").length;
  const demonstratedCount = topics.filter((t) => t.learning_state === "demonstrated_understanding").length;
  const latestTopicSession = recentSessions[0] || null;

  return (
    <main className="cls-shell">
      <header className="cls-topbar">
        <div className="cls-topbar-left">
          <Link to={`/dashboard/${activeExam}/subjects/${subject}`} className="cls-back-btn">
            ← {subjectName}
          </Link>
          <Link to={`/dashboard/${activeExam}/learn`} className="cls-brand-chip">
            <div className="cls-brand-mark">E</div>
            <div>
              <strong style={{ display: "block", fontSize: "14px" }}>EduDrill AI Classroom</strong>
              <span style={{ fontSize: "11.5px", color: "#64748B" }}>Topic Selection</span>
            </div>
          </Link>
        </div>

        <div className="cls-topbar-right">
          <Link to={`/dashboard/${activeExam}/learn`} className="cls-btn cls-btn-outline cls-btn-sm">
            Learn Dashboard
          </Link>
          <Link
            to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`}
            className="cls-btn cls-btn-outline cls-btn-sm"
          >
            Learning Insights
          </Link>
        </div>
      </header>

      <ActivationLock isAllowed={FREE_SUBJECTS.includes(subject)}>
        <div className="cls-container">
          {/* SELECTORS & PREVIOUS ACTIVITY */}
          <section className="cls-card" style={{ marginBottom: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "18px", flexWrap: "wrap" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <span className="cls-exam-pill">{activeExam.toUpperCase()}</span>
                  <span style={{ fontSize: "12.5px", color: "#64748B", fontWeight: 600 }}>
                    {syllabus?.syllabus_year || "Verified Syllabus"}
                  </span>
                </div>
                <h1 style={{ margin: "0 0 6px", fontSize: "26px", fontWeight: 800, color: "#0B2144" }}>
                  {subjectName} Topics
                </h1>
                <p style={{ margin: 0, fontSize: "14px", color: "#475569" }}>
                  Choose any topic to enter the interactive AI Classroom. Your teacher introduces one concept at a time and waits for your pace.
                </p>
              </div>

              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
                <div>
                  <label htmlFor="exam-select" style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#64748B", marginBottom: "4px" }}>
                    EXAMINATION
                  </label>
                  <select
                    id="exam-select"
                    value={activeExam}
                    onChange={(e) => navigate(`/dashboard/${e.target.value}/subjects/${subject}/learn`)}
                    style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px", fontWeight: 600, background: "#FFFFFF" }}
                  >
                    {EXAMS.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                {availableSubjects.length > 0 && (
                  <div>
                    <label htmlFor="subject-select" style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#64748B", marginBottom: "4px" }}>
                      SUBJECT
                    </label>
                    <select
                      id="subject-select"
                      value={subject}
                      onChange={(e) => {
                        const target = e.target.value;
                        if (!isProductActivated() && !FREE_SUBJECTS.includes(target)) {
                          navigate("/activate");
                          return;
                        }
                        navigate(`/dashboard/${activeExam}/subjects/${target}/learn`);
                      }}
                      style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px", fontWeight: 600, background: "#FFFFFF", maxWidth: "220px" }}
                    >
                      {availableSubjects.map((sub) => (
                        <option key={sub.slug} value={sub.slug}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            {latestTopicSession && (
              <div
                style={{
                  marginTop: "16px",
                  padding: "14px 16px",
                  borderRadius: "12px",
                  background: "#EFF6FF",
                  border: "1px solid #BFDBFE",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#1D4ED8", textTransform: "uppercase" }}>
                    Previous Learning Activity
                  </span>
                  <div style={{ fontSize: "14.5px", fontWeight: 700, color: "#0B2144", marginTop: "2px" }}>
                    {latestTopicSession.topic_title} · Part {latestTopicSession.current_part_index}
                  </div>
                </div>
                <Link
                  to={`/dashboard/${activeExam}/subjects/${subject}/learn/${latestTopicSession.topic_id}`}
                  className="cls-btn cls-btn-primary cls-btn-sm"
                >
                  Continue Topic →
                </Link>
              </div>
            )}
          </section>

          {/* SEARCH & FILTERS */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${topics.length} ${subjectName} topics...`}
              style={{
                flex: "1 1 280px",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid #CBD5E1",
                fontSize: "14px",
                background: "#FFFFFF",
              }}
            />

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              {[
                { id: "all", label: `All (${topics.length})` },
                { id: "in_progress", label: `Started (${studiedCount})` },
                { id: "needs_revision", label: "Needs Revision" },
                { id: "not_started", label: "Not Started" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`cls-exam-tab ${statusFilter === tab.id ? "active" : ""}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {!loading && !error && (
            <p style={{ fontSize: "13px", color: "#64748B", margin: "0 0 16px" }}>
              Showing <strong>{filteredTopics.length}</strong> of {topics.length} topics ·{" "}
              <strong>{demonstratedCount}</strong> with demonstrated understanding
            </p>
          )}

          {loading && (
            <div className="cls-card" style={{ textAlign: "center", padding: "48px 20px" }}>
              <div className="cls-thinking-bar" style={{ margin: "0 auto 10px" }}>
                <span className="cls-pulse-dot" />
                Loading syllabus topics...
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="cls-error-banner">
              <span>{error}</span>
              <button type="button" onClick={loadData} className="cls-btn cls-btn-outline cls-btn-sm">
                Retry
              </button>
            </div>
          )}

          {!loading && !error && filteredTopics.length === 0 && (
            <div className="cls-card" style={{ textAlign: "center", padding: "40px 20px" }}>
              <strong style={{ display: "block", fontSize: "16px", color: "#0B2144", marginBottom: "6px" }}>
                No matching topics found
              </strong>
              <p style={{ margin: 0, color: "#64748B", fontSize: "13.5px" }}>
                Try clearing your search or switching the status filter.
              </p>
            </div>
          )}

          {!loading && !error && filteredTopics.length > 0 && (
            <div className="cls-grid-3">
              {filteredTopics.map((topic, index) => (
                <Link
                  key={topic.id}
                  to={`/dashboard/${activeExam}/subjects/${subject}/learn/${topic.id}`}
                  className="cls-card cls-card-hover"
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 800, color: "#2563EB" }}>
                      TOPIC {String(topic.topic_order || index + 1).padStart(2, "0")}
                    </span>
                    <LearningStateBadge state={topic.learning_state} />
                  </div>

                  <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: 800, color: "#0B2144", lineHeight: 1.35 }}>
                    {topic.title}
                  </h3>

                  <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#64748B", lineHeight: 1.5 }}>
                    {topic.description || `Explore ${topic.title} step by step with your AI teacher.`}
                  </p>

                  <div style={{ display: "flex", gap: "12px", fontSize: "12px", color: "#475569", marginBottom: "12px", flexWrap: "wrap" }}>
                    <span>{topic.subtopic_count || 0} subtopics</span>
                    {topic.sections_completed > 0 && (
                      <span>· {topic.sections_completed} section{topic.sections_completed === 1 ? "" : "s"} studied</span>
                    )}
                    {(topic.weak_concept_count || 0) > 0 && (
                      <span style={{ color: "#DC2626", fontWeight: 700 }}>
                        · {topic.weak_concept_count} to revise
                      </span>
                    )}
                  </div>

                  <span style={{ marginTop: "auto", fontSize: "13px", fontWeight: 700, color: "#2563EB" }}>
                    {topic.learning_state === "not_started" ? "Start Topic in Classroom →" : "Continue in Classroom →"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </ActivationLock>
    </main>
  );
}
