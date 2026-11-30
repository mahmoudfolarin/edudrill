import { useState } from "react";
import { getLearningStateMeta } from "../utils/classroomApi";

export function LearningStateBadge({ state }) {
  const meta = getLearningStateMeta(state);
  return (
    <span className={`cls-state-badge cls-state-badge--${meta.tone}`}>
      {meta.label}
    </span>
  );
}

export function MistakeReportModal({ target, onClose, onSubmit, submitting }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!target) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please describe what looks inaccurate or unclear.");
      return;
    }
    setError("");
    await onSubmit(reason.trim());
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.5)",
        zIndex: 80,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Report a mistake"
    >
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: "16px",
          padding: "22px",
          width: "100%",
          maxWidth: "460px",
          border: "1px solid #E2E8F0",
          boxShadow: "0 20px 35px rgba(11, 33, 68, 0.16)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
            Report a mistake
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "transparent", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748B" }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 12px" }}>
          Section: <strong>{target.sectionTitle || "Teaching section"}</strong>
        </p>

        <form onSubmit={handleSubmit}>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe the factual error, unclear rule, or wrong exam detail..."
            rows={4}
            className="cls-composer-input"
            style={{ width: "100%", marginBottom: "10px" }}
          />
          {error && (
            <p style={{ color: "#DC2626", fontSize: "12.5px", margin: "0 0 10px", fontWeight: 600 }}>
              {error}
            </p>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <button type="button" onClick={onClose} className="cls-btn cls-btn-outline cls-btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cls-btn cls-btn-subtle-red cls-btn-sm">
              {submitting ? "Sending..." : "Submit Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ClassroomMessageCard({
  msg,
  isLatestActive,
  awaitingAction,
  loading,
  onAction,
  onReportMistake,
}) {
  if (msg.role === "student") {
    return (
      <div className="cls-student-msg">
        <div style={{ fontSize: "11px", opacity: 0.85, fontWeight: 700, marginBottom: "3px" }}>
          You
        </div>
        <div>{msg.plain_text}</div>
      </div>
    );
  }

  const p = msg.structured_payload || {};

  // 1. REVISION PROMPT (Step 6)
  if (msg.message_type === "revision_prompt") {
    return (
      <article className="cls-teach-card" style={{ borderLeft: "4px solid #DC2626" }}>
        <div className="cls-teach-card-header">
          <div>
            <span className="cls-state-badge cls-state-badge--red">Optional Revision</span>
            <h3 style={{ margin: "8px 0 4px", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
              {p.title || "Before we begin"}
            </h3>
          </div>
        </div>

        <p style={{ fontSize: "14.5px", color: "#334155", lineHeight: 1.6, margin: "0 0 12px" }}>
          {msg.plain_text}
        </p>

        {p.reason && (
          <div className="cls-subblock cls-subblock--red" style={{ fontSize: "13.5px", color: "#7F1D1D" }}>
            <strong>Previous note on {p.recommendedConcept}:</strong> {p.reason}
          </div>
        )}

        {isLatestActive && awaitingAction === "revision_choice" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "16px" }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => onAction("revise_concept", { conceptName: p.recommendedConcept })}
              className="cls-btn cls-btn-primary"
            >
              Revise &ldquo;{p.recommendedConcept}&rdquo; first
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onAction("skip_revision")}
              className="cls-btn cls-btn-outline"
            >
              Continue to current topic →
            </button>
          </div>
        )}
      </article>
    );
  }

  // 2. STRUCTURED TEACHING SECTION (Step 2)
  if (msg.message_type === "teaching_section") {
    const paragraphs = Array.isArray(p.detailedExplanation?.paragraphs)
      ? p.detailedExplanation.paragraphs
      : p.detailedExplanation
        ? [String(p.detailedExplanation)]
        : [];
    const keyPoints = Array.isArray(p.keyCharacteristicsOrRules) ? p.keyCharacteristicsOrRules : [];
    const examples = Array.isArray(p.academicExamples) ? p.academicExamples : [];
    const examTips = Array.isArray(p.examConsiderations) ? p.examConsiderations : [];

    return (
      <article className="cls-teach-card">
        <div className="cls-teach-card-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span className="cls-exam-pill">PART {msg.part_index || 1}</span>
              {p.conceptName && (
                <span className="cls-state-badge cls-state-badge--blue">{p.conceptName}</span>
              )}
            </div>
            <h3 style={{ margin: "10px 0 4px", fontSize: "19px", fontWeight: 800, color: "#0B2144", lineHeight: 1.3 }}>
              {p.sectionTitle || "Lesson Section"}
            </h3>
            {p.partSummary && (
              <p style={{ margin: 0, fontSize: "13.5px", color: "#64748B" }}>{p.partSummary}</p>
            )}
          </div>

          <button
            type="button"
            className="cls-report-btn"
            onClick={() =>
              onReportMistake({
                messageId: msg.id,
                sectionTitle: p.sectionTitle,
                contentSnapshot: msg.plain_text,
              })
            }
          >
            Report a mistake
          </button>
        </div>

        {/* 1. Introduction */}
        {p.introduction && (
          <p style={{ fontSize: "15px", lineHeight: 1.65, color: "#1E293B", margin: "0 0 10px" }}>
            {p.introduction}
          </p>
        )}

        {/* 2. Familiar Example */}
        {p.familiarExample?.scenario && (
          <div className="cls-subblock cls-subblock--neutral">
            <span className="cls-epistemic-tag cls-epistemic-tag--example">
              {p.familiarExample.epistemicLabel || "Illustrative Example"} · Everyday Analogy
            </span>
            <p style={{ margin: 0, fontSize: "14.5px", lineHeight: 1.6, color: "#1E293B" }}>
              {p.familiarExample.scenario}
            </p>
          </div>
        )}

        {/* 3. Formal Academic Definition */}
        {p.formalDefinition?.definition && (
          <div className="cls-subblock cls-subblock--blue">
            <span className="cls-epistemic-tag cls-epistemic-tag--fact">
              {p.formalDefinition.epistemicLabel || "Established Academic Fact"} · Definition
            </span>
            <p style={{ margin: 0, fontSize: "14.5px", lineHeight: 1.6, color: "#0B2144", fontWeight: 600 }}>
              {p.formalDefinition.definition}
            </p>
          </div>
        )}

        {/* 4. Detailed Explanation */}
        {paragraphs.length > 0 && (
          <div style={{ marginTop: "16px" }}>
            <span className="cls-epistemic-tag">
              {p.detailedExplanation?.epistemicLabel || "Teacher Explanation"} · Deep Dive
            </span>
            {paragraphs.map((para, idx) => (
              <p key={idx} style={{ fontSize: "14.5px", lineHeight: 1.68, color: "#1E293B", margin: "6px 0 10px" }}>
                {para}
              </p>
            ))}
          </div>
        )}

        {/* 5. Key Characteristics / Rules / Classifications */}
        {keyPoints.length > 0 && (
          <div style={{ marginTop: "14px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0B2144", margin: "0 0 10px" }}>
              Key Characteristics &amp; Rules
            </h4>
            <div style={{ display: "grid", gap: "8px" }}>
              {keyPoints.map((item, idx) => {
                const title = typeof item === "string" ? `Point ${idx + 1}` : item.title;
                const detail = typeof item === "string" ? item : item.detail;
                return (
                  <div
                    key={idx}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "10px",
                      background: "#F8FAFC",
                      border: "1px solid #E2E8F0",
                      fontSize: "14px",
                      lineHeight: 1.55,
                    }}
                  >
                    <strong style={{ color: "#0B2144" }}>{title}: </strong>
                    <span style={{ color: "#334155" }}>{detail}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. Academic Examples */}
        {examples.length > 0 && (
          <div style={{ marginTop: "14px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0B2144", margin: "0 0 8px" }}>
              Subject Examples
            </h4>
            <div style={{ display: "grid", gap: "8px" }}>
              {examples.map((ex, idx) => {
                const label = typeof ex === "string" ? "Illustrative Example" : ex.epistemicLabel || "Illustrative Example";
                const text = typeof ex === "string" ? ex : ex.example;
                return (
                  <div key={idx} className="cls-subblock cls-subblock--green" style={{ marginTop: 0 }}>
                    <span className="cls-epistemic-tag cls-epistemic-tag--example">{label}</span>
                    <div style={{ fontSize: "14px", color: "#14532D", lineHeight: 1.55 }}>{text}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. Examination Considerations (Red Accent used sparingly) */}
        {examTips.length > 0 && (
          <div className="cls-subblock cls-subblock--red">
            <div style={{ fontSize: "12px", fontWeight: 800, color: "#DC2626", letterSpacing: "0.4px", textTransform: "uppercase", marginBottom: "6px" }}>
              Examination Considerations
            </div>
            <ul style={{ margin: 0, paddingLeft: "18px", color: "#7F1D1D", fontSize: "13.5px", lineHeight: 1.6 }}>
              {examTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        )}

        {p.uncertaintyNote && String(p.uncertaintyNote).trim() && (
          <div className="cls-subblock cls-subblock--amber" style={{ fontSize: "13px", color: "#78350F" }}>
            <strong>Accuracy Note:</strong> {p.uncertaintyNote}
          </div>
        )}

        {p.closingPrompt && (
          <p style={{ margin: "14px 0 0", fontSize: "13.5px", color: "#2563EB", fontWeight: 600 }}>
            {p.closingPrompt}
          </p>
        )}
      </article>
    );
  }

  // 3. FOLLOW-UP EXPLANATION / QUESTION RESPONSE
  if (msg.message_type === "explanation") {
    return (
      <article className="cls-teach-card">
        <div className="cls-teach-card-header">
          <div>
            <span className="cls-epistemic-tag cls-epistemic-tag--fact">
              {p.epistemicLabel || "Teacher Explanation"}
            </span>
            <h3 style={{ margin: "4px 0 0", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
              {p.title || "Teacher Explanation"}
            </h3>
          </div>
          <button
            type="button"
            className="cls-report-btn"
            onClick={() =>
              onReportMistake({
                messageId: msg.id,
                sectionTitle: p.title || "Teacher Explanation",
                contentSnapshot: msg.plain_text,
              })
            }
          >
            Report a mistake
          </button>
        </div>

        <p style={{ fontSize: "14.5px", lineHeight: 1.65, color: "#1E293B", whiteSpace: "pre-line", margin: 0 }}>
          {p.explanation || msg.plain_text}
        </p>

        {p.example && (
          <div className="cls-subblock cls-subblock--green">
            <span className="cls-epistemic-tag cls-epistemic-tag--example">Illustrative Example</span>
            <div style={{ fontSize: "14px", color: "#14532D", lineHeight: 1.55 }}>{p.example}</div>
          </div>
        )}

        {p.examNote && (
          <div className="cls-subblock cls-subblock--red" style={{ fontSize: "13.5px", color: "#7F1D1D" }}>
            <strong>Exam Focus:</strong> {p.examNote}
          </div>
        )}

        {p.uncertaintyNote && String(p.uncertaintyNote).trim() && (
          <div className="cls-subblock cls-subblock--amber" style={{ fontSize: "13px", color: "#78350F" }}>
            <strong>Accuracy Note:</strong> {p.uncertaintyNote}
          </div>
        )}

        {p.closingPrompt && (
          <p style={{ margin: "12px 0 0", fontSize: "13.5px", color: "#2563EB", fontWeight: 600 }}>
            {p.closingPrompt}
          </p>
        )}
      </article>
    );
  }

  // 4. UNDERSTANDING CHECK QUESTION (SCREEN D)
  if (msg.message_type === "understanding_check") {
    return (
      <article className="cls-check-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <span className="cls-state-badge cls-state-badge--blue">Understanding Check</span>
          {p.conceptName && (
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569" }}>{p.conceptName}</span>
          )}
        </div>
        <h3 style={{ margin: "6px 0 8px", fontSize: "17px", fontWeight: 800, color: "#0B2144", lineHeight: 1.4 }}>
          {p.question || msg.plain_text}
        </h3>
        {p.guidanceHint && (
          <p style={{ margin: 0, fontSize: "13px", color: "#64748B" }}>{p.guidanceHint}</p>
        )}
      </article>
    );
  }

  // 5. EVALUATION & ADAPTIVE TEACHING (SCREEN D + STEP 5)
  if (msg.message_type === "evaluation") {
    const verdict = p.verdict || "partial";
    const isCorrect = verdict === "correct";
    const isPartial = verdict === "partial";
    const understood = Array.isArray(p.understoodPoints) ? p.understoodPoints : [];
    const missing = Array.isArray(p.missingPoints) ? p.missingPoints : [];
    const misconceptions = Array.isArray(p.misconceptions) ? p.misconceptions : [];

    return (
      <article
        className="cls-teach-card"
        style={{
          borderColor: isCorrect ? "#BBF7D0" : isPartial ? "#FDE68A" : "#FECACA",
          borderLeftWidth: "5px",
          borderLeftColor: isCorrect ? "#16A34A" : isPartial ? "#D97706" : "#DC2626",
        }}
      >
        <div className="cls-teach-card-header">
          <div>
            <span
              className={`cls-state-badge ${
                isCorrect
                  ? "cls-state-badge--green"
                  : isPartial
                    ? "cls-state-badge--amber"
                    : "cls-state-badge--red"
              }`}
            >
              {isCorrect ? "Understanding Confirmed" : isPartial ? "Developing Understanding" : "Let's Revisit Together"}
            </span>
            <h3 style={{ margin: "8px 0 0", fontSize: "17px", fontWeight: 800, color: "#0B2144" }}>
              {p.headline || (isCorrect ? "Excellent understanding. You're ready for the next part." : "Not quite. Let's approach this from another angle.")}
            </h3>
          </div>
          <button
            type="button"
            className="cls-report-btn"
            onClick={() =>
              onReportMistake({
                messageId: msg.id,
                sectionTitle: `Assessment: ${p.conceptName || "Concept"}`,
                contentSnapshot: msg.plain_text,
              })
            }
          >
            Report a mistake
          </button>
        </div>

        {p.feedback && (
          <p style={{ fontSize: "14.5px", lineHeight: 1.6, color: "#1E293B", margin: "0 0 10px" }}>
            {p.feedback}
          </p>
        )}

        {understood.length > 0 && (
          <div className="cls-subblock cls-subblock--green" style={{ marginTop: "10px" }}>
            <strong style={{ fontSize: "12.5px", color: "#15803D", display: "block", marginBottom: "4px" }}>
              What you got right:
            </strong>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "#14532D" }}>
              {understood.map((pt, i) => <li key={i}>{pt}</li>)}
            </ul>
          </div>
        )}

        {missing.length > 0 && (
          <div className="cls-subblock cls-subblock--amber" style={{ marginTop: "10px" }}>
            <strong style={{ fontSize: "12.5px", color: "#B45309", display: "block", marginBottom: "4px" }}>
              Key points to include:
            </strong>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "#78350F" }}>
              {missing.map((pt, i) => <li key={i}>{pt}</li>)}
            </ul>
          </div>
        )}

        {misconceptions.length > 0 && (
          <div className="cls-subblock cls-subblock--red" style={{ marginTop: "10px" }}>
            <strong style={{ fontSize: "12.5px", color: "#DC2626", display: "block", marginBottom: "4px" }}>
              Correction to keep in mind:
            </strong>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13.5px", color: "#7F1D1D" }}>
              {misconceptions.map((pt, i) => <li key={i}>{pt}</li>)}
            </ul>
          </div>
        )}

        {p.adaptiveExplanation && (
          <div className="cls-subblock cls-subblock--blue" style={{ marginTop: "12px" }}>
            <span className="cls-epistemic-tag cls-epistemic-tag--fact">Fresh Angle</span>
            <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.6, color: "#0B2144" }}>
              {p.adaptiveExplanation}
            </p>
            {p.differentExample && (
              <p style={{ margin: "10px 0 0", fontSize: "13.5px", lineHeight: 1.55, color: "#1E3A8A" }}>
                <strong>Example:</strong> {p.differentExample}
              </p>
            )}
          </div>
        )}

        {p.followUpQuestion && !isCorrect && (
          <div className="cls-subblock cls-subblock--neutral" style={{ marginTop: "12px", borderColor: "#93C5FD" }}>
            <strong style={{ fontSize: "12px", color: "#1D4ED8", textTransform: "uppercase", letterSpacing: "0.4px", display: "block", marginBottom: "4px" }}>
              Try this check question
            </strong>
            <p style={{ margin: 0, fontSize: "14.5px", fontWeight: 600, color: "#0B2144" }}>
              {p.followUpQuestion}
            </p>
          </div>
        )}

        {isCorrect && isLatestActive && awaitingAction === "next_part" && (
          <div style={{ marginTop: "16px", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => onAction("next_part")}
              className="cls-btn cls-btn-primary"
            >
              Next Part →
            </button>
            <span style={{ fontSize: "13px", color: "#475569" }}>
              Click Next Part whenever you are ready to move on.
            </span>
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="cls-teach-card">
      <p style={{ margin: 0, fontSize: "14.5px", lineHeight: 1.6 }}>{msg.plain_text}</p>
    </article>
  );
}
