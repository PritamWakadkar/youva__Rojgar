import React, { useCallback, useEffect, useState } from 'react';
import { Download, Printer, Plus, Trash2, Crown, Tag } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ApprovalActionButtons, EmptyState, Modal, PageLoader, StatCard, StatusBadge } from '../components/UI';
import { formatCurrency, formatDate, formatPaymentPurpose } from '../utils/constants';

export const AdminUsersPage = () => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { search, role, limit: 50 } });
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, [search, role]);

  useEffect(() => { load(); }, [load]);

  const toggleBlock = async (u) => {
    try {
      await api.put(`/admin/users/${u._id}`, { isBlocked: !u.isBlocked });
      toast.success(u.isBlocked ? 'User unblocked.' : 'User blocked.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">User Management</h1>
        <div className="flex gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users..." className="yr-input w-48" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="yr-input w-auto">
            <option value="ALL">All Roles</option>
            <option value="WORKER">Worker</option>
            <option value="EMPLOYER">Employer</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </div>

      {loading ? <PageLoader /> : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Role</th>
                <th className="p-4">District</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="p-4 font-semibold">{u.name}</td>
                  <td className="p-4 text-xs yr-text-secondary">{u.email}<br />{u.mobile}</td>
                  <td className="p-4"><StatusBadge status={u.role} /></td>
                  <td className="p-4 text-xs">{u.district || '—'}</td>
                  <td className="p-4"><StatusBadge status={u.isBlocked ? 'BLOCKED' : u.isVerified ? 'VERIFIED' : 'PENDING'} /></td>
                  <td className="p-4">
                    {u.role !== 'ADMIN' && (
                      <button type="button" onClick={() => toggleBlock(u)} className="yr-btn-secondary px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer">
                        {u.isBlocked ? 'Unblock' : 'Block'}
                      </button>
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

export const AdminWorkersPage = () => {
  const toast = useToast();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/workers', { params: { limit: 60 } });
      setWorkers(data.workers || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    setBusy((b) => ({ ...b, [id]: status === 'VERIFIED' ? 'APPROVE' : 'REJECT' }));
    try {
      await api.put(`/admin/workers/${id}/verify`, { status });
      setWorkers((prev) => prev.map((w) => (w._id === id ? { ...w, verificationStatus: status } : w)));
      toast.success(status === 'VERIFIED' ? 'Worker approved & verified.' : 'Worker rejected.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy((b) => ({ ...b, [id]: null }));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Worker Verification & Management</h1>
      <div className="yr-card overflow-x-auto">
        <table className="w-full text-sm min-w-[740px]">
          <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
            <tr>
              <th className="p-4">Worker</th>
              <th className="p-4">Category</th>
              <th className="p-4">Wage</th>
              <th className="p-4">District</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y yr-border">
            {workers.map((w) => (
              <tr key={w._id}>
                <td className="p-4 font-semibold">{w.userId?.name || 'Worker'}<br /><span className="text-xs yr-text-muted font-normal">{w.userId?.mobile}</span></td>
                <td className="p-4">{w.categoryName}</td>
                <td className="p-4">{formatCurrency(w.dailyWage)}/d</td>
                <td className="p-4">{w.district || '—'}</td>
                <td className="p-4"><StatusBadge status={w.verificationStatus} /></td>
                <td className="p-4">
                  <ApprovalActionButtons
                    state={
                      w.verificationStatus === 'VERIFIED'
                        ? 'APPROVED'
                        : w.verificationStatus === 'REJECTED'
                        ? 'REJECTED'
                        : 'PENDING'
                    }
                    approveLabel="Approve"
                    approvedLabel="Approved"
                    rejectLabel="Reject"
                    rejectedLabel="Rejected"
                    loadingAction={busy[w._id]}
                    onApprove={() => setStatus(w._id, 'VERIFIED')}
                    onReject={() => setStatus(w._id, 'REJECTED')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminEmployersPage = () => {
  const toast = useToast();
  const [employers, setEmployers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/employers', { params: { limit: 60 } });
      setEmployers(data.employers || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    setBusy((b) => ({ ...b, [id]: status === 'VERIFIED' ? 'APPROVE' : 'REJECT' }));
    try {
      await api.put(`/admin/employers/${id}/verify`, { status });
      setEmployers((prev) => prev.map((e) => (e._id === id ? { ...e, verificationStatus: status } : e)));
      toast.success(status === 'VERIFIED' ? 'Employer approved & verified.' : 'Employer rejected.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy((b) => ({ ...b, [id]: null }));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Employer Management</h1>
      <div className="yr-card overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
            <tr>
              <th className="p-4">Company / Name</th>
              <th className="p-4">Type</th>
              <th className="p-4">Jobs</th>
              <th className="p-4">Spent</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y yr-border">
            {employers.map((e) => (
              <tr key={e._id}>
                <td className="p-4 font-semibold">{e.companyName || e.userId?.name}<br /><span className="text-xs yr-text-muted font-normal">{e.userId?.email}</span></td>
                <td className="p-4 text-xs">{e.employerType}</td>
                <td className="p-4">{e.totalJobsPosted || 0}</td>
                <td className="p-4">{formatCurrency(e.totalSpent)}</td>
                <td className="p-4"><StatusBadge status={e.verificationStatus} /></td>
                <td className="p-4">
                  <ApprovalActionButtons
                    state={
                      e.verificationStatus === 'VERIFIED'
                        ? 'APPROVED'
                        : e.verificationStatus === 'REJECTED'
                        ? 'REJECTED'
                        : 'PENDING'
                    }
                    approveLabel="Approve"
                    approvedLabel="Approved"
                    rejectLabel="Reject"
                    rejectedLabel="Rejected"
                    loadingAction={busy[e._id]}
                    onApprove={() => setStatus(e._id, 'VERIFIED')}
                    onReject={() => setStatus(e._id, 'REJECTED')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminJobsPage = () => {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/jobs', { params: { limit: 80 } });
      setJobs(data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const moderate = async (id, status) => {
    setBusy((b) => ({ ...b, [id]: status === 'OPEN' ? 'APPROVE' : 'REJECT' }));
    try {
      await api.put(`/admin/jobs/${id}/moderate`, { status });
      setJobs((prev) => prev.map((j) => (j._id === id ? { ...j, status } : j)));
      toast.success(status === 'OPEN' ? 'Job approved & published.' : 'Job rejected.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy((b) => ({ ...b, [id]: null }));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Job Moderation</h1>
      <div className="yr-card overflow-x-auto">
        <table className="w-full text-sm min-w-[740px]">
          <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
            <tr>
              <th className="p-4">Job</th>
              <th className="p-4">Employer</th>
              <th className="p-4">Wage</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y yr-border">
            {jobs.map((j) => (
              <tr key={j._id}>
                <td className="p-4 font-semibold">{j.title}<br /><span className="text-xs yr-text-muted font-normal">{j.categoryName} • {j.location}</span></td>
                <td className="p-4 text-xs">{j.employerId?.companyName || 'Employer'}</td>
                <td className="p-4 font-semibold">{formatCurrency(j.dailyWage)}/d</td>
                <td className="p-4"><StatusBadge status={j.status} /></td>
                <td className="p-4">
                  <ApprovalActionButtons
                    state={
                      ['OPEN', 'IN_PROGRESS', 'COMPLETED'].includes(j.status)
                        ? 'APPROVED'
                        : j.status === 'REJECTED'
                        ? 'REJECTED'
                        : 'PENDING'
                    }
                    approveLabel="Approve"
                    approvedLabel="Approved"
                    rejectLabel="Reject"
                    rejectedLabel="Rejected"
                    loadingAction={busy[j._id]}
                    onApprove={() => moderate(j._id, 'OPEN')}
                    onReject={() => moderate(j._id, 'REJECTED')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/bookings').then(({ data }) => setBookings(data.bookings || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">All Bookings</h1>
      {bookings.length === 0 ? <EmptyState title="No bookings yet" /> : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[780px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr><th className="p-4">Work</th><th className="p-4">Worker</th><th className="p-4">Employer</th><th className="p-4">Total / Paid</th><th className="p-4">Booking</th><th className="p-4">Payment</th></tr>
            </thead>
            <tbody className="divide-y yr-border">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="p-4 font-medium">
                    {b.workTitle}
                    {b.paymentPlan === 'ADVANCE' && b.advancePercent > 0 && (
                      <div className="text-[11px] yr-text-muted">{b.advancePercent}% Advance Plan</div>
                    )}
                  </td>
                  <td className="p-4 text-xs">{b.workerId?.userId?.name}</td>
                  <td className="p-4 text-xs">{b.employerId?.companyName}</td>
                  <td className="p-4">
                    <div className="font-bold">{formatCurrency(b.totalAmount)}</div>
                    <div className="text-[11px] yr-text-muted">Paid: {formatCurrency(b.amountPaid || 0)}</div>
                  </td>
                  <td className="p-4"><StatusBadge status={b.status} /></td>
                  <td className="p-4"><StatusBadge status={b.paymentStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminPaymentsPage = () => {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purpose, setPurpose] = useState('ALL');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/payments', { params: { purpose } });
      setPayments(data.payments || []);
    } finally { setLoading(false); }
  }, [purpose]);

  useEffect(() => { load(); }, [load]);

  const refund = async (id) => {
    try {
      await api.post(`/admin/payments/${id}/refund`, { reason: 'Admin initiated refund' });
      toast.success('Refund issued via Razorpay.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Payments & Refunds</h1>
        <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="yr-input w-auto">
          <option value="ALL">All Payments</option>
          <option value="BOOKING_ADVANCE">Advance Payments</option>
          <option value="BOOKING_BALANCE">Balance Payments</option>
          <option value="BOOKING_FULL">Full Payments</option>
          <option value="SUBSCRIPTION">Subscriptions</option>
        </select>
      </div>
      {payments.length === 0 ? <EmptyState title="No payments recorded" /> : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr><th className="p-4">Receipt</th><th className="p-4">Type</th><th className="p-4">Payer</th><th className="p-4">Method</th><th className="p-4">Amount</th><th className="p-4">Fee</th><th className="p-4">Status</th><th className="p-4">Action</th></tr>
            </thead>
            <tbody className="divide-y yr-border">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="p-4 font-mono text-xs">{p.receiptNumber || '—'}</td>
                  <td className="p-4">
                    <StatusBadge status={p.purpose === 'SUBSCRIPTION' ? p.subscriptionPlan || 'GO' : p.purpose} label={formatPaymentPurpose(p.purpose, p.advancePercent)} />
                  </td>
                  <td className="p-4 text-xs">{p.employerId?.companyName || p.payerUserId?.name || 'User'}</td>
                  <td className="p-4 text-xs">
                    {p.paymentMethod || 'RAZORPAY'}{p.isSimulated ? ' (Test)' : ''}
                    {p.couponCode && (
                      <div className="text-[10px] font-bold" style={{ color: 'var(--status-success)' }}>
                        {p.couponCode} (-{formatCurrency(p.discountAmount || 0)})
                      </div>
                    )}
                  </td>
                  <td className="p-4 font-bold">{formatCurrency(p.amount)}</td>
                  <td className="p-4 text-xs">{formatCurrency(p.commission)}</td>
                  <td className="p-4"><StatusBadge status={p.paymentStatus} /></td>
                  <td className="p-4">
                    {['SUCCESS', 'CAPTURED'].includes(p.paymentStatus) && !p.isSimulated && (
                      <button type="button" onClick={() => refund(p._id)} className="yr-btn-secondary px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer">Refund</button>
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

export const AdminSubscriptionsPage = () => {
  const [data, setData] = useState({ subscriptions: [], summary: {} });
  const [plan, setPlan] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/subscriptions', { params: { plan } })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [plan]);

  if (loading) return <PageLoader />;
  const { subscriptions = [], summary = {} } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Subscriptions (Go ₹99 / Premium ₹199)</h1>
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="yr-input w-auto">
          <option value="ALL">All Plans</option>
          <option value="GO">Go (₹99)</option>
          <option value="PREMIUM">Premium (₹199)</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Records" value={summary.total || 0} icon={Crown} />
        <StatCard title="Active Go (₹99)" value={summary.activeGo || 0} icon={Crown} />
        <StatCard title="Active Premium (₹199)" value={summary.activePremium || 0} icon={Crown} />
        <StatCard title="Subscription Revenue" value={formatCurrency(summary.totalRevenue)} icon={Crown} />
      </div>

      {subscriptions.length === 0 ? (
        <EmptyState title="No subscriptions yet" description="Active Go and Premium memberships will appear here." />
      ) : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[740px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">User</th>
                <th className="p-4">Role</th>
                <th className="p-4">Plan</th>
                <th className="p-4">Price</th>
                <th className="p-4">Validity</th>
                <th className="p-4">Status</th>
                <th className="p-4">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {subscriptions.map((s) => (
                <tr key={s._id}>
                  <td className="p-4 font-semibold">{s.userId?.name || 'User'}<br /><span className="text-xs yr-text-muted font-normal">{s.userId?.email}</span></td>
                  <td className="p-4 text-xs">{s.role}</td>
                  <td className="p-4"><StatusBadge status={s.plan} /></td>
                  <td className="p-4 font-bold">{formatCurrency(s.price)}</td>
                  <td className="p-4 text-xs">{s.startDate ? `${formatDate(s.startDate)} → ${formatDate(s.endDate)}` : 'Pending'}</td>
                  <td className="p-4"><StatusBadge status={s.status} /></td>
                  <td className="p-4 font-mono text-xs">{s.paymentId?.receiptNumber || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminPayoutsPage = () => {
  const toast = useToast();
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [providerRef, setProviderRef] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/payouts');
      setPayouts(data.payouts || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markPaid = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/payouts/${selected._id}`, { payoutStatus: 'PAID', providerReference: providerRef });
      toast.success('Payout marked PAID with confirmed reference.');
      setSelected(null);
      setProviderRef('');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Worker Payouts</h1>
      <p className="text-sm yr-text-secondary">Separate from employer collections. Requires a verified UTR / RazorpayX payout reference before marking PAID.</p>
      {payouts.length === 0 ? <EmptyState title="No payout records" /> : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[680px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr><th className="p-4">Worker</th><th className="p-4">Booking</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Reference</th><th className="p-4">Action</th></tr>
            </thead>
            <tbody className="divide-y yr-border">
              {payouts.map((p) => (
                <tr key={p._id}>
                  <td className="p-4 font-medium">{p.workerId?.userId?.name}</td>
                  <td className="p-4 text-xs">{p.bookingId?.workTitle}</td>
                  <td className="p-4 font-bold">{formatCurrency(p.amount)}</td>
                  <td className="p-4"><StatusBadge status={p.payoutStatus} /></td>
                  <td className="p-4 font-mono text-xs">{p.providerReference || '—'}</td>
                  <td className="p-4">
                    {p.payoutStatus !== 'PAID' && (
                      <button type="button" onClick={() => setSelected(p)} className="yr-btn-primary px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer">Confirm Paid</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Confirm Worker Payout">
        <form onSubmit={markPaid} className="space-y-4">
          <p className="text-sm yr-text-secondary">Enter the verified bank UTR or RazorpayX payout ID for <strong>{formatCurrency(selected?.amount)}</strong>.</p>
          <input type="text" required value={providerRef} onChange={(e) => setProviderRef(e.target.value)} placeholder="e.g. pout_XXXXXXXX / UTR123456" className="yr-input" />
          <button type="submit" className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer">Save Confirmed Payout</button>
        </form>
      </Modal>
    </div>
  );
};

export const AdminCouponsPage = () => {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscount: 200,
    minOrderAmount: 0,
    appliesTo: 'ALL',
    usageLimit: 0,
    perUserLimit: 1,
    validUntil: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/coupons');
      setCoupons(data.coupons || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createCoupon = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/admin/coupons', {
        ...form,
        code: form.code.trim().toUpperCase(),
        discountValue: Number(form.discountValue),
        maxDiscount: Number(form.maxDiscount) || 0,
        minOrderAmount: Number(form.minOrderAmount) || 0,
        usageLimit: Number(form.usageLimit) || 0,
        perUserLimit: Math.max(1, Number(form.perUserLimit) || 1),
        validUntil: form.validUntil || null,
      });
      toast.success(data.message || 'Coupon created!');
      setForm({
        code: '',
        description: '',
        discountType: 'PERCENT',
        discountValue: 10,
        maxDiscount: 200,
        minOrderAmount: 0,
        appliesTo: 'ALL',
        usageLimit: 0,
        perUserLimit: 1,
        validUntil: '',
      });
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    try {
      await api.put(`/admin/coupons/${c._id}`, { isActive: !c.isActive });
      toast.success(c.isActive ? `Coupon ${c.code} paused.` : `Coupon ${c.code} activated.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/admin/coupons/${id}`);
      toast.success('Coupon deleted.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Tag className="w-6 h-6" /> Coupons & Promo Codes
        </h1>
        <p className="text-sm yr-text-secondary">
          Create percentage or flat discount coupons for Employer bookings and Go / Premium subscriptions.
        </p>
      </div>

      {/* Create Coupon Form */}
      <form onSubmit={createCoupon} className="yr-card p-5 space-y-4">
        <h2 className="font-bold text-base">Create New Coupon</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Coupon Code *</label>
            <input
              required
              minLength={3}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="e.g. ROJGAR20"
              className="yr-input uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Discount Type</label>
            <select
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              className="yr-input"
            >
              <option value="PERCENT">Percentage (%)</option>
              <option value="FLAT">Flat Amount (₹)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Discount Value ({form.discountType === 'PERCENT' ? '%' : '₹'}) *
            </label>
            <input
              type="number"
              required
              min={1}
              max={form.discountType === 'PERCENT' ? 90 : 50000}
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              className="yr-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Applies To</label>
            <select
              value={form.appliesTo}
              onChange={(e) => setForm({ ...form, appliesTo: e.target.value })}
              className="yr-input"
            >
              <option value="ALL">All Payments</option>
              <option value="BOOKING">Worker Bookings Only</option>
              <option value="SUBSCRIPTION">Subscriptions Only</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Max Discount (₹, 0 = none)</label>
            <input
              type="number"
              min={0}
              value={form.maxDiscount}
              onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
              className="yr-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Min Order (₹)</label>
            <input
              type="number"
              min={0}
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              className="yr-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Total Usage Limit (0 = ∞)</label>
            <input
              type="number"
              min={0}
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              className="yr-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Expiry Date (optional)</label>
            <input
              type="date"
              value={form.validUntil}
              onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              className="yr-input"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short description (e.g. 20% off first booking up to ₹200)"
            className="yr-input flex-1"
          />
          <button
            type="submit"
            disabled={saving}
            className="yr-btn-primary px-6 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" /> {saving ? 'Creating...' : 'Create Coupon'}
          </button>
        </div>
      </form>

      {/* Coupons List */}
      {coupons.length === 0 ? (
        <EmptyState title="No coupons created yet" description="Use the form above to create promo codes for employers and subscribers." />
      ) : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[780px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">Code</th>
                <th className="p-4">Discount</th>
                <th className="p-4">Applies To</th>
                <th className="p-4">Min Order</th>
                <th className="p-4">Used</th>
                <th className="p-4">Expires</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td className="p-4">
                    <span className="font-mono font-extrabold text-sm">{c.code}</span>
                    {c.description && <p className="text-xs yr-text-muted mt-0.5">{c.description}</p>}
                  </td>
                  <td className="p-4 font-bold">
                    {c.discountType === 'PERCENT' ? `${c.discountValue}%` : formatCurrency(c.discountValue)}
                    {c.maxDiscount > 0 && c.discountType === 'PERCENT' && (
                      <span className="block text-[11px] font-normal yr-text-muted">
                        Max {formatCurrency(c.maxDiscount)}
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-xs">{c.appliesTo}</td>
                  <td className="p-4 text-xs">{c.minOrderAmount ? formatCurrency(c.minOrderAmount) : 'None'}</td>
                  <td className="p-4 text-xs font-semibold">
                    {c.usedCount} / {c.usageLimit || '∞'}
                  </td>
                  <td className="p-4 text-xs">{c.validUntil ? formatDate(c.validUntil) : 'No expiry'}</td>
                  <td className="p-4">
                    <StatusBadge status={c.isActive ? 'ACTIVE' : 'BLOCKED'} />
                  </td>
                  <td className="p-4">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className="yr-btn-secondary px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        {c.isActive ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(c._id)}
                        className="yr-btn-secondary p-1.5 rounded-lg cursor-pointer"
                        aria-label="Delete coupon"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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

export const AdminCategoriesPage = () => {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', nameMr: '', nameHi: '', defaultMinWage: 500 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/categories');
      setCategories(data.categories || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', { ...form, defaultMinWage: Number(form.defaultMinWage) });
      toast.success('Category added.');
      setForm({ name: '', nameMr: '', nameHi: '', defaultMinWage: 500 });
      load();
    } catch (err) { toast.error(extractErrorMessage(err)); }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      toast.success('Category deleted.');
      load();
    } catch (err) { toast.error(extractErrorMessage(err)); }
  };

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Worker Categories</h1>
      <form onSubmit={add} className="yr-card p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
        <input required placeholder="English Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="yr-input" />
        <input placeholder="Marathi Name" value={form.nameMr} onChange={(e) => setForm({ ...form, nameMr: e.target.value })} className="yr-input" />
        <input placeholder="Hindi Name" value={form.nameHi} onChange={(e) => setForm({ ...form, nameHi: e.target.value })} className="yr-input" />
        <input type="number" placeholder="Min Wage" value={form.defaultMinWage} onChange={(e) => setForm({ ...form, defaultMinWage: e.target.value })} className="yr-input" />
        <button type="submit" className="yr-btn-primary rounded-xl py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((c) => (
          <div key={c._id} className="yr-card p-4 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-sm">{c.name}</p>
              <p className="text-xs yr-text-muted">{c.nameMr} • {c.nameHi}</p>
            </div>
            <button type="button" onClick={() => remove(c._id)} className="yr-btn-secondary p-2 rounded-lg cursor-pointer" aria-label="Delete category">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminReportsPage = () => {
  const toast = useToast();
  const [type, setType] = useState('payments');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('ALL');

  const exportCsv = async () => {
    try {
      const response = await api.get('/admin/reports/export', {
        params: { type, from, to, status },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `youva-rojgar-${type}-report.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold">Reports & Exports</h1>
      <div className="yr-card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Report Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="yr-input">
              <option value="payments">Payments & Revenue</option>
              <option value="jobs">Jobs</option>
              <option value="bookings">Bookings</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Status Filter</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="yr-input">
              <option value="ALL">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="OPEN">Open</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">From Date</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">To Date</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="yr-input" />
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="button" onClick={exportCsv} className="yr-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="yr-btn-secondary px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> Print / PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export const AdminSettingsPage = () => {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then(({ data }) => setSettings(data.settings)).finally(() => setLoading(false));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        platformName: settings.platformName,
        commissionPercent: Number(settings.commissionPercent),
        requireJobApproval: Boolean(settings.requireJobApproval),
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
      });
      toast.success('Platform settings saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally { setSaving(false); }
  };

  if (loading || !settings) return <PageLoader />;
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-extrabold">Admin Settings</h1>
      <form onSubmit={save} className="yr-card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Platform Name</label>
          <input value={settings.platformName} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Platform Commission (%)</label>
          <input type="number" min="0" max="30" step="0.5" value={settings.commissionPercent} onChange={(e) => setSettings({ ...settings, commissionPercent: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Support Email</label>
          <input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Support Phone</label>
          <input value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} className="yr-input" />
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={Boolean(settings.requireJobApproval)} onChange={(e) => setSettings({ ...settings, requireJobApproval: e.target.checked })} />
          Require admin approval before new jobs go live
        </label>
        <button type="submit" disabled={saving} className="yr-btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
};

export const AdminReviewsPage = () => {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/reviews');
      setReviews(data.reviews || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (id) => {
    try {
      await api.delete(`/admin/reviews/${id}`);
      toast.success('Review removed.');
      load();
    } catch (err) { toast.error(extractErrorMessage(err)); }
  };

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Reviews Moderation</h1>
      {reviews.length === 0 ? <EmptyState title="No reviews yet" /> : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r._id} className="yr-card p-4 flex items-start justify-between gap-4">
              <div>
                <p className="font-bold text-sm">{r.rating}/5 • {r.bookingId?.workTitle || 'Booking'}</p>
                <p className="text-sm yr-text-secondary mt-1">{r.comment}</p>
                <p className="text-xs yr-text-muted mt-1">{formatDate(r.createdAt)}</p>
              </div>
              <button type="button" onClick={() => remove(r._id)} className="yr-btn-secondary p-2 rounded-lg cursor-pointer" aria-label="Delete review">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AdminNotificationsBroadcastPage = () => {
  const toast = useToast();
  const [form, setForm] = useState({ targetRole: 'ALL', title: '', message: '' });
  const [sending, setSending] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/admin/notifications/broadcast', form);
      toast.success(data.message);
      setForm({ targetRole: 'ALL', title: '', message: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally { setSending(false); }
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-extrabold">Broadcast Notifications</h1>
      <form onSubmit={send} className="yr-card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Audience</label>
          <select value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} className="yr-input">
            <option value="ALL">All Active Users</option>
            <option value="WORKER">Workers Only</option>
            <option value="EMPLOYER">Employers Only</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Title</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Message</label>
          <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="yr-input" />
        </div>
        <button type="submit" disabled={sending} className="yr-btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
          {sending ? 'Sending...' : 'Send Broadcast'}
        </button>
      </form>
    </div>
  );
};
