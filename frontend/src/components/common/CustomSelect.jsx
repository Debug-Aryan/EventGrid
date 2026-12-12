import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

/**
 * Accessible, theme-matched custom dropdown component replacing native <select> elements.
 */
export default function CustomSelect({
  id,
  name,
  value = '',
  options = [],
  onChange,
  disabled = false,
  invalid = false,
  placeholder = 'Select an option',
  size = 'md',
  ariaLabel,
  className = '',
}) {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const selectedIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value]
  );

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setHighlightedIndex(-1);
  }, []);

  const openMenu = useCallback(
    (initialIndex) => {
      if (disabled || options.length === 0) {
        return;
      }
      const fallbackIndex = selectedIndex >= 0 ? selectedIndex : 0;
      setHighlightedIndex(
        typeof initialIndex === 'number' && initialIndex >= 0 ? initialIndex : fallbackIndex
      );
      setIsOpen(true);
    },
    [disabled, options.length, selectedIndex]
  );

  const selectIndex = useCallback(
    (index) => {
      const option = options[index];
      if (!option || disabled) {
        return;
      }
      if (option.value !== value) {
        onChange?.(option.value);
      }
      closeMenu();
      triggerRef.current?.focus();
    },
    [closeMenu, disabled, onChange, options, value]
  );

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        closeMenu();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [closeMenu, isOpen]);

  const handleKeyDown = (event) => {
    if (disabled) {
      return;
    }

    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openMenu();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu(options.length - 1);
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setHighlightedIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
        break;
      case 'Home':
        event.preventDefault();
        setHighlightedIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setHighlightedIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < options.length) {
          selectIndex(highlightedIndex);
        }
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
        break;
      case 'Tab':
        closeMenu();
        break;
      default:
        break;
    }
  };

  const sizeClasses = size === 'sm' ? 'py-2 text-xs' : '';
  const stateClasses = invalid
    ? 'border-[var(--color-error)] focus:border-[var(--color-error)] focus:ring-red-500/20'
    : isOpen
      ? 'border-[var(--color-primary)] ring-3 ring-[var(--color-primary-ring)]'
      : '';

  return (
    <div ref={containerRef} className={`relative ${className}`.trim()}>
      {name && <input type="hidden" name={name} value={value} />}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={`eg-input flex items-center justify-between gap-2 text-left ${sizeClasses} ${stateClasses}`.trim()}
      >
        <span
          className={`truncate ${
            selectedOption ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
          }`}
        >
          {displayLabel}
        </span>

        <svg
          className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[var(--color-primary)]' : ''
          }`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={
            highlightedIndex >= 0 ? `${listboxId}-option-${highlightedIndex}` : undefined
          }
          className="eg-dropdown-enter absolute left-0 z-30 mt-1.5 max-h-60 w-full min-w-[160px] overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.16),0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isHighlighted = index === highlightedIndex;
            const optionTextSize = size === 'sm' ? 'text-xs' : 'text-sm';

            return (
              <li
                key={option.value}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectIndex(index);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors ${optionTextSize} ${
                  isSelected
                    ? 'bg-[var(--color-primary-light)] font-semibold text-[var(--color-primary)]'
                    : isHighlighted
                      ? 'bg-[var(--color-surface-muted)] text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <svg
                    className="h-4 w-4 shrink-0 text-[var(--color-primary)]"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
