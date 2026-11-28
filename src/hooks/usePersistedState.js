import { useEffect, useState } from 'react';

/**
 * Loads a JSON-serialized value from localStorage with structural validation.
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
function loadStoredValue(key, fallback) {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    if (Array.isArray(fallback)) {
      return Array.isArray(parsed) ? parsed : fallback;
    }
    if (fallback && typeof fallback === 'object') {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return fallback;
      }
      if (
        'latitude' in fallback &&
        (typeof parsed.latitude !== 'number' ||
          typeof parsed.longitude !== 'number' ||
          !Number.isFinite(parsed.latitude) ||
          !Number.isFinite(parsed.longitude))
      ) {
        return fallback;
      }
      return parsed;
    }
    return parsed ?? fallback;
  } catch (err) {
    console.warn('Unable to restore saved state:', key, err?.message || err);
    return fallback;
  }
}

/**
 * React state hook synchronized to localStorage with safe JSON persistence.
 * @template T
 * @param {string} key - Storage key
 * @param {T} fallback - Default value when storage is empty or malformed
 * @returns {[T, import('react').Dispatch<import('react').SetStateAction<T>>]}
 */
export function usePersistedState(key, fallback) {
  const [state, setState] = useState(() => loadStoredValue(key, fallback));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch (err) {
      console.warn('Unable to persist state to storage:', key, err?.message || err);
    }
  }, [key, state]);

  return [state, setState];
}
