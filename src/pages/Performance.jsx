import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobilePerformance from "./mobile/MobilePerformance";
import DesktopShell from "../components/desktop/DesktopShell";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";
import { getUserIdentifier } from "../utils/userScope";

export default function Performance() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject } = useParams();
  const activeExam = exam.toLowerCase();

  const [performances, setPerformances] = useState([]);
  const [selectedPerf, setSelectedPerf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPerformances = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const userId = getUserIdentifier();
      if (window.desktopApi) {
        const data = await window.desktopApi.getPerformance(userId);
        const filtered = (data || [])
          .filter((p) => p.exam === activeExam && (!subject || p.subject === subject))
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setPerformances(filtered);
        return;
      }
      const res = await fetch(`/api/user/performance?userId=${encodeURIComponent(userId)}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) {
        throw new Error("Could not load score history");
      }
      const filtered = data
        .filter((p) => p.exam === activeExam && (!subject || p.subject === subject))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setPerformances(filtered);
    } catch (err) {
      console.error("Error fetching performances:", err);
      setError("We could not load your performance history right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeExam, subject]);

  useEffect(() => {
    if (!isMobile) {
      loadPerformances();
    }
  }, [isMobile, loadPerformances]);

  if (isMobile) {
    return <MobilePerformance />;
  }

  const calculateAverage = () => {
    if (performances.length === 0) return 0;
    const sum = performances.reduce((acc, p) => acc + (p.percentage || 0), 0);
    return Math.round(sum / performances.length);
  };

  const totalQuestionsAttempted = performances.reduce((acc, p) => acc + (p.total || 0), 0);
  const totalCorrectAnswers = performances.reduce((acc, p) => acc + (p.correct_count ?? p.score ?? 0), 0);

  const formatTime = (secs) => {
    if (!secs) return "00:00";
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const subjectLabel = subject
    ? subject
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
    : null;

  const breadcrumbs = subject
    ? [
      { label: "Dashboard", to: `/dashboard/${activeExam}` },
      { label: "Subjects", to: `/dashboard/${activeExam}/subjects` },
      { label: subjectLabel, to: `/dashboard/${activeExam}/subjects/${subject}` },
      { label: "Performance" },
    ]
    : [
      { label: "Dashboard", to: `/dashboard/${activeExam}` },
      { label: "Performance" },
    ];

  if (selectedPerf) {
    return (
      <DesktopShell
        exam={activeExam}
        title="Test Result Review"
        activeSection="performance"
        breadcrumbs={[
          ...breadcrumbs,
          { label: (selectedPerf.subject || "Review").replace(/-/g, " ") },
        ]}
        headerActions={
          <button
            type="button"
            onClick={() => setSelectedPerf(null)}
            className="d-btn d-btn-secondary d-btn-sm"
          >
            ← Back to Performance History
          </button>
        }
      >
        <div style={{ display: "grid", gap: "20px" }}>
          <section
            className="d-card"
            style={{
              background: "#0B2144",
              color: "#FFFFFF",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "20px",
              padding: "24px 28px",
            }}
          >
            <div>
              <span className="d-badge" style={{ background: "rgba(96, 165, 250, 0.22)", color: "#DBEAFE", border: "none", marginBottom: "8px" }}>
                {selectedPerf.type || "Assessment"}
              </span>
              <h2 style={{ margin: "0 0 6px 0", fontSize: "26px", fontWeight: 800, textTransform: "capitalize", color: "#FFFFFF" }}>
                {(selectedPerf.subject || "Exam").replace(/-/g, " ")}
              </h2>
              <p style={{ margin: 0, fontSize: "14px", color: "#CBD5E1" }}>
                Date: {new Date(selectedPerf.created_at).toLocaleDateString()} &middot; Time Used:{" "}
                {formatTime(selectedPerf.time_used)}
              </p>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "44px", fontWeight: 900, lineHeight: 1 }}>
                {selectedPerf.percentage}%
              </div>
              <div style={{ fontSize: "14px", color: "#DBEAFE", fontWeight: 700, marginTop: "4px" }}>
                Score: {selectedPerf.score} / {selectedPerf.total}
              </div>
            </div>
          </section>

          <div className="d-grid-4">
            <div className="d-card" style={{ padding: "16px" }}>
              <strong style={{ display: "block", fontSize: "22px", color: "#0B2144" }}>{selectedPerf.total}</strong>
              <span className="d-support">Questions Attempted</span>
            </div>
            <div className="d-card" style={{ padding: "16px" }}>
              <strong style={{ display: "block", fontSize: "22px", color: "#15803D" }}>{selectedPerf.correct_count ?? 0}</strong>
              <span className="d-support">Correct Answers</span>
            </div>
            <div className="d-card" style={{ padding: "16px" }}>
              <strong style={{ display: "block", fontSize: "22px", color: "#DC2626" }}>{selectedPerf.wrong_count ?? 0}</strong>
              <span className="d-support">Incorrect Answers</span>
            </div>
            <div className="d-card" style={{ padding: "16px" }}>
              <strong style={{ display: "block", fontSize: "22px", color: "#64748B" }}>{selectedPerf.unanswered_count ?? 0}</strong>
              <span className="d-support">Unanswered</span>
            </div>
          </div>

          <h2 className="d-h2">Question-by-Question Review</h2>

          {!selectedPerf.detailed_responses || selectedPerf.detailed_responses.length === 0 ? (
            <DesktopEmptyCard
              title="No question breakdown saved for this session"
              message="Your final score was recorded, though individual question answers were not stored for this older session."
            />
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {selectedPerf.detailed_responses.map((item, i) => {
                const isCorrect =
                  typeof item.is_correct === "boolean"
                    ? item.is_correct
                    : item.status === "correct";
                const isAnswered =
                  typeof item.is_answered === "boolean"
                    ? item.is_answered
                    : item.status === "correct" || item.status === "wrong";
                const qText =
                  item.question_text ||
                  item.question?.question ||
                  item.question?.question_text ||
                  "Question";
                const chosen = item.selected ?? item.userAns;
                const correctVal = item.correct ?? item.correctAns;

                return (
                  <article
                    key={i}
                    className="d-card"
                    style={{
                      borderColor: isCorrect ? "#BBF7D0" : "#FECACA",
                      display: "grid",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "14px", color: "#0B2144" }}>Question {i + 1}</strong>
                      <span className={`d-badge ${isCorrect ? "d-badge-green" : isAnswered ? "d-badge-red" : "d-badge-slate"}`}>
                        {isCorrect ? "Correct" : isAnswered ? "Incorrect" : "Unanswered"}
                      </span>
                    </div>

                    <div
                      className="d-prose"
                      style={{ fontWeight: 600 }}
                      dangerouslySetInnerHTML={{ __html: qText }}
                    />

                    <div className="d-grid-2">
                      <div className={`d-alert ${isCorrect ? "d-alert-success" : "d-alert-error"}`}>
                        <strong>Your Answer:</strong>{" "}
                        <span dangerouslySetInnerHTML={{ __html: chosen || "Not answered" }} />
                      </div>
                      {!isCorrect && correctVal && (
                        <div className="d-alert d-alert-info">
                          <strong>Correct Answer:</strong>{" "}
                          <span dangerouslySetInnerHTML={{ __html: correctVal }} />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </DesktopShell>
    );
  }

  return (
    <DesktopShell
      exam={activeExam}
      title={subjectLabel ? `${subjectLabel} Performance` : `${activeExam.toUpperCase()} Performance`}
      activeSection="performance"
      breadcrumbs={breadcrumbs}
    >
      <div style={{ display: "grid", gap: "20px" }}>
        <div>
          <h2 className="d-h1" style={{ marginBottom: "6px" }}>
            Your Scores &amp; Progress
          </h2>
          <p className="d-body">
            Every test, past question paper, and topic quiz you finish is recorded here so you can see where to improve.
          </p>
        </div>

        {loading && (
          <DesktopLoadingCard
            title="Loading your test history..."
            message="Retrieving your saved practice and exam results."
          />
        )}

        {!loading && error && (
          <DesktopErrorCard message={error} onRetry={loadPerformances} />
        )}

        {!loading && !error && (
          <>
            {performances.length > 0 && (
              <div className="d-grid-4">
                <div className="d-card" style={{ padding: "16px" }}>
                  <strong style={{ display: "block", fontSize: "24px", color: "#2563EB" }}>
                    {calculateAverage()}%
                  </strong>
                  <span className="d-support" style={{ fontWeight: 700 }}>Average Score</span>
                </div>
                <div className="d-card" style={{ padding: "16px" }}>
                  <strong style={{ display: "block", fontSize: "24px", color: "#0B2144" }}>
                    {performances.length}
                  </strong>
                  <span className="d-support" style={{ fontWeight: 700 }}>Tests &amp; Papers Finished</span>
                </div>
                <div className="d-card" style={{ padding: "16px" }}>
                  <strong style={{ display: "block", fontSize: "24px", color: "#0B2144" }}>
                    {totalQuestionsAttempted}
                  </strong>
                  <span className="d-support" style={{ fontWeight: 700 }}>Total Questions Attempted</span>
                </div>
                <div className="d-card" style={{ padding: "16px" }}>
                  <strong style={{ display: "block", fontSize: "24px", color: "#15803D" }}>
                    {totalCorrectAnswers}
                  </strong>
                  <span className="d-support" style={{ fontWeight: 700 }}>Correct Answers</span>
                </div>
              </div>
            )}

            <h2 className="d-h2">Completed Sessions</h2>

            {performances.length === 0 ? (
              <DesktopEmptyCard
                title="No test results yet"
                message="Finish a past question paper, topic practice, or timed CBT exam to see your score history and review answers here."
                action={
                  <Link to={`/dashboard/${activeExam}/cbt`} className="d-btn d-btn-primary">
                    Take a CBT Practice Test →
                  </Link>
                }
              />
            ) : (
              <div style={{ display: "grid", gap: "12px" }}>
                {performances.map((perf, idx) => (
                  <button
                    key={perf.id || idx}
                    type="button"
                    onClick={() => setSelectedPerf(perf)}
                    className="d-card d-card-link"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "16px",
                      textAlign: "left",
                      width: "100%",
                      padding: "16px 20px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "16px", minWidth: 0 }}>
                      <div
                        style={{
                          width: "52px",
                          height: "52px",
                          borderRadius: "12px",
                          background: perf.percentage >= 50 ? "#EFF6FF" : "#FEF2F2",
                          color: perf.percentage >= 50 ? "#2563EB" : "#DC2626",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: "15px",
                          flexShrink: 0,
                        }}
                      >
                        {perf.percentage}%
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <h3 className="d-h3" style={{ textTransform: "capitalize", marginBottom: "4px" }}>
                          {(perf.subject || "Exam").replace(/-/g, " ")}
                        </h3>
                        <p className="d-support">
                          <span style={{ color: "#2563EB", fontWeight: 700 }}>{perf.type}</span>{" "}
                          &middot; {new Date(perf.created_at).toLocaleDateString()} &middot; Score:{" "}
                          <strong>{perf.score} / {perf.total}</strong>
                        </p>
                      </div>
                    </div>

                    <span style={{ color: "#2563EB", fontWeight: 800, fontSize: "14px", flexShrink: 0 }}>
                      Review Questions →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </DesktopShell>
  );
}
