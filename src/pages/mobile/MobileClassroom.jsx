import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ActivationLock, FREE_SUBJECTS } from "../../components/ActivationLock";
import {
  ClassroomMessageCard,
  LearningStateBadge,
  MistakeReportModal,
} from "../../components/ClassroomMessageCards";
import "../../styles/classroom.css";
import {
  fetchClassroomTopics,
  openClassroomSession,
  interactClassroomSession,
  reportClassroomMistake,
  askClassroomDirect,
  getStudentKey,
  formatSubjectLabel,
} from "../../utils/classroomApi";

export default function MobileClassroom() {
  const { exam = "waec", subject, topicId } = useParams();
  const activeExam = exam.toLowerCase();
  const studentKey = getStudentKey();

  const [session, setSession] = useState(null);
  const [topic, setTopic] = useState(null);
  const [messages, setMessages] = useState([]);
  const [concepts, setConcepts] = useState([]);
  const [allTopics, setAllTopics] = useState([]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState("");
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
    if (Array.isArray(data.messages)) setMessages(data.messages);
    if (Array.isArray(data.concepts)) setConcepts(data.concepts);
  };

  const loadClassroom = async () => {
    setInitialLoading(true);
    setInitialError("");
    setActionError("");
    setLastFailedRequest(null);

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
    if (topicId) {
      prevMsgCountRef.current = 0;
      setDrawerOpen(false);
      loadClassroom();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, subject, topicId]);

  useEffect(() => {
    if (messages.length > prevMsgCountRef.current && prevMsgCountRef.current > 0) {
      streamEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    } else if (actionLoading) {
      streamEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length, actionLoading]);

  const runAction = async (action, extra = {}) => {
    if (actionLoading) return;

    if (!session && action === "ask_question" && extra.message) {
      const q = extra.message;
      setMessages((prev) => [
        ...prev,
        { id: `local-stu-${Date.now()}`, role: "student", message_type: "student_question", plain_text: q },
      ]);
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

    try {
      setActionLoading(true);
      setActionError("");
      setLastFailedRequest(null);

      const res = await interactClassroomSession(session.id, {
        studentKey,
        action,
        ...extra,
      });
      applySessionPayload(res);

      if (action === "ask_question") setComposerText("");
      if (action === "submit_answer") setAnswerText("");
    } catch (err) {
      setActionError(err.message || "Connection interrupted. Your text has been preserved.");
      setLastFailedRequest({ action, extra });
    } finally {
      setActionLoading(false);
    }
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

  return (
    <main className="cls-mobile-shell">
      {/* Compact Sticky Mobile Header */}
      <header className="m-header">
        <div className="m-header-left">
          <Link
            to={`/dashboard/${activeExam}/subjects/${subject}/learn`}
            className="m-icon-btn"
            aria-label="Back to topics"
          >
            ←
          </Link>
          <div className="m-header-title-wrap">
            <h1 className="m-header-title">{topic?.title || session?.topic_title || subjectName}</h1>
            <p className="m-header-subtitle">
              {activeExam.toUpperCase()} &middot; Part {session?.current_part_index || 1}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setProgressOpen(true)}
            className="m-btn m-btn-outline m-btn-sm"
            aria-label="View lesson progress"
          >
            Progress
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="m-btn m-btn-outline m-btn-sm"
            aria-label="Switch topic"
          >
            Topics
          </button>
        </div>
      </header>

      <ActivationLock isAllowed={FREE_SUBJECTS.includes(subject)}>
        {/* Teaching Stream */}
        <div style={{ flex: 1, padding: "14px", display: "flex", flexDirection: "column", gap: "14px", paddingBottom: "20px" }}>
          {reportNotice && (
            <div className="cls-subblock cls-subblock--green" style={{ marginTop: 0 }}>
              <strong style={{ fontSize: "13px", color: "#15803D" }}>{reportNotice}</strong>
            </div>
          )}

          {initialLoading && (
            <div className="cls-card">
              <div className="cls-thinking-bar">
                <span className="cls-pulse-dot" />
                Your teacher is preparing an explanation...
              </div>
            </div>
          )}

          {!initialLoading && initialError && (
            <div className="m-alert m-alert-error" style={{ display: "grid", gap: "10px" }}>
              <span>We could not load this lesson right now. Please check your internet connection and try again.</span>
              <button type="button" onClick={loadClassroom} className="m-btn m-btn-danger m-btn-sm m-btn-full">
                Try Again
              </button>
            </div>
          )}

          {!initialLoading && !initialError && messages.length === 0 && (
            <div className="m-card" style={{ display: "grid", gap: "12px" }}>
              <div>
                <h2 className="m-h3" style={{ color: "#0B2144", marginBottom: "4px" }}>
                  Welcome to {topic?.title || subjectName}
                </h2>
                <p className="m-body">
                  Tap any option below or type your question to start learning with your AI Teacher.
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction("ask_question", { message: "Explain this topic from the beginning" })}
                  className="m-btn m-btn-primary m-btn-sm"
                >
                  Explain this topic
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction("another_example")}
                  className="m-btn m-btn-outline m-btn-sm"
                >
                  Give me an example
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction("simpler")}
                  className="m-btn m-btn-outline m-btn-sm"
                >
                  Simplify explanation
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction("check_understanding")}
                  className="m-btn m-btn-outline m-btn-sm"
                >
                  Test my understanding
                </button>
              </div>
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

          {/* Dedicated Understanding Check Input on Mobile */}
          {!initialLoading && !initialError && awaitingAction === "understanding_answer" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (answerText.trim() && !actionLoading) {
                  runAction("submit_answer", { message: answerText.trim() });
                }
              }}
              className="cls-check-card"
            >
              <strong style={{ display: "block", fontSize: "14px", color: "#0B2144", marginBottom: "8px" }}>
                Your Answer (in your own words)
              </strong>
              <textarea
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Explain your understanding..."
                rows={3}
                disabled={actionLoading}
                className="cls-composer-input"
                style={{ width: "100%", marginBottom: "10px" }}
              />
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="submit"
                  disabled={actionLoading || !answerText.trim()}
                  className="cls-btn cls-btn-primary"
                  style={{ flex: "1 1 100%" }}
                >
                  {actionLoading ? "Evaluating..." : "Submit Answer"}
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction("simpler")}
                  className="cls-btn cls-btn-outline cls-btn-sm"
                >
                  Explain simpler
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction("another_example")}
                  className="cls-btn cls-btn-outline cls-btn-sm"
                >
                  Another example
                </button>
              </div>
            </form>
          )}

          {actionLoading && (
            <div className="cls-thinking-bar">
              <span className="cls-pulse-dot" />
              Your teacher is preparing an explanation...
            </div>
          )}

          <div ref={streamEndRef} />
        </div>

        {/* Sticky Mobile Action Bar + Composer — always accessible */}
        <div
          className="cls-dock"
          style={{
            position: "sticky",
            bottom: 0,
            zIndex: 35,
            padding: "12px 14px calc(12px + env(safe-area-inset-bottom, 0px)) 14px",
          }}
        >
          {actionError && (
            <div className="cls-error-banner">
              <span>{actionError}</span>
              {lastFailedRequest && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => runAction(lastFailedRequest.action, lastFailedRequest.extra)}
                  className="m-btn m-btn-outline m-btn-sm"
                >
                  Try Again
                </button>
              )}
            </div>
          )}

          {!initialLoading && !initialError && awaitingAction === "student_choice" && (
            <div style={{ display: "grid", gap: "8px", marginBottom: "10px" }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => runAction("check_understanding")}
                className="m-btn m-btn-primary m-btn-full"
              >
                I understand, check me
              </button>
              <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "2px" }}>
                <button type="button" disabled={actionLoading} onClick={() => runAction("explain_again")} className="m-btn m-btn-outline m-btn-sm" style={{ flexShrink: 0 }}>
                  Explain again
                </button>
                <button type="button" disabled={actionLoading} onClick={() => runAction("another_example")} className="m-btn m-btn-outline m-btn-sm" style={{ flexShrink: 0 }}>
                  Give me an example
                </button>
                <button type="button" disabled={actionLoading} onClick={() => runAction("simpler")} className="m-btn m-btn-outline m-btn-sm" style={{ flexShrink: 0 }}>
                  Explain more simply
                </button>
                <button type="button" disabled={actionLoading} onClick={() => composerRef.current?.focus()} className="m-btn m-btn-outline m-btn-sm" style={{ flexShrink: 0 }}>
                  I have a question
                </button>
                <button type="button" disabled={actionLoading} onClick={() => runAction("explore_further")} className="m-btn m-btn-outline m-btn-sm" style={{ flexShrink: 0 }}>
                  Explore further
                </button>
              </div>
            </div>
          )}

          {!initialLoading && !initialError && awaitingAction === "next_part" && (
            <div style={{ marginBottom: "10px" }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => runAction("next_part")}
                className="m-btn m-btn-primary m-btn-full"
              >
                Next Part →
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (composerText.trim() && !actionLoading) {
                runAction("ask_question", { message: composerText.trim() });
              }
            }}
            className="cls-composer-row"
          >
            <input
              ref={composerRef}
              type="text"
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              placeholder={`Ask about ${topic?.title || "this topic"}...`}
              aria-label={`Ask a question about ${topic?.title || "this topic"}`}
              disabled={actionLoading}
              className="m-input"
              style={{ flex: 1, minWidth: 0 }}
            />
            <button
              type="submit"
              disabled={actionLoading || !composerText.trim()}
              className="m-btn m-btn-primary m-btn-sm"
              style={{ flexShrink: 0 }}
            >
              Ask
            </button>
          </form>
        </div>

        {/* Compact Topic Navigation Drawer */}
        {drawerOpen && (
          <div className="cls-mobile-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
            <div className="cls-mobile-drawer" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <strong style={{ fontSize: "16px", color: "#0B2144" }}>{subjectName} Topics</strong>
                <button type="button" onClick={() => setDrawerOpen(false)} className="cls-btn cls-btn-outline cls-btn-sm">
                  Close
                </button>
              </div>
              <div style={{ display: "grid", gap: "6px" }}>
                {allTopics.map((t, idx) => (
                  <Link
                    key={t.id}
                    to={`/dashboard/${activeExam}/subjects/${subject}/learn/${t.id}`}
                    className={`cls-topic-nav-item ${String(t.id) === String(topicId) ? "active" : ""}`}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span style={{ fontSize: "11px", color: "#64748B", fontWeight: 700 }}>
                      TOPIC {String(t.topic_order || idx + 1).padStart(2, "0")}
                    </span>
                    <strong style={{ fontSize: "13px" }}>{t.title}</strong>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Compact Progress & Concepts Sheet */}
        {progressOpen && (
          <div className="cls-mobile-drawer-backdrop" onClick={() => setProgressOpen(false)}>
            <div className="cls-mobile-drawer" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <strong style={{ fontSize: "16px", color: "#0B2144" }}>Learning Progress</strong>
                <button type="button" onClick={() => setProgressOpen(false)} className="cls-btn cls-btn-outline cls-btn-sm">
                  Close
                </button>
              </div>
              {session && (
                <div style={{ marginBottom: "14px" }}>
                  <LearningStateBadge state={session.learning_state} />
                  <p style={{ fontSize: "13px", color: "#475569", margin: "8px 0 0" }}>
                    Part {session.current_part_index} of {session.total_parts_estimated}
                  </p>
                </div>
              )}
              <strong style={{ display: "block", fontSize: "12px", color: "#64748B", textTransform: "uppercase", marginBottom: "8px" }}>
                Concepts Covered
              </strong>
              <div style={{ display: "grid", gap: "8px", marginBottom: "16px" }}>
                {concepts.map((c) => (
                  <div key={c.id} className="cls-card" style={{ padding: "10px" }}>
                    <strong style={{ display: "block", fontSize: "13px", marginBottom: "4px" }}>{c.concept_name}</strong>
                    <LearningStateBadge state={c.learning_state} />
                  </div>
                ))}
              </div>
              <Link
                to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`}
                className="cls-btn cls-btn-primary cls-btn-sm"
                style={{ width: "100%" }}
              >
                Open Full Learning Insights →
              </Link>
            </div>
          </div>
        )}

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
