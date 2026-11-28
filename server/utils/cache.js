/**
 * Bounded in-memory TTL cache with oldest-entry eviction.
 */
export class TtlCache {
  constructor({ maxEntries = 250 } = {}) {
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key, value, ttlMs) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  clear() {
    this.store.clear();
  }
}

/**
 * Wraps cache lookup + concurrent in-flight promise deduplication.
 */
export function createCachedDedupe(cache) {
  const inFlight = new Map();

  return async function cachedDedupe(cacheKey, ttlMs, loader) {
    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }
    if (inFlight.has(cacheKey)) {
      return inFlight.get(cacheKey);
    }

    const promise = (async () => {
      try {
        const result = await loader();
        cache.set(cacheKey, result, ttlMs);
        return result;
      } finally {
        inFlight.delete(cacheKey);
      }
    })();

    inFlight.set(cacheKey, promise);
    return promise;
  };
}
