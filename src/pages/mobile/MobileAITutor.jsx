import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import MobileSheet from "../../components/mobile/MobileSheet";

function MobileAITutor() {
  const { exam = "waec", subject } = useParams();
  const isGeneralTutor = !subject;

  const storageKey = isGeneralTutor
    ? `edudrill_ai_chats_${exam}_general`
    : `edudrill_ai_chats_${exam}_${subject}`;

  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chats, currentChatId, loading]);

  const formatSubjectName = (value) => {
    if (!value) return "";
    return value
      .replace(/-/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  const saveChats = (updatedChats) => {
    setChats(updatedChats);
    localStorage.setItem(storageKey, JSON.stringify(updatedChats));
  };

  const makeWelcomeChat = () => ({
    id: crypto.randomUUID(),
    title: "New Chat",
    createdAt: new Date().toISOString(),
    messages: [
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: isGeneralTutor
          ? `Hello! I am your EduDrill AI Tutor for ${exam.toUpperCase()}. Ask me any question from any subject, or tap one of the quick buttons below to start.`
          : `Hello! I am your EduDrill AI Tutor for ${formatSubjectName(subject)}. Ask me any question about this topic or tap a starter prompt below.`,
      },
    ],
  });

  const createChat = () => {
    const newChat = makeWelcomeChat();
    const updatedChats = [newChat, ...chats];
    saveChats(updatedChats);
    setCurrentChatId(newChat.id);
    setInput("");
    setErrorMsg("");
    setLastFailedPrompt("");
    setShowHistory(false);
  };

  useEffect(() => {
    try {
      const savedChats = localStorage.getItem(storageKey);
      if (savedChats) {
        const parsedChats = JSON.parse(savedChats);
        if (Array.isArray(parsedChats) && parsedChats.length > 0) {
          setChats(parsedChats);
          setCurrentChatId(parsedChats[0].id);
          return;
        }
      }

      const newChat = makeWelcomeChat();
      setChats([newChat]);
      setCurrentChatId(newChat.id);
      localStorage.setItem(storageKey, JSON.stringify([newChat]));
    } catch (error) {
      console.error("Failed to load AI Tutor chats:", error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const openChat = (chatId) => {
    setCurrentChatId(chatId);
    setInput("");
    setErrorMsg("");
    setLastFailedPrompt("");
    setShowHistory(false);
  };

  const sendMessage = async (overrideMessage) => {
    const message = (typeof overrideMessage === "string" ? overrideMessage : input).trim();
    if (!message || loading) return;

    const activeChat = chats.find((chat) => chat.id === currentChatId);
    if (!activeChat) return;

    setErrorMsg("");
    setLastFailedPrompt("");

    const isRetrySame =
      overrideMessage &&
      activeChat.messages[activeChat.messages.length - 1]?.role === "user" &&
      activeChat.messages[activeChat.messages.length - 1]?.content === message;

    const messagesWithUser = isRetrySame
      ? activeChat.messages
      : [...activeChat.messages, { id: crypto.randomUUID(), role: "user", content: message }];

    const newTitle =
      activeChat.title === "New Chat"
        ? message.length > 35
          ? `${message.substring(0, 35)}...`
          : message
        : activeChat.title;

    const chatsWithUserMessage = chats.map((chat) =>
      chat.id !== activeChat.id
        ? chat
        : { ...chat, title: newTitle, messages: messagesWithUser }
    );
    saveChats(chatsWithUserMessage);
    if (typeof overrideMessage !== "string") setInput("");
    setLoading(true);

    try {
      const conversationHistory = messagesWithUser.slice(-20).map((item) => ({
        role: item.role,
        content: item.content,
      }));

      const response = await fetch("/api/ai-tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          exam,
          subject: subject || null,
          generalTutor: isGeneralTutor,
          messages: conversationHistory,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "The AI Tutor could not answer right now.");
      }

      const assistantMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.answer,
      };
      const chatsWithAssistant = chatsWithUserMessage.map((chat) =>
        chat.id !== activeChat.id
          ? chat
          : { ...chat, messages: [...chat.messages, assistantMessage] }
      );
      saveChats(chatsWithAssistant);
    } catch (error) {
      console.error("AI Tutor error:", error);
      setErrorMsg(
        "We couldn't get a response. Please check your internet connection and try again."
      );
      setLastFailedPrompt(message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const currentChat = chats.find((chat) => chat.id === currentChatId);
  const subjectLabel = isGeneralTutor
    ? `${exam.toUpperCase()} All Subjects`
    : formatSubjectName(subject);

  const starterPrompts = isGeneralTutor
    ? [
        `Explain an important ${exam.toUpperCase()} topic simply`,
        "Give me a solved step-by-step example",
        "Test my understanding with 1 question",
      ]
    : [
        `Explain key ${formatSubjectName(subject)} concepts`,
        `Give me an example in ${formatSubjectName(subject)}`,
        `Test my understanding in ${formatSubjectName(subject)}`,
      ];

  return (
    <main
      className="m-shell"
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        paddingBottom: "calc(var(--m-nav-height) + env(safe-area-inset-bottom, 0px))",
      }}
    >
      {/* HEADER */}
      <header className="m-header">
        <div className="m-header-left">
          <Link
            to={
              isGeneralTutor
                ? `/dashboard/${exam}`
                : `/dashboard/${exam}/subjects/${subject}`
            }
            className="m-icon-btn"
            aria-label="Back"
          >
            ←
          </Link>
          <div className="m-header-title-wrap">
            <h1 className="m-header-title">AI Tutor</h1>
            <p className="m-header-subtitle">{subjectLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowHistory(true)}
          className="m-btn m-btn-outline m-btn-sm"
        >
          Chats ({chats.length})
        </button>
      </header>

      {/* CHAT AREA */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          padding: "14px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {currentChat?.messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: msg.role === "user" ? "flex-end" : "flex-start",
              width: "100%",
            }}
          >
            <div
              style={{
                maxWidth: "88%",
                background: msg.role === "user" ? "#2563EB" : "#FFFFFF",
                color: msg.role === "user" ? "#FFFFFF" : "#0F172A",
                border: msg.role === "user" ? "none" : "1px solid #E2E8F0",
                padding: "12px 14px",
                borderRadius: "16px",
                borderBottomRightRadius: msg.role === "user" ? "4px" : "16px",
                borderBottomLeftRadius: msg.role === "assistant" ? "4px" : "16px",
                fontSize: "15px",
                lineHeight: 1.55,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              {msg.role === "assistant" && (
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#2563EB",
                    marginBottom: "4px",
                    textTransform: "uppercase",
                  }}
                >
                  EduDrill AI Tutor
                </div>
              )}
              {msg.content}
            </div>
          </div>
        ))}

        {/* Quick Starter Prompts when fresh */}
        {currentChat && currentChat.messages.length <= 1 && !loading ? (
          <div style={{ display: "grid", gap: "8px", marginTop: "4px" }}>
            <span className="m-support" style={{ fontWeight: 700 }}>
              Suggested questions to get started:
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="m-btn m-btn-secondary m-btn-sm"
                  style={{ textAlign: "left", justifyContent: "flex-start" }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {loading && (
          <div
            className="m-card"
            style={{
              maxWidth: "85%",
              padding: "12px 14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
            role="status"
            aria-live="polite"
          >
            <span className="cls-pulse-dot" />
            <span className="m-body" style={{ fontSize: "14px" }}>
              Your tutor is preparing a reply...
            </span>
          </div>
        )}

        {errorMsg ? (
          <div className="m-alert m-alert-error" style={{ display: "grid", gap: "10px" }}>
            <span>{errorMsg}</span>
            {lastFailedPrompt ? (
              <button
                type="button"
                onClick={() => sendMessage(lastFailedPrompt)}
                className="m-btn m-btn-danger m-btn-sm"
              >
                Try Again
              </button>
            ) : null}
          </div>
        ) : null}

        <div ref={messagesEndRef} />
      </div>

      {/* COMPOSER AREA */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        style={{
          padding: "10px 12px",
          background: "#FFFFFF",
          borderTop: "1px solid #E2E8F0",
          display: "flex",
          gap: "8px",
          alignItems: "flex-end",
          flexShrink: 0,
        }}
      >
        <label
          htmlFor="m-ai-tutor-input"
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            overflow: "hidden",
            clip: "rect(0 0 0 0)",
          }}
        >
          Ask a question
        </label>
        <textarea
          id="m-ai-tutor-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type any question here..."
          className="m-input"
          style={{
            flex: 1,
            minHeight: "46px",
            maxHeight: "110px",
            resize: "none",
            padding: "11px 14px",
          }}
          rows={1}
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="m-btn m-btn-primary m-btn-sm"
          style={{ minWidth: "68px", height: "46px", flexShrink: 0 }}
        >
          Send
        </button>
      </form>

      {/* CHAT HISTORY SHEET */}
      <MobileSheet
        open={showHistory}
        onClose={() => setShowHistory(false)}
        title="Your Conversations"
      >
        <div style={{ display: "grid", gap: "12px" }}>
          <button
            type="button"
            onClick={createChat}
            className="m-btn m-btn-primary m-btn-full"
          >
            + Start New Chat
          </button>

          <div style={{ display: "grid", gap: "8px" }}>
            {chats.map((chat) => (
              <button
                key={chat.id}
                type="button"
                onClick={() => openChat(chat.id)}
                className="m-card m-card-interactive"
                style={{
                  padding: "14px",
                  background: chat.id === currentChatId ? "#EFF6FF" : "#FFFFFF",
                  borderColor: chat.id === currentChatId ? "#2563EB" : "#E2E8F0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "14px",
                      color: "#0B2144",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {chat.title}
                  </div>
                  <div className="m-support">
                    {new Date(chat.createdAt).toLocaleDateString()} &middot;{" "}
                    {chat.messages?.length || 0} messages
                  </div>
                </div>
                {chat.id === currentChatId ? (
                  <span className="m-badge m-badge-blue">Open</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </MobileSheet>
    </main>
  );
}

export default MobileAITutor;
