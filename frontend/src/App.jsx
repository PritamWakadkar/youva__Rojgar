import { Navigate, Route, Routes } from 'react-router-dom';
import {
  LayoutDashboard, User, Search, FileText, CalendarCheck, ClipboardCheck,
  Wallet, Bell, Star, Settings, PlusCircle, Briefcase, CreditCard,
  Building2, Crown,
} from 'lucide-react';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';

// Public Pages
import Home from './pages/public/Home';
import JobsPage from './pages/public/JobsPage';
import WorkersPage from './pages/public/WorkersPage';
import WorkerProfilePage from './pages/public/WorkerProfilePage';
import { AboutPage, ContactPage } from './pages/public/AboutContact';
import AdminRedirectPage from './pages/public/AdminRedirectPage';
import PricingPage from './pages/public/PricingPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import { ForgotPasswordPage, ResetPasswordPage, VerifyOtpPage } from './pages/auth/ForgotResetOtp';

// Shared Dashboard Pages
import { AccountSettingsPage, NotificationsPage } from './components/dashboard/SharedPages';

// Worker Dashboard Pages
import {
  WorkerOverview,
  WorkerProfileEdit,
  WorkerApplicationsPage,
  WorkerBookingsPage,
  WorkerAttendancePage,
  WorkerEarningsPage,
  WorkerReviewsPage,
} from './pages/worker/WorkerPages';

// Employer Dashboard Pages
import {
  EmployerOverview,
  EmployerProfileEdit,
  PostJobPage,
  MyJobsPage,
  EmployerApplicationsPage,
  EmployerBookingsPage,
  EmployerAttendancePage,
  EmployerPaymentsPage,
} from './pages/employer/EmployerPages';

const workerNav = [
  { to: '/worker', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/worker/profile', label: 'My Profile', shortLabel: 'Profile', icon: User },
  { to: '/jobs', label: 'Find Jobs', shortLabel: 'Jobs', icon: Search },
  { to: '/worker/applications', label: 'My Applications', shortLabel: 'Applied', icon: FileText },
  { to: '/worker/bookings', label: 'My Bookings', shortLabel: 'Bookings', icon: CalendarCheck },
  { to: '/worker/attendance', label: 'Daily Attendance', shortLabel: 'Attend', icon: ClipboardCheck },
  { to: '/worker/earnings', label: 'My Earnings', shortLabel: 'Earnings', icon: Wallet },
  { to: '/worker/subscription', label: 'Subscription Plans', icon: Crown },
  { to: '/worker/notifications', label: 'Notifications', icon: Bell },
  { to: '/worker/reviews', label: 'Reviews', icon: Star },
  { to: '/worker/settings', label: 'Settings', icon: Settings },
];

const workerMobileNav = [workerNav[0], workerNav[2], workerNav[4], workerNav[5], workerNav[6]];

const employerNav = [
  { to: '/employer', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/employer/profile', label: 'Employer Profile', icon: Building2 },
  { to: '/employer/post-job', label: 'Post New Job', shortLabel: 'Post', icon: PlusCircle },
  { to: '/employer/jobs', label: 'My Jobs', shortLabel: 'Jobs', icon: Briefcase },
  { to: '/workers', label: 'Find Workers', shortLabel: 'Workers', icon: Search },
  { to: '/employer/applications', label: 'Applications', icon: FileText },
  { to: '/employer/bookings', label: 'Bookings', shortLabel: 'Bookings', icon: CalendarCheck },
  { to: '/employer/attendance', label: 'Attendance', icon: ClipboardCheck },
  { to: '/employer/payments', label: 'Payments', shortLabel: 'Pay', icon: CreditCard },
  { to: '/employer/subscription', label: 'Subscription Plans', icon: Crown },
  { to: '/employer/notifications', label: 'Notifications', icon: Bell },
  { to: '/employer/settings', label: 'Settings', icon: Settings },
];

const employerMobileNav = [employerNav[0], employerNav[2], employerNav[4], employerNav[6], employerNav[8]];

const App = () => (
  <Routes>
    {/* Public Website */}
    <Route element={<PublicLayout />}>
      <Route path="/" element={<Home />} />
      <Route path="/jobs" element={<JobsPage />} />
      <Route path="/workers" element={<WorkersPage />} />
      <Route path="/workers/:id" element={<WorkerProfilePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/pricing" element={<PricingPage />} />
    </Route>

    {/* Auth Routes */}
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
    <Route path="/verify-otp" element={<VerifyOtpPage />} />

    {/* Worker Dashboard */}
    <Route
      path="/worker"
      element={
        <ProtectedRoute allowedRoles={['WORKER']}>
          <DashboardLayout
            navItems={workerNav}
            mobileBottomItems={workerMobileNav}
            roleLabel="Worker Portal"
            notificationPath="/worker/notifications"
          />
        </ProtectedRoute>
      }
    >
      <Route index element={<WorkerOverview />} />
      <Route path="profile" element={<WorkerProfileEdit />} />
      <Route path="applications" element={<WorkerApplicationsPage />} />
      <Route path="bookings" element={<WorkerBookingsPage />} />
      <Route path="attendance" element={<WorkerAttendancePage />} />
      <Route path="earnings" element={<WorkerEarningsPage />} />
      <Route path="payments" element={<WorkerEarningsPage />} />
      <Route path="subscription" element={<PricingPage embedded />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="reviews" element={<WorkerReviewsPage />} />
      <Route path="settings" element={<AccountSettingsPage />} />
    </Route>

    {/* Employer Dashboard */}
    <Route
      path="/employer"
      element={
        <ProtectedRoute allowedRoles={['EMPLOYER']}>
          <DashboardLayout
            navItems={employerNav}
            mobileBottomItems={employerMobileNav}
            roleLabel="Employer Portal"
            notificationPath="/employer/notifications"
          />
        </ProtectedRoute>
      }
    >
      <Route index element={<EmployerOverview />} />
      <Route path="profile" element={<EmployerProfileEdit />} />
      <Route path="post-job" element={<PostJobPage />} />
      <Route path="jobs" element={<MyJobsPage />} />
      <Route path="applications" element={<EmployerApplicationsPage />} />
      <Route path="bookings" element={<EmployerBookingsPage />} />
      <Route path="attendance" element={<EmployerAttendancePage />} />
      <Route path="payments" element={<EmployerPaymentsPage />} />
      <Route path="subscription" element={<PricingPage embedded />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="settings" element={<AccountSettingsPage />} />
    </Route>

    {/* Separate Standalone Admin Console handoff */}
    <Route path="/admin/*" element={<AdminRedirectPage />} />

    {/* Fallback */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
