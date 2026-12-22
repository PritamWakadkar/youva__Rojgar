import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HardHat, Building2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { INDIAN_DISTRICTS, WORKER_CATEGORIES, getCategoryLabel } from '../../utils/constants';
import { BrandLogo, LanguageSelector, ThemeToggleButton } from '../../components/common/Navbar';
import authBg from '../../assets/auth-bg.jpg';

const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const { register, getDashboardPath } = useAuth();
  const { lang, t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const initialRole = searchParams.get('role') === 'EMPLOYER' ? 'EMPLOYER' : 'WORKER';
  const [role, setRole] = useState(initialRole);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    district: 'Pune',
    village: '',
    categoryName: 'Construction Labour',
    dailyWage: '600',
    experience: '1',
    skills: '',
    companyName: '',
    employerType: 'CONTRACTOR',
  });

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        password: form.password,
        role,
        district: form.district,
        village: form.village.trim(),
        preferredLanguage: lang,
        ...(role === 'WORKER'
          ? {
              categoryName: form.categoryName,
              dailyWage: Number(form.dailyWage) || 500,
              experience: Number(form.experience) || 0,
              skills: form.skills,
            }
          : {
              companyName: form.companyName.trim() || form.name.trim(),
              employerType: form.employerType,
            }),
      };

      const data = await register(payload);
      toast.success('Account created successfully!');
      navigate(getDashboardPath(data.user.role), { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col bg-slate-950">
      <img
        src={authBg}
        alt="Industrial craftsperson background"
        className="fixed inset-0 w-full h-full object-cover saturate-125 opacity-60 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950/80 via-indigo-950/55 to-orange-950/65 pointer-events-none" />

      <div className="relative z-10 p-4 sm:p-6 flex items-center justify-between max-w-7xl w-full mx-auto">
        <div
          className="px-3 py-1.5 rounded-xl border yr-border shadow-md"
          style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        >
          <BrandLogo />
        </div>
        <div className="flex items-center gap-2">
          <LanguageSelector compact />
          <ThemeToggleButton />
        </div>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center p-4 pb-16">
        <div className="yr-glass-card w-full max-w-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight">{t('auth.createAccount')}</h1>
            <p className="text-sm yr-text-secondary">{t('auth.registerSub')}</p>
          </div>

          {/* Role Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: 'WORKER', icon: HardHat, title: t('auth.workerRole'), desc: t('auth.workerRoleDesc') },
              { id: 'EMPLOYER', icon: Building2, title: t('auth.employerRole'), desc: t('auth.employerRoleDesc') },
            ].map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className="p-4 rounded-xl border text-left transition cursor-pointer flex items-start gap-3"
                  style={
                    active
                      ? { backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)', borderColor: 'var(--btn-primary-bg)' }
                      : { backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }
                  }
                >
                  <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold">{item.title}</p>
                    <p className="text-xs opacity-80 mt-0.5">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('auth.fullName')}</label>
                <input type="text" name="name" required value={form.name} onChange={handleChange} className="yr-input" placeholder="e.g. Suresh Patil" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('auth.mobile')}</label>
                <input type="tel" name="mobile" required value={form.mobile} onChange={handleChange} className="yr-input" placeholder="10-digit number" maxLength={10} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">{t('auth.email')}</label>
              <input type="email" name="email" required value={form.email} onChange={handleChange} className="yr-input" placeholder="you@example.com" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('auth.district')}</label>
                <select name="district" value={form.district} onChange={handleChange} className="yr-input">
                  {INDIAN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('auth.village')}</label>
                <input type="text" name="village" value={form.village} onChange={handleChange} className="yr-input" placeholder="Village / Locality" />
              </div>
            </div>

            {role === 'WORKER' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl border yr-border" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider yr-text-muted mb-1">Primary Work Category</label>
                  <select name="categoryName" value={form.categoryName} onChange={handleChange} className="yr-input">
                    {WORKER_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.name}>{getCategoryLabel(c.name, lang)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Daily Wage (₹)</label>
                  <input type="number" name="dailyWage" min="100" value={form.dailyWage} onChange={handleChange} className="yr-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Experience (yrs)</label>
                  <input type="number" name="experience" min="0" value={form.experience} onChange={handleChange} className="yr-input" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Skills (comma sep.)</label>
                  <input type="text" name="skills" value={form.skills} onChange={handleChange} className="yr-input" placeholder="Tiling, Plaster" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl border yr-border" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div>
                  <label className="block text-xs font-medium mb-1">Company / Farm / Name</label>
                  <input type="text" name="companyName" value={form.companyName} onChange={handleChange} className="yr-input" placeholder="e.g. Patil Constructions" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Employer Type</label>
                  <select name="employerType" value={form.employerType} onChange={handleChange} className="yr-input">
                    <option value="CONTRACTOR">Contractor</option>
                    <option value="FARMER">Farmer</option>
                    <option value="INDIVIDUAL">Individual / Household</option>
                    <option value="COMPANY">Company</option>
                    <option value="BUILDER">Builder</option>
                    <option value="SHOP_OWNER">Shop Owner</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('auth.password')}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={handleChange}
                    className="yr-input pr-10"
                    placeholder="Min 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 yr-text-muted cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t('auth.confirmPassword')}</label>
                <input
                  type="password"
                  name="confirmPassword"
                  required
                  minLength={6}
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className="yr-input"
                  placeholder="Re-enter password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Creating Account...' : t('auth.createAccount')}
            </button>
          </form>

          <p className="text-center text-sm yr-text-secondary">
            {t('auth.hasAccount')}{' '}
            <Link to="/login" className="font-semibold underline" style={{ color: 'var(--text-primary)' }}>
              {t('nav.login')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
