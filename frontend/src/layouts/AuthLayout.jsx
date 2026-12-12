import { Link, Outlet } from 'react-router-dom';
import loginArtwork from '../assets/login.svg';
import { BrandLogo } from '../components/Navbar';

/**
 * Non-scrollable split-screen layout wrapper for authentication pages (Login and Registration).
 */
export default function AuthLayout({ children }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--color-bg)]">
      {/* Top Navbar with Product Name & Back to Events */}
      <header className="h-16 shrink-0 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />

          <Link
            to="/"
            className="eg-btn-ghost inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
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
        </div>
      </header>

      {/* Split Content: Image on Left, Auth Form on Right */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        {/* Left image panel (artwork only, no text overlays) */}
        <aside className="hidden min-h-0 items-center justify-center overflow-hidden bg-white p-6 lg:flex lg:p-10">
          <img
            src={loginArtwork}
            alt="Live concert stage atmosphere"
            className="h-full w-full object-contain object-center"
          />
        </aside>

        {/* Right form panel */}
        <main className="flex min-h-0 items-center justify-center overflow-y-auto px-4 py-4 sm:px-8 lg:overflow-hidden lg:px-12">
          <div className="w-full max-w-md">{children ?? <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
