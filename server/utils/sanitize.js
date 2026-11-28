const PROVIDER_PATTERNS = [
  /\bgemini(?:-[a-z0-9.]+)*\b/gi,
  /\bgemma(?:-[a-z0-9.]+)*\b/gi,
  /\bopenai\b/gi,
  /\bgpt-[a-z0-9.-]+\b/gi,
  /\bclaude(?:-[a-z0-9.-]+)*\b/gi,
  /\banthropic\b/gi,
  /\bgroq\b/gi,
  /\bqwen(?:-[a-z0-9.-]+)*\b/gi,
  /\bgoogle\s+(?:ai|gemini|generative\s+language)\b/gi,
  /generativelanguage\.googleapis\.com/gi,
];

/**
 * Strips API keys, query credentials, and secret tokens from error strings.
 */
export function sanitizeErrorMessage(err) {
  const raw = err instanceof Error ? err.message : String(err || 'Unexpected server error');
  return raw
    .replace(/((?:[?&]|\b)(?:apiKey|appid|key|token)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]')
    .slice(0, 200);
}

/**
 * Enforces backend defense-in-depth so LLM responses never leak provider/model names or API keys.
 */
export function sanitizeAiReply(text) {
  let clean = String(text || '')
    .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]')
    .replace(/((?:[?&]|\b)(?:apiKey|appid|key|token)=)[^&\s]+/gi, '$1[REDACTED]');

  for (const pattern of PROVIDER_PATTERNS) {
    clean = clean.replace(pattern, 'AirWise AI');
  }

  return clean.trim();
}

function delayRetry() {
  return new Promise((r) => setTimeout(r, process.env.NODE_ENV === 'test' ? 0 : 250));
}

function isRetryableGet(options) {
  return !options.method || String(options.method).toUpperCase() === 'GET';
}

function attemptFetch(url, options, timeoutMs) {
  return fetch(url, { ...options, signal: options.signal || AbortSignal.timeout(timeoutMs) });
}

function shouldRetry(attempt, maxAttempts, signal) {
  return attempt + 1 < maxAttempts && !signal?.aborted;
}

/**
 * Executes fetch with an automatic AbortSignal timeout and optional retries for safe idempotent GET calls.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 10000, retries = 0) {
  const maxAttempts = isRetryableGet(options) ? 1 + Math.max(0, retries) : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const canRetry = shouldRetry(attempt, maxAttempts, options.signal);
    try {
      const response = await attemptFetch(url, options, timeoutMs);
      if (response.status >= 500 && canRetry) {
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
