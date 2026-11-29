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

function getStatusIndicator(isAiAvailable) {
  if (isAiAvailable === null) return { label: 'Checking', tone: 'checking' };
  if (isAiAvailable) return { label: 'Ready', tone: 'ready' };
  return { label: 'Unavailable', tone: 'unavailable' };
}

function AiEmptySuggestions({ onSelect, disabled }) {
  return (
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
            onClick={() => onSelect(card.text)}
            disabled={disabled}
          >
            <span className="ai-suggestion-emoji" aria-hidden="true">
              {card.emoji}
            </span>
            <span>{card.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ChatMessageItem({ msg, isThinking, onRetry }) {
  if (msg.sender === 'user') return <div className="chat-bubble-user">{msg.content}</div>;
  if (msg.isError) {
    return (
      <div className="chat-card-ai chat-card-error" role="alert">
        <div className="flex-row-center gap-8 form-error-msg ai-error-title">
          <AlertCircle size={16} aria-hidden="true" />
          <span>Assistant unavailable</span>
        </div>
        <ChatMarkdown content={msg.content} />
        {msg.retryText && (
          <button
            type="button"
            className="btn btn-secondary btn-retry-compact self-start"
            onClick={() => onRetry(msg.retryText, { isRetry: true })}
            disabled={isThinking}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Try again</span>
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="chat-card-ai">
      <ChatMarkdown content={msg.content} />
    </div>
  );
}

function AiPanelHeader({ status, showClear, onClear, onClose }) {
  return (
    <div className="assistant-header">
      <div>
        <div className="assistant-title-row">
          <span className="assistant-badge" aria-hidden="true">
            <Sparkles size={15} />
          </span>
          <h2 className="assistant-title">AirWise AI</h2>
          <span className={`ai-status-pill ai-status-${status.tone}`} aria-live="polite">
            <span className="live-dot" aria-hidden="true" />
            <span>{status.label}</span>
          </span>
        </div>
        <p className="assistant-subtitle">Your personal pollution copilot</p>
      </div>

      <div className="flex-row-center gap-6">
        {showClear && (
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={onClear}
            title="Start new conversation"
            aria-label="Clear conversation"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="assistant-close-btn" onClick={onClose} aria-label="Close AirWise AI">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Right-hand AirWise AI assistant chat panel with contextual quick prompts and markdown responses.
 * @param {{ isOpen: boolean, onClose: () => void }} props - Panel visibility and close handler.
 * @returns {import('react').ReactElement} Assistant drawer landmark.
 */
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
    if (!el || (assistantMessages.length === 0 && !isAssistantThinking)) return;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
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

  return (
    <aside
      id="ai-assistant-panel"
      className={`assistant-column ${isOpen ? 'open' : ''}`}
      aria-label="AirWise AI Assistant"
    >
      <AiPanelHeader
        status={getStatusIndicator(isAiAvailable)}
        showClear={assistantMessages.length > 0}
        onClear={clearAssistantMessages}
        onClose={onClose}
      />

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
          <AiEmptySuggestions onSelect={sendAssistantMessage} disabled={isAssistantThinking} />
        ) : (
          assistantMessages.map((msg) => (
            <ChatMessageItem key={msg.id} msg={msg} isThinking={isAssistantThinking} onRetry={sendAssistantMessage} />
          ))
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
