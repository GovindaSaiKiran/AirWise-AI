import cors from 'cors';
import { sanitizeErrorMessage } from '../utils/sanitize.js';

export function securityHeadersMiddleware(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
  );
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export function createCorsMiddleware(allowedOrigins) {
  return cors((req, callback) => {
    const origin = req.headers.origin;
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, { origin: true });
    }

    const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();

    if (requestHost) {
      try {
        const originUrl = new URL(origin);
        if (
          (originUrl.protocol === 'https:' || originUrl.protocol === 'http:') &&
          originUrl.host.toLowerCase() === requestHost
        ) {
          return callback(null, { origin: true });
        }
      } catch (_err) {
        // Malformed Origin header falls through to 403 rejection
      }
    }

    const err = new Error('Origin not allowed by CORS policy');
    err.statusCode = 403;
    return callback(err);
  });
}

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
      bucket = { count: 0, resetAt: now + windowMs };
      if (hits.size > 500) hits.clear();
      hits.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      console.warn(
        JSON.stringify({
          event: 'rate_limit_exceeded',
          path: req.path,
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
 * Secret-safe structured request observability for errors, rate limits, and slow/failed API calls.
 */
export function requestObservabilityMiddleware(req, res, next) {
  if (process.env.NODE_ENV === 'test') {
    return next();
  }
  const start = Date.now();
  res.on('finish', () => {
    if (res.statusCode >= 400 && req.path.startsWith('/api/')) {
      console.warn(
        JSON.stringify({
          event: 'api_non_ok',
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - start,
        })
      );
    }
  });
  return next();
}

export function errorHandlerMiddleware(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }
  const status = err?.statusCode || err?.status || 500;
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : sanitizeErrorMessage(err),
  });
}
