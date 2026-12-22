import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import heroBg from '../assets/hero-bg.jpg';
import ctaBg from '../assets/cta-bg.jpg';
import authBg from '../assets/auth-bg.jpg';
import workersBg from '../assets/workers-bg.jpg';

const SLIDES = [heroBg, ctaBg, authBg, workersBg];

const AdminLogin = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 4500);
    return () => clearInterval(id);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login({ identifier, password });
      toast.success('Signed in to Admin Console.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid admin credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col bg-slate-950">
      {SLIDES.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          className={`fixed inset-0 w-full h-full object-cover saturate-125 transition-opacity duration-1000 pointer-events-none ${
            i === slide ? 'opacity-55' : 'opacity-0'
          }`}
        />
      ))}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950/85 via-indigo-950/60 to-orange-950/65 pointer-events-none" />

      <div className="relative z-10 p-5 flex items-center justify-between max-w-7xl w-full mx-auto">
        <div className="inline-flex items-center gap-2.5 bg-white text-black px-3.5 py-2 rounded-xl font-extrabold text-sm shadow-lg">
          YR <span>Admin Console</span>
        </div>
        <ThemeToggleButton />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center p-4 pb-16">
        <div className="yr-card w-full max-w-md p-8 space-y-6 shadow-2xl backdrop-blur-xl">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-orange-500 text-white flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold">Administrator Login</h1>
            <p className="text-sm yr-text-secondary">Restricted portal for Youva Rojgar operations.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Admin Email or Mobile</label>
              <input type="text" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="yr-input" placeholder="admin@youvarojgar.in" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="yr-input" placeholder="Enter password" />
            </div>
            <button type="submit" disabled={loading} className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
              {loading ? 'Verifying...' : 'Sign In to Console'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
