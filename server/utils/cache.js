/**
 * Bounded LRU + TTL in-memory cache and concurrent request deduplication utilities.
 * @module server/utils/cache
 */

/**
 * Bounded in-memory TTL cache with true LRU eviction and expired-entry purging on insert.
 */
export class TtlCache {
  /**
   * Initializes a bounded TTL/LRU cache instance.
   * @param {{ maxEntries?: number }} [options={}] - Cache sizing options.
   */
  constructor({ maxEntries = 250 } = {}) {
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  /**
   * Retrieves a non-expired cached entry and promotes it as most recently used.
   * @param {string} key - Cache lookup key.
   * @returns {unknown} Cached value or undefined if missing or expired.
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Re-insert so Map iteration order tracks LRU recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  /**
   * Stores a value with a TTL, purging expired entries first and evicting the LRU entry if full.
   * @param {string} key - Cache key.
   * @param {unknown} value - Cached payload.
   * @param {number} ttlMs - Time-to-live in milliseconds.
   * @returns {void}
   */
  set(key, value, ttlMs) {
    if (this.maxEntries <= 0) return;
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
      this.store.delete(key);
      return;
    }
    const now = Date.now();
    this.store.delete(key);

    for (const [entryKey, entryVal] of this.store.entries()) {
      if (now > entryVal.expiresAt) {
        this.store.delete(entryKey);
      }
    }

    if (this.store.size >= this.maxEntries) {
      const lruKey = this.store.keys().next().value;
      if (lruKey !== undefined) {
        this.store.delete(lruKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: now + ttlMs,
    });
  }

  /**
   * Removes all entries from the cache.
   * @returns {void}
   */
  clear() {
    this.store.clear();
  }
}

/**
 * Wraps cache lookup and concurrent in-flight promise deduplication for a shared TtlCache.
 * @param {TtlCache} cache - Backing TTL/LRU cache instance.
 * @returns {(cacheKey: string, ttlMs: number, loader: () => Promise<unknown>) => Promise<unknown>} Deduplicating async loader.
 */
export function createCachedDedupe(cache) {
  const inFlight = new Map();

  /**
   * Resolves a key from cache, an existing in-flight promise, or a single fresh loader call.
   * @param {string} cacheKey - Deterministic cache key.
   * @param {number} ttlMs - Cache lifetime in milliseconds.
   * @param {() => Promise<unknown>} loader - Async producer invoked on cache miss.
   * @returns {Promise<unknown>} Resolved payload.
   */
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
