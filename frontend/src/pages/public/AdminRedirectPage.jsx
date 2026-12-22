import React from 'react';
import { ShieldCheck, ExternalLink, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminRedirectPage = () => {
  const adminUrl = import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174';
  return (
    <div className="min-h-screen flex items-center justify-center p-4 yr-surface-secondary">
      <div className="yr-card max-w-md w-full p-8 text-center space-y-5 shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-orange-500 text-white flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold">Separate Admin Console</h1>
          <p className="text-sm yr-text-secondary">
            The Youva Rojgar Admin Dashboard runs as a standalone application under the <code>admin/</code> folder for stronger isolation and security.
          </p>
        </div>
        <a
          href={adminUrl}
          className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          Open Admin Console ({adminUrl})
          <ExternalLink className="w-4 h-4" />
        </a>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm yr-text-secondary hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>
    </div>
  );
};

export default AdminRedirectPage;
