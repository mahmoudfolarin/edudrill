import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getUserIdentifier } from "../../utils/userScope";
import MobileSheet, { MobileConfirmSheet } from "../../components/mobile/MobileSheet";
import {
  MobileLoadingState,
  MobileErrorState,
} from "../../components/mobile/MobileStatusCard";

export default function MobilePastPaper() {
  const { exam, subject, year, paperId } = useParams();
  const navigate = useNavigate();

  const [paper, setPaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [showNavigator, setShowNavigator] = useState(false);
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
          throw new Error(data.message || "Could not load paper");
        }
        if (
          !["authorized", "licensed", "public_domain"].includes(
            data.paper.license_status
          )
        ) {
          throw new Error("This paper is not open yet.");
        }
        setPaper(data.paper);
      } catch (requestError) {
        setError(
          requestError.message ||
            "We could not load this paper right now. Please check your internet connection."
        );
      } finally {
        setLoading(false);
      }
    }
    loadPaper();
  }, [paperId]);

  if (loading) {
    return (
      <main className="m-shell" style={{ padding: "24px 16px" }}>
        <MobileLoadingState message="Opening exam paper..." />
      </main>
    );
  }

  if (error || !paper || !paper.questions || paper.questions.length === 0) {
    return (
      <main className="m-shell" style={{ padding: "24px 16px", display: "grid", gap: "16px", alignContent: "start" }}>
        <MobileErrorState
          title="Paper Unavailable"
          message={error || "Questions for this paper are not available yet."}
        />
        <Link to={backToPapers} className="m-btn m-btn-primary m-btn-full">
          Back to Papers
        </Link>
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
      <main className="m-shell" style={{ paddingBottom: "40px" }}>
        <header className="m-header">
          <div className="m-header-left">
            <Link to={backToPapers} className="m-icon-btn" aria-label="Back to papers">
              ←
            </Link>
            <div className="m-header-title-wrap">
              <h1 className="m-header-title">Paper Result</h1>
              <p className="m-header-subtitle">{paper.paper_title}</p>
            </div>
          </div>
        </header>

        <div className="m-container" style={{ display: "grid", gap: "16px" }}>
          <section
            style={{
              background: "#0B2144",
              color: "#FFFFFF",
              borderRadius: "18px",
              padding: "22px 18px",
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
                background: percentage >= 50 ? "#15803D" : "#DC2626",
                color: "#FFFFFF",
                border: "none",
              }}
            >
              PAPER COMPLETE
            </span>
            <div style={{ fontSize: "48px", fontWeight: 900, lineHeight: 1 }}>
              {percentage}%
            </div>
            <p style={{ margin: 0, fontSize: "16px", color: "#DBEAFE", fontWeight: 700 }}>
              You scored {score} out of {totalQuestions}
            </p>
          </section>

          <div style={{ display: "grid", gap: "10px" }}>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setCurrentIndex(0);
                setSubmitted(false);
              }}
              className="m-btn m-btn-primary m-btn-full"
            >
              Try This Paper Again
            </button>
            <Link to={backToPapers} className="m-btn m-btn-outline m-btn-full">
              Back to Papers
            </Link>
          </div>

          <section style={{ display: "grid", gap: "12px", marginTop: "6px" }}>
            <h2 className="m-h2">Review Questions &amp; Answers</h2>
            {paper.questions.map((q, idx) => {
              const userAns = answers[q.id];
              const isCorrect = userAns === q.correct_answer;

              return (
                <article
                  key={q.id}
                  className="m-card"
                  style={{
                    borderColor: isCorrect ? "#BBF7D0" : "#FECACA",
                    display: "grid",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <strong style={{ fontSize: "13px", color: "#0B2144" }}>
                      Question {idx + 1}
                    </strong>
                    <span className={`m-badge ${isCorrect ? "m-badge-green" : "m-badge-red"}`}>
                      {isCorrect ? "Correct" : userAns ? "Wrong" : "Skipped"}
                    </span>
                  </div>

                  <div
                    className="m-prose"
                    style={{ fontSize: "14.5px", fontWeight: 600 }}
                    dangerouslySetInnerHTML={{ __html: q.question_text }}
                  />

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", fontSize: "13px" }}>
                    <span style={{ color: isCorrect ? "#15803D" : "#DC2626", fontWeight: 700 }}>
                      Your Answer: {userAns || "None"}
                    </span>
                    <span style={{ color: "#15803D", fontWeight: 700 }}>
                      Correct Answer: {q.correct_answer || "N/A"}
                    </span>
                  </div>

                  {q.explanation ? (
                    <div className="m-alert m-alert-info" style={{ fontSize: "13.5px" }}>
                      <strong>Explanation:</strong>{" "}
                      <span dangerouslySetInnerHTML={{ __html: q.explanation }} />
                    </div>
                  ) : null}
                </article>
              );
            })}
          </section>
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
    <main
      className="m-shell"
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <header className="m-header">
        <div className="m-header-left">
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="m-icon-btn"
            aria-label="Exit paper"
          >
            ✕
          </button>
          <div className="m-header-title-wrap">
            <h1 className="m-header-title">{paper.paper_title}</h1>
            <p className="m-header-subtitle">
              Question {currentIndex + 1} of {totalQuestions}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowNavigator(true)}
          className="m-btn m-btn-outline m-btn-sm"
        >
          Grid ({answeredCount}/{totalQuestions})
        </button>
      </header>

      {/* Progress Bar */}
      <div style={{ height: "4px", background: "#E2E8F0", width: "100%", flexShrink: 0 }}>
        <div
          style={{
            height: "100%",
            width: `${((currentIndex + 1) / totalQuestions) * 100}%`,
            background: "#2563EB",
            transition: "width 0.2s ease",
          }}
        />
      </div>

      {/* Scrollable Question Area */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          padding: "16px",
          display: "grid",
          gap: "16px",
          alignContent: "start",
        }}
      >
        <div className="m-card" style={{ display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span className="m-badge m-badge-blue">
              Question {question.question_number || currentIndex + 1}
            </span>
            <span className="m-support">
              {paper.exam} {paper.year}
            </span>
          </div>

          <div
            className="m-prose"
            style={{ fontWeight: 700, fontSize: "16px", color: "#0B2144" }}
            dangerouslySetInnerHTML={{ __html: question.question_text }}
          />
        </div>

        <div style={{ display: "grid", gap: "10px" }}>
          {options.map((opt) => {
            const selected = answers[question.id] === opt.letter;
            return (
              <button
                key={opt.letter}
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [question.id]: opt.letter }))
                }
                aria-pressed={selected}
                style={{
                  minHeight: "52px",
                  background: selected ? "#EFF6FF" : "#FFFFFF",
                  color: "#0F172A",
                  border: `2px solid ${selected ? "#2563EB" : "#CBD5E1"}`,
                  borderRadius: "14px",
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  textAlign: "left",
                  cursor: "pointer",
                  width: "100%",
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: selected ? "#2563EB" : "#F1F5F9",
                    color: selected ? "#FFFFFF" : "#334155",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "14px",
                    flexShrink: 0,
                  }}
                >
                  {opt.letter}
                </div>
                <div
                  className="m-prose"
                  style={{ fontSize: "15px", fontWeight: selected ? 700 : 500, flex: 1 }}
                  dangerouslySetInnerHTML={{ __html: opt.text }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div
        style={{
          padding: "10px 12px calc(10px + env(safe-area-inset-bottom, 0px)) 12px",
          background: "#FFFFFF",
          borderTop: "1px solid #E2E8F0",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => setCurrentIndex((idx) => idx - 1)}
          disabled={currentIndex === 0}
          className="m-btn m-btn-outline"
        >
          ← Previous
        </button>
        {currentIndex === totalQuestions - 1 ? (
          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="m-btn m-btn-primary"
          >
            Submit Paper
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCurrentIndex((idx) => idx + 1)}
            className="m-btn m-btn-primary"
          >
            Next →
          </button>
        )}
      </div>

      {/* Question Navigator Grid Sheet */}
      <MobileSheet
        open={showNavigator}
        onClose={() => setShowNavigator(false)}
        title="Jump to Question"
      >
        <div style={{ display: "grid", gap: "14px" }}>
          <p className="m-support">
            Blue = Answered ({answeredCount}) &middot; Outline = Not answered yet (
            {totalQuestions - answeredCount})
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
              gap: "8px",
            }}
          >
            {paper.questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setShowNavigator(false);
                  }}
                  style={{
                    minHeight: "44px",
                    borderRadius: "10px",
                    fontWeight: 700,
                    fontSize: "14px",
                    border: isCurrent ? "2px solid #0B2144" : "1px solid #CBD5E1",
                    background: isAnswered ? "#2563EB" : "#FFFFFF",
                    color: isAnswered ? "#FFFFFF" : "#0B2144",
                    cursor: "pointer",
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setShowNavigator(false);
              setShowSubmitConfirm(true);
            }}
            className="m-btn m-btn-navy m-btn-full"
          >
            Finish &amp; Submit Paper
          </button>
        </div>
      </MobileSheet>

      <MobileConfirmSheet
        open={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={handleSubmit}
        title="Submit This Paper?"
        message={`You have answered ${answeredCount} out of ${totalQuestions} questions.${
          answeredCount < totalQuestions
            ? ` ${totalQuestions - answeredCount} question(s) are still unanswered.`
            : ""
        } Ready to see your score?`}
        confirmLabel="Yes, Submit Now"
        cancelLabel="Keep Checking"
      />

      <MobileConfirmSheet
        open={showExitConfirm}
        onClose={() => setShowExitConfirm(false)}
        onConfirm={() => navigate(backToPapers)}
        title="Leave This Paper?"
        message="If you leave now, your answers on this paper will not be saved."
        confirmLabel="Yes, Leave"
        cancelLabel="Stay in Paper"
        danger
      />
    </main>
  );
}
