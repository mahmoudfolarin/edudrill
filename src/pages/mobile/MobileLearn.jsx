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
    <main className="m-shell m-shell-with-nav">
      <header className="m-header">
        <div className="m-header-left">
          <Link to={`/dashboard/${activeExam}/subjects/${subject}`} className="m-icon-btn" aria-label="Back to subject">
            ←
          </Link>
          <div className="m-header-title-wrap">
            <h1 className="m-header-title">{subjectName}</h1>
            <p className="m-header-subtitle">{activeExam.toUpperCase()} &middot; Choose a Topic</p>
          </div>
        </div>
        <Link to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`} className="m-btn m-btn-outline m-btn-sm">
          Progress
        </Link>
      </header>

      <ActivationLock isAllowed={FREE_SUBJECTS.includes(subject)}>
        <div className="m-container" style={{ display: "grid", gap: "14px" }}>
          <div className="m-card" style={{ padding: "14px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "10px" }}>
              <div>
                <label htmlFor="m-learn-exam" className="m-label" style={{ fontSize: "12px" }}>
                  Exam
                </label>
                <select
                  id="m-learn-exam"
                  value={activeExam}
                  onChange={(e) => navigate(`/dashboard/${e.target.value}/subjects/${subject}/learn`)}
                  className="m-select"
                  style={{ padding: "8px 10px", fontSize: "14px" }}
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
                  <label htmlFor="m-learn-subject" className="m-label" style={{ fontSize: "12px" }}>
                    Subject
                  </label>
                  <select
                    id="m-learn-subject"
                    value={subject}
                    onChange={(e) => {
                      const target = e.target.value;
                      if (!isProductActivated() && !FREE_SUBJECTS.includes(target)) {
                        navigate("/activate");
                        return;
                      }
                      navigate(`/dashboard/${activeExam}/subjects/${target}/learn`);
                    }}
                    className="m-select"
                    style={{ padding: "8px 10px", fontSize: "14px" }}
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
                  borderRadius: "12px",
                  background: "#EFF6FF",
                  border: "1px solid #BFDBFE",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  textDecoration: "none",
                  minHeight: "48px",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#1D4ED8", display: "block" }}>
                    CONTINUE PREVIOUS LESSON
                  </span>
                  <strong style={{ fontSize: "14px", color: "#0B2144", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {latestTopicSession.topic_title}
                  </strong>
                </div>
                <span style={{ color: "#2563EB", fontWeight: 800, fontSize: "13px", flexShrink: 0 }}>
                  Resume →
                </span>
              </Link>
            )}
          </div>

          <div>
            <label htmlFor="m-learn-search" className="m-label">
              Find a topic
            </label>
            <input
              id="m-learn-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics..."
              className="m-input"
            />
          </div>

          {loading && (
            <div className="m-card" style={{ textAlign: "center", padding: "28px 16px" }}>
              <div className="cls-thinking-bar" style={{ margin: "0 auto" }}>
                <span className="cls-pulse-dot" />
                Loading topics...
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="m-alert m-alert-error" style={{ display: "grid", gap: "10px" }}>
              <span>We could not load topics right now. Please check your internet connection and try again.</span>
              <button type="button" onClick={loadData} className="m-btn m-btn-danger m-btn-sm m-btn-full">
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && (
            <div style={{ display: "grid", gap: "12px" }}>
              {filteredTopics.map((topic, index) => (
                <Link
                  key={topic.id}
                  to={`/dashboard/${activeExam}/subjects/${subject}/learn/${topic.id}`}
                  className="m-card m-card-interactive"
                  style={{ textDecoration: "none", color: "inherit", padding: "16px", display: "grid", gap: "6px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "12px", fontWeight: 800, color: "#2563EB" }}>
                      TOPIC {String(topic.topic_order || index + 1).padStart(2, "0")}
                    </span>
                    <LearningStateBadge state={topic.learning_state} />
                  </div>
                  <h3 className="m-h3" style={{ color: "#0B2144" }}>
                    {topic.title}
                  </h3>
                  <p className="m-support">
                    {topic.description || "Study with your interactive AI teacher."}
                  </p>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#475569", alignItems: "center", marginTop: "4px" }}>
                    <span>{topic.subtopic_count || 0} subtopics</span>
                    <strong style={{ color: "#2563EB" }}>
                      {topic.learning_state === "mastered"
                        ? "Review Lesson →"
                        : topic.learning_state === "not_started"
                        ? "Start Lesson →"
                        : "Continue Lesson →"}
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
