import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, User, Building2, Briefcase, CalendarCheck,
  CreditCard, ArrowUpRight, Tags, Star, Bell, BarChart3, Download,
  Settings, LogOut, Menu, X, ExternalLink, ShieldCheck, Crown, Tag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggleButton } from '../components/ThemeToggleButton';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/workers', label: 'Workers', icon: User },
  { to: '/employers', label: 'Employers', icon: Building2 },
  { to: '/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/subscriptions', label: 'Subscriptions', icon: Crown },
  { to: '/coupons', label: 'Coupons', icon: Tag },
  { to: '/payouts', label: 'Worker Payouts', icon: ArrowUpRight },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/reviews', label: 'Reviews', icon: Star },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: Download },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const frontendUrl = import.meta.env.VITE_USER_APP_URL || 'http://localhost:5173';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-secondary)' }}>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r yr-border flex flex-col transition-transform duration-200 no-print ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="h-16 px-4 border-b yr-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-orange-500 text-white flex items-center justify-center font-extrabold text-sm">
              YR
            </div>
            <div className="leading-none">
              <span className="block font-extrabold text-sm">Youva Rojgar</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider yr-text-muted">Admin Console</span>
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="lg:hidden yr-btn-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b yr-border flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 shrink-0 yr-text-secondary" />
          <div className="min-w-0">
            <p className="text-xs font-bold truncate">{user?.name || 'Administrator'}</p>
            <p className="text-[11px] yr-text-muted truncate">{user?.email}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition"
                style={({ isActive }) =>
                  isActive
                    ? { backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)' }
                    : { color: 'var(--text-secondary)' }
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t yr-border space-y-1">
          <a href={frontendUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium yr-text-secondary hover:underline">
            <ExternalLink className="w-3.5 h-3.5" /> Open User Website
          </a>
          <button type="button" onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold yr-btn-secondary cursor-pointer">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="sticky top-0 z-30 h-16 border-b yr-border px-4 sm:px-6 flex items-center justify-between gap-3 backdrop-blur-md no-print"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-primary) 92%, transparent)' }}
        >
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} className="lg:hidden yr-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer">
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-bold">Enterprise Admin Panel</p>
          </div>
          <ThemeToggleButton />
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
