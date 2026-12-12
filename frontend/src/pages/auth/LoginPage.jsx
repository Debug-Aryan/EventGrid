import { useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import Spinner from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authService';
import { parseApiError } from '../../utils/errorParser';
import { getSafeRedirectPath } from '../../utils/redirect';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginForm({ email, password }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address';
  }

  if (!password) {
    errors.password = 'Password is required';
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

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginSession } = useAuth();

  const emailId = useId();
  const passwordId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();

  const [email, setEmail] = useState(() =>
    typeof location.state?.registeredEmail === 'string' ? location.state.registeredEmail : ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formFeedback, setFormFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const handleEmailChange = (event) => {
    const nextEmail = event.target.value;
    setEmail(nextEmail);
    setFormFeedback(null);

    if (fieldErrors.email) {
      const nextErrors = validateLoginForm({ email: nextEmail, password: 'x' });
      setFieldErrors((prev) => ({ ...prev, email: nextErrors.email }));
    }
  };

  const handlePasswordChange = (event) => {
    const nextPassword = event.target.value;
    setPassword(nextPassword);
    setFormFeedback(null);

    if (fieldErrors.password) {
      setFieldErrors((prev) => ({
        ...prev,
        password: nextPassword ? undefined : 'Password is required',
      }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || isSubmitting) {
      return;
    }

    const validationErrors = validateLoginForm({ email, password });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormFeedback(null);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormFeedback(null);

    try {
      const session = await authService.login({
        email: email.trim(),
        password,
      });

      if (!session?.token || !session?.user) {
        throw new Error('Unexpected authentication response');
      }

      loginSession(session);

      const destination =
        session.user.role === 'ADMIN' ? '/admin/events' : getSafeRedirectPath(location.search);
      navigate(destination, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error);

      if (parsed.statusCode === 401) {
        setFormFeedback({
          variant: 'error',
          message: 'Invalid email or password.',
        });
      } else if (parsed.statusCode === 403) {
        setFormFeedback({
          variant: 'error',
          message: parsed.message || 'Your account is inactive. Please contact support.',
        });
      } else if (parsed.isRateLimited) {
        setFormFeedback({
          variant: 'warning',
          message: 'Too many login attempts. Please wait a few minutes before trying again.',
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

  return (
    <div className="eg-card rounded-2xl p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Welcome Back
        </h2>
        <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
          Sign in to continue your EventGrid journey.
        </p>
      </div>

      {formFeedback && (
        <AlertBanner
          variant={formFeedback.variant}
          message={formFeedback.message}
          onDismiss={() => setFormFeedback(null)}
          className="mb-5"
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
              className={`eg-input pl-10 ${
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
              autoComplete="current-password"
              required
              disabled={isSubmitting}
              value={password}
              onChange={handlePasswordChange}
              placeholder="Enter your password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? passwordErrorId : undefined}
              className={`eg-input pr-10 pl-10 ${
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
          {fieldErrors.password && (
            <p
              id={passwordErrorId}
              role="alert"
              className="mt-1.5 text-xs font-medium text-[var(--color-error)]"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="eg-btn-primary w-full py-2.5">
          {isSubmitting && <Spinner size="sm" />}
          <span>{isSubmitting ? 'Signing you in...' : 'Sign In'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-[var(--color-primary)] transition-colors hover:text-[var(--color-primary-hover)]"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
