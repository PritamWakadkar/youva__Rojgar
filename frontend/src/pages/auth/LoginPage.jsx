import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { BrandLogo, LanguageSelector, ThemeToggleButton } from '../../components/common/Navbar';
import RotatingBackground from '../../components/common/RotatingBackground';

const LoginPage = () => {
  const { login, getDashboardPath } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login({ identifier, password });
      toast.success(`Welcome back, ${data.user.name}!`);
      const target = location.state?.from?.pathname || getDashboardPath(data.user.role);
      navigate(target, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 yr-surface">
      {/* Left Colorful Rotating Photographic Panel */}
      <RotatingBackground
        className="hidden lg:flex lg:col-span-6 flex-col justify-between p-12"
        intervalMs={4200}
        showControls={false}
      >
        <div className="flex flex-col justify-between min-h-[calc(100vh-6rem)]">
          <div>
            <div className="inline-flex items-center gap-2.5 bg-white text-black px-3.5 py-2 rounded-xl font-extrabold text-sm shadow-lg">
              YR <span className="font-bold tracking-tight">Youva Rojgar</span>
            </div>
          </div>
          <div className="space-y-4 max-w-md">
            <p className="text-sm font-bold uppercase tracking-widest text-amber-200">
              काम शोधा, रोजगार मिळवा!
            </p>
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight yr-gradient-text">
              Trusted daily-wage work across urban & rural India.
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Direct employer connections, verified daily attendance, and transparent digital wage receipts — in Marathi, Hindi, and English.
            </p>
          </div>
        </div>
      </RotatingBackground>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex flex-col yr-surface-secondary">
        <div className="p-4 sm:p-6 flex items-center justify-between w-full">
          <div className="lg:hidden"><BrandLogo /></div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <LanguageSelector compact />
            <ThemeToggleButton />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-4 pb-16">
          <div className="yr-glass-card w-full max-w-md p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight">{t('auth.welcomeBack')}</h1>
              <p className="text-sm yr-text-secondary">{t('auth.loginSub')}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">{t('auth.identifier')}</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or 9876543210"
                  className="yr-input"
                  autoComplete="username"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium">{t('auth.password')}</label>
                  <Link to="/forgot-password" className="text-xs font-semibold yr-text-secondary hover:underline">
                    {t('auth.forgotPassword')}
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="yr-input pr-11"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 yr-text-muted cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Signing in...' : t('nav.login')}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <p className="text-center text-sm yr-text-secondary">
              {t('auth.noAccount')}{' '}
              <Link to="/register" className="font-semibold underline" style={{ color: 'var(--text-primary)' }}>
                {t('nav.register')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
