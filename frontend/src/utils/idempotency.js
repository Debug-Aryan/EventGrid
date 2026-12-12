/**
 * Generates a cryptographically strong UUID v4 idempotency key for a logical booking attempt.
 * Throws explicitly if `crypto.randomUUID` is unavailable rather than falling back to weak IDs.
 * @returns {string}
 */
export function generateIdempotencyKey() {
  if (
    typeof globalThis === 'undefined' ||
    !globalThis.crypto ||
    typeof globalThis.crypto.randomUUID !== 'function'
  ) {
    throw new Error('Secure UUID generation (crypto.randomUUID) is not supported in this browser.');
  }

  return globalThis.crypto.randomUUID();
}
