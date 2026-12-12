import { Route, Routes } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';
import PublicLayout from '../layouts/PublicLayout';
import AdminCreateEventPage from '../pages/admin/AdminCreateEventPage';
import AdminEventBookingsPage from '../pages/admin/AdminEventBookingsPage';
import AdminEventsPage from '../pages/admin/AdminEventsPage';
import AdminManageEventPage from '../pages/admin/AdminManageEventPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForbiddenPage from '../pages/errors/ForbiddenPage';
import NotFoundPage from '../pages/errors/NotFoundPage';
import EventDetailsPage from '../pages/public/EventDetailsPage';
import EventsPage from '../pages/public/EventsPage';
import MyBookingsPage from '../pages/user/MyBookingsPage';
import GuestOnlyRoute from './GuestOnlyRoute';
import ProtectedRoute from './ProtectedRoute';

/**
 * Centralized route structure integrating layouts, role-aware route guards, and error pages.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<EventsPage />} />
        <Route path="/events/:id" element={<EventDetailsPage />} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
      </Route>

      {/* Guest-only authentication routes */}
      <Route element={<GuestOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Authenticated USER routes */}
      <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
        <Route element={<PublicLayout />}>
          <Route path="/my-bookings" element={<MyBookingsPage />} />
        </Route>
      </Route>

      {/* Authenticated ADMIN routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/events" element={<AdminEventsPage />} />
          <Route path="/admin/events/new" element={<AdminCreateEventPage />} />
          <Route path="/admin/events/:id" element={<AdminManageEventPage />} />
          <Route path="/admin/events/:id/bookings" element={<AdminEventBookingsPage />} />
        </Route>
      </Route>

      {/* Fallback 404 route */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
