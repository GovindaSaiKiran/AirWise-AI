/**
 * Core API client with timeout protection, standard error handling, and response normalization.
 */

/**
 * Structured error returned when an AirWise backend request fails or times out.
 */
export class ApiError extends Error {
  /**
   * @param {string} message - Human-readable error message.
   * @param {number} [status=500] - HTTP status code associated with the failure.
   * @param {object | null} [details=null] - Optional structured error payload from upstream.
   */
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function createTimeoutController(timeoutMs, externalSignal) {
  if (timeoutMs <= 0) {
    return { controller: null, timeoutId: null, signal: externalSignal };
  }
  const controller = new AbortController();
  if (externalSignal?.aborted) {
    controller.abort(externalSignal.reason);
  } else if (externalSignal) {
    externalSignal.addEventListener('abort', () => controller.abort(externalSignal.reason), {
      once: true,
    });
  }
  const timeoutId = setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);
  return { controller, timeoutId, signal: controller.signal };
}

async function parseErrorResponse(response) {
  let errorDetails = null;
  let message = `API request failed with status ${response.status}`;
  try {
    const errJson = await response.json();
    message = errJson.error || errJson.message || message;
    errorDetails = errJson;
  } catch (_parseErr) {
    // Upstream returned a non-JSON error body; keep status-based message
  }
  return new ApiError(message, response.status, errorDetails);
}

function normalizeRequestError(err, controller, externalSignal) {
  if (err instanceof ApiError) return err;
  const timedOut = err?.name === 'TimeoutError' || Boolean(controller?.signal.aborted && !externalSignal?.aborted);
  return timedOut
    ? new ApiError('Request timed out. Please check your connection and try again.', 408)
    : err;
}

/**
 * Executes a JSON HTTP request with timeout cancellation and normalized ApiError throwing.
 * @param {string} url
 * @param {RequestInit & { timeoutMs?: number }} [options]
 * @returns {Promise<any>}
 */
export async function requestJson(url, options = {}) {
  const { timeoutMs = 20000, signal: externalSignal, headers, ...restOptions } = options;
  const { controller, timeoutId, signal } = createTimeoutController(timeoutMs, externalSignal);

  try {
    const response = await fetch(url, {
      ...restOptions,
      signal,
      headers: { 'Content-Type': 'application/json', ...headers },
    });
    if (!response.ok) throw await parseErrorResponse(response);
    return response.json();
  } catch (err) {
    throw normalizeRequestError(err, controller, externalSignal);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
