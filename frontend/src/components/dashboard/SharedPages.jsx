import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import { EmptyState, PageLoader } from '../../components/common/UI';
import { formatDate } from '../../utils/constants';

export const NotificationsPage = () => {
  const toast = useToast();
  const socketCtx = useSocket();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.notifications || []);
      if (socketCtx?.setUnreadCount) socketCtx.setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      toast.success('All notifications marked as read.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Notifications</h1>
          <p className="text-sm yr-text-secondary">Real-time updates on jobs, bookings, attendance, and payments.</p>
        </div>
        {items.some((i) => !i.isRead) && (
          <button type="button" onClick={markAllRead} className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" description="You're all caught up! Alerts will appear here in real time." />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n._id}
              className="yr-card p-4 flex items-start justify-between gap-4"
              style={!n.isRead ? { borderColor: 'var(--text-primary)' } : undefined}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--text-primary)' }} />}
                  <h3 className="text-sm font-bold truncate">{n.title}</h3>
                  <span className="text-[11px] yr-text-muted uppercase">{n.type}</span>
                </div>
                <p className="text-sm yr-text-secondary">{n.message}</p>
                <p className="text-xs yr-text-muted">{formatDate(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!n.isRead && (
                  <button type="button" onClick={() => markRead(n._id)} className="yr-btn-secondary px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer">
                    Read
                  </button>
                )}
                <button type="button" onClick={() => remove(n._id)} className="yr-btn-secondary p-1.5 rounded-lg cursor-pointer" aria-label="Delete notification">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AccountSettingsPage = () => {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) return toast.error('New passwords do not match.');
    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success('Password updated successfully.');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Settings</h1>
        <p className="text-sm yr-text-secondary">Manage your password and security preferences.</p>
      </div>
      <form onSubmit={handlePasswordChange} className="yr-card p-6 space-y-4">
        <h2 className="text-base font-bold">Change Password</h2>
        <div>
          <label className="block text-sm font-medium mb-1">Current Password</label>
          <input type="password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">New Password</label>
          <input type="password" required minLength={6} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Confirm New Password</label>
          <input type="password" required minLength={6} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="yr-input" />
        </div>
        <button type="submit" disabled={saving} className="yr-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
};
