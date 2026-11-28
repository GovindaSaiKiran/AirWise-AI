import { useCallback, useEffect, useState } from 'react';
import { getAiStatus, sendMessage as sendAiMessage } from '../services/aiService';

function formatClockTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Hook managing AirWise AI assistant availability, conversation history, and retries.
 */
export function useAssistantChat(buildAiContext) {
  const [assistantMessages, setAssistantMessages] = useState([]);
  const [isAssistantThinking, setIsAssistantThinking] = useState(false);
  const [isAiAvailable, setIsAiAvailable] = useState(null);

  useEffect(() => {
    let active = true;
    getAiStatus().then((available) => {
      if (active) setIsAiAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const sendAssistantMessage = useCallback(
    async (text, { isRetry = false } = {}) => {
      const trimmed = text.trim();
      if (!trimmed || isAssistantThinking) return;

      const priorValidHistory = assistantMessages
        .filter((m) => !m.isError && m.content)
        .slice(-10)
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.content,
        }));

      if (isRetry) {
        setAssistantMessages((prev) => prev.filter((m) => !m.isError));
      } else {
        const userMsg = {
          id: `msg-user-${Date.now()}`,
          sender: 'user',
          content: trimmed,
          timestamp: formatClockTime(),
        };
        setAssistantMessages((prev) => [...prev.filter((m) => !m.isError), userMsg]);
      }

      setIsAssistantThinking(true);

      try {
        const reply = await sendAiMessage({
          message: trimmed,
          history: priorValidHistory,
          context: buildAiContext(),
        });
        setIsAiAvailable(true);
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `msg-ai-${Date.now()}`,
            sender: 'ai',
            content: reply.message,
            timestamp: formatClockTime(),
          },
        ]);
      } catch (err) {
        console.warn('AirWise AI chat request failed:', err?.message || err);
        setIsAiAvailable(false);
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `msg-err-${Date.now()}`,
            sender: 'ai',
            isError: true,
            retryText: trimmed,
            content: "I couldn't reach AirWise AI right now.\n\nPlease try again in a moment.",
            timestamp: formatClockTime(),
          },
        ]);
      } finally {
        setIsAssistantThinking(false);
      }
    },
    [assistantMessages, isAssistantThinking, buildAiContext]
  );

  const clearAssistantMessages = useCallback(() => {
    setAssistantMessages([]);
  }, []);

  return {
    assistantMessages,
    isAssistantThinking,
    isAiAvailable,
    sendAssistantMessage,
    clearAssistantMessages,
  };
}
