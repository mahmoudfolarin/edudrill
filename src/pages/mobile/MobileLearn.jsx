import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ActivationLock, FREE_SUBJECTS, isProductActivated } from "../../components/ActivationLock";
import { LearningStateBadge } from "../../components/ClassroomMessageCards";
import "../../styles/classroom.css";
import {
  fetchClassroomTopics,
  getClassroomApiBase,
  getStudentKey,
  formatSubjectLabel,
} from "../../utils/classroomApi";

const EXAMS = ["waec", "jamb", "neco", "gce"];

export default function MobileLearn() {
  const navigate = useNavigate();
  const { exam = "waec", subject } = useParams();
  const activeExam = exam.toLowerCase();
  const studentKey = getStudentKey();

  const [syllabus, setSyllabus] = useState(null);
  const [topics, setTopics] = useState([]);
  const [recentSessions, setRecentSessions] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const subjectName = syllabus?.subject_name || formatSubjectLabel(subject);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const base = getClassroomApiBase();
      const [topicsRes, subjectsRes] = await Promise.all([
        fetchClassroomTopics({ studentKey, exam: activeExam, subject }),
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
      setError(err.message || "Unable to load topics.");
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

  const filteredTopics = topics.filter(
    (t) =>
      !searchQuery.trim() ||
      t.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (t.description || "").toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const latestTopicSession = recentSessions[0] || null;

  return (
    <main className="cls-mobile-shell" style={{ paddingBottom: "40px" }}>
      <header className="cls-mobile-header">
        <Link to={`/dashboard/${activeExam}/subjects/${subject}`} className="cls-back-btn">
          ←
        </Link>
        <div style={{ textAlign: "center", minWidth: 0 }}>
          <strong style={{ display: "block", fontSize: "15px", color: "#0B2144", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {subjectName}
          </strong>
          <span style={{ fontSize: "11px", color: "#64748B", fontWeight: 600 }}>
            {activeExam.toUpperCase()} · Topic Selection
          </span>
        </div>
        <Link to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`} className="cls-btn cls-btn-outline cls-btn-sm">
          Insights
        </Link>
      </header>

      <ActivationLock isAllowed={FREE_SUBJECTS.includes(subject)}>
        <div style={{ padding: "14px" }}>
          <div className="cls-card" style={{ marginBottom: "14px", padding: "14px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "10.5px", fontWeight: 700, color: "#64748B", marginBottom: "4px" }}>
                  EXAM
                </label>
                <select
                  value={activeExam}
                  onChange={(e) => navigate(`/dashboard/${e.target.value}/subjects/${subject}/learn`)}
                  style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px", fontWeight: 700, background: "#FFFFFF" }}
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
                  <label style={{ display: "block", fontSize: "10.5px", fontWeight: 700, color: "#64748B", marginBottom: "4px" }}>
                    SUBJECT
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => {
                      const target = e.target.value;
                      if (!isProductActivated() && !FREE_SUBJECTS.includes(target)) {
                        navigate("/activate");
                        return;
                      }
                      navigate(`/dashboard/${activeExam}/subjects/${target}/learn`);
                    }}
                    style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px", fontWeight: 600, background: "#FFFFFF" }}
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

            {latestTopicSession && (
              <Link
                to={`/dashboard/${activeExam}/subjects/${subject}/learn/${latestTopicSession.topic_id}`}
                style={{
                  marginTop: "12px",
                  padding: "12px",
                  borderRadius: "10px",
                  background: "#EFF6FF",
                  border: "1px solid #BFDBFE",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  textDecoration: "none",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#1D4ED8", display: "block" }}>
                    RESUME PREVIOUS LESSON
                  </span>
                  <strong style={{ fontSize: "13.5px", color: "#0B2144", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {latestTopicSession.topic_title}
                  </strong>
                </div>
                <span style={{ color: "#2563EB", fontWeight: 800, fontSize: "13px", flexShrink: 0 }}>
                  Continue →
                </span>
              </Link>
            )}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics..."
            style={{
              width: "100%",
              padding: "11px 14px",
              borderRadius: "10px",
              border: "1px solid #CBD5E1",
              fontSize: "14px",
              background: "#FFFFFF",
              marginBottom: "14px",
            }}
          />

          {loading && (
            <div className="cls-card" style={{ textAlign: "center", padding: "32px 16px" }}>
              <div className="cls-thinking-bar" style={{ margin: "0 auto" }}>
                <span className="cls-pulse-dot" />
                Loading topics...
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

          {!loading && !error && (
            <div style={{ display: "grid", gap: "12px" }}>
              {filteredTopics.map((topic, index) => (
                <Link
                  key={topic.id}
                  to={`/dashboard/${activeExam}/subjects/${subject}/learn/${topic.id}`}
                  className="cls-card"
                  style={{ textDecoration: "none", color: "inherit", padding: "16px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <span style={{ fontSize: "11.5px", fontWeight: 800, color: "#2563EB" }}>
                      TOPIC {String(topic.topic_order || index + 1).padStart(2, "0")}
                    </span>
                    <LearningStateBadge state={topic.learning_state} />
                  </div>
                  <h3 style={{ margin: "0 0 4px", fontSize: "15.5px", fontWeight: 800, color: "#0B2144" }}>
                    {topic.title}
                  </h3>
                  <p style={{ margin: "0 0 10px", fontSize: "13px", color: "#64748B" }}>
                    {topic.description || "Study with your interactive AI teacher."}
                  </p>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#475569", alignItems: "center" }}>
                    <span>{topic.subtopic_count || 0} subtopics</span>
                    <strong style={{ color: "#2563EB" }}>
                      {topic.learning_state === "not_started" ? "Start →" : "Continue →"}
                    </strong>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </ActivationLock>
    </main>
  );
}
