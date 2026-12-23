import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase, Users, CalendarCheck, CheckCircle2, Wallet, Clock,
  FileText, Plus, Trash2, MessageSquare, CreditCard, Star, Printer, Crown, Banknote,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ApprovalActionButtons, EmptyState, Modal, PageLoader, StatCard, StatusBadge,
} from '../../components/common/UI';
import PaymentCheckoutModal from '../../components/common/PaymentCheckoutModal';
import CouponSelector from '../../components/common/CouponSelector';
import { BookingChatModal } from '../../components/dashboard/BookingChatModal';
import {
  INDIAN_DISTRICTS, WORKER_CATEGORIES, formatCurrency, formatDate, formatPaymentPurpose,
} from '../../utils/constants';

export const EmployerOverview = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/employers/me/dashboard').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  const s = data?.stats || {};
  const activePlan = user?.subscription?.status === 'ACTIVE' ? (user?.subscription?.plan || 'FREE') : 'FREE';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Employer Dashboard</h1>
          <p className="text-sm yr-text-secondary">Post jobs, manage applicants, approve attendance, and pay workers securely.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/employer/subscription" className="yr-btn-secondary px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5">
            <Crown className="w-4 h-4" /> {activePlan === 'FREE' ? 'Upgrade (₹99)' : `${activePlan} Plan`}
          </Link>
          <Link to="/employer/post-job" className="yr-btn-primary px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" /> Post New Job
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="Total Jobs Posted" value={s.totalJobs || 0} icon={Briefcase} />
        <StatCard title="Active Jobs" value={s.activeJobs || 0} icon={CheckCircle2} />
        <StatCard title="Total Applications" value={s.totalApplications || 0} icon={FileText} />
        <StatCard title="Hired Workers" value={s.hiredWorkers || 0} icon={Users} />
        <StatCard title="Active Bookings" value={s.activeBookings || 0} icon={CalendarCheck} />
        <StatCard title="Completed Bookings" value={s.completedBookings || 0} icon={CheckCircle2} />
        <StatCard title="Total Spending" value={formatCurrency(s.totalSpending)} icon={Wallet} />
        <StatCard title="Pending Payments" value={formatCurrency(s.pendingPayments)} icon={Clock} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="yr-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Recent Jobs</h2>
            <Link to="/employer/jobs" className="text-xs font-semibold underline">View all</Link>
          </div>
          {(data?.recentJobs || []).length === 0 ? (
            <p className="text-sm yr-text-secondary py-4">No jobs posted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentJobs.map((j) => (
                <div key={j._id} className="p-3 rounded-xl border yr-border flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{j.title}</p>
                    <p className="text-xs yr-text-muted">{formatCurrency(j.dailyWage)}/day • {j.applicationCount || 0} applicants</p>
                  </div>
                  <StatusBadge status={j.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="yr-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Recent Applicants</h2>
            <Link to="/employer/applications" className="text-xs font-semibold underline">Review all</Link>
          </div>
          {(data?.recentApplications || []).length === 0 ? (
            <p className="text-sm yr-text-secondary py-4">No applicants yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentApplications.map((a) => (
                <div key={a._id} className="p-3 rounded-xl border yr-border flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{a.workerId?.userId?.name || 'Worker'}</p>
                    <p className="text-xs yr-text-muted">{a.jobId?.title} • {a.workerId?.categoryName}</p>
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

export const EmployerProfileEdit = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    employerType: 'CONTRACTOR',
    gstNumber: '',
    address: '',
    district: 'Pune',
    city: '',
    description: '',
  });

  useEffect(() => {
    api
      .get('/employers/me/profile')
      .then(({ data }) => {
        const e = data.employer || {};
        setForm({
          companyName: e.companyName || '',
          employerType: e.employerType || 'CONTRACTOR',
          gstNumber: e.gstNumber || '',
          address: e.address || '',
          district: e.district || 'Pune',
          city: e.city || '',
          description: e.description || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      await api.put('/employers/me/profile', form);
      toast.success('Employer profile updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold">Employer Profile</h1>
      <form onSubmit={save} className="yr-card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Company / Farm / Name</label>
            <input type="text" required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Employer Type</label>
            <select value={form.employerType} onChange={(e) => setForm({ ...form, employerType: e.target.value })} className="yr-input">
              <option value="CONTRACTOR">Contractor</option>
              <option value="FARMER">Farmer</option>
              <option value="INDIVIDUAL">Individual</option>
              <option value="COMPANY">Company</option>
              <option value="BUILDER">Builder</option>
              <option value="SHOP_OWNER">Shop Owner</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">District</label>
            <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="yr-input">
              {INDIAN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">City / Town</label>
            <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="yr-input" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Address</label>
          <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">GST Number (optional)</label>
          <input type="text" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="yr-input" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">About</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="yr-input" />
        </div>
        <button type="submit" disabled={saving} className="yr-btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};

export const PostJobPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    categoryName: 'Construction Labour',
    jobType: 'DAILY_WAGE',
    description: '',
    requiredWorkers: 2,
    dailyWage: 650,
    location: '',
    district: 'Pune',
    village: '',
    jobDate: new Date().toISOString().split('T')[0],
    duration: 3,
    workingHours: '9:00 AM - 6:00 PM',
    requiredExperience: 0,
    requirements: '',
    contactName: '',
    contactMobile: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/jobs', {
        ...form,
        requiredWorkers: Number(form.requiredWorkers),
        dailyWage: Number(form.dailyWage),
        duration: Number(form.duration),
        requiredExperience: Number(form.requiredExperience),
      });
      toast.success(data.message || 'Job posted!');
      navigate('/employer/jobs');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Post a New Daily-Wage Job</h1>
        <p className="text-sm yr-text-secondary">Provide clear wages, dates, and location to attract reliable workers quickly.</p>
      </div>
      <form onSubmit={handleSubmit} className="yr-card p-6 sm:p-8 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Job Title</label>
          <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="yr-input" placeholder="e.g. Need 3 Masons for Residential Slab Work" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select value={form.categoryName} onChange={(e) => setForm({ ...form, categoryName: e.target.value })} className="yr-input">
              {WORKER_CATEGORIES.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Job Type</label>
            <select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })} className="yr-input">
              <option value="DAILY_WAGE">Daily Wage</option>
              <option value="SHORT_TERM">Short Term</option>
              <option value="CONTRACT">Contract</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Required Workers</label>
            <input type="number" min="1" max="500" required value={form.requiredWorkers} onChange={(e) => setForm({ ...form, requiredWorkers: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Daily Wage per Worker (₹)</label>
            <input type="number" min="100" required value={form.dailyWage} onChange={(e) => setForm({ ...form, dailyWage: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Start Date</label>
            <input type="date" required value={form.jobDate} onChange={(e) => setForm({ ...form, jobDate: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Duration (days)</label>
            <input type="number" min="1" required value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">District</label>
            <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="yr-input">
              {INDIAN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Work Location / Site</label>
            <input type="text" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="yr-input" placeholder="e.g. Baner Road, Pune" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Working Hours</label>
            <input type="text" value={form.workingHours} onChange={(e) => setForm({ ...form, workingHours: e.target.value })} className="yr-input" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Required Exp (years)</label>
            <input type="number" min="0" value={form.requiredExperience} onChange={(e) => setForm({ ...form, requiredExperience: e.target.value })} className="yr-input" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Job Description</label>
          <textarea rows={4} required minLength={10} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="yr-input" placeholder="Explain duties, meals/transport provided, tools required..." />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Requirements (comma separated)</label>
          <input type="text" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} className="yr-input" placeholder="Safety boots, Own trowel" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="submit" disabled={submitting} className="yr-btn-primary px-6 py-3 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {submitting ? 'Publishing...' : 'Publish Job Post'}
          </button>
        </div>
      </form>
    </div>
  );
};

export const MyJobsPage = () => {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/jobs/me/list');
      setJobs(data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    try {
      await api.delete(`/jobs/${id}`);
      toast.success('Job deleted.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">My Job Posts</h1>
        <Link to="/employer/post-job" className="yr-btn-primary px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Post Job
        </Link>
      </div>
      {jobs.length === 0 ? (
        <EmptyState
          title="No jobs posted yet"
          action={<Link to="/employer/post-job" className="yr-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold">Post First Job</Link>}
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j._id} className="yr-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-base">{j.title}</h3>
                  <StatusBadge status={j.status} />
                </div>
                <p className="text-xs yr-text-secondary">
                  {j.categoryName} • {j.location} • {formatCurrency(j.dailyWage)}/day • {j.duration}d • {j.requiredWorkers} workers
                </p>
                <p className="text-xs yr-text-muted">{j.applicationCount || 0} applications • Starts {formatDate(j.jobDate)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link to={`/employer/applications?jobId=${j._id}`} className="yr-btn-secondary px-3 py-2 rounded-xl text-xs font-semibold">
                  Applicants
                </Link>
                <button type="button" onClick={() => remove(j._id)} className="yr-btn-secondary p-2 rounded-xl cursor-pointer" aria-label="Delete job">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const EmployerApplicationsPage = () => {
  const toast = useToast();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/applications/employer');
      setApps(data.applications || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id, status, agreedDailyWage, actionKey) => {
    setBusy((b) => ({ ...b, [id]: actionKey }));
    try {
      await api.put(`/applications/${id}/status`, { status, agreedDailyWage });
      setApps((prev) =>
        prev.map((a) => (a._id === id ? { ...a, applicationStatus: status } : a))
      );
      toast.success(
        status === 'HIRED'
          ? 'Worker approved & hired! Go to Bookings to pay advance or full amount.'
          : `Application marked as ${status}.`
      );
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy((b) => ({ ...b, [id]: null }));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Job Applications</h1>
      {apps.length === 0 ? (
        <EmptyState title="No applications received" description="Once workers apply to your jobs, you can shortlist or hire them here." />
      ) : (
        <div className="space-y-3">
          {apps.map((a) => {
            const decisionState =
              a.applicationStatus === 'HIRED'
                ? 'APPROVED'
                : a.applicationStatus === 'REJECTED'
                ? 'REJECTED'
                : 'PENDING';
            return (
              <div key={a._id} className="yr-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-base">{a.workerId?.userId?.name || 'Worker'}</h3>
                    <StatusBadge status={a.applicationStatus} />
                  </div>
                  <p className="text-xs yr-text-secondary">
                    Applied for: <strong>{a.jobId?.title}</strong> • {a.workerId?.categoryName} • Exp: {a.workerId?.experience || 0} yrs • Proposed: {formatCurrency(a.proposedWage || a.jobId?.dailyWage)}/day
                  </p>
                  {a.coverNote && <p className="text-sm yr-text-secondary italic">&ldquo;{a.coverNote}&rdquo;</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {a.applicationStatus === 'APPLIED' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(a._id, 'SHORTLISTED', undefined, 'SHORTLIST')}
                      className="yr-btn-secondary px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Shortlist
                    </button>
                  )}
                  <ApprovalActionButtons
                    state={decisionState}
                    approveLabel="Approve & Hire"
                    approvedLabel="Approved"
                    rejectLabel="Reject"
                    rejectedLabel="Rejected"
                    loadingAction={busy[a._id]}
                    disabled={a.applicationStatus === 'WITHDRAWN'}
                    onApprove={() =>
                      updateStatus(a._id, 'HIRED', a.proposedWage || a.jobId?.dailyWage, 'APPROVE')
                    }
                    onReject={() => updateStatus(a._id, 'REJECTED', undefined, 'REJECT')}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const EmployerBookingsPage = () => {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [pendingCash, setPendingCash] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatBooking, setChatBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [payPickerBooking, setPayPickerBooking] = useState(null);
  const [payMode, setPayMode] = useState('ADVANCE'); // 'ADVANCE' | 'FULL' | 'BALANCE'
  const [advancePct, setAdvancePct] = useState(30);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [checkoutBooking, setCheckoutBooking] = useState(null);
  const [initiatingPay, setInitiatingPay] = useState(false);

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

  const confirmBooking = async (id) => {
    try {
      await api.put(`/bookings/${id}/confirm`);
      toast.success('Booking confirmed!');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const approveCompletion = async (id) => {
    try {
      await api.put(`/bookings/${id}/complete`);
      setBookings((prev) =>
        prev.map((b) =>
          b._id === id ? { ...b, status: 'COMPLETED', completionStatus: 'EMPLOYER_APPROVED' } : b
        )
      );
      toast.success('Work approved and booking completed. You can pay the worker online or via Cash on Pay.');
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openPayPicker = (booking, defaultMode) => {
    const paid = Math.max(0, Number(booking.amountPaid) || 0);
    setPayPickerBooking(booking);
    setAppliedCoupon(null);
    setAdvancePct(booking.advancePercent || 30);
    setPayMode(defaultMode || (paid > 0 ? 'BALANCE' : booking.status === 'COMPLETED' ? 'FULL' : 'ADVANCE'));
  };

  const getPayPickerAmount = () => {
    if (!payPickerBooking) return 0;
    const paid = Math.max(0, Number(payPickerBooking.amountPaid) || 0);
    const outstanding = Math.max(0, Number(payPickerBooking.totalAmount || 0) - paid);
    if (payMode === 'ADVANCE' && paid === 0) {
      return Math.max(1, Math.round((payPickerBooking.totalAmount * advancePct) / 100));
    }
    return outstanding;
  };

  const startOnlinePayment = async () => {
    if (!payPickerBooking) return;
    setInitiatingPay(true);
    try {
      const { data } = await api.post('/payments/order', {
        bookingId: payPickerBooking._id,
        paymentType: payMode,
        advancePercent: payMode === 'ADVANCE' ? advancePct : 0,
        couponCode: appliedCoupon?.code || '',
      });
      const current = payPickerBooking;
      setPayPickerBooking(null);
      setCheckoutBooking(current);
      setCheckoutOrder(data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setInitiatingPay(false);
    }
  };

  const startCashPayment = async () => {
    if (!payPickerBooking) return;
    setInitiatingPay(true);
    try {
      const { data } = await api.post('/payments/cash', {
        bookingId: payPickerBooking._id,
        paymentType: payMode,
        advancePercent: payMode === 'ADVANCE' ? advancePct : 0,
        couponCode: appliedCoupon?.code || '',
      });
      toast.success(data.message || 'Cash payment recorded! Waiting for worker confirmation.');
      setPayPickerBooking(null);
      setAppliedCoupon(null);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setInitiatingPay(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        bookingId: reviewBooking._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      toast.success('Review submitted!');
      setReviewBooking(null);
      setReviewForm({ rating: 5, comment: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  const pickerSubtotal = getPayPickerAmount();
  const pickerFinal = appliedCoupon ? Math.max(1, pickerSubtotal - (appliedCoupon.discountAmount || 0)) : pickerSubtotal;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Bookings & Hiring Requests</h1>
      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          action={<Link to="/workers" className="yr-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold">Find Workers</Link>}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const paid = Math.max(0, Number(b.amountPaid) || 0);
            const remaining = Math.max(0, Number(b.totalAmount || 0) - paid);
            const pctPaid = b.totalAmount > 0 ? Math.min(100, Math.round((paid / b.totalAmount) * 100)) : 0;
            const awaitingCash = pendingCash.find((cp) => String(cp.bookingId) === String(b._id));

            return (
              <div key={b._id} className="yr-card p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base">{b.workTitle}</h3>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} label={`Pay: ${b.paymentStatus}`} />
                      {b.paymentPlan === 'ADVANCE' && b.advancePercent > 0 && (
                        <StatusBadge status="GO" label={`${b.advancePercent}% Advance Plan`} />
                      )}
                    </div>
                    <p className="text-xs yr-text-secondary">
                      Worker: <strong>{b.workerId?.userId?.name}</strong> ({b.workerId?.categoryName}) • Mobile: {b.workerId?.userId?.mobile}
                    </p>
                    <p className="text-xs yr-text-muted">
                      {formatDate(b.startDate)} → {formatDate(b.endDate)} ({b.totalDays}d • {b.verifiedDaysWorked}d verified)
                    </p>
                  </div>
                  <div className="sm:text-right text-sm">
                    <p className="font-extrabold text-lg">{formatCurrency(b.totalAmount)}</p>
                    <p className="text-[11px] yr-text-muted">
                      Wage: {formatCurrency(b.agreedDailyWage)}/day • Fee ({b.commissionPercent}%): {formatCurrency(b.commissionAmount)}
                    </p>
                  </div>
                </div>

                {/* Advance / Payment Progress */}
                {(paid > 0 || b.paymentPlan === 'ADVANCE') && (
                  <div className="p-3 rounded-xl border yr-border space-y-1.5" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>Paid: {formatCurrency(paid)} ({pctPaid}%)</span>
                      <span>Remaining: {formatCurrency(remaining)}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden border yr-border" style={{ backgroundColor: 'var(--bg-primary)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pctPaid}%`, backgroundColor: 'var(--status-success)' }}
                      />
                    </div>
                  </div>
                )}

                {awaitingCash && (
                  <div
                    className="p-3 rounded-xl text-xs flex items-center justify-between gap-2 border"
                    style={{
                      color: 'var(--status-warning)',
                      backgroundColor: 'var(--status-warning-bg)',
                      borderColor: 'transparent',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Banknote className="w-4 h-4" />
                      Cash on Pay ({formatCurrency(awaitingCash.amount)}) recorded — waiting for worker confirmation.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t yr-border items-center">
                  {b.status === 'ACCEPTED' && (
                    <button type="button" onClick={() => confirmBooking(b._id)} className="yr-btn-primary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">
                      Confirm Booking
                    </button>
                  )}

                  {['ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED'].includes(b.status) && b.paymentStatus !== 'PAID' && remaining > 0 && !awaitingCash && (
                    <>
                      <button
                        type="button"
                        onClick={() => openPayPicker(b, paid > 0 ? 'BALANCE' : b.status === 'COMPLETED' ? 'FULL' : 'ADVANCE')}
                        className="yr-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        {paid > 0
                          ? `Pay Balance (${formatCurrency(remaining)})`
                          : b.status === 'COMPLETED'
                          ? `Pay Worker (${formatCurrency(remaining)})`
                          : `Pay Razorpay / Advance (${formatCurrency(remaining)})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => openPayPicker(b, paid > 0 ? 'BALANCE' : 'FULL')}
                        className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Banknote className="w-3.5 h-3.5" /> Cash on Pay
                      </button>
                    </>
                  )}

                  {['IN_PROGRESS', 'CONFIRMED'].includes(b.status) && (
                    <button type="button" onClick={() => approveCompletion(b._id)} className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">
                      Approve Completion
                    </button>
                  )}
                  {b.status === 'COMPLETED' && (
                    <span
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border"
                      style={{
                        color: 'var(--status-success)',
                        backgroundColor: 'var(--status-success-bg)',
                        borderColor: 'var(--status-success)',
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                    </span>
                  )}
                  {b.status === 'COMPLETED' && (
                    <button type="button" onClick={() => setReviewBooking(b)} className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Star className="w-3.5 h-3.5" /> Review Worker
                    </button>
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

      {/* Unified Payment Options Modal (Advance / Full / Balance + Coupon + Razorpay Popup / Cash on Pay) */}
      <Modal
        open={Boolean(payPickerBooking)}
        onClose={() => setPayPickerBooking(null)}
        title="Choose Payment Option & Coupon"
        maxWidth="max-w-md"
      >
        {payPickerBooking && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="yr-text-secondary truncate pr-2">{payPickerBooking.workTitle}</span>
              <span className="font-extrabold shrink-0">{formatCurrency(payPickerBooking.totalAmount)}</span>
            </div>

            {(payPickerBooking.amountPaid || 0) === 0 && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setPayMode('ADVANCE'); setAppliedCoupon(null); }}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    payMode === 'ADVANCE' ? 'yr-btn-primary' : 'yr-btn-secondary'
                  }`}
                >
                  Advance Payment
                </button>
                <button
                  type="button"
                  onClick={() => { setPayMode('FULL'); setAppliedCoupon(null); }}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    payMode === 'FULL' ? 'yr-btn-primary' : 'yr-btn-secondary'
                  }`}
                >
                  Full Payment
                </button>
              </div>
            )}

            {payMode === 'ADVANCE' && (payPickerBooking.amountPaid || 0) === 0 && (
              <div className="grid grid-cols-3 gap-2">
                {[25, 30, 50].map((pct) => {
                  const amt = Math.round((payPickerBooking.totalAmount * pct) / 100);
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => { setAdvancePct(pct); setAppliedCoupon(null); }}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer ${
                        advancePct === pct ? 'yr-btn-primary' : 'yr-btn-secondary'
                      }`}
                    >
                      <span className="block text-sm font-extrabold">{pct}%</span>
                      <span className="block text-[11px] opacity-80">{formatCurrency(amt)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <CouponSelector
              amount={pickerSubtotal}
              appliesTo="BOOKING"
              appliedCoupon={appliedCoupon}
              onApply={(c) => setAppliedCoupon(c)}
              onRemove={() => setAppliedCoupon(null)}
            />

            <div className="p-3 rounded-xl border yr-border text-sm space-y-1" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <div className="flex justify-between text-xs yr-text-secondary">
                <span>Subtotal</span>
                <span>{formatCurrency(pickerSubtotal)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-xs font-bold" style={{ color: 'var(--status-success)' }}>
                  <span>Coupon Discount ({appliedCoupon.code})</span>
                  <span>-{formatCurrency(appliedCoupon.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-base pt-1 border-t yr-border">
                <span>Final Payable</span>
                <span>{formatCurrency(pickerFinal)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={initiatingPay}
                onClick={startOnlinePayment}
                className="yr-btn-primary w-full py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" />
                {initiatingPay ? 'Opening Checkout...' : `Pay Online via Razorpay (${formatCurrency(pickerFinal)})`}
              </button>

              <button
                type="button"
                disabled={initiatingPay}
                onClick={startCashPayment}
                className="yr-btn-secondary w-full py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Banknote className="w-4 h-4" />
                Cash on Pay ({formatCurrency(pickerFinal)}) — Worker Confirms
              </button>
            </div>
          </div>
        )}
      </Modal>

      <PaymentCheckoutModal
        open={Boolean(checkoutOrder)}
        onClose={() => {
          setCheckoutOrder(null);
          setCheckoutBooking(null);
        }}
        title={
          checkoutOrder?.summary?.purpose === 'BOOKING_ADVANCE'
            ? `Pay ${checkoutOrder.summary.advancePercent}% Advance`
            : checkoutOrder?.summary?.purpose === 'BOOKING_BALANCE'
            ? 'Pay Remaining Balance'
            : 'Pay Booking Amount'
        }
        description={checkoutBooking ? `${checkoutBooking.workTitle} • ${checkoutBooking.workerId?.userId?.name || 'Worker'}` : ''}
        orderData={checkoutOrder}
        verifyEndpoint="/payments/verify"
        onSuccess={() => load()}
      />

      <BookingChatModal booking={chatBooking} open={Boolean(chatBooking)} onClose={() => setChatBooking(null)} />

      <Modal open={Boolean(reviewBooking)} onClose={() => setReviewBooking(null)} title={`Review ${reviewBooking?.workerId?.userId?.name || 'Worker'}`}>
        <form onSubmit={submitReview} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Rating</label>
            <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })} className="yr-input">
              <option value={5}>5 — Excellent</option>
              <option value={4}>4 — Good</option>
              <option value={3}>3 — Average</option>
              <option value={2}>2 — Below Average</option>
              <option value={1}>1 — Poor</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Feedback</label>
            <textarea rows={3} required value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} className="yr-input" placeholder="Share your experience..." />
          </div>
          <button type="submit" className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
            Submit Review
          </button>
        </form>
      </Modal>
    </div>
  );
};

export const EmployerAttendancePage = () => {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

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

  const approve = async (id, approval) => {
    setBusy((b) => ({ ...b, [id]: approval === 'APPROVED' ? 'APPROVE' : 'REJECT' }));
    try {
      await api.put(`/attendance/${id}/approve`, { approval });
      setRecords((prev) =>
        prev.map((r) => (r._id === id ? { ...r, employerApproval: approval } : r))
      );
      toast.success(`Attendance ${approval.toLowerCase()}.`);
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusy((b) => ({ ...b, [id]: null }));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Worker Attendance Verification</h1>
      {records.length === 0 ? (
        <EmptyState title="No attendance logs yet" description="Workers' daily check-ins will appear here for your approval." />
      ) : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Worker</th>
                <th className="p-4">Booking</th>
                <th className="p-4">Hours</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {records.map((r) => (
                <tr key={r._id}>
                  <td className="p-4 font-medium">{r.dateKey}</td>
                  <td className="p-4">{r.workerId?.userId?.name || 'Worker'}</td>
                  <td className="p-4">{r.bookingId?.workTitle || '—'}</td>
                  <td className="p-4">{r.hoursWorked || 'In progress'}</td>
                  <td className="p-4"><StatusBadge status={r.employerApproval} /></td>
                  <td className="p-4">
                    <ApprovalActionButtons
                      size="xs"
                      state={
                        r.employerApproval === 'APPROVED'
                          ? 'APPROVED'
                          : r.employerApproval === 'REJECTED'
                          ? 'REJECTED'
                          : 'PENDING'
                      }
                      loadingAction={busy[r._id]}
                      onApprove={() => approve(r._id, 'APPROVED')}
                      onReject={() => approve(r._id, 'REJECTED')}
                    />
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

export const EmployerPaymentsPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    api.get('/payments').then(({ data }) => setPayments(data.payments || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-extrabold">Payments & Receipts</h1>
        <Link to="/employer/subscription" className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
          <Crown className="w-3.5 h-3.5" /> Manage Subscription
        </Link>
      </div>
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" description="Complete a booking advance, full payment, or subscription to see receipts here." />
      ) : (
        <div className="yr-card overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
              <tr>
                <th className="p-4">Receipt</th>
                <th className="p-4">Purpose</th>
                <th className="p-4">Details</th>
                <th className="p-4">Method</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y yr-border">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="p-4 font-mono text-xs">{p.receiptNumber || '—'}</td>
                  <td className="p-4">
                    <StatusBadge status={p.purpose === 'SUBSCRIPTION' ? p.subscriptionPlan || 'GO' : p.purpose} label={formatPaymentPurpose(p.purpose, p.advancePercent)} />
                  </td>
                  <td className="p-4 text-xs">
                    {p.purpose === 'SUBSCRIPTION'
                      ? `${p.subscriptionId?.planName || p.subscriptionPlan} Plan`
                      : `${p.bookingId?.workTitle || '—'} • ${p.workerId?.userId?.name || 'Worker'}`}
                  </td>
                  <td className="p-4 text-xs">{p.paymentMethod || 'RAZORPAY'}</td>
                  <td className="p-4 font-bold">{formatCurrency(p.amount)}</td>
                  <td className="p-4"><StatusBadge status={p.paymentStatus} /></td>
                  <td className="p-4">
                    <button type="button" onClick={() => setReceipt(p)} className="yr-btn-secondary px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer">
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Payment Receipt">
        {receipt && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl border yr-border space-y-2" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <div className="flex justify-between"><span className="yr-text-secondary">Receipt #</span><span className="font-mono font-bold">{receipt.receiptNumber}</span></div>
              <div className="flex justify-between"><span className="yr-text-secondary">Type</span><span className="font-semibold">{formatPaymentPurpose(receipt.purpose, receipt.advancePercent)}</span></div>
              <div className="flex justify-between"><span className="yr-text-secondary">Method</span><span>{receipt.paymentMethod || 'RAZORPAY'}{receipt.isSimulated ? ' (Test Mode)' : ''}</span></div>
              <div className="flex justify-between"><span className="yr-text-secondary">Date</span><span>{formatDate(receipt.paidAt || receipt.createdAt)}</span></div>
              <div className="flex justify-between"><span className="yr-text-secondary">Status</span><StatusBadge status={receipt.paymentStatus} /></div>
              <div className="flex justify-between"><span className="yr-text-secondary">Payment ID</span><span className="font-mono text-xs">{receipt.razorpayPaymentId || 'Pending'}</span></div>
              {receipt.couponCode && (
                <div className="flex justify-between text-xs font-bold" style={{ color: 'var(--status-success)' }}>
                  <span>Coupon ({receipt.couponCode})</span>
                  <span>-{formatCurrency(receipt.discountAmount || 0)}</span>
                </div>
              )}
              <div className="border-t yr-border pt-2 flex justify-between"><span>Total Paid</span><span className="font-extrabold text-base">{formatCurrency(receipt.amount)}</span></div>
              {receipt.purpose !== 'SUBSCRIPTION' && (
                <>
                  <div className="flex justify-between text-xs yr-text-muted"><span>Platform Commission ({receipt.commissionPercent}%)</span><span>{formatCurrency(receipt.commission)}</span></div>
                  <div className="flex justify-between text-xs yr-text-muted"><span>Worker Payout Allocation</span><span>{formatCurrency(receipt.workerAmount)}</span></div>
                </>
              )}
            </div>
            <button type="button" onClick={() => window.print()} className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer no-print">
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
