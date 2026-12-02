import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ActivationLock,
  FREE_SUBJECTS,
  isProductActivated,
} from "../../components/ActivationLock";
import { getUserIdentifier } from "../../utils/userScope";
import MobileSheet, { MobileConfirmSheet } from "../../components/mobile/MobileSheet";
import {
  MobileLoadingState,
  MobileErrorState,
} from "../../components/mobile/MobileStatusCard";

export default function MobilePractice() {
  const { exam = "waec", subject = "", topicId } = useParams();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(window.location.search);
  const lessonId = searchParams.get("lessonId");

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [showNavigator, setShowNavigator] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const backToTopic = `/dashboard/${exam}/subjects/${subject}/learn/${topicId}`;

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      let url = `/api/questions?exam=${exam.toUpperCase()}&topicId=${topicId}`;
      if (lessonId) {
        url = `/api/questions/lesson-practice?lessonId=${lessonId}&exam=${exam.toUpperCase()}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load questions");
      }
      setQuestions(data.questions || []);
    } catch (err) {
      console.error(err);
      setError(
        "We could not load practice questions right now. Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, [exam, topicId, lessonId]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const selectAnswer = (answer) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questions[currentIndex].id]: answer }));
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex((prev) => prev + 1);
  };

  const previousQuestion = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
  };

  const calculateScore = () => {
    return questions.reduce((score, q) => {
      if (answers[q.id] === q.correct_answer) return score + 1;
      return score;
    }, 0);
  };

  const submitPractice = async () => {
    setSubmitted(true);
    const score = calculateScore();
    const percentage = Math.round((score / questions.length) * 100);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      await fetch("/api/user/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam,
          subject,
          type: "Topic Practice",
          topic_id: topicId,
          score,
          total: questions.length,
          percentage,
          user_id: getUserIdentifier(),
        }),
      });
    } catch (err) {
      console.error("Error saving performance", err);
    }
  };

  const restartPractice = () => {
    setAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
  };

  const isAllowed = isProductActivated() || FREE_SUBJECTS.includes(subject);
  if (!isAllowed) {
    return (
      <main className="m-shell" style={{ display: "flex", flexDirection: "column" }}>
        <header className="m-header">
          <div className="m-header-left">
            <Link to={backToTopic} className="m-icon-btn" aria-label="Back to topic">
              ✕
            </Link>
            <h1 className="m-header-title">Topic Practice</h1>
          </div>
        </header>
        <ActivationLock isAllowed={false} />
      </main>
    );
  }

  if (loading) {
    return (
      <main className="m-shell" style={{ padding: "24px 16px" }}>
        <MobileLoadingState message="Loading practice questions..." />
      </main>
    );
  }

  if (error || questions.length === 0) {
    return (
      <main className="m-shell" style={{ padding: "24px 16px", display: "grid", gap: "16px", alignContent: "start" }}>
        <MobileErrorState
          title={error ? "Unable to Load Questions" : "No Practice Questions Yet"}
          message={
            error ||
            "Practice questions have not been added for this topic yet. You can ask the AI Teacher to quiz you instead."
          }
          onRetry={error ? fetchQuestions : undefined}
        />
        <Link to={backToTopic} className="m-btn m-btn-primary m-btn-full">
          Back to AI Classroom
        </Link>
      </main>
    );
  }

  if (submitted) {
    const score = calculateScore();
    const percentage = Math.round((score / questions.length) * 100);

    return (
      <main className="m-shell" style={{ paddingBottom: "40px" }}>
        <header className="m-header">
          <div className="m-header-left">
            <Link to={backToTopic} className="m-icon-btn" aria-label="Back to topic">
              ←
            </Link>
            <div className="m-header-title-wrap">
              <h1 className="m-header-title">Practice Result</h1>
              <p className="m-header-subtitle">Check your score &amp; explanations</p>
            </div>
          </div>
        </header>

        <div className="m-container" style={{ display: "grid", gap: "16px" }}>
          <section
            style={{
              background: "#0B2144",
              borderRadius: "18px",
              padding: "22px 18px",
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
                background: percentage >= 50 ? "#15803D" : "#DC2626",
                color: "#FFFFFF",
                border: "none",
              }}
            >
              {percentage >= 70
                ? "GREAT WORK"
                : percentage >= 50
                ? "GOOD EFFORT"
                : "KEEP PRACTISING"}
            </span>
            <div style={{ fontSize: "48px", fontWeight: 900, lineHeight: 1 }}>
              {percentage}%
            </div>
            <p style={{ margin: 0, fontSize: "16px", color: "#DBEAFE", fontWeight: 700 }}>
              {score} out of {questions.length} correct
            </p>
          </section>

          <div style={{ display: "grid", gap: "10px" }}>
            <button
              type="button"
              onClick={restartPractice}
              className="m-btn m-btn-primary m-btn-full"
            >
              Try Again
            </button>
            <Link to={backToTopic} className="m-btn m-btn-outline m-btn-full">
              Back to AI Classroom
            </Link>
          </div>

          <h2 className="m-h2" style={{ marginTop: "6px" }}>
            Review Your Answers
          </h2>
          <div style={{ display: "grid", gap: "12px" }}>
            {questions.map((q, i) => {
              const uAns = answers[q.id];
              const isCorrect = uAns === q.correct_answer;
              return (
                <article
                  key={q.id}
                  className="m-card"
                  style={{
                    borderColor: isCorrect ? "#BBF7D0" : "#FECACA",
                    display: "grid",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#0B2144", fontSize: "13px" }}>
                      Question {i + 1}
                    </strong>
                    <span className={`m-badge ${isCorrect ? "m-badge-green" : "m-badge-red"}`}>
                      {isCorrect ? "Correct" : uAns ? "Incorrect" : "Skipped"}
                    </span>
                  </div>

                  <div
                    className="m-prose"
                    style={{ fontSize: "14.5px", fontWeight: 600 }}
                    dangerouslySetInnerHTML={{ __html: q.question_text }}
                  />

                  <div style={{ display: "grid", gap: "6px", fontSize: "13.5px" }}>
                    <div className={`m-alert ${isCorrect ? "m-alert-success" : "m-alert-error"}`}>
                      <strong>Your Answer:</strong>{" "}
                      <span dangerouslySetInnerHTML={{ __html: uAns || "Not answered" }} />
                    </div>
                    {!isCorrect && (
                      <div className="m-alert m-alert-info">
                        <strong>Correct Answer:</strong>{" "}
                        <span dangerouslySetInnerHTML={{ __html: q.correct_answer }} />
                      </div>
                    )}
                  </div>

                  {q.explanation && (
                    <div className="m-alert m-alert-info" style={{ fontSize: "13.5px" }}>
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

  const question = questions[currentIndex];
  if (!question) return null;

  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const options = [
    { letter: "A", text: question.option_a },
    { letter: "B", text: question.option_b },
    { letter: "C", text: question.option_c },
    { letter: "D", text: question.option_d },
  ].filter((o) => o.text);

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
            aria-label="Leave practice"
          >
            ✕
          </button>
          <div className="m-header-title-wrap">
            <h1 className="m-header-title">Topic Practice</h1>
            <p className="m-header-subtitle">
              Question {currentIndex + 1} of {questions.length}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowNavigator(true)}
          className="m-btn m-btn-outline m-btn-sm"
        >
          Grid ({answeredCount}/{questions.length})
        </button>
      </header>

      {/* Progress Bar */}
      <div style={{ height: "4px", background: "#E2E8F0", width: "100%", flexShrink: 0 }}>
        <div
          style={{
            height: "100%",
            width: `${((currentIndex + 1) / questions.length) * 100}%`,
            background: "#2563EB",
            transition: "width 0.2s ease",
          }}
        />
      </div>

      {/* Question Area */}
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
          <span className="m-badge m-badge-blue" style={{ width: "fit-content" }}>
            {question.difficulty || "PRACTICE"}
          </span>
          <div
            className="m-prose"
            style={{ fontSize: "16px", fontWeight: 700, color: "#0B2144" }}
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
                onClick={() => selectAnswer(opt.letter)}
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

      {/* Bottom Nav */}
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
          onClick={previousQuestion}
          disabled={currentIndex === 0}
          className="m-btn m-btn-outline"
        >
          ← Previous
        </button>
        {currentIndex === questions.length - 1 ? (
          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="m-btn m-btn-primary"
          >
            Submit Practice
          </button>
        ) : (
          <button
            type="button"
            onClick={nextQuestion}
            className="m-btn m-btn-primary"
          >
            Next →
          </button>
        )}
      </div>

      <MobileSheet
        open={showNavigator}
        onClose={() => setShowNavigator(false)}
        title="Questions Map"
      >
        <div style={{ display: "grid", gap: "14px" }}>
          <p className="m-support">
            Blue = Answered ({answeredCount}) &middot; Outline = Not answered yet (
            {questions.length - answeredCount})
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
              gap: "8px",
            }}
          >
            {questions.map((q, idx) => {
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
            Submit Answers
          </button>
        </div>
      </MobileSheet>

      <MobileConfirmSheet
        open={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={submitPractice}
        title="Submit Practice?"
        message={`You have answered ${answeredCount} out of ${questions.length} questions. Ready to see your score?`}
        confirmLabel="Yes, Check My Score"
        cancelLabel="Keep Checking"
      />

      <MobileConfirmSheet
        open={showExitConfirm}
        onClose={() => setShowExitConfirm(false)}
        onConfirm={() => navigate(backToTopic)}
        title="Leave Practice?"
        message="If you leave now, your answers will not be saved."
        confirmLabel="Yes, Leave"
        cancelLabel="Continue Practice"
        danger
      />
    </main>
  );
}
