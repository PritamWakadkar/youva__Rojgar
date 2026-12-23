import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sun, Moon, Menu, X, Globe, Briefcase, LogOut, LayoutDashboard } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export const BrandLogo = ({ className = '' }) => (
  <Link to="/" className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
    <div
      className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm tracking-tight"
      style={{ backgroundColor: 'var(--bg-inverse)', color: 'var(--text-inverse)' }}
    >
      YR
    </div>
    <div className="leading-none">
      <span className="block font-extrabold text-base tracking-tight">Youva Rojgar</span>
      <span className="block text-[10px] font-medium yr-text-muted tracking-wide uppercase">
        Daily Employment
      </span>
    </div>
  </Link>
);

export const ThemeToggleButton = ({ className = '', showLabel = true }) => {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`h-9 rounded-full inline-flex items-center gap-1 p-1 border transition-all cursor-pointer shrink-0 ${className}`}
      style={{
        backgroundColor: isDark ? '#FFFFFF' : '#111111',
        color: isDark ? '#111111' : '#FFFFFF',
        borderColor: isDark ? '#FFFFFF' : '#111111',
      }}
      aria-label={isDark ? 'Switch to White (Light) mode' : 'Switch to Black (Dark) mode'}
      title={isDark ? 'Switch to White mode' : 'Switch to Black mode'}
    >
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
        style={
          !isDark
            ? { backgroundColor: '#FFFFFF', color: '#111111' }
            : { opacity: 0.55 }
        }
      >
        <Sun className="w-3.5 h-3.5" />
      </span>
      {showLabel && (
        <span className="text-[11px] font-bold tracking-wide px-1 hidden xl:inline select-none">
          {isDark ? 'Black' : 'White'}
        </span>
      )}
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
        style={
          isDark
            ? { backgroundColor: '#111111', color: '#FFFFFF' }
            : { opacity: 0.55 }
        }
      >
        <Moon className="w-3.5 h-3.5" />
      </span>
    </button>
  );
};

export const LanguageSelector = ({ compact = false }) => {
  const { lang, setLang } = useLanguage();
  return (
    <div className="relative inline-flex items-center">
      {!compact && <Globe className="w-4 h-4 yr-text-secondary absolute left-2.5 pointer-events-none" />}
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        aria-label="Select language"
        className={`h-9 rounded-xl border yr-border text-xs font-semibold cursor-pointer pr-2.5 ${
          compact ? 'pl-2.5' : 'pl-8'
        }`}
        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
      >
        <option value="en">EN</option>
        <option value="mr">मराठी</option>
        <option value="hi">हिंदी</option>
      </select>
    </div>
  );
};

const Navbar = () => {
  const { t } = useLanguage();
  const { user, isAuthenticated, logout, getDashboardPath } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/jobs', label: t('nav.findJobs') },
    { to: '/workers', label: t('nav.findWorkers') },
    { to: '/pricing', label: 'Plans' },
    { to: '/#how-it-works', label: t('nav.howItWorks'), hash: true },
    { to: '/about', label: t('nav.about') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <header
      className="sticky top-0 z-40 border-b yr-border backdrop-blur-md no-print"
      style={{ backgroundColor: 'color-mix(in srgb, var(--bg-primary) 92%, transparent)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <BrandLogo />

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) =>
            item.hash ? (
              <a
                key={item.to}
                href={item.to}
                className="px-3 py-2 rounded-lg text-sm font-medium yr-text-secondary hover:opacity-100 transition"
                style={{ color: 'var(--text-secondary)' }}
              >
                {item.label}
              </a>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition ${
                    isActive ? 'font-semibold' : 'yr-text-secondary'
                  }`
                }
                style={({ isActive }) =>
                  isActive
                    ? { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }
                    : undefined
                }
              >
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2">
            <LanguageSelector />
          </div>
          <ThemeToggleButton />

          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to={getDashboardPath(user?.role)}
                className="yr-btn-primary px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{t('nav.dashboard')}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="yr-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                title={t('nav.logout')}
                aria-label={t('nav.logout')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link to="/login" className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-semibold">
                {t('nav.login')}
              </Link>
              <Link to="/register" className="yr-btn-primary px-4 py-2 rounded-xl text-sm font-semibold">
                {t('nav.register')}
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden yr-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div
          className="lg:hidden border-t yr-border px-4 pb-5 pt-3 space-y-2"
          style={{ backgroundColor: 'var(--bg-primary)' }}
        >
          {navLinks.map((item) =>
            item.hash ? (
              <a
                key={item.to}
                href={item.to}
                onClick={() => setOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium yr-text-secondary"
              >
                {item.label}
              </a>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium"
                style={({ isActive }) =>
                  isActive
                    ? { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {item.label}
              </NavLink>
            )
          )}

          <div className="flex items-center gap-2 pt-2 border-t yr-border sm:hidden">
            <LanguageSelector compact />
          </div>

          <div className="pt-2 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardPath(user?.role)}
                  onClick={() => setOpen(false)}
                  className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold text-center flex items-center justify-center gap-2"
                >
                  <Briefcase className="w-4 h-4" />
                  {t('nav.dashboard')} ({user?.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="yr-btn-secondary w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="yr-btn-secondary py-2.5 rounded-xl text-sm font-semibold text-center"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="yr-btn-primary py-2.5 rounded-xl text-sm font-semibold text-center"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
