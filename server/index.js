import 'dotenv/config';
import express from 'express';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  buildDailyTimeline,
  classifyAqi,
  computeBestWindow,
  parseCoordinates,
  pm25ToUsAqi,
} from './utils/aqi.js';
import { TtlCache, createCachedDedupe } from './utils/cache.js';
import { sanitizeAiReply, sanitizeErrorMessage } from './utils/sanitize.js';
import {
  createCorsMiddleware,
  createRateLimiter,
  errorHandlerMiddleware,
  requestObservabilityMiddleware,
  securityHeadersMiddleware,
} from './middleware/security.js';
import { createConditionsRouter } from './routes/conditions.js';
import { createLocationRouter } from './routes/location.js';
import { createAiRouter } from './routes/ai.js';

const PORT = Number(process.env.PORT) || 3001;
const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = join(__dirname, '..', 'dist');

export {
  TtlCache,
  buildDailyTimeline,
  classifyAqi,
  computeBestWindow,
  parseCoordinates,
  pm25ToUsAqi,
  sanitizeAiReply,
  sanitizeErrorMessage,
};

/**
 * Configures and returns the hardened Express API application instance.
 * @param {{ rateLimitMax?: number, aiRateLimitMax?: number, bypassRateLimitInTest?: boolean }} [options]
 * @returns {import('express').Express}
 */
export function createApp({ rateLimitMax = 300, aiRateLimitMax = 30, bypassRateLimitInTest = true } = {}) {
  const app = express();
  const getKeys = () => ({
    OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY || '',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GEOAPIFY_API_KEY: process.env.GEOAPIFY_API_KEY || '',
  });

  const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const responseCache = new TtlCache({ maxEntries: 250 });
  const cachedDedupe = createCachedDedupe(responseCache);

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(requestObservabilityMiddleware);
  app.use(createCorsMiddleware(allowedOrigins));
  app.use(express.json({ limit: '64kb' }));

  const generalLimiter = createRateLimiter({
    windowMs: 60_000,
    max: rateLimitMax,
    bypassInTest: bypassRateLimitInTest,
  });
  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    max: aiRateLimitMax,
    bypassInTest: bypassRateLimitInTest,
  });

  app.use('/api/', generalLimiter);

  app.get('/api/health', (_req, res) => {
    const keys = getKeys();
    res.json({
      ok: true,
      services: {
        ai: Boolean(keys.GEMINI_API_KEY),
        geocoding: Boolean(keys.GEOAPIFY_API_KEY),
        weatherConfigured: Boolean(keys.OPENWEATHER_API_KEY),
      },
    });
  });

  app.use('/api', createConditionsRouter({ cachedDedupe, getKeys }));
  app.use('/api', createLocationRouter({ cachedDedupe, getKeys }));
  app.use('/api', createAiRouter({ aiLimiter, getKeys }));

  const distIndex = join(DIST_DIR, 'index.html');
  if (process.env.NODE_ENV !== 'test' && existsSync(distIndex)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(distIndex);
    });
  }

  app.use(errorHandlerMiddleware);

  return app;
}

export const app = createApp();

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution && process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.info(`AirWise API server listening on http://localhost:${PORT}`);
  });
}
