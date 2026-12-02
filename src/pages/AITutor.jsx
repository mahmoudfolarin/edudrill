import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import "./AITutor.css";
import useMobile from "../hooks/useMobile";
import MobileAITutor from "./mobile/MobileAITutor";
import { ActivationLock, isProductActivated } from "../components/ActivationLock";

function formatSubjectName(value) {
  if (!value) return "";
  return value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function makeWelcomeChat(isGeneralTutor, subject) {
  return {
    id: crypto.randomUUID(),
    title: "New Chat",
    createdAt: new Date().toISOString(),
    messages: [
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: isGeneralTutor
          ? "Hello! I am your EduDrill AI Tutor. Ask me anything about the subjects you are studying."
          : `Hello! I am your EduDrill AI Tutor for ${formatSubjectName(
              subject
            )}. Ask me anything about this subject and I will explain it clearly.`,
      },
    ],
  };
}

function AITutor() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject } = useParams();

  const isGeneralTutor = !subject;
  const storageKey = isGeneralTutor
    ? `edudrill_ai_chats_${exam}_general`
    : `edudrill_ai_chats_${exam}_${subject}`;

  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [chatSearch, setChatSearch] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [lastFailedMessage, setLastFailedMessage] = useState("");

  const messagesEndRef = useRef(null);

  const saveChats = (updatedChats) => {
    setChats(updatedChats);
    localStorage.setItem(storageKey, JSON.stringify(updatedChats));
  };

  const createChat = () => {
    const newChat = makeWelcomeChat(isGeneralTutor, subject);
    const updatedChats = [newChat, ...chats];
    saveChats(updatedChats);
    setCurrentChatId(newChat.id);
    setInput("");
    setErrorBanner("");
    setLastFailedMessage("");
  };

  const deleteChat = (e, chatId) => {
    e.stopPropagation();
    const remaining = chats.filter((c) => c.id !== chatId);
    if (remaining.length === 0) {
      const fresh = makeWelcomeChat(isGeneralTutor, subject);
      saveChats([fresh]);
      setCurrentChatId(fresh.id);
      return;
    }
    saveChats(remaining);
    if (currentChatId === chatId) {
      setCurrentChatId(remaining[0].id);
    }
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
      const newChat = makeWelcomeChat(isGeneralTutor, subject);
      setChats([newChat]);
      setCurrentChatId(newChat.id);
      localStorage.setItem(storageKey, JSON.stringify([newChat]));
    } catch (error) {
      console.error("Failed to load AI Tutor chats:", error);
    }
  }, [storageKey, isGeneralTutor, subject]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, currentChatId, loading]);

  const openChat = (chatId) => {
    setCurrentChatId(chatId);
    setInput("");
    setErrorBanner("");
    setLastFailedMessage("");
  };

  const sendMessage = async (overrideMessage) => {
    const message = (
      typeof overrideMessage === "string" ? overrideMessage : input
    ).trim();
    if (!message || loading) return;

    const activeChat = chats.find((chat) => chat.id === currentChatId);
    if (!activeChat) return;

    setErrorBanner("");
    setLastFailedMessage("");

    const isRetrySame =
      overrideMessage &&
      activeChat.messages[activeChat.messages.length - 1]?.role === "user" &&
      activeChat.messages[activeChat.messages.length - 1]?.content === message;

    const messagesWithUser = isRetrySame
      ? activeChat.messages
      : [
          ...activeChat.messages,
          { id: crypto.randomUUID(), role: "user", content: message },
        ];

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
        throw new Error(
          data.message || "The AI Tutor could not process your request."
        );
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
      setErrorBanner(
        "We couldn't get a response. Check your internet connection and try again."
      );
      setLastFailedMessage(message);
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

  const isAllowed = isProductActivated();

  if (isMobile) {
    return (
      <ActivationLock
        isAllowed={isAllowed}
        message="The AI Tutor is locked. Activate your product to gain full access to the AI Tutor."
      >
        <MobileAITutor />
      </ActivationLock>
    );
  }

  const currentChat = chats.find((chat) => chat.id === currentChatId);
  const filteredChats = chats.filter(
    (c) =>
      !chatSearch.trim() ||
      (c.title || "").toLowerCase().includes(chatSearch.trim().toLowerCase())
  );

  const starterActions = [
    {
      label: "Explain a difficult topic",
      prompt: isGeneralTutor
        ? `Explain an important ${exam.toUpperCase()} topic simply step by step`
        : `Explain a key topic in ${formatSubjectName(subject)} simply step by step`,
    },
    {
      label: "Give me practice questions",
      prompt: isGeneralTutor
        ? `Give me 3 ${exam.toUpperCase()} practice questions with answers`
        : `Give me 3 ${formatSubjectName(subject)} practice questions with answers`,
    },
    {
      label: "Help me understand an answer",
      prompt: "Help me understand how to solve a question step by step",
    },
    {
      label: "Prepare me for my examination",
      prompt: `How should I prepare well for my ${exam.toUpperCase()} ${
        isGeneralTutor ? "examinations" : formatSubjectName(subject)
      }?`,
    },
  ];

  return (
    <ActivationLock
      isAllowed={isAllowed}
      message="The AI Tutor is locked. Activate your product to gain full access to the AI Tutor."
    >
      <div className="ai-tutor-page">
        {/* SIDEBAR */}
        <aside className="ai-tutor-sidebar" aria-label="Conversation Sidebar">
          <div className="ai-tutor-brand">
            <div className="ai-tutor-brand-logo">E</div>
            <div>
              <h2>EduDrill</h2>
              <span>AI Tutor &middot; {exam.toUpperCase()}</span>
            </div>
          </div>

          <button
            type="button"
            className="new-chat-button"
            onClick={createChat}
          >
            <span aria-hidden="true">＋</span>
            New Chat
          </button>

          <div style={{ padding: "0 18px 10px 18px" }}>
            <label
              htmlFor="d-ai-chat-search"
              style={{
                position: "absolute",
                width: 1,
                height: 1,
                overflow: "hidden",
                clip: "rect(0 0 0 0)",
              }}
            >
              Search conversations
            </label>
            <input
              id="d-ai-chat-search"
              type="search"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search conversations..."
              className="d-input"
              style={{ minHeight: "36px", fontSize: "13px", padding: "6px 10px" }}
            />
          </div>

          <div className="recent-chats-section">
            <p className="sidebar-section-title">Recent Conversations</p>
            <div className="recent-chats-list">
              {filteredChats.length === 0 ? (
                <p className="no-chats">No matching chats</p>
              ) : (
                filteredChats.map((chat) => (
                  <div
                    key={chat.id}
                    style={{ display: "flex", alignItems: "center", gap: "4px" }}
                  >
                    <button
                      type="button"
                      className={`recent-chat-item ${
                        chat.id === currentChatId ? "active" : ""
                      }`}
                      onClick={() => openChat(chat.id)}
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <span className="chat-icon" aria-hidden="true">💬</span>
                      <span className="chat-title">{chat.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => deleteChat(e, chat.id)}
                      aria-label={`Delete conversation ${chat.title}`}
                      title="Delete chat"
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#94A3B8",
                        cursor: "pointer",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        fontSize: "13px",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="ai-tutor-sidebar-history">
            <Link
              to={
                isGeneralTutor
                  ? `/dashboard/${exam}/ai-tutor/history`
                  : `/dashboard/${exam}/subjects/${subject}/ai-tutor/history`
              }
              className="history-page-link"
            >
              View All History →
            </Link>
          </div>

          <div className="ai-tutor-sidebar-bottom">
            <Link
              to={
                isGeneralTutor
                  ? `/dashboard/${exam}`
                  : `/dashboard/${exam}/subjects/${subject}`
              }
              className="back-subject-link"
            >
              {isGeneralTutor ? "← Back to Dashboard" : "← Back to Subject"}
            </Link>
          </div>
        </aside>

        {/* MAIN CONVERSATION */}
        <main className="ai-tutor-main">
          <header className="ai-tutor-header">
            <div>
              <h1>EduDrill AI Tutor</h1>
              <p>
                {isGeneralTutor
                  ? `${exam.toUpperCase()} — All Subjects`
                  : `${exam.toUpperCase()} — ${formatSubjectName(subject)}`}
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div className="ai-online-status">
                <span className="online-dot" aria-hidden="true"></span>
                AI Ready
              </div>
              <Link
                to={`/dashboard/${exam}`}
                className="d-btn d-btn-secondary d-btn-sm"
              >
                Dashboard
              </Link>
            </div>
          </header>

          <section className="ai-tutor-chat" aria-label="Chat Conversation">
            {!currentChat ? (
              <div className="empty-chat">
                <h2>Start a conversation</h2>
                <p>
                  Hello! I am your EduDrill AI Tutor. Ask me anything about the subjects you are studying.
                </p>
              </div>
            ) : (
              <div className="chat-messages">
                {currentChat.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`chat-message ${
                      message.role === "user"
                        ? "user-message"
                        : "assistant-message"
                    }`}
                  >
                    <div className="message-avatar" aria-hidden="true">
                      {message.role === "user" ? "👤" : "🤖"}
                    </div>

                    <div className="message-content">
                      <div className="message-name">
                        {message.role === "user" ? "You" : "EduDrill AI Tutor"}
                      </div>

                      <div
                        className="message-bubble d-prose"
                        style={{ whiteSpace: "pre-wrap" }}
                      >
                        {message.content}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Starter Prompts when conversation is fresh */}
                {currentChat.messages.length <= 1 && !loading && (
                  <div className="d-card" style={{ marginTop: "8px", background: "#FFFFFF" }}>
                    <h2 className="d-h3" style={{ marginBottom: "10px" }}>
                      Not sure what to ask? Click any suggestion:
                    </h2>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                      {starterActions.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => sendMessage(item.prompt)}
                          className="d-btn d-btn-secondary d-btn-sm"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {loading && (
                  <div
                    className="chat-message assistant-message"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="message-avatar" aria-hidden="true">🤖</div>
                    <div className="message-content">
                      <div className="message-name">EduDrill AI Tutor</div>
                      <div className="message-bubble" style={{ color: "#1D4ED8", fontWeight: 600 }}>
                        Your AI tutor is preparing a response...
                      </div>
                    </div>
                  </div>
                )}

                {errorBanner && (
                  <div
                    className="d-alert d-alert-error"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      flexWrap: "wrap",
                    }}
                    role="alert"
                  >
                    <span>{errorBanner}</span>
                    {lastFailedMessage && (
                      <button
                        type="button"
                        onClick={() => sendMessage(lastFailedMessage)}
                        className="d-btn d-btn-danger d-btn-sm"
                      >
                        Try Again
                      </button>
                    )}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </section>

          {/* INPUT */}
          <div className="ai-tutor-input-container">
            <label
              htmlFor="desktop-ai-tutor-input"
              style={{
                display: "block",
                fontSize: "12.5px",
                fontWeight: 700,
                color: "#475569",
                marginBottom: "6px",
              }}
            >
              Ask your question below (Press Enter to send)
            </label>
            <div className="ai-tutor-input-box">
              <textarea
                id="desktop-ai-tutor-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isGeneralTutor
                    ? "Ask me anything from any subject..."
                    : `Ask a question about ${formatSubjectName(subject)}...`
                }
                rows={1}
                disabled={loading}
              />

              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
                className="send-message-button"
                style={{ width: "auto", padding: "0 18px", borderRadius: "10px", fontSize: "14px", fontWeight: 700 }}
              >
                {loading ? "Sending..." : "Send →"}
              </button>
            </div>

            <p className="ai-tutor-disclaimer">
              EduDrill AI Tutor helps explain concepts and practice questions. Always review key rules against your syllabus.
            </p>
          </div>
        </main>
      </div>
    </ActivationLock>
  );
}

export default AITutor;
