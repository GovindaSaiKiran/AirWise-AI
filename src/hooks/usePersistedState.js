import { useEffect, useState } from 'react';

function isValidStoredShape(parsed, fallback) {
  if (Array.isArray(fallback)) return Array.isArray(parsed);
  if (!fallback || typeof fallback !== 'object') return true;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  if ('latitude' in fallback) {
    return Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude);
  }
  return true;
}

function loadStoredValue(key, fallback) {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    return isValidStoredShape(parsed, fallback) ? (parsed ?? fallback) : fallback;
  } catch (err) {
    console.warn('Unable to restore saved state:', key, err?.message || err);
    return fallback;
  }
}

/**
 * React state hook synchronized to localStorage with safe JSON persistence.
 * @template T
 * @param {string} key
 * @param {T} fallback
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
