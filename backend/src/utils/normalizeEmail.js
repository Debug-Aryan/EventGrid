/**
 * Normalizes an email address by trimming whitespace and lowercasing.
 * @param {string} email
 */
export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}
