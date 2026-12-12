import { Route, Routes } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';
import PublicLayout from '../layouts/PublicLayout';
import GuestOnlyRoute from './GuestOnlyRoute';
import ProtectedRoute from './ProtectedRoute';

function RoutePlaceholder({ title, subtitle }) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="eg-card p-8">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">{subtitle}</p>
      </div>
    </section>
  );
}

/**
 * Centralized route structure integrating layouts and role-aware route guards.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<PublicLayout />}>
        <Route
          path="/"
          element={
            <RoutePlaceholder
              title="EventGrid"
              subtitle="Phase 1 foundation ready. Event discovery will be implemented in Phase 3."
            />
          }
        />
        <Route
          path="/events/:id"
          element={
            <RoutePlaceholder
              title="Event Details"
              subtitle="Event details route placeholder for Phase 3."
            />
          }
        />
        <Route
          path="/forbidden"
          element={
            <RoutePlaceholder
              title="Access Forbidden"
              subtitle="Forbidden route placeholder for Phase 6."
            />
          }
        />
      </Route>

      {/* Guest-only authentication routes */}
      <Route element={<GuestOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route
            path="/login"
            element={
              <div className="eg-card p-8">
                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Sign In</h2>
                <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                  Login form placeholder for Phase 2.
                </p>
              </div>
            }
          />
          <Route
            path="/register"
            element={
              <div className="eg-card p-8">
                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                  Create Account
                </h2>
                <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                  Registration form placeholder for Phase 2.
                </p>
              </div>
            }
          />
        </Route>
      </Route>

      {/* Authenticated USER routes */}
      <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
        <Route element={<PublicLayout />}>
          <Route
            path="/my-bookings"
            element={
              <RoutePlaceholder
                title="My Bookings"
                subtitle="User bookings route placeholder for Phase 4."
              />
            }
          />
        </Route>
      </Route>

      {/* Authenticated ADMIN routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<AdminLayout />}>
          <Route
            path="/admin/events"
            element={
              <RoutePlaceholder
                title="Admin Events Dashboard"
                subtitle="Admin events dashboard placeholder for Phase 5."
              />
            }
          />
          <Route
            path="/admin/events/new"
            element={
              <RoutePlaceholder
                title="Create Event"
                subtitle="Admin event creation placeholder for Phase 5."
              />
            }
          />
          <Route
            path="/admin/events/:id"
            element={
              <RoutePlaceholder
                title="Manage Event"
                subtitle="Admin event detail & edit placeholder for Phase 5."
              />
            }
          />
          <Route
            path="/admin/events/:id/bookings"
            element={
              <RoutePlaceholder
                title="Event Bookings Audit"
                subtitle="Admin event bookings audit placeholder for Phase 5."
              />
            }
          />
        </Route>
      </Route>

      {/* Fallback route */}
      <Route element={<PublicLayout />}>
        <Route
          path="*"
          element={
            <RoutePlaceholder
              title="Page Not Found"
              subtitle="Not found route placeholder for Phase 6."
            />
          }
        />
      </Route>
    </Routes>
  );
}
