const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const NETWORK_ERROR_MESSAGE =
  'Unable to reach the server. Please check your connection and try again.';
const TIMEOUT_ERROR_MESSAGE = 'The request timed out. Please try again.';
const SERVER_ERROR_MESSAGE = 'A server error occurred. Please try again later.';
const RATE_LIMIT_MESSAGE = 'Too many requests. Please wait a moment and try again.';

function normalizeFieldErrors(errorsArray) {
  if (!Array.isArray(errorsArray)) {
    return {};
  }

  const fieldErrors = {};
  for (const item of errorsArray) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.field === 'string' &&
      item.field.trim() &&
      typeof item.message === 'string' &&
      item.message.trim() &&
      !(item.field in fieldErrors)
    ) {
      fieldErrors[item.field] = item.message.trim();
    }
  }

  return fieldErrors;
}

function isSafeBackendMessage(value) {
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) {
    return false;
  }

  // Reject raw HTML pages or stack-like multi-line internal traces
  if (trimmed.startsWith('<') || /\n\s*at\s+/.test(trimmed)) {
    return false;
  }

  return true;
}

function extractRetryAfterSeconds(headers) {
  if (!headers || typeof headers !== 'object') {
    return null;
  }

  const rawHeader =
    typeof headers.get === 'function'
      ? headers.get('Retry-After')
      : (headers['retry-after'] ?? headers['Retry-After']);

  if (rawHeader === undefined || rawHeader === null || rawHeader === '') {
    return null;
  }

  const seconds = Number(String(rawHeader).trim());
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
}

/**
 * Normalizes Axios and runtime errors into a consistent UI-safe error object.
 * @param {unknown} error
 * @returns {{
 *   message: string,
 *   fieldErrors: Record<string, string>,
 *   statusCode: number | null,
 *   isRateLimited: boolean,
 *   retryAfterSeconds?: number | null
 * }}
 */
export function parseApiError(error) {
  if (!error || typeof error !== 'object') {
    return {
      message: DEFAULT_ERROR_MESSAGE,
      fieldErrors: {},
      statusCode: null,
      isRateLimited: false,
      retryAfterSeconds: null,
    };
  }

  const response = error.response;
  if (!response || typeof response !== 'object') {
    const isTimeout = error.code === 'ECONNABORTED';
    const isNetwork =
      Boolean(error.isAxiosError) ||
      error.code === 'ERR_NETWORK' ||
      error.message === 'Network Error';

    return {
      message: isTimeout
        ? TIMEOUT_ERROR_MESSAGE
        : isNetwork
          ? NETWORK_ERROR_MESSAGE
          : DEFAULT_ERROR_MESSAGE,
      fieldErrors: {},
      statusCode: null,
      isRateLimited: false,
      retryAfterSeconds: null,
    };
  }

  const statusCode = typeof response.status === 'number' ? response.status : null;
  const isRateLimited = statusCode === 429;
  const retryAfterSeconds = isRateLimited ? extractRetryAfterSeconds(response.headers) : null;
  const body = response.data && typeof response.data === 'object' ? response.data : null;
  const fieldErrors = body ? normalizeFieldErrors(body.errors) : {};

  let message;
  if (body && isSafeBackendMessage(body.message)) {
    message = body.message.trim();
  } else if (isRateLimited) {
    message = RATE_LIMIT_MESSAGE;
  } else if (statusCode !== null && statusCode >= 500) {
    message = SERVER_ERROR_MESSAGE;
  } else {
    message = DEFAULT_ERROR_MESSAGE;
  }

  if (isRateLimited && retryAfterSeconds !== null && !/\d+\s*s/i.test(message)) {
    message = `${message} (Retry in ${retryAfterSeconds}s)`;
  }

  return {
    message,
    fieldErrors,
    statusCode,
    isRateLimited,
    retryAfterSeconds,
  };
}
