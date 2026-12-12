import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { setAccessToken, setUnauthorizedHandler } from '../api/axiosClient';
import { useToast } from '../hooks/useToast';

const AUTH_STORAGE_KEY = 'eventgrid_auth';
const VALID_ROLES = new Set(['USER', 'ADMIN']);
const AUTH_ROUTES = new Set(['/login', '/register']);

export const AuthContext = createContext(null);

function isValidStoredUser(user) {
  return (
    Boolean(user) &&
    typeof user === 'object' &&
    typeof user.id === 'string' &&
    user.id.trim().length > 0 &&
    typeof user.email === 'string' &&
    user.email.trim().length > 0 &&
    VALID_ROLES.has(user.role) &&
    user.isActive !== false
  );
}

function clearPersistedAuth() {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted browser modes
  }
}

function readPersistedAuth() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { token: null, user: null };
    }

    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.token !== 'string' ||
      !parsed.token.trim() ||
      !isValidStoredUser(parsed.user)
    ) {
      clearPersistedAuth();
      return { token: null, user: null };
    }

    return {
      token: parsed.token.trim(),
      user: parsed.user,
    };
  } catch {
    clearPersistedAuth();
    return { token: null, user: null };
  }
}

function writePersistedAuth(token, user) {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));
  } catch {
    // Ignore storage quota/availability errors
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { info } = useToast();

  const [session, setSession] = useState(() => {
    const initial = readPersistedAuth();
    setAccessToken(initial.token);
    return initial;
  });

  useEffect(() => {
    setAccessToken(session.token);
  }, [session.token]);

  const loginSession = useCallback((data) => {
    const token = typeof data?.token === 'string' ? data.token.trim() : '';
    const user = data?.user;

    if (!token || !isValidStoredUser(user)) {
      throw new Error('Invalid authentication session payload');
    }

    setAccessToken(token);
    writePersistedAuth(token, user);
    setSession({ token, user });
  }, []);

  const logout = useCallback(() => {
    setAccessToken(null);
    clearPersistedAuth();
    setSession({ token: null, user: null });
  }, []);

  const handleUnauthorized = useCallback(() => {
    setAccessToken(null);
    clearPersistedAuth();
    setSession({ token: null, user: null });

    info('Your session has expired. Please sign in again.', {
      title: 'Session Expired',
    });

    const currentPath = `${location.pathname}${location.search}${location.hash}`;
    if (!AUTH_ROUTES.has(location.pathname)) {
      const redirectParam = encodeURIComponent(currentPath || '/');
      navigate(`/login?redirect=${redirectParam}`, { replace: true });
    }
  }, [info, location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  const value = useMemo(() => {
    const isAuthenticated = Boolean(session.token && session.user);
    return {
      user: session.user,
      token: session.token,
      isAuthenticated,
      isUser: isAuthenticated && session.user.role === 'USER',
      isAdmin: isAuthenticated && session.user.role === 'ADMIN',
      loginSession,
      logout,
    };
  }, [session, loginSession, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
