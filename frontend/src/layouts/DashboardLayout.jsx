import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, Bell, LogOut, ExternalLink } from 'lucide-react';
import { BrandLogo, LanguageSelector, ThemeToggleButton } from '../components/common/Navbar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const DashboardLayout = ({ navItems, mobileBottomItems, roleLabel, notificationPath }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const socketCtx = useSocket();
  const unreadCount = socketCtx?.unreadCount || 0;
  const setUnreadCount = socketCtx?.setUnreadCount;
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    api
      .get('/notifications?limit=1')
      .then(({ data }) => {
        if (mounted && setUnreadCount) setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [setUnreadCount]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex yr-surface-secondary">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r yr-border flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="h-16 px-4 border-b yr-border flex items-center justify-between">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden yr-btn-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b yr-border">
          <p className="text-[11px] font-bold uppercase tracking-wider yr-text-muted">{roleLabel}</p>
          <p className="text-sm font-semibold truncate mt-0.5">{user?.name}</p>
          <p className="text-xs yr-text-secondary truncate">{user?.email}</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition"
                style={({ isActive }) =>
                  isActive
                    ? { backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)' }
                    : { color: 'var(--text-secondary)' }
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t yr-border space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium yr-text-secondary hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Public Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium yr-btn-secondary cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          className="sticky top-0 z-30 h-16 border-b yr-border px-4 sm:px-6 flex items-center justify-between gap-3 backdrop-blur-md no-print"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-primary) 92%, transparent)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden yr-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{roleLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSelector compact />
            <ThemeToggleButton />
            {notificationPath && (
              <Link
                to={notificationPath}
                className="relative yr-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)' }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (for Worker / Employer / compact access) */}
      {mobileBottomItems && mobileBottomItems.length > 0 && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 border-t yr-border grid lg:hidden no-print"
          style={{
            backgroundColor: 'var(--bg-primary)',
            gridTemplateColumns: `repeat(${mobileBottomItems.length}, minmax(0, 1fr))`,
          }}
        >
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium"
                style={({ isActive }) => ({
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontWeight: isActive ? 700 : 500,
                })}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-1">{item.shortLabel || item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
};

export default DashboardLayout;
