import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAiStatus, sendMessage as sendAiMessage } from '../services/aiService';
import { createUniqueId } from '../utils/idGenerator';

function formatClockTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function buildHistorySnapshot(messages) {
  return messages
    .filter((m) => !m.isError && m.content)
    .slice(-10)
    .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.content }));
}

function createChatEntry(prefix, sender, content, extra = {}) {
  return { id: createUniqueId(prefix), sender, content, timestamp: formatClockTime(), ...extra };
}

/**
 * Hook managing AirWise AI assistant availability, conversation history, and retries.
 * @param {() => object} buildAiContext - Callback returning structured live location, AQI, weather, and family context.
 * @returns {{
 *   assistantMessages: Array<object>,
 *   isAssistantThinking: boolean,
 *   isAiAvailable: boolean | null,
 *   sendAssistantMessage: (text: string, options?: { isRetry?: boolean }) => Promise<void>,
 *   clearAssistantMessages: () => void
 * }} Assistant chat state and actions.
 */
export function useAssistantChat(buildAiContext) {
  const [assistantMessages, setAssistantMessages] = useState([]);
  const [isAssistantThinking, setIsAssistantThinking] = useState(false);
  const [isAiAvailable, setIsAiAvailable] = useState(null);
  const messagesRef = useRef(assistantMessages);
  const thinkingRef = useRef(false);

  useEffect(() => {
    messagesRef.current = assistantMessages;
  }, [assistantMessages]);

  useEffect(() => {
    let active = true;
    getAiStatus().then((available) => {
      if (active) setIsAiAvailable(available);
    });
    return () => { active = false; };
  }, []);

  const sendAssistantMessage = useCallback(
    async (text, { isRetry = false } = {}) => {
      const trimmed = text.trim();
      if (!trimmed || thinkingRef.current) return;

      const priorValidHistory = buildHistorySnapshot(messagesRef.current);
      if (isRetry) {
        setAssistantMessages((prev) => prev.filter((m) => !m.isError));
      } else {
        const userMsg = createChatEntry('msg-user', 'user', trimmed);
        setAssistantMessages((prev) => [...prev.filter((m) => !m.isError), userMsg]);
      }

      thinkingRef.current = true;
      setIsAssistantThinking(true);
      try {
        const reply = await sendAiMessage({
          message: trimmed,
          history: priorValidHistory,
          context: buildAiContext(),
        });
        setIsAiAvailable(true);
        setAssistantMessages((prev) => [...prev, createChatEntry('msg-ai', 'ai', reply.message)]);
      } catch (err) {
        console.warn('AirWise AI chat request failed:', err?.message || err);
        setIsAiAvailable(false);
        const fallback = "I couldn't reach AirWise AI right now.\n\nPlease try again in a moment.";
        setAssistantMessages((prev) => [
          ...prev,
          createChatEntry('msg-err', 'ai', fallback, { isError: true, retryText: trimmed }),
        ]);
      } finally {
        thinkingRef.current = false;
        setIsAssistantThinking(false);
      }
    },
    [buildAiContext]
  );

  const clearAssistantMessages = useCallback(() => setAssistantMessages([]), []);

  return useMemo(
    () => ({
      assistantMessages, isAssistantThinking, isAiAvailable,
      sendAssistantMessage, clearAssistantMessages,
    }),
    [assistantMessages, isAssistantThinking, isAiAvailable, sendAssistantMessage, clearAssistantMessages]
  );
}
