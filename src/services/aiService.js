import { requestJson } from './api';

/**
 * AirWise AI Service
 * Provider-agnostic frontend boundary for AirWise AI chat and family guidance.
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
