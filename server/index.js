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

/**
 * AirWise Express API server and standalone SPA static host entrypoint.
 * @module server/index
 */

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

function getAllowedOrigins() {
  return (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

function readRuntimeKeys() {
  return {
    OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY || '',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GEOAPIFY_API_KEY: process.env.GEOAPIFY_API_KEY || '',
  };
}

function configureStaticAssets(appInstance) {
  const distIndex = join(DIST_DIR, 'index.html');
  if (process.env.NODE_ENV === 'test' || !existsSync(distIndex)) return;

  appInstance.use(
    express.static(DIST_DIR, {
      maxAge: '1y',
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );
  appInstance.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(distIndex);
  });
}

/**
 * Configures and returns the hardened Express API application instance.
 * @param {{ rateLimitMax?: number, aiRateLimitMax?: number, bypassRateLimitInTest?: boolean }} [options={}] - Server factory overrides.
 * @returns {import('express').Express} Configured Express application.
 */
export function createApp({ rateLimitMax = 300, aiRateLimitMax = 30, bypassRateLimitInTest = true } = {}) {
  const appInstance = express();
  const responseCache = new TtlCache({ maxEntries: 250 });
  const cachedDedupe = createCachedDedupe(responseCache);

  if (process.env.VERCEL || process.env.TRUST_PROXY === '1') {
    appInstance.set('trust proxy', 1);
  }
  appInstance.disable('x-powered-by');
  appInstance.use(securityHeadersMiddleware);
  appInstance.use(requestObservabilityMiddleware);
  appInstance.use(createCorsMiddleware(getAllowedOrigins()));
  appInstance.use(express.json({ limit: '64kb' }));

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

  appInstance.use('/api/', generalLimiter);

  appInstance.get('/api/health', (_req, res) => {
    const keys = readRuntimeKeys();
    res.json({
      ok: true,
      services: {
        ai: Boolean(keys.GEMINI_API_KEY),
        geocoding: Boolean(keys.GEOAPIFY_API_KEY),
        weatherConfigured: Boolean(keys.OPENWEATHER_API_KEY),
      },
    });
  });

  appInstance.use('/api', createConditionsRouter({ cachedDedupe, getKeys: readRuntimeKeys }));
  appInstance.use('/api', createLocationRouter({ cachedDedupe, getKeys: readRuntimeKeys }));
  appInstance.use('/api', createAiRouter({ aiLimiter, getKeys: readRuntimeKeys }));

  configureStaticAssets(appInstance);
  appInstance.use(errorHandlerMiddleware);

  return appInstance;
}

/**
 * Shared singleton Express application instance used by both Vercel serverless and standalone Node.
 * @type {import('express').Express}
 */
export const app = createApp();

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution && process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.info(`AirWise API server listening on http://localhost:${PORT}`);
  });
}
