import { Link, Outlet, useLocation } from 'react-router-dom';
import loginArtwork from '../assets/login.jpg';
import { BrandLogo } from '../components/Navbar';

const HIGHLIGHT_CATEGORIES = ['Concerts', 'Conferences', 'Sports', 'Theatre'];
const CURRENT_YEAR = new Date().getFullYear();

const AUTH_COPY = {
  login: {
    headline: 'Your Next Experience Starts Here.',
    subtitle:
      'Sign in to discover live events, reserve seats in seconds, and manage all your tickets in one place.',
    trustItems: ['100% Verified Tickets', 'No Hidden Fees', 'Instant Digital Booking'],
  },
  register: {
    headline: 'Every Great Experience Starts With a Ticket.',
    subtitle:
      'Create your account and unlock access to concerts, conferences, sporting events and unforgettable experiences.',
    trustItems: ['USER Account Only', 'Instant Ticket Access', '100% Secure'],
  },
};

/**
 * Split-screen layout wrapper for authentication pages (Login and Registration).
 */
export default function AuthLayout({ children }) {
  const location = useLocation();
  const variant = location.pathname === '/register' ? AUTH_COPY.register : AUTH_COPY.login;

  return (
    <div className="grid min-h-screen bg-[var(--color-bg)] lg:grid-cols-2">
      {/* Left visual showcase panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-b from-indigo-50/90 via-white to-slate-900 lg:flex">
        <div className="relative z-20 p-10 xl:p-12">
          <BrandLogo to="/" />

          <div className="mt-12 max-w-md">
            <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text-primary)] xl:text-5xl xl:leading-[1.1]">
              {variant.headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {variant.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {HIGHLIGHT_CATEGORIES.map((category) => (
                <span
                  key={category}
                  className="rounded-full border border-[var(--color-border)] bg-white/85 px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)] shadow-2xs backdrop-blur-xs"
                >
                  {category}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mt-auto h-[52%] w-full">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-white via-white/70 to-transparent"
          />
          <img
            src={loginArtwork}
            alt="Live concert stage atmosphere"
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"
          />

          <div className="absolute inset-x-8 bottom-8 z-20 rounded-2xl border border-white/15 bg-slate-950/65 px-5 py-4 text-white backdrop-blur-md">
            <p className="text-sm font-semibold">Discover curated experiences worth remembering</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200">
              {variant.trustItems.map((item) => (
                <span key={item}>&#10003; {item}</span>
              ))}
            </p>
          </div>
        </div>
      </aside>

      {/* Right form & content panel */}
      <div className="flex min-h-screen flex-col justify-between bg-[var(--color-bg)] px-4 py-6 sm:px-8 lg:px-12">
        <header className="mx-auto flex w-full max-w-md items-center justify-between lg:max-w-lg">
          <div className="lg:hidden">
            <BrandLogo to="/" />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
                clipRule="evenodd"
              />
            </svg>
            <span>Back to Events</span>
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 items-center py-8">
          <div className="w-full">{children ?? <Outlet />}</div>
        </main>

        <footer className="mx-auto w-full max-w-md border-t border-[var(--color-border)] pt-4 text-center text-xs text-[var(--color-text-muted)] lg:max-w-lg">
          &copy; {CURRENT_YEAR} EventGrid. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
