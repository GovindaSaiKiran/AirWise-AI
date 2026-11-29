import { useEffect, useState } from 'react';

function isValidArrayShape(parsed) {
  if (!Array.isArray(parsed)) return false;
  return parsed.every(
    (item) => item != null && (typeof item === 'string' || (typeof item === 'object' && !Array.isArray(item)))
  );
}

function isValidGeoObject(parsed) {
  return (
    Number.isFinite(parsed.latitude) &&
    Number.isFinite(parsed.longitude) &&
    typeof parsed.city === 'string' &&
    parsed.city.trim().length > 0
  );
}

function isValidStoredShape(parsed, fallback, validate) {
  if (typeof validate === 'function') return Boolean(validate(parsed));
  if (Array.isArray(fallback)) return isValidArrayShape(parsed);
  if (!fallback || typeof fallback !== 'object') return true;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  return 'latitude' in fallback ? isValidGeoObject(parsed) : true;
}

function loadStoredValue(key, fallback, validate) {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    return isValidStoredShape(parsed, fallback, validate) ? (parsed ?? fallback) : fallback;
  } catch (err) {
    console.warn('Unable to restore saved state:', key, err?.message || err);
    return fallback;
  }
}

/**
 * React state hook synchronized to localStorage with safe JSON persistence and shape validation.
 * @template T
 * @param {string} key - localStorage key name.
 * @param {T} fallback - Default value used when storage is empty or fails validation.
 * @param {(parsed: unknown) => boolean} [validate] - Optional predicate validating restored JSON payloads.
 * @returns {[T, import('react').Dispatch<import('react').SetStateAction<T>>]} State tuple.
 */
export function usePersistedState(key, fallback, validate) {
  const [state, setState] = useState(() => loadStoredValue(key, fallback, validate));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch (err) {
      console.warn('Unable to persist state to storage:', key, err?.message || err);
    }
  }, [key, state]);

  return [state, setState];
}
