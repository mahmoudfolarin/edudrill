import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileAITutorHistory from "./mobile/MobileAITutorHistory";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopEmptyCard } from "../components/desktop/DesktopStatusStates";
import { ActivationLock, isProductActivated } from "../components/ActivationLock";

function AITutorHistory() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject } = useParams();
  const activeExam = exam.toLowerCase();

  const isAllowed = isProductActivated();

  if (isMobile) {
    return (
      <ActivationLock
        isAllowed={isAllowed}
        message="The AI Tutor History is locked. Activate your product to gain full access."
      >
        <MobileAITutorHistory />
      </ActivationLock>
    );
  }

  const storageKey = subject
    ? `edudrill_ai_chats_${activeExam}_${subject}`
    : `edudrill_ai_chats_${activeExam}_general`;

  const chats = (() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const tutorPath = subject
    ? `/dashboard/${activeExam}/subjects/${subject}/ai-tutor`
    : `/dashboard/${activeExam}/ai-tutor`;

  return (
    <ActivationLock
      isAllowed={isAllowed}
      message="The AI Tutor History is locked. Activate your product to gain full access."
    >
      <DesktopShell
        exam={activeExam}
        title="AI Tutor Conversation History"
        activeSection="ai-tutor"
        breadcrumbs={[
          { label: "Dashboard", to: `/dashboard/${activeExam}` },
          { label: "AI Tutor", to: tutorPath },
          { label: "History" },
        ]}
        headerActions={
          <Link to={tutorPath} className="d-btn d-btn-primary d-btn-sm">
            ← Back to AI Tutor
          </Link>
        }
      >
        <div style={{ display: "grid", gap: "18px" }}>
          <div>
            <h2 className="d-h1" style={{ marginBottom: "6px" }}>
              Saved AI Tutor Conversations
            </h2>
            <p className="d-body">
              Reopen the AI Tutor to continue any of your recent study conversations.
            </p>
          </div>

          {chats.length === 0 ? (
            <DesktopEmptyCard
              title="No conversation history yet"
              message="Start asking questions in the AI Tutor and your conversations will be saved automatically here."
              action={
                <Link to={tutorPath} className="d-btn d-btn-primary">
                  Start New Chat →
                </Link>
              }
            />
          ) : (
            <div className="d-grid-3">
              {chats.map((chat) => (
                <Link
                  key={chat.id}
                  to={tutorPath}
                  className="d-card d-card-link"
                  style={{ display: "grid", gap: "8px" }}
                >
                  <span className="d-badge d-badge-blue" style={{ width: "fit-content" }}>
                    {chat.messages?.length || 0} messages
                  </span>
                  <h3 className="d-h3">{chat.title || "AI Tutor Chat"}</h3>
                  <p className="d-support">
                    Started {new Date(chat.createdAt).toLocaleDateString()}
                  </p>
                  <span style={{ color: "#2563EB", fontWeight: 700, fontSize: "13.5px" }}>
                    Open in AI Tutor →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </DesktopShell>
    </ActivationLock>
  );
}

export default AITutorHistory;
