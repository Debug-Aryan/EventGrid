import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ToastContainer from '../components/common/ToastContainer';

export const ToastContext = createContext(null);

const DEFAULT_DURATION_MS = 4500;
const EXIT_ANIMATION_MS = 220;
const MAX_VISIBLE_TOASTS = 5;

let toastCounter = 0;

function generateToastId() {
  toastCounter += 1;
  return `toast-${Date.now()}-${toastCounter}`;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const exitTimersRef = useRef(new Map());

  const clearTimer = useCallback((id) => {
    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
  }, []);

  const clearExitTimer = useCallback((id) => {
    const timerId = exitTimersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      exitTimersRef.current.delete(id);
    }
  }, []);

  const removeToast = useCallback(
    (id) => {
      clearTimer(id);
      if (exitTimersRef.current.has(id)) {
        return;
      }

      setToasts((prev) => {
        if (!prev.some((item) => item.id === id)) {
          return prev;
        }
        return prev.map((item) => (item.id === id ? { ...item, isExiting: true } : item));
      });

      const exitTimerId = window.setTimeout(() => {
        exitTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, EXIT_ANIMATION_MS);

      exitTimersRef.current.set(id, exitTimerId);
    },
    [clearTimer]
  );

  const clearToasts = useCallback(() => {
    for (const timerId of timersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    timersRef.current.clear();

    for (const timerId of exitTimersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    exitTimersRef.current.clear();

    setToasts((prev) => (prev.length === 0 ? prev : []));
  }, []);

  const addToast = useCallback(
    ({ type = 'info', title = '', message = '', duration = DEFAULT_DURATION_MS } = {}) => {
      if (!message && !title) {
        return null;
      }

      const id = generateToastId();

      setToasts((prev) => {
        const next = [...prev, { id, type, title, message, duration, isExiting: false }];
        if (next.length > MAX_VISIBLE_TOASTS) {
          const evicted = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
          for (const item of evicted) {
            clearTimer(item.id);
            clearExitTimer(item.id);
          }
          return next.slice(next.length - MAX_VISIBLE_TOASTS);
        }
        return next;
      });

      if (typeof duration === 'number' && duration > 0) {
        const timerId = window.setTimeout(() => {
          removeToast(id);
        }, duration);
        timersRef.current.set(id, timerId);
      }

      return id;
    },
    [clearExitTimer, clearTimer, removeToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    const exitTimers = exitTimersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId);
      }
      timers.clear();

      for (const timerId of exitTimers.values()) {
        window.clearTimeout(timerId);
      }
      exitTimers.clear();
    };
  }, []);

  const success = useCallback(
    (message, options = {}) => addToast({ ...options, type: 'success', message }),
    [addToast]
  );

  const error = useCallback(
    (message, options = {}) => addToast({ ...options, type: 'error', message }),
    [addToast]
  );

  const warning = useCallback(
    (message, options = {}) => addToast({ ...options, type: 'warning', message }),
    [addToast]
  );

  const info = useCallback(
    (message, options = {}) => addToast({ ...options, type: 'info', message }),
    [addToast]
  );

  const value = useMemo(
    () => ({
      toasts,
      addToast,
      removeToast,
      clearToasts,
      success,
      error,
      warning,
      info,
    }),
    [toasts, addToast, removeToast, clearToasts, success, error, warning, info]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}
