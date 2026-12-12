const AUTH_PATHS = new Set(['/login', '/register']);

function hasControlCharacters(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a `?redirect=` query value and returns a safe internal path or `'/'`.
 * Rejects external URLs, protocol-relative URLs, backslashes, control chars, and auth loops.
 * @param {string} search
 * @returns {string}
 */
export function getSafeRedirectPath(search = '') {
  const params = new URLSearchParams(search);
  const rawRedirect = params.get('redirect');

  if (!rawRedirect || typeof rawRedirect !== 'string') {
    return '/';
  }

  const trimmed = rawRedirect.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    hasControlCharacters(trimmed)
  ) {
    return '/';
  }

  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.origin !== window.location.origin || AUTH_PATHS.has(parsed.pathname)) {
      return '/';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}
