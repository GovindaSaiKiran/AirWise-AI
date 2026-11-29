import { Router } from 'express';
import {
  CHAT_SYSTEM_INSTRUCTION,
  FAMILY_SYSTEM_INSTRUCTION,
  buildChatContents,
  buildFamilyPlanPrompt,
  callLlmText,
  parseFamilyPlanResponse,
  validateChatPayload,
  validateFamilyPlanPayload,
} from '../services/aiClient.js';
import { sanitizeErrorMessage } from '../utils/sanitize.js';

/**
 * Express router for AirWise AI status, conversational chat, and family guidance endpoints.
 * @module server/routes/ai
 */

/**
 * Creates Express router for AirWise AI chat and personalized family plan endpoints.
 * @param {{ aiLimiter: import('express').RequestHandler, getKeys: () => { GEMINI_API_KEY: string } }} deps
 * @returns {import('express').Router} Configured AI Express router.
 */
export function createAiRouter({ aiLimiter, getKeys }) {
  const router = Router();

  router.get('/ai/status', (_req, res) => {
    res.json({ available: Boolean(getKeys().GEMINI_API_KEY) });
  });

  router.post('/family-plan', aiLimiter, async (req, res) => {
    const validated = validateFamilyPlanPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    try {
      const prompt = buildFamilyPlanPrompt(validated.context, validated.familyMembers);
      const rawText = await callLlmText({
        apiKey: getKeys().GEMINI_API_KEY,
        systemInstruction: FAMILY_SYSTEM_INSTRUCTION,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        responseMimeType: 'application/json',
      });
      return res.json({ recommendations: parseFamilyPlanResponse(rawText) });
    } catch (err) {
      console.error('Family plan generation error:', sanitizeErrorMessage(err));
      return res.status(502).json({ error: 'Unable to update family recommendations right now.' });
    }
  });

  router.post('/ai/chat', aiLimiter, async (req, res) => {
    const validated = validateChatPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    try {
      const contents = buildChatContents(
        validated.context,
        validated.history,
        validated.userMessage
      );
      const message = await callLlmText({
        apiKey: getKeys().GEMINI_API_KEY,
        systemInstruction: CHAT_SYSTEM_INSTRUCTION,
        contents,
      });
      return res.json({ message, timestamp: new Date().toISOString() });
    } catch (err) {
      console.error('AI chat error:', sanitizeErrorMessage(err));
      return res.status(502).json({
        error: "I couldn't reach AirWise AI right now. Please try again in a moment.",
      });
    }
  });

  return router;
}
