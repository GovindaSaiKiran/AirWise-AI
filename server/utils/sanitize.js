/**
 * Secret redaction, AI response sanitization, and SSRF-hardened upstream fetch utilities.
 * @module server/utils/sanitize
 */

const PROVIDER_PATTERNS = [
  /\bgemini(?:-[a-z0-9.]+)*\b/gi,
  /\bgemma(?:-[a-z0-9.]+)*\b/gi,
  /\bdeepmind\b/gi,
  /\bvertex(?:\s+ai)?\b/gi,
  /\bpalm(?:\s*2)?\b/gi,
  /\bbard\b/gi,
  /\bopenai\b/gi,
  /\bgpt-[a-z0-9.-]+\b/gi,
  /\bclaude(?:-[a-z0-9.-]+)*\b/gi,
  /\banthropic\b/gi,
  /\bgroq\b/gi,
  /\bqwen(?:-[a-z0-9.-]+)*\b/gi,
  /\bgoogle\s+(?:ai|gemini|generative\s+language)\b/gi,
  /\b(?:by|from)\s+google\b/gi,
  /generativelanguage\.googleapis\.com/gi,
];

const ALLOWED_UPSTREAM_HOSTS = new Set([
  'air-quality-api.open-meteo.com',
  'api.open-meteo.com',
  'api.openweathermap.org',
  'api.geoapify.com',
  'maps.geoapify.com',
  'generativelanguage.googleapis.com',
]);

function redactSecrets(text) {
  return String(text || '')
    .replace(/((?:[?&]|\b)(?:api_key|apiKey|access_token|appid|key|token)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]')
    .replace(/\bsk-[A-Za-z0-9_-]{4,}/g, '[REDACTED]');
}

function extractErrorText(err) {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object' && typeof err.message === 'string') return err.message;
  return String(err || 'Unexpected server error');
}

/**
 * Strips API keys, query credentials, Bearer headers, and secret tokens from error values.
 * @param {unknown} err - Caught error instance, error-like object, or message string.
 * @returns {string} Truncated, secret-redacted error message safe for server logs.
 */
export function sanitizeErrorMessage(err) {
  return redactSecrets(extractErrorText(err)).slice(0, 200);
}

/**
 * Enforces backend defense-in-depth so LLM responses never leak provider/model names or API keys.
 * @param {unknown} text - Raw generated model text.
 * @returns {string} Trimmed text with provider/model identifiers and credentials redacted.
 */
export function sanitizeAiReply(text) {
  let clean = redactSecrets(text);
  for (const pattern of PROVIDER_PATTERNS) {
    clean = clean.replace(pattern, 'AirWise AI');
  }
  return clean.trim();
}

function assertAllowedUpstreamUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl));
  } catch (err) {
    throw new Error('Invalid upstream URL', { cause: err });
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error('Disallowed upstream host or protocol');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Credentials in upstream URL authority are not allowed');
  }
}

function delayRetry() {
  return new Promise((r) => setTimeout(r, process.env.NODE_ENV === 'test' ? 0 : 250));
}

function isRetryableGet(options) {
  return !options.method || String(options.method).toUpperCase() === 'GET';
}

function attemptFetch(url, options, timeoutMs) {
  return fetch(url, {
    ...options,
    redirect: 'error',
    signal: options.signal || AbortSignal.timeout(timeoutMs),
  });
}

function shouldRetry(attempt, maxAttempts, signal) {
  return attempt + 1 < maxAttempts && !signal?.aborted;
}

async function drainBodyBeforeRetry(response) {
  try {
    await response.body?.cancel?.();
  } catch (_err) {
    // Best-effort socket cleanup before retrying upstream request
  }
}

/**
 * Executes an HTTPS-only, host-allowlisted fetch with automatic AbortSignal timeout,
 * disabled redirects, and optional retries for safe idempotent GET calls.
 * @param {string} url - Target HTTPS upstream endpoint on an allowlisted host.
 * @param {RequestInit} [options={}] - Fetch options passed to native fetch.
 * @param {number} [timeoutMs=10000] - Per-attempt abort timeout in milliseconds.
 * @param {number} [retries=0] - Number of extra attempts for idempotent GET requests on 5xx/network errors.
 * @returns {Promise<Response>} Upstream HTTP response object.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 10000, retries = 0) {
  assertAllowedUpstreamUrl(url);
  const maxAttempts = isRetryableGet(options) ? 1 + Math.max(0, retries) : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const canRetry = shouldRetry(attempt, maxAttempts, options.signal);
    try {
      const response = await attemptFetch(url, options, timeoutMs);
      if (response.status >= 500 && canRetry) {
        await drainBodyBeforeRetry(response);
        await delayRetry();
        continue;
      }
      return response;
    } catch (err) {
      if (!canRetry) throw err;
      await delayRetry();
    }
  }
  throw new Error('Request failed after retries');
}
