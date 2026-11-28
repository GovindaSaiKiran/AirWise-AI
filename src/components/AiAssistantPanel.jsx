import { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { ChatMarkdown } from './ChatMarkdown';

const SUGGESTION_CARDS = [
  { emoji: '🌤️', text: 'Is it safe to go outside now?' },
  { emoji: '🏃', text: 'When should I exercise today?' },
  { emoji: '👨‍👩‍👧', text: 'What should my family avoid today?' },
  { emoji: '🪟', text: 'Should I open my windows?' },
  { emoji: '🚗', text: "What's the cleaner way to commute today?" },
];

export function AiAssistantPanel({ isOpen, onClose }) {
  const {
    assistantMessages,
    isAssistantThinking,
    isAiAvailable,
    sendAssistantMessage,
    clearAssistantMessages,
  } = useAirWiseStore();
  const [input, setInput] = useState('');
  const messagesRef = useRef(null);

  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    if (assistantMessages.length === 0 && !isAssistantThinking) return;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: 'smooth',
      });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [assistantMessages.length, isAssistantThinking]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isAssistantThinking) return;
    sendAssistantMessage(input);
    setInput('');
  };

  const statusLabel =
    isAiAvailable === null ? 'Checking' : isAiAvailable ? 'Ready' : 'Unavailable';
  const statusColor =
    isAiAvailable === null ? '#56635D' : isAiAvailable ? '#15803D' : '#DC2626';

  return (
    <aside className={`assistant-column ${isOpen ? 'open' : ''}`} aria-label="AirWise AI Assistant">
      <div className="assistant-header">
        <div>
          <div className="assistant-title-row">
            <span className="assistant-badge" aria-hidden="true">
              <Sparkles size={15} />
            </span>
            <h2 className="assistant-title">AirWise AI</h2>
            <span className="ai-status-pill" style={{ color: statusColor }} aria-live="polite">
              <span className="live-dot" style={{ backgroundColor: statusColor }} aria-hidden="true" />
              <span>{statusLabel}</span>
            </span>
          </div>
          <p className="assistant-subtitle">Your personal pollution copilot</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {assistantMessages.length > 0 && (
            <button
              type="button"
              className="icon-btn"
              style={{ width: 36, height: 36 }}
              onClick={clearAssistantMessages}
              title="Start new conversation"
              aria-label="Clear conversation"
            >
              <RotateCcw size={14} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="assistant-close-btn"
            onClick={onClose}
            aria-label="Close AirWise AI"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="assistant-messages"
        ref={messagesRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-busy={isAssistantThinking}
        aria-label="AirWise AI conversation"
      >
        {assistantMessages.length === 0 ? (
          <div className="ai-empty-state">
            <div className="ai-empty-icon" aria-hidden="true">
              <Sparkles size={20} />
            </div>
            <h3 className="ai-empty-title">AirWise AI</h3>
            <p className="ai-empty-desc">
              Ask me anything about today’s air, your routine, or your family’s exposure.
            </p>

            <div className="ai-try-label">Try:</div>
            <div className="ai-suggestion-list">
              {SUGGESTION_CARDS.map((card) => (
                <button
                  key={card.text}
                  type="button"
                  className="ai-suggestion-card"
                  onClick={() => sendAssistantMessage(card.text)}
                  disabled={isAssistantThinking}
                >
                  <span className="ai-suggestion-emoji" aria-hidden="true">
                    {card.emoji}
                  </span>
                  <span>{card.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          assistantMessages.map((msg) =>
            msg.sender === 'user' ? (
              <div key={msg.id} className="chat-bubble-user">
                {msg.content}
              </div>
            ) : msg.isError ? (
              <div key={msg.id} className="chat-card-ai chat-card-error" role="alert">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    color: 'var(--status-unhealthy)',
                    fontWeight: 600,
                    fontSize: 13.5,
                  }}
                >
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>Assistant unavailable</span>
                </div>
                <ChatMarkdown content={msg.content} />
                {msg.retryText && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ alignSelf: 'flex-start', padding: '6px 12px', fontSize: 12.5 }}
                    onClick={() => sendAssistantMessage(msg.retryText, { isRetry: true })}
                    disabled={isAssistantThinking}
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    <span>Try again</span>
                  </button>
                )}
              </div>
            ) : (
              <div key={msg.id} className="chat-card-ai">
                <ChatMarkdown content={msg.content} />
              </div>
            )
          )
        )}

        {isAssistantThinking && (
          <div className="chat-card-ai ai-thinking-card" role="status">
            <span className="typing-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>AirWise AI is analyzing your current conditions...</span>
          </div>
        )}
      </div>

      <form className="assistant-form" onSubmit={handleSubmit}>
        <label htmlFor="ai-chat-input" className="sr-only">
          Ask AirWise AI a question
        </label>
        <input
          id="ai-chat-input"
          type="text"
          className="assistant-input"
          placeholder="Ask anything about air, health, or routine..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          className="assistant-send-btn"
          disabled={!input.trim() || isAssistantThinking}
          aria-label="Send message"
        >
          <Send size={15} aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}
