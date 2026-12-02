import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileClassroom from "./mobile/MobileClassroom";
import { ActivationLock, FREE_SUBJECTS } from "../components/ActivationLock";
import {
  ClassroomMessageCard,
  LearningStateBadge,
  MistakeReportModal,
} from "../components/ClassroomMessageCards";
import "../styles/classroom.css";
import {
  fetchClassroomTopics,
  openClassroomSession,
  interactClassroomSession,
  reportClassroomMistake,
  askClassroomDirect,
  getStudentKey,
  formatSubjectLabel,
} from "../utils/classroomApi";

export default function Classroom() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject, topicId } = useParams();
  const activeExam = exam.toLowerCase();
  const studentKey = getStudentKey();

  const [session, setSession] = useState(null);
  const [topic, setTopic] = useState(null);
  const [subtopics, setSubtopics] = useState([]);
  const [messages, setMessages] = useState([]);
  const [concepts, setConcepts] = useState([]);
  const [allTopics, setAllTopics] = useState([]);
  const [topicFilter, setTopicFilter] = useState("");

  const [initialLoading, setInitialLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);
  const [initialError, setInitialError] = useState("");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [lastFailedRequest, setLastFailedRequest] = useState(null);

  const [composerText, setComposerText] = useState("");
  const [answerText, setAnswerText] = useState("");

  const [reportTarget, setReportTarget] = useState(null);
  const [reporting, setReporting] = useState(false);
  const [reportNotice, setReportNotice] = useState("");

  const streamEndRef = useRef(null);
  const composerRef = useRef(null);
  const prevMsgCountRef = useRef(0);

  const applySessionPayload = (data) => {
    if (data.session) setSession(data.session);
    if (data.topic) setTopic(data.topic);
    if (data.subtopics) setSubtopics(data.subtopics);
    if (Array.isArray(data.messages)) setMessages(data.messages);
    if (Array.isArray(data.concepts)) setConcepts(data.concepts);
  };

  const loadClassroom = async () => {
    setInitialLoading(true);
    setInitialError("");
    setActionError("");
    setLastFailedRequest(null);

    // Load topic list immediately so sidebar & topic title render without waiting for AI generation
    fetchClassroomTopics({ studentKey, exam: activeExam, subject })
      .then((topicsRes) => {
        if (topicsRes?.topics) {
          setAllTopics(topicsRes.topics);
          const matched = topicsRes.topics.find((t) => String(t.id) === String(topicId));
          if (matched) {
            setTopic((prev) => prev || matched);
          }
        }
      })
      .catch(() => { });

    try {
      const sessionRes = await openClassroomSession({
        studentKey,
        exam: activeExam,
        subject,
        topicId: Number(topicId),
      });
      applySessionPayload(sessionRes);
    } catch (err) {
      setInitialError(err.message || "Unable to open the AI Classroom right now.");
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    if (!initialLoading) {
      setSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setSlowLoading(true), 10000);
    return () => clearTimeout(timer);
  }, [initialLoading]);

  useEffect(() => {
    if (!isMobile && topicId) {
      prevMsgCountRef.current = 0;
      loadClassroom();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, subject, topicId, isMobile]);

  useEffect(() => {
    if (messages.length > prevMsgCountRef.current && prevMsgCountRef.current > 0) {
      streamEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    } else if (actionLoading) {
      streamEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length, actionLoading]);

  if (isMobile) {
    return <MobileClassroom />;
  }

  const runAction = async (action, extra = {}) => {
    if (actionLoading) return;

    // Fallback: allow student to interact directly with the AI teacher even if session hasn't initialized
    if (!session && action === "ask_question" && extra.message) {
      const q = extra.message;
      const studentMsg = {
        id: `local-stu-${Date.now()}`,
        role: "student",
        message_type: "student_question",
        plain_text: q,
      };
      setMessages((prev) => [...prev, studentMsg]);
      setComposerText("");
      try {
        setActionLoading(true);
        setActionError("");
        const answer = await askClassroomDirect({
          exam: activeExam,
          subject,
          topic: topic?.title || formatSubjectLabel(subject),
          message: q,
          history: messages.map((m) => ({
            role: m.role === "student" ? "user" : "assistant",
            content: m.plain_text,
          })),
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `local-ai-${Date.now()}`,
            role: "teacher",
            message_type: "explanation",
            structured_payload: {
              title: topic?.title || "AI Teacher Response",
              epistemicLabel: "Teacher Explanation",
              explanation: answer,
              closingPrompt: "Ask another question or click Retry above to load the full lesson session.",
            },
            plain_text: answer,
          },
        ]);
      } catch (err) {
        setActionError(err.message || "Could not reach the AI teacher. Please retry.");
        setComposerText(q);
      } finally {
        setActionLoading(false);
      }
      return;
    }

    if (!session) return;

    const payload = {
      studentKey,
      action,
      ...extra,
    };

    try {
      setActionLoading(true);
      setActionError("");
      setLastFailedRequest(null);

      const res = await interactClassroomSession(session.id, payload);
      applySessionPayload(res);

      // Clear input ONLY after backend confirms success
      if (action === "ask_question") {
        setComposerText("");
      } else if (action === "submit_answer") {
        setAnswerText("");
      }
    } catch (err) {
      setActionError(err.message || "Connection interrupted. Your input has been preserved.");
      setLastFailedRequest({ action, extra });
    } finally {
      setActionLoading(false);
    }
  };

  const handleComposerSubmit = (e) => {
    e.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed || actionLoading) return;
    runAction("ask_question", { message: trimmed });
  };

  const handleAnswerSubmit = (e) => {
    e.preventDefault();
    const trimmed = answerText.trim();
    if (!trimmed || actionLoading) return;
    runAction("submit_answer", { message: trimmed });
  };

  const handleReportSubmit = async (reason) => {
    if (!reportTarget) return;
    try {
      setReporting(true);
      await reportClassroomMistake({
        studentKey,
        sessionId: session?.id,
        messageId: reportTarget.messageId,
        exam: activeExam,
        subject,
        topicId: Number(topicId),
        sectionTitle: reportTarget.sectionTitle,
        reason,
        contentSnapshot: reportTarget.contentSnapshot,
      });
      setReportTarget(null);
      setReportNotice("Thank you — mistake report saved.");
      setTimeout(() => setReportNotice(""), 4000);
    } catch (err) {
      setActionError(err.message || "Could not submit mistake report.");
    } finally {
      setReporting(false);
    }
  };

  const subjectName = session?.subject_name || topic?.subject_name || formatSubjectLabel(subject);
  const awaitingAction = session?.awaiting_action || "student_choice";
  const filteredNavTopics = allTopics.filter(
    (t) => !topicFilter.trim() || t.title.toLowerCase().includes(topicFilter.trim().toLowerCase()),
  );

  return (
    <main className="cls-shell cls-shell--room">
      <header className="cls-topbar">
        <div className="cls-topbar-left">
          <Link to={`/dashboard/${activeExam}/subjects/${subject}/learn`} className="cls-back-btn">
            ← Topics
          </Link>
          <Link to={`/dashboard/${activeExam}/learn`} className="cls-brand-chip">
            <div className="cls-brand-mark">E</div>
            <div>
              <strong style={{ display: "block", fontSize: "14px" }}>EduDrill AI Classroom</strong>
              <span style={{ fontSize: "11.5px", color: "#64748B" }}>
                {subjectName} · {activeExam.toUpperCase()}
              </span>
            </div>
          </Link>
        </div>

        <div className="cls-topbar-right">
          <button
            type="button"
            onClick={() => setLeftOpen((prev) => !prev)}
            className="cls-btn cls-btn-outline cls-btn-sm"
            aria-label={leftOpen ? "Hide topic list" : "Show topic list"}
          >
            {leftOpen ? "Hide Topics" : "Show Topics"}
          </button>
          <button
            type="button"
            onClick={() => setRightOpen((prev) => !prev)}
            className="cls-btn cls-btn-outline cls-btn-sm"
            aria-label={rightOpen ? "Hide progress panel" : "Show progress panel"}
          >
            {rightOpen ? "Hide Progress" : "Show Progress"}
          </button>
          <Link
            to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`}
            className="cls-btn cls-btn-outline cls-btn-sm"
          >
            Learning Insights
          </Link>
          <Link
            to={`/dashboard/${activeExam}/practice?subject=${subject}`}
            className="cls-btn cls-btn-outline cls-btn-sm"
          >
            Practice Questions
          </Link>
        </div>
      </header>

      <ActivationLock isAllowed={FREE_SUBJECTS.includes(subject)}>
        <div
          className="cls-room-wrapper"
          style={{
            gridTemplateColumns: `${leftOpen ? "270px" : "0px"} minmax(0, 1fr) ${rightOpen ? "280px" : "0px"
              }`,
          }}
        >
          {/* LEFT PANEL: Subject, Topic List, Current Topic, Subtopics, Progress */}
          <aside
            className="cls-panel-left"
            aria-label="Course Navigation"
            style={
              leftOpen
                ? undefined
                : { display: "none" }
            }
          >
            <div style={{ marginBottom: "14px" }}>
              <span className="cls-exam-pill" style={{ marginBottom: "8px" }}>
                {activeExam.toUpperCase()} · {subjectName}
              </span>
              <h2 style={{ fontSize: "15px", fontWeight: 800, color: "#0B2144", margin: "6px 0 4px" }}>
                {topic?.title || session?.topic_title || "Classroom Topic"}
              </h2>
              {session && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}>
                  <LearningStateBadge state={session.learning_state} />
                </div>
              )}
            </div>

            {/* Subtopics in this topic */}
            {subtopics.length > 0 && (
              <div style={{ marginBottom: "18px", padding: "12px", background: "#F8FAFC", borderRadius: "10px", border: "1px solid #E2E8F0" }}>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>
                  Topic Outline ({subtopics.length} parts)
                </span>
                <ol style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: "#334155", display: "grid", gap: "5px" }}>
                  {subtopics.map((st, idx) => {
                    const isCurrent = session && idx + 1 === session.current_part_index;
                    return (
                      <li
                        key={st.id}
                        style={{
                          fontWeight: isCurrent ? 700 : 500,
                          color: isCurrent ? "#2563EB" : "#334155",
                        }}
                      >
                        {st.title}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {/* Topic list */}
            <div>
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>
                All {subjectName} Topics
              </span>
              <input
                type="search"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                placeholder="Filter topics..."
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "12.5px",
                  marginBottom: "8px",
                }}
              />
              <div style={{ display: "grid", gap: "4px" }}>
                {filteredNavTopics.map((t, idx) => (
                  <Link
                    key={t.id}
                    to={`/dashboard/${activeExam}/subjects/${subject}/learn/${t.id}`}
                    className={`cls-topic-nav-item ${String(t.id) === String(topicId) ? "active" : ""}`}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748B" }}>
                        {String(t.topic_order || idx + 1).padStart(2, "0")}
                      </span>
                      {t.learning_state && t.learning_state !== "not_started" && (
                        <span
                          style={{
                            width: "7px",
                            height: "7px",
                            borderRadius: "50%",
                            background:
                              t.learning_state === "demonstrated_understanding"
                                ? "#16A34A"
                                : t.learning_state === "requires_revision" || t.learning_state === "needs_clarification"
                                  ? "#DC2626"
                                  : "#2563EB",
                          }}
                          title={t.learning_state}
                        />
                      )}
                    </div>
                    <strong style={{ fontSize: "12.5px", lineHeight: 1.35 }}>{t.title}</strong>
                  </Link>
                ))}
              </div>
            </div>
          </aside>

          {/* MAIN PANEL: AI Teacher Stream, Understanding Check, Controls */}
          <section className="cls-panel-main">
            <div className="cls-room-header">
              <div style={{ minWidth: 0 }}>
                <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563EB", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Private Interactive Lesson · Teach a Little, Then Wait
                </span>
                <h1 style={{ margin: "2px 0 0", fontSize: "18px", fontWeight: 800, color: "#0B2144", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {topic?.title || session?.topic_title || "Loading lesson..."}
                </h1>
              </div>
              {session && (
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                  <span className="cls-exam-pill">
                    Part {session.current_part_index} of {session.total_parts_estimated}
                  </span>
                </div>
              )}
            </div>

            <div className="cls-stream">
              {reportNotice && (
                <div className="cls-subblock cls-subblock--green" style={{ marginTop: 0, maxWidth: "820px" }}>
                  <strong style={{ fontSize: "13px", color: "#15803D" }}>{reportNotice}</strong>
                </div>
              )}

              {initialLoading && (
                <div className="cls-card" style={{ maxWidth: "820px" }}>
                  <div className="cls-thinking-bar">
                    <span className="cls-pulse-dot" />
                    Your teacher is preparing this lesson. This may take a moment.
                  </div>
                  <p style={{ margin: "10px 0 0", fontSize: "14px", color: "#475569" }}>
                    We are setting up step-by-step explanations and examples for <strong>{topic?.title || "this topic"}</strong>. You can also type a question in the box below anytime.
                  </p>
                  {slowLoading && (
                    <div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "13px", color: "#B45309", fontWeight: 600 }}>
                        Taking longer than usual?
                      </span>
                      <button
                        type="button"
                        onClick={loadClassroom}
                        className="cls-btn cls-btn-outline cls-btn-sm"
                      >
                        Retry Loading Lesson
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!initialLoading && initialError && (
                <div className="cls-error-banner" style={{ maxWidth: "820px" }}>
                  <span>{initialError}</span>
                  <button type="button" onClick={loadClassroom} className="cls-btn cls-btn-outline cls-btn-sm">
                    Retry Lesson
                  </button>
                </div>
              )}

              {messages.map((msg, idx) => (
                <ClassroomMessageCard
                  key={msg.id || idx}
                  msg={msg}
                  isLatestActive={idx === messages.length - 1}
                  awaitingAction={awaitingAction}
                  loading={actionLoading}
                  onAction={runAction}
                  onReportMistake={setReportTarget}
                />
              ))}

              {/* SCREEN D: DEDICATED UNDERSTANDING CHECK INPUT */}
              {!initialLoading && !initialError && awaitingAction === "understanding_answer" && (
                <form onSubmit={handleAnswerSubmit} className="cls-check-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <strong style={{ fontSize: "14px", color: "#0B2144" }}>
                      Your Answer (Explain in your own words)
                    </strong>
                    <span style={{ fontSize: "12px", color: "#64748B" }}>
                      Evaluated on understanding, not exact keywords
                    </span>
                  </div>
                  <textarea
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type your explanation here..."
                    rows={3}
                    disabled={actionLoading}
                    className="cls-composer-input"
                    style={{ width: "100%", marginBottom: "10px" }}
                  />
                  <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <button
                      type="submit"
                      disabled={actionLoading || !answerText.trim()}
                      className="cls-btn cls-btn-primary"
                    >
                      {actionLoading ? "Evaluating..." : "Submit Answer"}
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => runAction("simpler")}
                      className="cls-btn cls-btn-outline cls-btn-sm"
                    >
                      Explain it more simply
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => runAction("another_example")}
                      className="cls-btn cls-btn-outline cls-btn-sm"
                    >
                      Give me another example
                    </button>
                  </div>
                </form>
              )}

              {actionLoading && (
                <div className="cls-thinking-bar">
                  <span className="cls-pulse-dot" />
                  Teacher is thinking...
                </div>
              )}

              <div ref={streamEndRef} />
            </div>

            {/* BOTTOM INTERACTION DOCK — always available so the student can interact immediately */}
            <div className="cls-dock">
              {actionError && (
                <div className="cls-error-banner">
                  <span>{actionError}</span>
                  {lastFailedRequest && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => runAction(lastFailedRequest.action, lastFailedRequest.extra)}
                      className="cls-btn cls-btn-outline cls-btn-sm"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {!initialLoading && !initialError && awaitingAction === "student_choice" && (
                <div className="cls-action-chips">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("check_understanding")}
                    className="cls-btn cls-btn-primary"
                  >
                    I understand, check me
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("explain_again")}
                    className="cls-btn cls-btn-outline"
                  >
                    Explain that again
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("another_example")}
                    className="cls-btn cls-btn-outline"
                  >
                    Give me another example
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("simpler")}
                    className="cls-btn cls-btn-outline"
                  >
                    Explain it more simply
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => composerRef.current?.focus()}
                    className="cls-btn cls-btn-outline"
                  >
                    I have a question
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("explore_further")}
                    className="cls-btn cls-btn-outline"
                  >
                    Explore this further
                  </button>
                </div>
              )}

              {!initialLoading && !initialError && awaitingAction === "next_part" && (
                <div className="cls-action-chips">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("next_part")}
                    className="cls-btn cls-btn-primary"
                  >
                    Next Part →
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => runAction("explore_further")}
                    className="cls-btn cls-btn-outline"
                  >
                    Explore this further
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => composerRef.current?.focus()}
                    className="cls-btn cls-btn-outline"
                  >
                    I have a question
                  </button>
                </div>
              )}

              <form onSubmit={handleComposerSubmit} className="cls-composer-row">
                <textarea
                  ref={composerRef}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleComposerSubmit(e);
                    }
                  }}
                  placeholder={`Ask your AI teacher about ${topic?.title || "this topic"}...`}
                  rows={1}
                  disabled={actionLoading}
                  className="cls-composer-input"
                />
                <button
                  type="submit"
                  disabled={actionLoading || !composerText.trim()}
                  className="cls-btn cls-btn-primary"
                >
                  Ask
                </button>
              </form>
            </div>
          </section>

          {/* RIGHT PANEL: Current Section, Learning Progress, Important Concepts, Revision Indicators */}
          <aside
            className="cls-panel-right"
            aria-label="Learning Memory & Progress"
            style={rightOpen ? undefined : { display: "none" }}
          >
            <div className="cls-card" style={{ padding: "14px", marginBottom: "14px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#2563EB", textTransform: "uppercase" }}>
                Current Section
              </span>
              <h3 style={{ margin: "6px 0 4px", fontSize: "15px", fontWeight: 800, color: "#0B2144" }}>
                {session?.last_section_title || topic?.title || "Lesson Start"}
              </h3>
              <p style={{ margin: "0 0 8px", fontSize: "12.5px", color: "#64748B" }}>
                Part {session?.current_part_index || 1} of {session?.total_parts_estimated || 3} ·{" "}
                {session?.sections_completed || 0} completed
              </p>
              {session && <LearningStateBadge state={session.learning_state} />}
            </div>

            <div className="cls-card" style={{ padding: "14px", marginBottom: "14px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "10px" }}>
                Important Concepts
              </span>
              {concepts.length === 0 ? (
                <p style={{ margin: 0, fontSize: "12.5px", color: "#64748B" }}>
                  Concepts covered in this topic will appear here with their understanding states.
                </p>
              ) : (
                <div style={{ display: "grid", gap: "8px" }}>
                  {concepts.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: "10px",
                        borderRadius: "10px",
                        background: c.needs_revision ? "#FEF2F2" : "#F8FAFC",
                        border: `1px solid ${c.needs_revision ? "#FECACA" : "#E2E8F0"}`,
                      }}
                    >
                      <strong style={{ display: "block", fontSize: "13px", color: "#0B2144", marginBottom: "6px" }}>
                        {c.concept_name}
                      </strong>
                      <LearningStateBadge state={c.learning_state} />
                      {c.needs_revision && (
                        <div style={{ marginTop: "6px", fontSize: "11.5px", color: "#DC2626", fontWeight: 600 }}>
                          Flagged for revision
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="cls-card" style={{ padding: "14px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, color: "#64748B", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>
                Next Steps
              </span>
              <div style={{ display: "grid", gap: "8px" }}>
                <Link
                  to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`}
                  className="cls-btn cls-btn-outline cls-btn-sm"
                  style={{ width: "100%" }}
                >
                  View Learning Insights
                </Link>
                <Link
                  to={`/dashboard/${activeExam}/practice?subject=${subject}`}
                  className="cls-btn cls-btn-outline cls-btn-sm"
                  style={{ width: "100%" }}
                >
                  Practice Exam Questions
                </Link>
              </div>
            </div>
          </aside>
        </div>

        <MistakeReportModal
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmit={handleReportSubmit}
          submitting={reporting}
        />
      </ActivationLock>
    </main>
  );
}
