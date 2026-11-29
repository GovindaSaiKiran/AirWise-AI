import cors from 'cors';
import { sanitizeErrorMessage } from '../utils/sanitize.js';

/**
 * Security headers, strict CORS, bounded rate-limiting, observability, and error middleware.
 * @module server/middleware/security
 */

const MAX_RATE_LIMIT_BUCKETS = 1000;
const VALID_HOST_RE = /^[a-z0-9.-]+(?::\d+)?$/;
const VERCEL_TEST_HOST_RE = /^[a-z0-9-]+\.vercel\.app$/;
const CORS_BASE_OPTIONS = {
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  maxAge: 600,
};

function getRequestPath(req) {
  return String(req.originalUrl || req.path || '').split('?')[0];
}

function getForwardedProto(req) {
  return String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
}

/**
 * Applies defensive HTTP security headers including CSP with `form-action 'self'` and HTTPS-gated HSTS.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Next middleware callback.
 * @returns {void}
 */
export function securityHeadersMiddleware(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  if (process.env.NODE_ENV === 'production' && (req.secure || getForwardedProto(req) === 'https')) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

function getTrustedRequestHost(req) {
  const trustForwarded = Boolean(process.env.VERCEL || process.env.TRUST_PROXY === '1');
  const rawForwarded = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (rawForwarded && VALID_HOST_RE.test(rawForwarded)) {
    const allowTestVercel = process.env.NODE_ENV === 'test' && VERCEL_TEST_HOST_RE.test(rawForwarded);
    if (trustForwarded || allowTestVercel) {
      return rawForwarded;
    }
  }
  const rawHost = String(req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return VALID_HOST_RE.test(rawHost) ? rawHost : '';
}

function isOriginProtoCompatible(originProtocol, req) {
  const trustForwarded = Boolean(process.env.VERCEL || process.env.TRUST_PROXY === '1');
  const forwardedProto = getForwardedProto(req);
  const canTrustProto = trustForwarded || process.env.NODE_ENV === 'test';
  const isHttps = Boolean(req.secure) || (canTrustProto && forwardedProto === 'https');
  if (isHttps) return originProtocol === 'https:';
  if (canTrustProto && forwardedProto === 'http') return originProtocol === 'http:';
  return originProtocol === 'https:' || originProtocol === 'http:';
}

function isAllowedSameOrigin(origin, req) {
  const requestHost = getTrustedRequestHost(req);
  if (!requestHost) return false;
  try {
    const originUrl = new URL(origin);
    return (
      originUrl.host.toLowerCase() === requestHost &&
      isOriginProtoCompatible(originUrl.protocol, req)
    );
  } catch (_err) {
    return false;
  }
}

/**
 * Creates a strict CORS middleware restricting origins, HTTP methods, and request headers
 * while supporting trusted same-origin proxy deployments with protocol consistency checks.
 * @param {string[]} allowedOrigins - Explicit allowlist of permitted browser origins.
 * @returns {import('express').RequestHandler} Configured CORS Express middleware.
 */
export function createCorsMiddleware(allowedOrigins) {
  return cors((req, callback) => {
    const origin = req.headers.origin;
    if (!origin) {
      return callback(null, { ...CORS_BASE_OPTIONS, origin: false });
    }
    if (allowedOrigins.includes(origin) || isAllowedSameOrigin(origin, req)) {
      return callback(null, { ...CORS_BASE_OPTIONS, origin: true });
    }
    const err = new Error('Origin not allowed by CORS policy');
    err.statusCode = 403;
    return callback(err);
  });
}

function pruneAndEvictBuckets(hits, now, maxBuckets = MAX_RATE_LIMIT_BUCKETS) {
  if (hits.size < maxBuckets) return;
  for (const [entryKey, entryVal] of hits.entries()) {
    if (now > entryVal.resetAt) {
      hits.delete(entryKey);
    }
  }
  if (hits.size >= maxBuckets) {
    const oldestKey = hits.keys().next().value;
    if (oldestKey !== undefined) {
      hits.delete(oldestKey);
    }
  }
}

/**
 * Creates a bounded in-memory sliding-window rate limiter that prunes expired entries
 * before evicting only the oldest entry, and emits `Retry-After` on 429 responses.
 * @param {{ windowMs?: number, max?: number, bypassInTest?: boolean }} [options={}] - Limiter settings.
 * @returns {import('express').RequestHandler} Express rate-limiting middleware.
 */
export function createRateLimiter({ windowMs = 60_000, max = 120, bypassInTest = true } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    if (bypassInTest && process.env.NODE_ENV === 'test') {
      return next();
    }
    const now = Date.now();
    const key = req.ip || 'local';
    let bucket = hits.get(key);
    if (!bucket || now > bucket.resetAt) {
      if (bucket) hits.delete(key);
      pruneAndEvictBuckets(hits, now);
      bucket = { count: 0, resetAt: now + windowMs };
      hits.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      console.warn(
        JSON.stringify({
          event: 'rate_limit_exceeded',
          path: getRequestPath(req),
          status: 429,
        })
      );
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
    return next();
  };
}

/**
 * Secret-safe structured request observability for non-OK `/api/` responses.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Next middleware callback.
 * @returns {void}
 */
export function requestObservabilityMiddleware(req, res, next) {
  if (process.env.NODE_ENV === 'test') {
    return next();
  }
  const start = Date.now();
  res.on('finish', () => {
    const requestPath = getRequestPath(req);
    if (res.statusCode >= 400 && requestPath.startsWith('/api/')) {
      console.warn(
        JSON.stringify({
          event: 'api_non_ok',
          method: req.method,
          path: requestPath,
          status: res.statusCode,
          durationMs: Date.now() - start,
        })
      );
    }
  });
  return next();
}

/**
 * Central Express error handler sanitizing 4xx client errors and masking 5xx internals.
 * @param {Error & { status?: number, statusCode?: number }} err - Thrown or passed error.
 * @param {import('express').Request} _req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} _next - Unused next callback.
 * @returns {import('express').Response} JSON error response.
 */
export function errorHandlerMiddleware(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }
  const status = err?.statusCode || err?.status || 500;
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : sanitizeErrorMessage(err),
  });
}
