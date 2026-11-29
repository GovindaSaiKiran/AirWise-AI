let idSequence = 0;

/**
 * Generates a collision-safe unique identifier for client-side records.
 * @param {string} prefix - Domain prefix such as 'fam', 'rep', 'notif', or 'msg-user'.
 * @returns {string} Collision-safe unique identifier string.
 */
export function createUniqueId(prefix) {
  idSequence += 1;
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${idSequence}`;
}
