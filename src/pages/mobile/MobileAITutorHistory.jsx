import { Link, useParams } from "react-router-dom";
import MobileHeader from "../../components/mobile/MobileHeader";
import { MobileEmptyState } from "../../components/mobile/MobileStatusCard";

export default function MobileAITutorHistory() {
  const { exam = "waec", subject } = useParams();
  const storageKey = subject
    ? `edudrill_ai_chats_${exam}_${subject}`
    : `edudrill_ai_chats_${exam}_general`;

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
    ? `/dashboard/${exam}/subjects/${subject}/ai-tutor`
    : `/dashboard/${exam}/ai-tutor`;

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title="AI Tutor History"
        subtitle="Your saved conversations"
        backTo={tutorPath}
        backLabel="Back to AI Tutor"
      />

      <div className="m-container" style={{ display: "grid", gap: "12px" }}>
        {chats.length === 0 ? (
          <MobileEmptyState
            title="No conversations saved yet"
            message="Start asking questions in the AI Tutor and your chats will be saved here automatically."
            action={
              <Link to={tutorPath} className="m-btn m-btn-primary m-btn-full">
                Open AI Tutor
              </Link>
            }
          />
        ) : (
          chats.map((chat) => (
            <Link
              key={chat.id}
              to={tutorPath}
              className="m-card m-card-interactive"
              style={{ textDecoration: "none", display: "grid", gap: "4px" }}
            >
              <strong style={{ color: "#0B2144", fontSize: "15px" }}>
                {chat.title || "AI Conversation"}
              </strong>
              <span className="m-support">
                {new Date(chat.createdAt).toLocaleDateString()} &middot;{" "}
                {chat.messages?.length || 0} messages
              </span>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}
