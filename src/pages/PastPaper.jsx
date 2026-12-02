import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import { getUserIdentifier } from "../utils/userScope";
import MobilePastPaper from "./mobile/MobilePastPaper";
import { DesktopConfirmModal } from "../components/desktop/DesktopDialogs";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
} from "../components/desktop/DesktopStatusStates";

function PastPaper() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject = "", year = "", paperId } = useParams();
  const navigate = useNavigate();

  const [paper, setPaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const backToPapers = `/dashboard/${exam}/past-questions/${subject}/${year}`;

  useEffect(() => {
    async function loadPaper() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(`/api/past-papers/${paperId}`);
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load paper");
        }
        if (
          !["authorized", "licensed", "public_domain"].includes(
            data.paper.license_status
          )
        ) {
          throw new Error("This paper is not open for practice yet.");
        }
        setPaper(data.paper);
      } catch (requestError) {
        setError(
          requestError.message || "Unable to load this paper right now."
        );
      } finally {
        setLoading(false);
      }
    }
    loadPaper();
  }, [paperId]);

  if (isMobile) return <MobilePastPaper />;

  if (loading) {
    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", padding: "48px 28px" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <DesktopLoadingCard
            title="Loading past paper..."
            message="EduDrill is preparing the questions in their original exam order."
          />
        </div>
      </main>
    );
  }

  if (error || !paper || !paper.questions || paper.questions.length === 0) {
    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", padding: "48px 28px" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto", display: "grid", gap: "16px" }}>
          <DesktopErrorCard
            title="Paper unavailable"
            message={error || "Questions for this paper are not available yet."}
            action={
              <Link to={backToPapers} className="d-btn d-btn-primary">
                Back to Papers
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  const totalQuestions = paper.questions.length;
  const answeredCount = paper.questions.filter((q) => Boolean(answers[q.id])).length;
  const score = paper.questions.reduce(
    (total, item) => total + (answers[item.id] === item.correct_answer ? 1 : 0),
    0
  );

  const handleSubmit = async () => {
    try {
      const percentage = Math.round((score / totalQuestions) * 100);
      await fetch("/api/user/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam,
          subject,
          type: "Past Question Paper",
          topic_id: `${year} - ${paper.paper_title}`,
          score,
          total: totalQuestions,
          percentage,
          user_id: getUserIdentifier(),
        }),
      });
    } catch (err) {
      console.error("Error saving performance:", err);
    }
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (submitted) {
    const percentage = Math.round((score / totalQuestions) * 100);

    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", paddingBottom: "60px" }}>
        <header
          style={{
            height: "64px",
            background: "#FFFFFF",
            borderBottom: "1px solid #E2E8F0",
            padding: "0 32px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link to={backToPapers} className="d-btn d-btn-secondary d-btn-sm">
              ← Back to Papers
            </Link>
            <strong style={{ color: "#0B2144", fontSize: "16px" }}>
              {paper.paper_title} &middot; Results
            </strong>
          </div>
          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setCurrentIndex(0);
              setSubmitted(false);
            }}
            className="d-btn d-btn-primary d-btn-sm"
          >
            Practise Paper Again
          </button>
        </header>

        <div style={{ maxWidth: "960px", margin: "32px auto", padding: "0 24px", display: "grid", gap: "24px" }}>
          <section
            style={{
              background: "#0B2144",
              color: "#FFFFFF",
              borderRadius: "16px",
              padding: "28px 32px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "20px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <span
                className="d-badge"
                style={{
                  background: percentage >= 50 ? "#15803D" : "#DC2626",
                  color: "#FFFFFF",
                  border: "none",
                  marginBottom: "8px",
                }}
              >
                PAPER SUBMITTED
              </span>
              <h1 style={{ margin: "0 0 6px 0", fontSize: "28px", fontWeight: 800, color: "#FFFFFF" }}>
                {paper.paper_title}
              </h1>
              <p style={{ margin: 0, color: "#CBD5E1", fontSize: "15px" }}>
                You answered {score} correctly out of {totalQuestions} questions.
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "48px", fontWeight: 900, lineHeight: 1 }}>
                {percentage}%
              </div>
              <div style={{ fontSize: "14px", color: "#DBEAFE", fontWeight: 700, marginTop: "4px" }}>
                {score} / {totalQuestions} Correct
              </div>
            </div>
          </section>

          <h2 className="d-h2">Review Questions &amp; Explanations</h2>

          <div style={{ display: "grid", gap: "14px" }}>
            {paper.questions.map((q, idx) => {
              const uAns = answers[q.id];
              const isCorrect = uAns === q.correct_answer;

              return (
                <article
                  key={q.id}
                  className="d-card"
                  style={{
                    borderColor: isCorrect ? "#BBF7D0" : "#FECACA",
                    display: "grid",
                    gap: "12px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#0B2144", fontSize: "15px" }}>
                      Question {idx + 1}
                    </strong>
                    <span className={`d-badge ${isCorrect ? "d-badge-green" : uAns ? "d-badge-red" : "d-badge-slate"}`}>
                      {isCorrect ? "Correct" : uAns ? "Incorrect" : "Skipped"}
                    </span>
                  </div>

                  <div
                    className="d-prose"
                    style={{ fontWeight: 600 }}
                    dangerouslySetInnerHTML={{ __html: q.question_text }}
                  />

                  <div className="d-grid-2">
                    <div className={`d-alert ${isCorrect ? "d-alert-success" : "d-alert-error"}`}>
                      <strong>Your Answer:</strong> {uAns || "Not answered"}
                    </div>
                    {!isCorrect && (
                      <div className="d-alert d-alert-info">
                        <strong>Correct Answer:</strong> {q.correct_answer}
                      </div>
                    )}
                  </div>

                  {q.explanation && (
                    <div className="d-alert d-alert-info">
                      <strong>Explanation:</strong>{" "}
                      <span dangerouslySetInnerHTML={{ __html: q.explanation }} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  const question = paper.questions[currentIndex];
  const options = ["a", "b", "c", "d"]
    .map((letter) => ({
      letter: letter.toUpperCase(),
      text: question[`option_${letter}`],
    }))
    .filter((option) => option.text);

  return (
    <main style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#F8FAFC", overflow: "hidden" }}>
      {/* Clean Top Bar */}
      <header
        style={{
          height: "64px",
          background: "#FFFFFF",
          borderBottom: "1px solid #E2E8F0",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0 }}>
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="d-btn d-btn-secondary d-btn-sm"
          >
            ← Leave Paper
          </button>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0B2144", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {paper.paper_title}
            </h1>
            <span className="d-support" style={{ fontSize: "12.5px" }}>
              {paper.exam} {paper.year} &middot; {answeredCount} of {totalQuestions} answered
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSubmitConfirm(true)}
          className="d-btn d-btn-primary d-btn-sm"
        >
          Submit Paper
        </button>
      </header>

      {/* Split Workspace: Question Area + Navigator */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", display: "flex", flexDirection: "column" }}>
          <div style={{ maxWidth: "820px", width: "100%", margin: "0 auto", display: "grid", gap: "20px" }}>
            <article className="d-card" style={{ padding: "28px", display: "grid", gap: "18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <span className="d-badge d-badge-blue">
                  Question {question.question_number || currentIndex + 1} of {totalQuestions}
                </span>
                <span className="d-support">
                  Original Past Paper Order
                </span>
              </div>

              <div
                className="d-prose"
                style={{ fontSize: "17px", fontWeight: 600, color: "#0B2144" }}
                dangerouslySetInnerHTML={{ __html: question.question_text }}
              />

              <div style={{ display: "grid", gap: "12px" }}>
                {options.map((opt) => {
                  const selected = answers[question.id] === opt.letter;
                  return (
                    <button
                      key={opt.letter}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [question.id]: opt.letter,
                        }))
                      }
                      aria-pressed={selected}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        padding: "14px 18px",
                        borderRadius: "12px",
                        border: `2px solid ${selected ? "#2563EB" : "#CBD5E1"}`,
                        background: selected ? "#EFF6FF" : "#FFFFFF",
                        color: "#0F172A",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "8px",
                          background: selected ? "#2563EB" : "#F1F5F9",
                          color: selected ? "#FFFFFF" : "#334155",
                          fontWeight: 800,
                          fontSize: "14px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {opt.letter}
                      </span>
                      <span
                        className="d-prose"
                        style={{ fontSize: "15.5px", fontWeight: selected ? 700 : 500 }}
                        dangerouslySetInnerHTML={{ __html: opt.text }}
                      />
                    </button>
                  );
                })}
              </div>
            </article>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                onClick={() => setCurrentIndex((idx) => idx - 1)}
                disabled={currentIndex === 0}
                className="d-btn d-btn-secondary"
              >
                ← Previous Question
              </button>

              {currentIndex === totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(true)}
                  className="d-btn d-btn-primary"
                >
                  Submit Paper →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((idx) => idx + 1)}
                  className="d-btn d-btn-primary"
                >
                  Next Question →
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Side Question Navigator */}
        <aside
          aria-label="Question Navigator"
          style={{
            width: "300px",
            background: "#FFFFFF",
            borderLeft: "1px solid #E2E8F0",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
          }}
        >
          <div style={{ padding: "18px 20px", borderBottom: "1px solid #E2E8F0" }}>
            <h2 className="d-h3" style={{ marginBottom: "6px" }}>Question Navigator</h2>
            <p className="d-support" style={{ marginBottom: "10px" }}>
              Click any number to jump directly to that question.
            </p>
            <div style={{ display: "flex", gap: "12px", fontSize: "12px", fontWeight: 700, color: "#475569" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: "#2563EB" }} /> Answered
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, border: "1px solid #CBD5E1", background: "#FFF" }} /> Unanswered
              </span>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              display: "grid",
              gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
              gap: "8px",
              alignContent: "start",
            }}
          >
            {paper.questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Question ${idx + 1}${isAnswered ? " (Answered)" : ""}`}
                  style={{
                    height: "38px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    border: isCurrent ? "2px solid #0B2144" : "1px solid #CBD5E1",
                    background: isAnswered ? "#2563EB" : "#FFFFFF",
                    color: isAnswered ? "#FFFFFF" : "#0B2144",
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      <DesktopConfirmModal
        open={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={handleSubmit}
        title="Submit Past Question Paper?"
        message={`You have answered ${answeredCount} out of ${totalQuestions} questions.${
          answeredCount < totalQuestions
            ? ` ${totalQuestions - answeredCount} question(s) are still unanswered.`
            : ""
        } Do you want to submit and check your score?`}
        confirmLabel="Yes, Submit Paper"
        cancelLabel="Keep Checking"
      />

      <DesktopConfirmModal
        open={showExitConfirm}
        onClose={() => setShowExitConfirm(false)}
        onConfirm={() => navigate(backToPapers)}
        title="Leave This Past Paper?"
        message="If you leave now, your answers on this paper will not be saved."
        confirmLabel="Yes, Leave Paper"
        cancelLabel="Stay in Paper"
        danger
      />
    </main>
  );
}

export default PastPaper;
