import { sanitizeAiReply } from '../utils/sanitize.js';

/**
 * Strict AI request payload validation, context whitelisting, and response normalization.
 * @module server/services/aiValidation
 */

const ALLOWED_CONTEXT_KEYS = ['location', 'airQuality', 'weather', 'family', 'currentTime'];
const ALLOWED_PLAN_CATEGORIES = new Set(['commute', 'home', 'fitness', 'senior']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Extracts a bounded primitive string from untrusted values without stringifying objects.
 * @param {unknown} value - Input field value.
 * @param {number} maxLen - Maximum output string length.
 * @returns {string} Truncated string value.
 */
export function safeString(value, maxLen) {
  if (typeof value === 'string') return value.slice(0, maxLen);
  if (typeof value === 'number') return String(value).slice(0, maxLen);
  return '';
}

/**
 * Filters an untrusted context payload down to the whitelisted AirWise context keys.
 * @param {unknown} context - Raw context object from request body.
 * @returns {object} Whitelisted shallow context object.
 */
export function sanitizeAirWiseContext(context) {
  if (!isPlainObject(context)) return {};
  const clean = {};
  for (const key of ALLOWED_CONTEXT_KEYS) {
    if (context[key] !== undefined) {
      clean[key] = context[key];
    }
  }
  return clean;
}

function validateChatMessage(rawMessage) {
  if (rawMessage == null) return { error: 'Message is required' };
  if (typeof rawMessage !== 'string') return { error: 'Message must be a string' };
  const trimmed = rawMessage.trim();
  if (!trimmed) return { error: 'Message is required' };
  if (trimmed.length > 2000) return { error: 'Message must be 2000 characters or fewer' };
  return { userMessage: trimmed };
}

function normalizeChatHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-10)
    .filter(
      (item) =>
        isPlainObject(item) &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0
    )
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content.slice(0, 2000) }],
    }));
}

/**
 * Validates and normalizes the `/api/ai/chat` request payload.
 * @param {unknown} body - Parsed JSON request body.
 * @returns {{ error: string } | { userMessage: string, history: object[], context: object }} Validation result.
 */
export function validateChatPayload(body) {
  if (!isPlainObject(body)) return { error: 'Message is required' };
  const msgCheck = validateChatMessage(body.message);
  if (msgCheck.error) return msgCheck;

  if (body.history !== undefined) {
    if (!Array.isArray(body.history)) return { error: 'history must be an array' };
    if (body.history.length > 20) return { error: 'history must contain 20 turns or fewer' };
  }
  if (body.context !== undefined && body.context !== null && !isPlainObject(body.context)) {
    return { error: 'context must be an object' };
  }
  return {
    userMessage: msgCheck.userMessage,
    history: normalizeChatHistory(body.history),
    context: sanitizeAirWiseContext(body.context),
  };
}

function isInvalidAgeValue(rawAge) {
  if (rawAge === undefined || rawAge === null || String(rawAge).trim() === '') return false;
  if (typeof rawAge === 'boolean' || typeof rawAge === 'object') return true;
  const parsed = Number(rawAge);
  return !Number.isFinite(parsed) || parsed < 0 || parsed > 120;
}

function validateMembersList(familyMembers) {
  if (!Array.isArray(familyMembers) || familyMembers.length === 0 || familyMembers.length > 20) {
    return 'familyMembers array (1-20 members) is required';
  }
  for (const member of familyMembers) {
    if (!isPlainObject(member)) return 'Each family member must be an object';
    if (isInvalidAgeValue(member.age)) {
      return 'Family member age must be a number between 0 and 120';
    }
  }
  return null;
}

/**
 * Validates and normalizes the `/api/family-plan` request payload.
 * @param {unknown} body - Parsed JSON request body.
 * @returns {{ error: string } | { context: object, familyMembers: object[] }} Validation result.
 */
export function validateFamilyPlanPayload(body) {
  const { context, familyMembers } = isPlainObject(body) ? body : {};
  const membersError = validateMembersList(familyMembers);
  if (membersError) return { error: membersError };

  if (context !== undefined && context !== null && !isPlainObject(context)) {
    return { error: 'context must be an object' };
  }
  return { context: sanitizeAirWiseContext(context), familyMembers };
}

/**
 * Parses and sanitizes the JSON recommendation payload returned by the LLM.
 * @param {string} rawText - Raw model output text potentially wrapped in markdown fences.
 * @returns {object[]} Array of sanitized recommendation records with whitelisted categories.
 */
export function parseFamilyPlanResponse(rawText) {
  const stripped = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const aiResult = JSON.parse(stripped);
  if (!Array.isArray(aiResult?.recommendations)) {
    throw new Error('Unexpected family plan response shape');
  }
  return aiResult.recommendations.filter(isPlainObject).map((rec) => {
    const rawCat = typeof rec.category === 'string' ? rec.category.trim().toLowerCase() : '';
    return {
      id: sanitizeAiReply(safeString(rec.id, 60)),
      category: ALLOWED_PLAN_CATEGORIES.has(rawCat) ? rawCat : 'home',
      recommendation: sanitizeAiReply(typeof rec.recommendation === 'string' ? rec.recommendation : ''),
      why: sanitizeAiReply(typeof rec.why === 'string' ? rec.why : ''),
      impactNote: sanitizeAiReply(typeof rec.impactNote === 'string' ? rec.impactNote : ''),
    };
  });
}
