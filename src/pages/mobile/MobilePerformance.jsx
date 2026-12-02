import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { getUserIdentifier } from "../../utils/userScope";
import MobileHeader from "../../components/mobile/MobileHeader";
import {
  MobileLoadingState,
  MobileErrorState,
  MobileEmptyState,
} from "../../components/mobile/MobileStatusCard";

export default function MobilePerformance() {
  const { exam = "waec", subject } = useParams();
  const [performances, setPerformances] = useState([]);
  const [selectedPerf, setSelectedPerf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPerformances = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const userId = getUserIdentifier();
      const res = await fetch(`/api/user/performance?userId=${encodeURIComponent(userId)}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) {
        throw new Error("Could not load score history");
      }
      const filtered = data
        .filter((p) => p.exam === exam && (!subject || p.subject === subject))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setPerformances(filtered);
    } catch (err) {
      console.error("Error fetching performances:", err);
      setError(
        "We could not load your score history right now. Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, [exam, subject]);

  useEffect(() => {
    loadPerformances();
  }, [loadPerformances]);

  const calculateAverage = () => {
    if (performances.length === 0) return 0;
    const sum = performances.reduce((acc, p) => acc + (p.percentage || 0), 0);
    return Math.round(sum / performances.length);
  };

  const formatTime = (secs) => {
    if (!secs) return "00:00";
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (selectedPerf) {
    return (
      <main className="m-shell m-shell-with-nav">
        <MobileHeader
          title={(selectedPerf.subject || "Exam Result").replace(/-/g, " ")}
          subtitle={new Date(selectedPerf.created_at).toLocaleDateString()}
          onBack={() => setSelectedPerf(null)}
          backLabel="Back to Performance History"
        />

        <div className="m-container" style={{ display: "grid", gap: "16px" }}>
          <section
            style={{
              background: "#0B2144",
              borderRadius: "18px",
              padding: "20px 18px",
              color: "#FFFFFF",
              textAlign: "center",
              display: "grid",
              gap: "8px",
            }}
          >
            <span
              className="m-badge"
              style={{
                width: "fit-content",
                margin: "0 auto",
                background: "rgba(96, 165, 250, 0.22)",
                color: "#DBEAFE",
                border: "none",
              }}
            >
              {selectedPerf.type || "Assessment"}
            </span>
            <div style={{ fontSize: "44px", fontWeight: 900, lineHeight: 1 }}>
              {selectedPerf.percentage}%
            </div>
            <p style={{ margin: 0, fontSize: "14px", color: "#DBEAFE" }}>
              {selectedPerf.score} / {selectedPerf.total} Points &middot; Time:{" "}
              {formatTime(selectedPerf.time_used)}
            </p>
          </section>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "8px",
            }}
          >
            <div className="m-card" style={{ padding: "12px", textAlign: "center" }}>
              <strong style={{ display: "block", fontSize: "19px", color: "#15803D" }}>
                {selectedPerf.correct_count ?? 0}
              </strong>
              <span className="m-support" style={{ fontSize: "12px" }}>Correct</span>
            </div>
            <div className="m-card" style={{ padding: "12px", textAlign: "center" }}>
              <strong style={{ display: "block", fontSize: "19px", color: "#DC2626" }}>
                {selectedPerf.wrong_count ?? 0}
              </strong>
              <span className="m-support" style={{ fontSize: "12px" }}>Wrong</span>
            </div>
            <div className="m-card" style={{ padding: "12px", textAlign: "center" }}>
              <strong style={{ display: "block", fontSize: "19px", color: "#64748B" }}>
                {selectedPerf.unanswered_count ?? 0}
              </strong>
              <span className="m-support" style={{ fontSize: "12px" }}>Skipped</span>
            </div>
          </div>

          <h2 className="m-h2">Review Questions</h2>

          {!selectedPerf.detailed_responses ||
          selectedPerf.detailed_responses.length === 0 ? (
            <MobileEmptyState
              title="No question details saved"
              message="Summary score was saved for this test."
            />
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {selectedPerf.detailed_responses.map((item, i) => {
                // Support both CBT shape ({ question, userAns, correctAns, status }) and legacy shape ({ is_correct, is_answered, question_text, selected, correct })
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
                    className="m-card"
                    style={{
                      borderColor: isCorrect ? "#BBF7D0" : "#FECACA",
                      display: "grid",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "13px", color: "#0B2144" }}>
                        Question {i + 1}
                      </strong>
                      <span
                        className={`m-badge ${
                          isCorrect
                            ? "m-badge-green"
                            : isAnswered
                            ? "m-badge-red"
                            : "m-badge-slate"
                        }`}
                      >
                        {isCorrect ? "Correct" : isAnswered ? "Wrong" : "Skipped"}
                      </span>
                    </div>

                    <div
                      className="m-prose"
                      style={{ fontSize: "14.5px", fontWeight: 600 }}
                      dangerouslySetInnerHTML={{ __html: qText }}
                    />

                    <div style={{ display: "grid", gap: "6px", fontSize: "13.5px" }}>
                      <div className={`m-alert ${isCorrect ? "m-alert-success" : "m-alert-error"}`}>
                        <strong>Your Answer:</strong>{" "}
                        <span dangerouslySetInnerHTML={{ __html: chosen || "None" }} />
                      </div>
                      {!isCorrect && correctVal ? (
                        <div className="m-alert m-alert-info">
                          <strong>Correct Answer:</strong>{" "}
                          <span dangerouslySetInnerHTML={{ __html: correctVal }} />
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title="My Performance"
        subtitle={`${exam.toUpperCase()} scores & progress`}
        backTo={
          subject
            ? `/dashboard/${exam}/subjects/${subject}`
            : `/dashboard/${exam}`
        }
        backLabel="Back"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        {loading ? (
          <MobileLoadingState message="Loading your test history..." />
        ) : error ? (
          <MobileErrorState message={error} onRetry={loadPerformances} />
        ) : (
          <>
            {performances.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                <div className="m-card" style={{ textAlign: "center", padding: "14px" }}>
                  <strong style={{ display: "block", fontSize: "24px", color: "#2563EB" }}>
                    {calculateAverage()}%
                  </strong>
                  <span className="m-support">Average Score</span>
                </div>
                <div className="m-card" style={{ textAlign: "center", padding: "14px" }}>
                  <strong style={{ display: "block", fontSize: "24px", color: "#0B2144" }}>
                    {performances.length}
                  </strong>
                  <span className="m-support">Tests Completed</span>
                </div>
              </div>
            )}

            <h2 className="m-h2">Recent Tests</h2>

            {performances.length === 0 ? (
              <MobileEmptyState
                title="No test history yet"
                message="Finish a past question paper, practice quiz, or CBT exam to track your scores here."
                action={
                  <Link
                    to={`/dashboard/${exam}/cbt`}
                    className="m-btn m-btn-primary m-btn-full"
                  >
                    Take a CBT Test
                  </Link>
                }
              />
            ) : (
              <div style={{ display: "grid", gap: "10px" }}>
                {performances.map((perf, idx) => (
                  <button
                    key={perf.id || idx}
                    type="button"
                    onClick={() => setSelectedPerf(perf)}
                    className="m-card m-card-interactive"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "14px",
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "12px",
                        background: perf.percentage >= 50 ? "#EFF6FF" : "#FEF2F2",
                        color: perf.percentage >= 50 ? "#2563EB" : "#DC2626",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 800,
                        fontSize: "14px",
                        flexShrink: 0,
                      }}
                    >
                      {perf.percentage}%
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3
                        className="m-h3"
                        style={{
                          color: "#0B2144",
                          textTransform: "capitalize",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {(perf.subject || "Exam").replace(/-/g, " ")}
                      </h3>
                      <p className="m-support">
                        <span style={{ color: "#2563EB", fontWeight: 600 }}>{perf.type}</span>{" "}
                        &middot; {new Date(perf.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px" }}>
                      →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
