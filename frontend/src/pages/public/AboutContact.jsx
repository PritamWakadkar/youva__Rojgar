import React, { useState } from 'react';
import { ShieldCheck, Globe, Users, Mail, Phone, MapPin } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export const AboutPage = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
    <div className="max-w-3xl space-y-4">
      <p className="text-xs font-bold uppercase tracking-wider yr-text-muted">About Youva Rojgar</p>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
        Dignified daily-wage employment built on transparency.
      </h1>
      <p className="text-base yr-text-secondary leading-relaxed">
        Youva Rojgar bridges the gap between daily-wage labourers, skilled tradespeople, farmers,
        contractors, and households across India. Our mission is simple: replace uncertain waiting
        at local labour nakas with verified digital profiles, clear wage agreements, mutual
        attendance confirmation, and tracked payouts.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[
        { icon: Users, title: 'For Every Worker', desc: '14+ supported trades from agriculture and masonry to plumbing, driving, and housekeeping.' },
        { icon: ShieldCheck, title: 'Trust & Safety', desc: 'Role-protected data, masked contacts until booking acceptance, and verified payment webhooks.' },
        { icon: Globe, title: 'Local Language First', desc: 'Full Marathi, Hindi, and English support designed for rural and urban accessibility.' },
      ].map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.title} className="yr-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl border yr-border flex items-center justify-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base">{item.title}</h3>
            <p className="text-sm yr-text-secondary leading-relaxed">{item.desc}</p>
          </div>
        );
      })}
    </div>
  </div>
);

export const ContactPage = () => {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', mobile: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/public/contact', form);
      toast.success(data.message || 'Message sent successfully.');
      setForm({ name: '', email: '', mobile: '', message: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-5 gap-8">
      <div className="lg:col-span-2 space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider yr-text-muted">Support</p>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Contact Us</h1>
          <p className="text-sm yr-text-secondary mt-2 leading-relaxed">
            Have a question about hiring, verification, or payouts? Our team is happy to assist you.
          </p>
        </div>
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-3"><Mail className="w-4 h-4 yr-text-muted" /> support@youvarojgar.in</p>
          <p className="flex items-center gap-3"><Phone className="w-4 h-4 yr-text-muted" /> +91 98765 43210</p>
          <p className="flex items-center gap-3"><MapPin className="w-4 h-4 yr-text-muted" /> Pune, Maharashtra, India</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="lg:col-span-3 yr-card p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="yr-input"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Mobile Number</label>
            <input
              type="tel"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="yr-input"
              placeholder="10-digit mobile"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="yr-input"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Message</label>
          <textarea
            rows={4}
            required
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="yr-input"
            placeholder="How can we help you?"
          />
        </div>
        <button type="submit" disabled={sending} className="yr-btn-primary w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
};
