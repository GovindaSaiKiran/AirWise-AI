import { requestJson } from './api';

/**
 * AirWise AI Service
 * Provider-agnostic frontend boundary for AirWise AI chat and family guidance.
 */

/**
 * Checks whether the AirWise AI backend endpoint is configured and available.
 * @returns {Promise<boolean>} True if AI assistance is currently available.
 */
export async function getAiStatus() {
  try {
    const res = await requestJson('/api/ai/status');
    return Boolean(res?.available);
  } catch (err) {
    console.warn('Unable to check AI availability:', err?.message || err);
    return false;
  }
}

/**
 * Sends a user prompt with conversation history and live environmental context to AirWise AI.
 * @param {{ message: string, history?: Array<{ role: string, content: string }>, context?: object }} params - Chat request payload.
 * @returns {Promise<{ message: string, timestamp?: string }>} AI response payload.
 */
export async function sendMessage({ message, history = [], context = {} }) {
  const trimmed = (message || '').trim();
  if (!trimmed) {
    throw new Error('Message cannot be empty.');
  }

  return requestJson('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      message: trimmed,
      history,
      context,
    }),
  });
}

/**
 * Generates personalized pollution guidance recommendations for household family profiles.
 * @param {{ context?: object, familyMembers?: Array<object> }} params - Live context and household members.
 * @returns {Promise<{ recommendations: Array<object> }>} Personalized guidance list keyed by member ID.
 */
export async function generateFamilyPlan({ context = {}, familyMembers = [] }) {
  if (!Array.isArray(familyMembers) || familyMembers.length === 0) {
    return { recommendations: [] };
  }

  return requestJson('/api/family-plan', {
    method: 'POST',
    body: JSON.stringify({
      context,
      familyMembers,
    }),
  });
}
