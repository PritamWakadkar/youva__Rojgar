import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { BrandLogo, ThemeToggleButton } from '../../components/common/Navbar';
import authBg from '../../assets/auth-bg.jpg';

const AuthShell = ({ title, subtitle, children }) => (
  <div className="min-h-screen relative flex flex-col bg-slate-950">
    <img
      src={authBg}
      alt="Industrial background"
      className="fixed inset-0 w-full h-full object-cover saturate-125 opacity-55 pointer-events-none"
    />
    <div className="fixed inset-0 bg-gradient-to-br from-slate-950/80 via-indigo-950/55 to-orange-950/65 pointer-events-none" />
    <div className="relative z-10 p-4 sm:p-6 flex items-center justify-between max-w-7xl w-full mx-auto">
      <div
        className="px-3 py-1.5 rounded-xl border yr-border shadow-md"
        style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
      >
        <BrandLogo />
      </div>
      <ThemeToggleButton />
    </div>
    <div className="relative z-10 flex-1 flex items-center justify-center p-4 pb-16">
      <div className="yr-glass-card w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm yr-text-secondary">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  </div>
);

export const ForgotPasswordPage = () => {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Forgot Password" subtitle="We'll send a secure reset link to your email address.">
      {sent ? (
        <div className="space-y-4 text-center">
          <p className="text-sm yr-text-secondary">
            If an account exists for <strong>{email}</strong>, a password reset link has been dispatched.
          </p>
          <Link to="/login" className="yr-btn-primary block w-full py-2.5 rounded-xl text-sm font-semibold">
            Return to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Registered Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="yr-input" placeholder="you@example.com" />
          </div>
          <button type="submit" disabled={loading} className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <p className="text-center text-sm yr-text-secondary">
            <Link to="/login" className="underline">Back to Login</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

export const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match.');
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      toast.success('Password reset successfully. Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="Choose a strong new password for your account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">New Password</label>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Confirm New Password</label>
          <input type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="yr-input" />
        </div>
        <button type="submit" disabled={loading} className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </AuthShell>
  );
};

export const VerifyOtpPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('send');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/send-otp', { mobile, purpose: 'verify' });
      toast.success(data.message);
      setStep('verify');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/verify-otp', { mobile, otp });
      toast.success('Mobile number verified!');
      navigate('/login');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="OTP Verification" subtitle="Verify your 10-digit registered mobile number.">
      {step === 'send' ? (
        <form onSubmit={handleSend} className="space-y-4">
          <input type="tel" required maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value)} className="yr-input" placeholder="10-digit mobile number" />
          <button type="submit" disabled={loading} className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold cursor-pointer">
            {loading ? 'Sending...' : 'Send OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <input type="text" required maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} className="yr-input text-center text-lg tracking-widest" placeholder="000000" />
          <button type="submit" disabled={loading} className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold cursor-pointer">
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>
      )}
    </AuthShell>
  );
};
