import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobilePractice from "./mobile/MobilePractice";
import {
  ActivationLock,
  FREE_SUBJECTS,
  isProductActivated,
} from "../components/ActivationLock";
import { DesktopConfirmModal } from "../components/desktop/DesktopDialogs";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";
import { getUserIdentifier } from "../utils/userScope";

function Practice() {
  const { isMobile } = useMobile();
  const navigate = useNavigate();
  const { exam = "waec", subject = "", topicId } = useParams();

  const searchParams = new URLSearchParams(window.location.search);
  const lessonId = searchParams.get("lessonId");

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const backToClassroom = `/dashboard/${exam}/subjects/${subject}/learn/${topicId}`;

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
        throw new Error(data.message || "Failed to load questions");
      }

      setQuestions(data.questions || []);
    } catch (err) {
      console.error("Question loading error:", err);
      setError(
        "We could not load practice questions right now. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, [exam, topicId, lessonId]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  if (isMobile) {
    return <MobilePractice />;
  }

  const isAllowed = isProductActivated() || FREE_SUBJECTS.includes(subject);
  if (!isAllowed) {
    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC" }}>
        <header style={{ height: "64px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0", padding: "0 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Link to={backToClassroom} className="d-btn d-btn-secondary d-btn-sm">
            ← Back to Classroom
          </Link>
          <strong style={{ color: "#0B2144" }}>Topic Practice</strong>
        </header>
        <ActivationLock isAllowed={false} />
      </main>
    );
  }

  if (loading) {
    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", padding: "48px 28px" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <DesktopLoadingCard
            title="Preparing practice questions..."
            message="Loading questions for this topic."
          />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", padding: "48px 28px" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <DesktopErrorCard
            message={error}
            onRetry={fetchQuestions}
            action={
              <Link to={backToClassroom} className="d-btn d-btn-secondary">
                Back to Classroom
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  if (questions.length === 0) {
    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", padding: "48px 28px" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <DesktopEmptyCard
            title="No questions are available for this topic yet"
            message="You can ask the AI Teacher in your classroom to generate an understanding check or quiz you on this topic instead."
            action={
              <Link to={backToClassroom} className="d-btn d-btn-primary">
                ← Return to AI Classroom
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  const calculateScore = () => {
    return questions.reduce((total, question) => {
      if (answers[question.id] === question.correct_answer) {
        return total + 1;
      }
      return total;
    }, 0);
  };

  const submitPractice = async () => {
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    const score = calculateScore();
    const percentage = Math.round((score / questions.length) * 100);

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
      console.error("Error saving performance:", err);
    }
  };

  const restartPractice = () => {
    setAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
  };

  if (submitted) {
    const score = calculateScore();
    const percentage = Math.round((score / questions.length) * 100);

    return (
      <main style={{ minHeight: "100vh", background: "#F8FAFC", paddingBottom: "60px" }}>
        <header style={{ height: "64px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0", padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Link to={backToClassroom} className="d-btn d-btn-secondary d-btn-sm">
            ← Back to AI Classroom
          </Link>
          <button type="button" onClick={restartPractice} className="d-btn d-btn-primary d-btn-sm">
            Try Again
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
              <span className="d-badge" style={{ background: percentage >= 50 ? "#15803D" : "#DC2626", color: "#FFFFFF", border: "none", marginBottom: "8px" }}>
                PRACTICE COMPLETE
              </span>
              <h1 style={{ margin: "0 0 6px 0", fontSize: "28px", fontWeight: 800, color: "#FFFFFF" }}>
                {percentage >= 70 ? "Great work!" : percentage >= 50 ? "Good effort!" : "Keep practising!"}
              </h1>
              <p style={{ margin: 0, color: "#CBD5E1" }}>
                Review each answer and explanation below to lock in what you learned.
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "48px", fontWeight: 900, lineHeight: 1 }}>{percentage}%</div>
              <div style={{ fontSize: "14px", color: "#DBEAFE", fontWeight: 700, marginTop: "4px" }}>
                {score} / {questions.length} Correct
              </div>
            </div>
          </section>

          <h2 className="d-h2">Review Answers &amp; Explanations</h2>

          <div style={{ display: "grid", gap: "14px" }}>
            {questions.map((q, idx) => {
              const uAns = answers[q.id];
              const isCorrect = uAns === q.correct_answer;

              return (
                <article
                  key={q.id}
                  className="d-card"
                  style={{ borderColor: isCorrect ? "#BBF7D0" : "#FECACA", display: "grid", gap: "12px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#0B2144", fontSize: "15px" }}>Question {idx + 1}</strong>
                    <span className={`d-badge ${isCorrect ? "d-badge-green" : uAns ? "d-badge-red" : "d-badge-slate"}`}>
                      {isCorrect ? "Correct" : uAns ? "Incorrect" : "Skipped"}
                    </span>
                  </div>

                  <div className="d-prose" style={{ fontWeight: 600 }} dangerouslySetInnerHTML={{ __html: q.question_text }} />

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
                      <strong>Explanation:</strong> <span dangerouslySetInnerHTML={{ __html: q.explanation }} />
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
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const options = [
    { letter: "A", text: question.option_a },
    { letter: "B", text: question.option_b },
    { letter: "C", text: question.option_c },
    { letter: "D", text: question.option_d },
  ].filter((o) => o.text);

  return (
    <main style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#F8FAFC", overflow: "hidden" }}>
      <header style={{ height: "64px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <button type="button" onClick={() => setShowExitConfirm(true)} className="d-btn d-btn-secondary d-btn-sm">
            ← Leave Practice
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0B2144" }}>Topic Practice</h1>
            <span className="d-support" style={{ fontSize: "12.5px" }}>
              Question {currentIndex + 1} of {questions.length} &middot; {answeredCount} answered
            </span>
          </div>
        </div>

        <button type="button" onClick={() => setShowSubmitConfirm(true)} className="d-btn d-btn-primary d-btn-sm">
          Submit Practice
        </button>
      </header>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px" }}>
          <div style={{ maxWidth: "820px", margin: "0 auto", display: "grid", gap: "20px" }}>
            <article className="d-card" style={{ padding: "28px", display: "grid", gap: "18px" }}>
              <span className="d-badge d-badge-blue" style={{ width: "fit-content" }}>
                Question {currentIndex + 1} of {questions.length}
              </span>

              <div className="d-prose" style={{ fontSize: "17px", fontWeight: 600, color: "#0B2144" }} dangerouslySetInnerHTML={{ __html: question.question_text }} />

              <div style={{ display: "grid", gap: "12px" }}>
                {options.map((opt) => {
                  const selected = answers[question.id] === opt.letter;
                  return (
                    <button
                      key={opt.letter}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: opt.letter }))}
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
                      <span style={{ width: "32px", height: "32px", borderRadius: "8px", background: selected ? "#2563EB" : "#F1F5F9", color: selected ? "#FFFFFF" : "#334155", fontWeight: 800, fontSize: "14px", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {opt.letter}
                      </span>
                      <span className="d-prose" style={{ fontSize: "15.5px", fontWeight: selected ? 700 : 500 }} dangerouslySetInnerHTML={{ __html: opt.text }} />
                    </button>
                  );
                })}
              </div>
            </article>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                disabled={currentIndex === 0}
                className="d-btn d-btn-secondary"
              >
                ← Previous Question
              </button>

              {currentIndex === questions.length - 1 ? (
                <button type="button" onClick={() => setShowSubmitConfirm(true)} className="d-btn d-btn-primary">
                  Submit Practice →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1))}
                  className="d-btn d-btn-primary"
                >
                  Next Question →
                </button>
              )}
            </div>
          </div>
        </div>

        <aside aria-label="Question Navigator" style={{ width: "280px", background: "#FFFFFF", borderLeft: "1px solid #E2E8F0", padding: "18px", overflowY: "auto", flexShrink: 0 }}>
          <h2 className="d-h3" style={{ marginBottom: "8px" }}>Questions Map</h2>
          <p className="d-support" style={{ marginBottom: "14px" }}>Click any number to jump to that question.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "8px" }}>
            {questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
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
        onConfirm={submitPractice}
        title="Submit Topic Practice?"
        message={`You have answered ${answeredCount} out of ${questions.length} questions. Ready to see your score?`}
        confirmLabel="Yes, Check My Score"
        cancelLabel="Keep Checking"
      />

      <DesktopConfirmModal
        open={showExitConfirm}
        onClose={() => setShowExitConfirm(false)}
        onConfirm={() => navigate(backToClassroom)}
        title="Leave Practice Session?"
        message="If you leave now, your answers will not be saved."
        confirmLabel="Yes, Leave Practice"
        cancelLabel="Keep Practising"
        danger
      />
    </main>
  );
}

export default Practice;
