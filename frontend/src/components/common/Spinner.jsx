const SIZE_CLASSES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-9 w-9 border-[3px]',
};

/**
 * Accessible loading spinner with optional descriptive message.
 */
export default function Spinner({ size = 'md', label = '', className = '' }) {
  const spinnerSize = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center justify-center gap-2.5 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`inline-block animate-spin rounded-full border-current/25 border-t-current ${spinnerSize}`}
      />
      {label ? (
        <span className="text-sm font-medium text-[var(--color-text-secondary)]">{label}</span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </span>
  );
}
