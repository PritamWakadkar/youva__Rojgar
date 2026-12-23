import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase, CalendarCheck, CheckCircle2, Wallet, Clock,
  FileText, Star, UserCheck, MessageSquare, LogIn, LogOut as LogOutIcon, Crown, Banknote,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApprovalActionButtons, EmptyState, PageLoader, StatCard, StatusBadge } from '../../components/common/UI';
import { BookingChatModal } from '../../components/dashboard/BookingChatModal';
import { INDIAN_DISTRICTS, WORKER_CATEGORIES, formatCurrency, formatDate } from '../../utils/constants';

export const WorkerOverview = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/workers/me/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  const s = data?.stats || {};
  const activePlan = user?.subscription?.status === 'ACTIVE' ? (user?.subscription?.plan || 'FREE') : 'FREE';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Worker Dashboard</h1>
          <p className="text-sm yr-text-secondary">Track your jobs, daily attendance, and earnings.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/worker/subscription" className="yr-btn-secondary px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5">
            <Crown className="w-4 h-4" /> {activePlan === 'FREE' ? 'Upgrade (₹99)' : `${activePlan} Plan`}
          </Link>
          <Link to="/jobs" className="yr-btn-primary px-4 py-2.5 rounded-xl text-sm font-semibold text-center">
            Find New Jobs
          </Link>
        </div>
      </div>

      {/* Profile Completion Bar */}
      <div className="yr-card p-5 space-y-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Profile Completion</span>
          <span className="font-bold">{s.profileCompletion || 0}%</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${s.profileCompletion || 0}%`, backgroundColor: 'var(--btn-primary-bg)' }} />
        </div>
        <div className="flex items-center justify-between text-xs yr-text-muted">
          <span>Verification: <StatusBadge status={s.verificationStatus || 'PENDING'} /></span>
          <Link to="/worker/profile" className="underline font-medium">Update profile</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="Available Jobs" value={s.availableJobs || 0} icon={Briefcase} />
        <StatCard title="Applied Jobs" value={s.appliedJobs || 0} icon={FileText} />
        <StatCard title="Accepted / Hired" value={s.acceptedJobs || 0} icon={UserCheck} />
        <StatCard title="Active Bookings" value={s.activeBookings || 0} icon={CalendarCheck} />
        <StatCard title="Completed Jobs" value={s.completedJobs || 0} icon={CheckCircle2} />
        <StatCard title="Total Earnings" value={formatCurrency(s.totalEarnings)} icon={Wallet} />
        <StatCard title="Pending Payouts" value={formatCurrency(s.pendingPayouts)} icon={Clock} />
        <StatCard title="Rating" value={s.rating ? `${s.rating} / 5` : 'New'} icon={Star} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="yr-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Recent Bookings</h2>
            <Link to="/worker/bookings" className="text-xs font-semibold underline">View all</Link>
          </div>
          {(data?.recentBookings || []).length === 0 ? (
            <p className="text-sm yr-text-secondary py-4">No bookings yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentBookings.map((b) => (
                <div key={b._id} className="p-3 rounded-xl border yr-border flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{b.workTitle}</p>
                    <p className="text-xs yr-text-muted">{formatCurrency(b.agreedDailyWage)}/day • {b.totalDays}d</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="yr-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Recent Applications</h2>
            <Link to="/worker/applications" className="text-xs font-semibold underline">View all</Link>
          </div>
          {(data?.recentApplications || []).length === 0 ? (
            <p className="text-sm yr-text-secondary py-4">No applications submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentApplications.map((a) => (
                <div key={a._id} className="p-3 rounded-xl border yr-border flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{a.jobId?.title || 'Job'}</p>
                    <p className="text-xs yr-text-muted">{a.jobId?.location} • {formatCurrency(a.jobId?.dailyWage)}/day</p>
                  </div>
                  <StatusBadge status={a.applicationStatus} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const WorkerProfileEdit = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    categoryName: 'Helper',
    dailyWage: 500,
    experience: 0,
    availability: 'AVAILABLE',
    skills: '',
    description: '',
    workLocation: '',
    district: 'Pune',
    village: '',
  });

  useEffect(() => {
    api
      .get('/workers/me/profile')
      .then(({ data }) => {
        const w = data.worker || {};
        setForm({
          categoryName: w.categoryName || 'Helper',
          dailyWage: w.dailyWage || 500,
          experience: w.experience || 0,
          availability: w.availability || 'AVAILABLE',
          skills: (w.skills || []).join(', '),
          description: w.description || '',
          workLocation: w.workLocation || '',
          district: w.district || user?.district || 'Pune',
          village: w.village || user?.village || '',
        });
      })
      .finally(() => setLoading(false));
  }, [user?.district, user?.village]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/workers/me/profile', {
        ...form,
        dailyWage: Number(form.dailyWage),
        experience: Number(form.experience),
      });
      await refreshUser();
      toast.success('Worker profile saved successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">My Worker Profile</h1>
        <p className="text-sm yr-text-secondary">Keep your daily wage, skills, and availability up to date.</p>
      </div>
      <form onSubmit={handleSave} className="yr-card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Work Category</label>
            <select value={form.categoryName} onChange={(e) => setForm({ ...form, categoryName: e.target.value })} className="yr-input">
              {WORKER_CATEGORIES.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Availability</label>
            <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} className="yr-input">
              <option value="AVAILABLE">Available for Work</option>
              <option value="BUSY">Busy</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Expected Daily Wage (₹)</label>
            <input type="number" min="100" value={form.dailyWage} onChange={(e) => setForm({ ...form, dailyWage: e.target.value })} className="yr-input" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Experience (years)</label>
            <input type="number" min="0" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">District</label>
            <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="yr-input">
              {INDIAN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Village / Town</label>
            <input type="text" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="yr-input" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Work Location / Service Area</label>
          <input type="text" value={form.workLocation} onChange={(e) => setForm({ ...form, workLocation: e.target.value })} className="yr-input" placeholder="e.g. Hadapsar, Pune & nearby villages" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Skills (comma separated)</label>
          <input type="text" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className="yr-input" placeholder="Brickwork, Plastering, Tiling" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">About Your Work</label>
          <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="yr-input" placeholder="Describe your experience, tools you own, and preferred jobs..." />
        </div>
        <button type="submit" disabled={saving} className="yr-btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
};

export const WorkerApplicationsPage = () => {
  const toast = useToast();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/applications/worker');
      setApps(data.applications || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const withdraw = async (id) => {
    try {
      await api.put(`/applications/${id}/withdraw`);
      toast.success('Application withdrawn.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">My Applications</h1>
      {apps.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Browse open daily-wage jobs and apply directly."
          action={<Link to="/jobs" className="yr-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold">Find Jobs</Link>}
        />
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <div key={a._id} className="yr-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-base">{a.jobId?.title || 'Job Removed'}</h3>
                  <StatusBadge status={a.applicationStatus} />
                </div>
                <p className="text-xs yr-text-secondary">
                  {a.jobId?.employerId?.companyName || 'Employer'} • {a.jobId?.location} • {formatCurrency(a.proposedWage || a.jobId?.dailyWage)}/day
                </p>
                <p className="text-xs yr-text-muted">Applied on {formatDate(a.appliedAt)}</p>
              </div>
              {['APPLIED', 'SHORTLISTED'].includes(a.applicationStatus) && (
                <button type="button" onClick={() => withdraw(a._id)} className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">
                  Withdraw
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const WorkerBookingsPage = () => {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [pendingCash, setPendingCash] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatBooking, setChatBooking] = useState(null);
  const [busy, setBusy] = useState({});
  const [cashBusy, setCashBusy] = useState({});

  const load = useCallback(async () => {
    try {
      const [bRes, cRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/payments/cash/pending').catch(() => ({ data: { cashPayments: [] } })),
      ]);
      setBookings(bRes.data.bookings || []);
      setPendingCash(cRes.data.cashPayments || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCash = async (paymentId, action) => {
    setCashBusy((b) => ({ ...b, [paymentId]: action === 'RECEIVED' ? 'APPROVE' : 'REJECT' }));
    try {
      const { data } = await api.put(`/payments/${paymentId}/confirm-cash`, { action });
      toast.success(data.message || 'Cash payment updated.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCashBusy((b) => ({ ...b, [paymentId]: null }));
    }
  };

  const respond = async (id, action) => {
    setBusy((b) => ({ ...b, [id]: action === 'ACCEPT' ? 'APPROVE' : 'REJECT' }));
    try {
      await api.put(`/bookings/${id}/respond`, { action });
      setBookings((prev) =>
        prev.map((bk) =>
          bk._id === id ? { ...bk, status: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED' } : bk
        )
      );
      toast.success(action === 'ACCEPT' ? 'Request approved!' : 'Request rejected.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy((b) => ({ ...b, [id]: null }));
    }
  };

  const checkIn = async (bookingId) => {
    try {
      await api.post('/attendance/check-in', { bookingId });
      toast.success('Checked in for today!');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const markComplete = async (id) => {
    try {
      await api.put(`/bookings/${id}/complete`);
      toast.success('Marked complete! Waiting for employer approval.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">My Bookings & Hiring Requests</h1>
      {bookings.length === 0 ? (
        <EmptyState title="No bookings yet" description="When employers hire you, requests and active jobs will show here." />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const responseState =
              b.status === 'REJECTED'
                ? 'REJECTED'
                : ['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.status)
                ? 'APPROVED'
                : 'PENDING';
            const paid = Math.max(0, Number(b.amountPaid) || 0);
            const cashPending = pendingCash.find((cp) => String(cp.bookingId) === String(b._id));
            return (
              <div key={b._id} className="yr-card p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base">{b.workTitle}</h3>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} label={`Pay: ${b.paymentStatus}`} />
                      {b.paymentPlan === 'ADVANCE' && b.advancePercent > 0 && (
                        <StatusBadge status="GO" label={`${b.advancePercent}% Advance`} />
                      )}
                    </div>
                    <p className="text-xs yr-text-secondary">
                      Employer: {b.employerId?.companyName || b.employerId?.userId?.name} • Contact: {b.employerId?.userId?.mobile}
                    </p>
                    <p className="text-xs yr-text-muted">
                      {formatDate(b.startDate)} → {formatDate(b.endDate)} ({b.totalDays} days) • {b.workLocation}
                    </p>
                    {paid > 0 && (
                      <p className="text-xs font-semibold" style={{ color: 'var(--status-success)' }}>
                        Paid so far: {formatCurrency(paid)} of {formatCurrency(b.totalAmount)}
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right">
                    <p className="font-extrabold text-lg">{formatCurrency(b.agreedDailyWage)}/day</p>
                    <p className="text-xs yr-text-muted">Net est: {formatCurrency(b.workerNetAmount)} ({b.verifiedDaysWorked}d verified)</p>
                  </div>
                </div>

                {cashPending && (
                  <div
                    className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning)',
                    }}
                  >
                    <div className="text-xs space-y-0.5">
                      <p className="font-bold inline-flex items-center gap-1.5" style={{ color: 'var(--status-warning)' }}>
                        <Banknote className="w-4 h-4" />
                        Cash on Pay Received? ({formatCurrency(cashPending.amount)})
                      </p>
                      <p className="yr-text-secondary">
                        Employer recorded a cash payment. Confirm once you receive the money.
                      </p>
                    </div>
                    <ApprovalActionButtons
                      size="xs"
                      state="PENDING"
                      approveLabel="Approve (Received)"
                      approvedLabel="Approved"
                      rejectLabel="Reject (Not Received)"
                      rejectedLabel="Rejected"
                      loadingAction={cashBusy[cashPending._id]}
                      onApprove={() => confirmCash(cashPending._id, 'RECEIVED')}
                      onReject={() => confirmCash(cashPending._id, 'NOT_RECEIVED')}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t yr-border">
                  <ApprovalActionButtons
                    state={responseState}
                    approveLabel="Approve"
                    approvedLabel="Approved"
                    rejectLabel="Reject"
                    rejectedLabel="Rejected"
                    loadingAction={busy[b._id]}
                    disabled={b.status === 'CANCELLED'}
                    onApprove={() => respond(b._id, 'ACCEPT')}
                    onReject={() => respond(b._id, 'REJECT')}
                  />
                  {['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status) && (
                    <>
                      <button type="button" onClick={() => checkIn(b._id)} className="yr-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                        <LogIn className="w-3.5 h-3.5" /> Check In Today
                      </button>
                      <button type="button" onClick={() => markComplete(b._id)} className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">
                        Confirm Work Done
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => setChatBooking(b)} className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <BookingChatModal booking={chatBooking} open={Boolean(chatBooking)} onClose={() => setChatBooking(null)} />
    </div>
  );
};

export const WorkerAttendancePage = () => {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/attendance');
      setRecords(data.attendance || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const checkOut = async (id) => {
    try {
      await api.put(`/attendance/${id}/check-out`);
      toast.success('Checked out! Working hours calculated.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Daily Attendance</h1>
      {records.length === 0 ? (
        <EmptyState title="No attendance records" description="Check in from an active booking to start logging daily work." />
      ) : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Booking</th>
                <th className="p-4">Hours</th>
                <th className="p-4">Wage</th>
                <th className="p-4">Employer</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {records.map((r) => (
                <tr key={r._id}>
                  <td className="p-4 font-medium">{r.dateKey}</td>
                  <td className="p-4">{r.bookingId?.workTitle || '—'}</td>
                  <td className="p-4">{r.hoursWorked || '—'} hrs</td>
                  <td className="p-4 font-semibold">{formatCurrency(r.wageEarned)}</td>
                  <td className="p-4"><StatusBadge status={r.employerApproval} /></td>
                  <td className="p-4">
                    {!r.checkOut ? (
                      <button type="button" onClick={() => checkOut(r._id)} className="yr-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                        <LogOutIcon className="w-3.5 h-3.5" /> Check Out
                      </button>
                    ) : (
                      <span className="text-xs yr-text-muted">Done</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const WorkerEarningsPage = () => {
  const [data, setData] = useState({ summary: {}, payouts: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/workers/me/earnings')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">My Earnings & Payouts</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Earned (Paid)" value={formatCurrency(data.summary?.totalEarned)} icon={Wallet} />
        <StatCard title="Pending Payouts" value={formatCurrency(data.summary?.pendingPayout)} icon={Clock} />
        <StatCard title="Payout Records" value={data.summary?.count || 0} icon={CheckCircle2} />
      </div>
      {(data.payouts || []).length === 0 ? (
        <EmptyState title="No payouts yet" description="Verified employer payments create payout records tracked here." />
      ) : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[580px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">Work</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Provider Ref</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {data.payouts.map((p) => (
                <tr key={p._id}>
                  <td className="p-4 font-medium">{p.bookingId?.workTitle || '—'}</td>
                  <td className="p-4 font-bold">{formatCurrency(p.amount)}</td>
                  <td className="p-4"><StatusBadge status={p.payoutStatus} /></td>
                  <td className="p-4 text-xs yr-text-muted">{p.providerReference || 'Awaiting transfer'}</td>
                  <td className="p-4 text-xs">{formatDate(p.paidAt || p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const WorkerReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/reviews').then(({ data }) => setReviews(data.reviews || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">My Reviews</h1>
      {reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet" description="Complete bookings to start earning ratings from employers." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <div key={r._id} className="yr-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-bold text-sm">{r.employerId?.companyName || 'Employer'}</p>
                <span className="text-xs font-bold inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-current" /> {r.rating}/5</span>
              </div>
              <p className="text-xs yr-text-muted">{r.bookingId?.workTitle}</p>
              <p className="text-sm yr-text-secondary">{r.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
