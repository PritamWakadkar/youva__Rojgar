import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { PageLoader } from './components/UI';
import AdminLayout from './layouts/AdminLayout';
import AdminLogin from './pages/AdminLogin';
import { AdminOverview, AdminAnalyticsPage } from './pages/AdminOverview';
import {
  AdminUsersPage,
  AdminWorkersPage,
  AdminEmployersPage,
  AdminJobsPage,
  AdminBookingsPage,
  AdminPaymentsPage,
  AdminSubscriptionsPage,
  AdminCouponsPage,
  AdminPayoutsPage,
  AdminCategoriesPage,
  AdminReportsPage,
  AdminSettingsPage,
  AdminReviewsPage,
  AdminNotificationsBroadcastPage,
} from './pages/AdminModules';

const ProtectedAdmin = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader label="Verifying administrator session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

const App = () => (
  <Routes>
    <Route path="/login" element={<AdminLogin />} />
    <Route
      path="/"
      element={
        <ProtectedAdmin>
          <AdminLayout />
        </ProtectedAdmin>
      }
    >
      <Route index element={<AdminOverview />} />
      <Route path="users" element={<AdminUsersPage />} />
      <Route path="workers" element={<AdminWorkersPage />} />
      <Route path="employers" element={<AdminEmployersPage />} />
      <Route path="jobs" element={<AdminJobsPage />} />
      <Route path="bookings" element={<AdminBookingsPage />} />
      <Route path="payments" element={<AdminPaymentsPage />} />
      <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
      <Route path="coupons" element={<AdminCouponsPage />} />
      <Route path="payouts" element={<AdminPayoutsPage />} />
      <Route path="categories" element={<AdminCategoriesPage />} />
      <Route path="reviews" element={<AdminReviewsPage />} />
      <Route path="notifications" element={<AdminNotificationsBroadcastPage />} />
      <Route path="analytics" element={<AdminAnalyticsPage />} />
      <Route path="reports" element={<AdminReportsPage />} />
      <Route path="settings" element={<AdminSettingsPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
