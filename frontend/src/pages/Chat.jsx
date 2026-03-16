import { useState, useRef, useEffect } from "react";
import { askQuestion } from "../api";

const SUGGESTIONS = [
  "How many GPUs does the cluster have?",
  "What is the model release approval process?",
  "Explain the AI safety red-teaming protocol",
  "What are the data governance policies?",
];

/**
 * Chat page component for the Q&A interface.
 *
 * Displays a message history with confidence/grounded badges, an evidence
 * panel with source citations, and suggested starter questions.
 */
export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [citations, setCitations] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /**
   * Handle form submission to send the current input as a question.
   *
   * @param {Event} e - The form submit event.
   */
  async function handleSend(e) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;
    sendQuestion(question);
  }

  /**
   * Send a question to the RAG API and update the message/citation state.
   *
   * Adds the user message immediately, calls the API, then appends the
   * assistant response with confidence metadata and citation data.
   *
   * @param {string} question - The question to send.
   */
  async function sendQuestion(question) {
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setLoading(true);
    setCitations([]);

    try {
      const data = await askQuestion(question);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          confidence: data.confidence,
          grounded: data.grounded,
        },
      ]);
      setCitations(data.citations || []);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Error: ${err.message}`, isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat-layout">
      <div className="chat-panel">
        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="chat-welcome">
              <div className="chat-welcome-icon">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect width="48" height="48" rx="12" fill="#f0faf7" />
                  <path d="M14 16h20v12H18l-4 4V16z" stroke="#1a1a2e" strokeWidth="2" strokeLinejoin="round" />
                  <circle cx="21" cy="22" r="1.2" fill="#1a1a2e" />
                  <circle cx="27" cy="22" r="1.2" fill="#1a1a2e" />
                </svg>
              </div>
              <h3>What would you like to know?</h3>
              <p>Ask questions about your uploaded research documents and get AI-powered answers with source citations.</p>
              <div className="chat-suggestions">
                {SUGGESTIONS.map((s, i) => (
                  <button key={i} className="chat-suggestion" onClick={() => sendQuestion(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}${msg.isError ? " error" : ""}`}>
              <div className="message-content">{msg.content}</div>
              {msg.confidence && (
                <div className="message-meta">
                  <span className={`confidence-badge ${msg.confidence}`}>
                    {msg.confidence}
                  </span>
                  {msg.grounded ? (
                    <span className="grounded-badge grounded">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.5l2.5 2.5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      Grounded
                    </span>
                  ) : (
                    <span className="grounded-badge ungrounded">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.3"/><line x1="6" y1="4" x2="6" y2="6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><circle cx="6" cy="8.2" r="0.6" fill="currentColor"/></svg>
                      Ungrounded
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="message assistant loading-msg">
              <div className="typing-indicator">
                <span /><span /><span />
              </div>
              Searching documents...
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <form className="chat-input-area" onSubmit={handleSend}>
          <div className="chat-input-wrapper">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question about your documents..."
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M2 9l14-7-4 16-4-6z" fill="currentColor" />
                <path d="M16 2L8 12" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          </div>
        </form>
      </div>

      <div className="evidence-panel">
        <h3>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ marginRight: 6, verticalAlign: "middle" }}>
            <path d="M4 2h5.5L13 5.5V13a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M9 2v4h4" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          Evidence
          {citations.length > 0 && <span className="evidence-count">{citations.length}</span>}
        </h3>
        {citations.length === 0 ? (
          <div className="evidence-empty">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ marginBottom: 12 }}>
              <rect width="40" height="40" rx="10" fill="#f5f7fa" />
              <path d="M13 10h8l5 5v14a1.5 1.5 0 01-1.5 1.5h-11.5a1.5 1.5 0 01-1.5-1.5v-17.5a1.5 1.5 0 011.5-1.5z" stroke="#bbb" strokeWidth="1.3" />
              <path d="M21 10v5h5" stroke="#bbb" strokeWidth="1.3" />
            </svg>
            <p>Source citations will appear here when you ask a question.</p>
          </div>
        ) : (
          citations.map((cit, i) => (
            <div key={i} className="citation-card">
              <div className="citation-header">
                <span className="citation-filename">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4, verticalAlign: "middle" }}>
                    <path d="M3.5 1.5h4.5l3 3v7.5a1 1 0 01-1 1h-6.5a1 1 0 01-1-1v-9.5a1 1 0 011-1z" stroke="currentColor" strokeWidth="1" />
                    <path d="M8 1.5v3h3" stroke="currentColor" strokeWidth="1" />
                  </svg>
                  {cit.filename}
                </span>
                <span className="citation-similarity">
                  {(cit.similarity * 100).toFixed(0)}%
                </span>
              </div>
              <div className="citation-sim-bar">
                <div className="citation-sim-fill" style={{ width: `${cit.similarity * 100}%` }} />
              </div>
              {cit.excerpt && (
                <div className="citation-excerpt">{cit.excerpt}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
