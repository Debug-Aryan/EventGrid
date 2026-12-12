import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const REQUEST_TIMEOUT_MS = 15000;
const AUTH_PUBLIC_PATHS = ['/auth/login', '/auth/register'];

let currentAccessToken = null;
let unauthorizedHandler = null;
let isHandlingUnauthorized = false;

/**
 * Synchronizes the in-memory access token used by Axios request interceptors.
 * @param {string | null} token
 */
export function setAccessToken(token) {
  currentAccessToken = typeof token === 'string' && token.trim() ? token.trim() : null;
  if (currentAccessToken) {
    isHandlingUnauthorized = false;
  }
}

/**
 * Registers a callback invoked once when an authenticated request fails with HTTP 401.
 * @param {(() => void) | null} handler
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

function isAuthPublicEndpoint(url = '') {
  const normalizedUrl = String(url).split('#')[0].split('?')[0].replace(/\/+$/, '').toLowerCase();
  return AUTH_PUBLIC_PATHS.some((path) => normalizedUrl.endsWith(path));
}

function extractBearerTokenFromConfig(config) {
  const headers = config?.headers;
  if (!headers || typeof headers !== 'object') {
    return null;
  }

  const rawHeader =
    typeof headers.get === 'function'
      ? headers.get('Authorization')
      : (headers.Authorization ?? headers.authorization);

  if (typeof rawHeader !== 'string') {
    return null;
  }

  const match = /^Bearer\s+(.+)$/i.exec(rawHeader.trim());
  return match ? match[1].trim() : null;
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    if (currentAccessToken) {
      config.headers = config.headers || {};
      if (!config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${currentAccessToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const requestToken = extractBearerTokenFromConfig(error?.config);

    if (
      status === 401 &&
      !isAuthPublicEndpoint(requestUrl) &&
      Boolean(currentAccessToken) &&
      requestToken === currentAccessToken &&
      !isHandlingUnauthorized
    ) {
      isHandlingUnauthorized = true;
      currentAccessToken = null;

      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
