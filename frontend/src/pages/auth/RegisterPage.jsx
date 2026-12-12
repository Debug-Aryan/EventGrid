import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import Spinner from '../../components/common/Spinner';
import authService from '../../services/authService';
import { parseApiError } from '../../utils/errorParser';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();

  if (!trimmedName) {
    errors.name = 'Name is required';
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address';
  }

  if (!password) {
    errors.password = 'Password is required';
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm password is required';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 3l18 18M10.584 10.587a2 2 0 002.828 2.826M9.363 5.365A9.466 9.466 0 0112 5c4.478 0 8.268 2.943 9.543 7a9.97 9.97 0 01-1.563 3.029m-2.201 2.198A9.476 9.476 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 012.226-3.776"
        />
      </svg>
    );
  }

  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function RegisterPage() {
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();

  const nameErrorId = useId();
  const emailErrorId = useId();
  const passwordHintId = useId();
  const passwordErrorId = useId();
  const confirmPasswordErrorId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formFeedback, setFormFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState(null);
  const submittingRef = useRef(false);

  const hasMinLength = password.length >= PASSWORD_MIN_LENGTH;

  const handleNameChange = (event) => {
    const nextName = event.target.value;
    setName(nextName);
    setFormFeedback(null);

    if (fieldErrors.name) {
      setFieldErrors((prev) => ({
        ...prev,
        name: nextName.trim() ? undefined : 'Name is required',
      }));
    }
  };

  const handleEmailChange = (event) => {
    const nextEmail = event.target.value;
    setEmail(nextEmail);
    setFormFeedback(null);

    if (fieldErrors.email) {
      const nextErrors = validateRegisterForm({
        name: 'x',
        email: nextEmail,
        password: 'password123',
        confirmPassword: 'password123',
      });
      setFieldErrors((prev) => ({ ...prev, email: nextErrors.email }));
    }
  };

  const handlePasswordChange = (event) => {
    const nextPassword = event.target.value;
    setPassword(nextPassword);
    setFormFeedback(null);

    setFieldErrors((prev) => {
      const next = { ...prev };
      if (prev.password) {
        if (!nextPassword) {
          next.password = 'Password is required';
        } else if (nextPassword.length < PASSWORD_MIN_LENGTH) {
          next.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`;
        } else {
          next.password = undefined;
        }
      }

      if (confirmPassword) {
        next.confirmPassword =
          confirmPassword !== nextPassword ? 'Passwords do not match' : undefined;
      }

      return next;
    });
  };

  const handleConfirmPasswordChange = (event) => {
    const nextConfirm = event.target.value;
    setConfirmPassword(nextConfirm);
    setFormFeedback(null);

    setFieldErrors((prev) => {
      const next = { ...prev };
      if (!nextConfirm) {
        next.confirmPassword = prev.confirmPassword ? 'Confirm password is required' : undefined;
      } else if (nextConfirm !== password) {
        next.confirmPassword = 'Passwords do not match';
      } else {
        next.confirmPassword = undefined;
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || isSubmitting) {
      return;
    }

    const validationErrors = validateRegisterForm({ name, email, password, confirmPassword });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormFeedback(null);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormFeedback(null);

    const trimmedEmail = email.trim();

    try {
      const result = await authService.register({
        name: name.trim(),
        email: trimmedEmail,
        password,
      });

      setPassword('');
      setConfirmPassword('');
      setRegisteredEmail(result?.user?.email || trimmedEmail.toLowerCase());
    } catch (error) {
      const parsed = parseApiError(error);

      if (parsed.statusCode === 409) {
        const duplicateMessage = parsed.message || 'Email is already registered';
        setFieldErrors((prev) => ({ ...prev, email: duplicateMessage }));
        setFormFeedback({
          variant: 'error',
          message: duplicateMessage,
        });
      } else if (parsed.isRateLimited) {
        setFormFeedback({
          variant: 'warning',
          message: 'Too many registration attempts. Please wait a few minutes before trying again.',
        });
      } else if (parsed.statusCode === 400 && Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors);
      } else {
        setFormFeedback({
          variant: 'error',
          message: parsed.message,
        });
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className="eg-card rounded-2xl p-6 sm:p-7">
        <div className="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-[var(--color-success)]">
            <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                clipRule="evenodd"
              />
            </svg>
          </div>

          <h2 className="mt-4 text-xl font-bold text-emerald-950">Account Created Successfully!</h2>
          <p className="mt-2 text-sm text-emerald-900/90">
            Your EventGrid account (<span className="font-semibold">{registeredEmail}</span>) is
            ready. Please sign in to continue.
          </p>

          <Link
            to="/login"
            state={{ registeredEmail }}
            className="eg-btn-primary mt-6 w-full py-2.5"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="eg-card rounded-2xl p-5 sm:p-7">
      <div className="mb-4">
        <h2 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-2xl">
          Create Your Account
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Join EventGrid and discover experiences worth remembering.
        </p>
      </div>

      {formFeedback && (
        <AlertBanner
          variant={formFeedback.variant}
          message={formFeedback.message}
          onDismiss={() => setFormFeedback(null)}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div>
          <label htmlFor={nameId} className="eg-label">
            Full Name <span className="text-[var(--color-error)]">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--color-text-muted)]">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
                />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>
            <input
              id={nameId}
              name="name"
              type="text"
              autoComplete="name"
              required
              disabled={isSubmitting}
              value={name}
              onChange={handleNameChange}
              placeholder="Enter your full name"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? nameErrorId : undefined}
              className={`eg-input py-2 pl-10 ${
                fieldErrors.name
                  ? 'border-[var(--color-error)] focus:border-[var(--color-error)] focus:ring-red-500/20'
                  : ''
              }`.trim()}
            />
          </div>
          {fieldErrors.name && (
            <p
              id={nameErrorId}
              role="alert"
              className="mt-1.5 text-xs font-medium text-[var(--color-error)]"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={emailId} className="eg-label">
            Email Address <span className="text-[var(--color-error)]">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--color-text-muted)]">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </span>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={isSubmitting}
              value={email}
              onChange={handleEmailChange}
              placeholder="Enter your email address"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? emailErrorId : undefined}
              className={`eg-input py-2 pl-10 ${
                fieldErrors.email
                  ? 'border-[var(--color-error)] focus:border-[var(--color-error)] focus:ring-red-500/20'
                  : ''
              }`.trim()}
            />
          </div>
          {fieldErrors.email && (
            <p
              id={emailErrorId}
              role="alert"
              className="mt-1.5 text-xs font-medium text-[var(--color-error)]"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={passwordId} className="eg-label">
            Password <span className="text-[var(--color-error)]">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--color-text-muted)]">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0v4" />
              </svg>
            </span>
            <input
              id={passwordId}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              disabled={isSubmitting}
              value={password}
              onChange={handlePasswordChange}
              placeholder="Create a password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? `${passwordHintId} ${passwordErrorId}` : passwordHintId
              }
              className={`eg-input py-2 pr-10 pl-10 ${
                fieldErrors.password
                  ? 'border-[var(--color-error)] focus:border-[var(--color-error)] focus:ring-red-500/20'
                  : ''
              }`.trim()}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isSubmitting}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
          <p
            id={passwordHintId}
            className={`mt-1.5 flex items-center gap-1.5 text-xs ${
              password.length === 0
                ? 'text-[var(--color-text-muted)]'
                : hasMinLength
                  ? 'font-medium text-[var(--color-success)]'
                  : 'font-medium text-[var(--color-warning)]'
            }`}
          >
            {hasMinLength ? (
              <svg
                className="h-3.5 w-3.5 shrink-0"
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
            ) : (
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full bg-current"
              />
            )}
            <span>
              {hasMinLength
                ? 'Minimum 8 characters met'
                : `Minimum ${PASSWORD_MIN_LENGTH} characters required (${password.length}/${PASSWORD_MIN_LENGTH})`}
            </span>
          </p>
          {fieldErrors.password && (
            <p
              id={passwordErrorId}
              role="alert"
              className="mt-1 text-xs font-medium text-[var(--color-error)]"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={confirmPasswordId} className="eg-label">
            Confirm Password <span className="text-[var(--color-error)]">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--color-text-muted)]">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0v4" />
              </svg>
            </span>
            <input
              id={confirmPasswordId}
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              disabled={isSubmitting}
              value={confirmPassword}
              onChange={handleConfirmPasswordChange}
              placeholder="Re-enter your password"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? confirmPasswordErrorId : undefined}
              className={`eg-input py-2 pr-10 pl-10 ${
                fieldErrors.confirmPassword
                  ? 'border-[var(--color-error)] focus:border-[var(--color-error)] focus:ring-red-500/20'
                  : ''
              }`.trim()}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              disabled={isSubmitting}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              aria-pressed={showConfirmPassword}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <EyeIcon open={showConfirmPassword} />
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p
              id={confirmPasswordErrorId}
              role="alert"
              className="mt-1.5 text-xs font-medium text-[var(--color-error)]"
            >
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="eg-btn-primary mt-2 w-full py-2.5">
          {isSubmitting && <Spinner size="sm" />}
          <span>{isSubmitting ? 'Creating your account...' : 'Create Account'}</span>
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-[var(--color-text-secondary)]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-[var(--color-primary)] transition-colors hover:text-[var(--color-primary-hover)]"
        >
          Sign In
        </Link>
      </p>
    </div>
  );
}
