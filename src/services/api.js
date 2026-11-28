/**
 * Core API client with timeout protection, standard error handling, and response normalization.
 */

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function requestJson(url, options = {}) {
  const { timeoutMs = 20000, signal: externalSignal, headers, ...restOptions } = options;

  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  let controller = null;
  let timeoutId = null;
  let effectiveSignal = externalSignal;

  if (timeoutMs > 0) {
    controller = new AbortController();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener('abort', () => controller.abort(externalSignal.reason), {
          once: true,
        });
      }
    }
    timeoutId = setTimeout(() => {
      controller.abort(new DOMException('Request timed out', 'TimeoutError'));
    }, timeoutMs);
    effectiveSignal = externalSignal && !timeoutId ? externalSignal : controller.signal;
  }

  try {
    const response = await fetch(url, {
      ...restOptions,
      signal: externalSignal && timeoutMs <= 0 ? externalSignal : effectiveSignal,
      headers: {
        ...defaultHeaders,
        ...(headers || {}),
      },
    });

    if (!response.ok) {
      let errorDetails = null;
      let message = `API request failed with status ${response.status}`;
      try {
        const errJson = await response.json();
        message = errJson.error || errJson.message || message;
        errorDetails = errJson;
      } catch (_parseErr) {
        // Upstream returned a non-JSON error body; keep status-based message
      }
      throw new ApiError(message, response.status, errorDetails);
    }

    return response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'TimeoutError' || (controller?.signal.aborted && !externalSignal?.aborted)) {
      throw new ApiError('Request timed out. Please check your connection and try again.', 408);
    }
    throw err;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
