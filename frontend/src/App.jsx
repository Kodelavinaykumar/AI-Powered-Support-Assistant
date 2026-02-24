import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE = "http://localhost:3001/api";
const SESSION_KEY = "supportAssistantSessionId";

function createSessionId() {
  return `${Date.now()}-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

function loadOrCreateSessionId() {
  let stored = localStorage.getItem(SESSION_KEY);
  if (!stored) {
    stored = createSessionId();
    localStorage.setItem(SESSION_KEY, stored);
  }
  return stored;
}

function formatTimestamp(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

function App() {
  const [sessionId, setSessionId] = useState(() => loadOrCreateSessionId());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const hasMessages = messages.length > 0;

  useEffect(() => {
    let ignore = false;
    async function fetchConversation() {
      try {
        setError("");
        const res = await fetch(`${API_BASE}/conversations/${encodeURIComponent(sessionId)}`);
        if (!res.ok) throw new Error("Failed to fetch conversation");
        const data = await res.json();
        if (ignore) return;
        setMessages(
          data.messages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            createdAt: m.createdAt
          }))
        );
      } catch (e) {
        console.error(e);
        if (!ignore) setError("Unable to load previous messages.");
      }
    }
    fetchConversation();
    return () => {
      ignore = true;
    };
  }, [sessionId]);

  async function handleSend(e) {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const content = input.trim();
    setInput("");
    setError("");

    const optimisticUser = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
      createdAt: new Date().toISOString()
    };

    const optimisticAssistant = {
      id: `a-${Date.now()}`,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      pending: true
    };

    setMessages((prev) => [...prev, optimisticUser, optimisticAssistant]);
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: content })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error?.message || "Failed to get reply");
      }

      const data = await res.json();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === optimisticAssistant.id
            ? {
                ...m,
                content: data.reply,
                pending: false,
                createdAt: new Date().toISOString()
              }
            : m
        )
      );
    } catch (e) {
      console.error(e);
      setError("Failed to send message. Please try again.");
      setMessages((prev) => prev.filter((m) => m.id !== optimisticAssistant.id));
    } finally {
      setIsLoading(false);
    }
  }

  function handleNewChat() {
    const newId = createSessionId();
    localStorage.setItem(SESSION_KEY, newId);
    setSessionId(newId);
    setMessages([]);
    setError("");
  }

  const orderedMessages = useMemo(
    () => [...messages].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [messages]
  );

  return (
    <div className="app-root">
      <header className="app-header">
        <div>
          <h1>AI-Powered Support Assistant</h1>
          <p className="app-subtitle">Answers strictly from product documentation.</p>
        </div>
        <div className="header-actions">
          <button className="secondary-btn" onClick={handleNewChat}>
            New Chat
          </button>
          <span className="session-pill" title={sessionId}>
            Session: {sessionId.slice(0, 8)}…
          </span>
        </div>
      </header>

      <main className="chat-layout">
        <section className="chat-window">
          {!hasMessages && (
            <div className="empty-state">
              <h2>Start a conversation</h2>
              <p>Ask about things like password resets, refunds, 2FA, and more.</p>
            </div>
          )}

          <div className="messages-list">
            {orderedMessages.map((m) => (
              <div
                key={m.id}
                className={`message-row ${m.role === "user" ? "user" : "assistant"}`}
              >
                <div className="message-bubble">
                  <div className="message-meta">
                    <span className="message-role">
                      {m.role === "user" ? "You" : "Assistant"}
                    </span>
                    {m.createdAt && (
                      <span className="message-time">{formatTimestamp(m.createdAt)}</span>
                    )}
                  </div>
                  <div className="message-content">
                    {m.pending && !m.content ? (
                      <span className="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                      </span>
                    ) : (
                      m.content
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="composer-footer">
        {error && <div className="error-banner">{error}</div>}
        <form className="composer" onSubmit={handleSend}>
          <textarea
            className="composer-input"
            placeholder="Type your question about the product docs..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={2}
          />
          <div className="composer-actions">
            <button
              type="submit"
              className="primary-btn"
              disabled={!input.trim() || isLoading}
            >
              {isLoading ? "Sending..." : "Send"}
            </button>
          </div>
        </form>
      </footer>
    </div>
  );
}

export default App;
