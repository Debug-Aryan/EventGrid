const TOAST_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-slate-900',
    accent: 'bg-emerald-500',
    icon: 'text-emerald-600',
    role: 'status',
  },
  error: {
    container: 'border-red-200 bg-white text-slate-900',
    accent: 'bg-red-500',
    icon: 'text-red-600',
    role: 'alert',
  },
  warning: {
    container: 'border-amber-200 bg-white text-slate-900',
    accent: 'bg-amber-500',
    icon: 'text-amber-600',
    role: 'alert',
  },
  info: {
    container: 'border-sky-200 bg-white text-slate-900',
    accent: 'bg-sky-500',
    icon: 'text-sky-600',
    role: 'status',
  },
};

function ToastIcon({ type, className }) {
  if (type === 'success') {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (type === 'error') {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  if (type === 'warning') {
    return (
      <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
    );
  }

  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * Accessible toast notification stack rendered globally by ToastProvider.
 */
export default function ToastContainer({ toasts = [], onDismiss }) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto flex w-full max-w-md flex-col items-center gap-2.5 px-4"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const hasTimer = typeof toast.duration === 'number' && toast.duration > 0;

        return (
          <div
            key={toast.id}
            role={style.role}
            className={`pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border p-3.5 shadow-lg ${
              toast.isExiting ? 'eg-toast-exit' : 'eg-toast-enter'
            } ${style.container}`}
          >
            <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${style.accent}`} />
            <ToastIcon type={toast.type} className={`mt-0.5 ml-1 h-5 w-5 shrink-0 ${style.icon}`} />
            <div className="min-w-0 flex-1 text-sm">
              {toast.title && (
                <p className="font-semibold text-[var(--color-text-primary)]">{toast.title}</p>
              )}
              {toast.message && (
                <p
                  className={
                    toast.title
                      ? 'mt-0.5 text-[var(--color-text-secondary)]'
                      : 'font-medium text-[var(--color-text-primary)]'
                  }
                >
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {hasTimer && (
              <span
                aria-hidden="true"
                style={{ animationDuration: `${toast.duration}ms` }}
                className={`eg-toast-progress absolute inset-x-0 bottom-0 h-0.5 ${style.accent}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
