import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Star, Briefcase, Phone, ArrowLeft, Calendar } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/constants';
import { ErrorState, Modal, PageLoader, StatusBadge } from '../../components/common/UI';

const WorkerProfilePage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [worker, setWorker] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [canViewContact, setCanViewContact] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [hireOpen, setHireOpen] = useState(searchParams.get('hire') === '1');
  const [bookingForm, setBookingForm] = useState({
    workTitle: '',
    workLocation: '',
    agreedDailyWage: '',
    startDate: new Date().toISOString().split('T')[0],
    totalDays: 1,
    notes: '',
    paymentPlan: 'ADVANCE',
    advancePercent: 30,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/workers/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setWorker(data.worker);
        setReviews(data.reviews || []);
        setCanViewContact(Boolean(data.canViewContact));
        setBookingForm((f) => ({
          ...f,
          workTitle: `${data.worker.categoryName} Work`,
          agreedDailyWage: String(data.worker.dailyWage || 500),
        }));
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleOpenHire = () => {
    if (!isAuthenticated) {
      toast.info('Please log in as an Employer to hire workers.');
      navigate('/login');
      return;
    }
    if (user?.role !== 'EMPLOYER') {
      toast.error('Only Employer accounts can send hiring requests.');
      return;
    }
    setHireOpen(true);
  };

  const handleHireSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        workerId: worker._id,
        ...bookingForm,
        agreedDailyWage: Number(bookingForm.agreedDailyWage),
        totalDays: Number(bookingForm.totalDays),
        advancePercent: bookingForm.paymentPlan === 'ADVANCE' ? Number(bookingForm.advancePercent) : 0,
      });
      toast.success('Hiring request sent! You will be notified when the worker accepts.');
      setHireOpen(false);
      navigate('/employer/bookings');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader label="Loading worker profile..." />;
  if (error || !worker) return <div className="max-w-3xl mx-auto p-6"><ErrorState message={error || 'Worker not found.'} /></div>;

  const estTotal = (Number(bookingForm.agreedDailyWage) || 0) * (Number(bookingForm.totalDays) || 1);
  const estAdvance =
    bookingForm.paymentPlan === 'ADVANCE'
      ? Math.round((estTotal * Number(bookingForm.advancePercent || 30)) / 100)
      : 0;
  const estRemaining = Math.max(0, estTotal - estAdvance);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link to="/workers" className="inline-flex items-center gap-1.5 text-sm font-medium yr-text-secondary hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Worker Directory
      </Link>

      {/* Header Card */}
      <div className="yr-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <div
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center font-extrabold text-2xl overflow-hidden border yr-border shrink-0"
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            {worker.userId?.profileImage ? (
              <img src={worker.userId.profileImage} alt={worker.userId.name} className="w-full h-full object-cover" />
            ) : (
              (worker.userId?.name || 'W')[0].toUpperCase()
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold">{worker.userId?.name}</h1>
              {worker.verificationStatus === 'VERIFIED' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border yr-border">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified
                </span>
              )}
            </div>
            <p className="text-base yr-text-secondary font-medium">{worker.categoryName}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs yr-text-muted pt-1">
              <StatusBadge status={worker.availability} />
              <span className="inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-current" /> {worker.rating || 'New'} ({worker.reviewCount || 0} reviews)</span>
              <span className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {worker.completedJobs || 0} jobs completed</span>
              <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {[worker.village, worker.district].filter(Boolean).join(', ') || 'India'}</span>
            </div>
          </div>
        </div>

        <div className="w-full md:w-auto flex flex-col items-stretch md:items-end gap-3 shrink-0">
          <div className="md:text-right">
            <p className="text-xs yr-text-muted uppercase tracking-wider font-semibold">Expected Daily Wage</p>
            <p className="text-3xl font-extrabold">{formatCurrency(worker.dailyWage)}<span className="text-sm font-normal yr-text-muted">/day</span></p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleOpenHire} className="yr-btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer flex-1 md:flex-none">
              Send Hiring Request
            </button>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="yr-card p-6 space-y-3">
            <h2 className="text-lg font-bold">About & Experience</h2>
            <p className="text-sm yr-text-secondary leading-relaxed">
              {worker.description || 'Skilled worker available for daily-wage and short-term assignments.'}
            </p>
            {worker.skills?.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider yr-text-muted mb-2">Skills</p>
                <div className="flex flex-wrap gap-2">
                  {worker.skills.map((skill) => (
                    <span key={skill} className="px-3 py-1 rounded-full text-xs font-medium border yr-border" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {worker.portfolio?.length > 0 && (
            <section className="yr-card p-6 space-y-4">
              <h2 className="text-lg font-bold">Work Portfolio</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {worker.portfolio.map((item) => (
                  <div key={item._id} className="rounded-xl overflow-hidden border yr-border">
                    <img src={item.imageUrl} alt={item.title} className="w-full h-44 object-cover" />
                    <div className="p-3">
                      <p className="text-sm font-semibold">{item.title}</p>
                      {item.description && <p className="text-xs yr-text-secondary mt-0.5">{item.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="yr-card p-6 space-y-4">
            <h2 className="text-lg font-bold">Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-sm yr-text-secondary">No employer reviews yet.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev._id} className="border-b yr-border last:border-0 pb-4 last:pb-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">{rev.employerId?.companyName || 'Employer'}</p>
                      <span className="text-xs font-bold inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-current" /> {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-sm yr-text-secondary mt-1">{rev.comment}</p>
                    <p className="text-[11px] yr-text-muted mt-1">{formatDate(rev.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <div className="yr-card p-5 space-y-3 text-sm">
            <h3 className="font-bold text-base">Worker Details</h3>
            <div className="flex justify-between"><span className="yr-text-secondary">Experience</span><span className="font-semibold">{worker.experience || 0} years</span></div>
            <div className="flex justify-between"><span className="yr-text-secondary">District</span><span className="font-semibold">{worker.district || '—'}</span></div>
            <div className="flex justify-between"><span className="yr-text-secondary">Village</span><span className="font-semibold">{worker.village || '—'}</span></div>
            <div className="flex justify-between"><span className="yr-text-secondary">Verification</span><StatusBadge status={worker.verificationStatus} /></div>
            <div className="pt-3 border-t yr-border flex items-center gap-2">
              <Phone className="w-4 h-4 yr-text-muted shrink-0" />
              <span className="text-xs yr-text-secondary">
                {canViewContact ? worker.userId?.mobile : `${worker.userId?.mobile || 'Hidden'} (Unlocks after booking acceptance)`}
              </span>
            </div>
          </div>
        </aside>
      </div>

      <Modal open={hireOpen} onClose={() => setHireOpen(false)} title={`Hire ${worker.userId?.name || 'Worker'}`}>
        <form onSubmit={handleHireSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Work Title</label>
            <input
              type="text"
              value={bookingForm.workTitle}
              onChange={(e) => setBookingForm((f) => ({ ...f, workTitle: e.target.value }))}
              className="yr-input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Work Location</label>
            <input
              type="text"
              value={bookingForm.workLocation}
              onChange={(e) => setBookingForm((f) => ({ ...f, workLocation: e.target.value }))}
              placeholder="Site address, landmark, village"
              className="yr-input"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Agreed Daily Wage (₹)</label>
              <input
                type="number"
                min="100"
                value={bookingForm.agreedDailyWage}
                onChange={(e) => setBookingForm((f) => ({ ...f, agreedDailyWage: e.target.value }))}
                className="yr-input"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Estimated Days</label>
              <input
                type="number"
                min="1"
                max="365"
                value={bookingForm.totalDays}
                onChange={(e) => setBookingForm((f) => ({ ...f, totalDays: e.target.value }))}
                className="yr-input"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Start Date</label>
            <div className="relative">
              <Calendar className="w-4 h-4 yr-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={bookingForm.startDate}
                onChange={(e) => setBookingForm((f) => ({ ...f, startDate: e.target.value }))}
                className="yr-input pl-9"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Work Details / Notes</label>
            <textarea
              rows={3}
              value={bookingForm.notes}
              onChange={(e) => setBookingForm((f) => ({ ...f, notes: e.target.value }))}
              className="yr-input"
              placeholder="Describe exact scope, reporting time, tools provided..."
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">Payment Plan</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBookingForm((f) => ({ ...f, paymentPlan: 'ADVANCE', advancePercent: f.advancePercent || 30 }))}
                className={`p-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  bookingForm.paymentPlan === 'ADVANCE' ? 'yr-btn-primary' : 'yr-btn-secondary'
                }`}
              >
                Advance Payment
              </button>
              <button
                type="button"
                onClick={() => setBookingForm((f) => ({ ...f, paymentPlan: 'FULL', advancePercent: 0 }))}
                className={`p-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  bookingForm.paymentPlan === 'FULL' ? 'yr-btn-primary' : 'yr-btn-secondary'
                }`}
              >
                Full Payment
              </button>
            </div>
            {bookingForm.paymentPlan === 'ADVANCE' && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {[25, 30, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setBookingForm((f) => ({ ...f, advancePercent: pct }))}
                    className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                      Number(bookingForm.advancePercent) === pct ? 'yr-btn-primary' : 'yr-btn-secondary'
                    }`}
                  >
                    {pct}% Advance
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl border yr-border space-y-1.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <div className="flex items-center justify-between">
              <span>Estimated Wage Total</span>
              <span className="font-extrabold text-base">{formatCurrency(estTotal)}</span>
            </div>
            {bookingForm.paymentPlan === 'ADVANCE' && (
              <>
                <div className="flex items-center justify-between text-xs yr-text-secondary">
                  <span>Advance Due After Acceptance ({bookingForm.advancePercent}%)</span>
                  <span className="font-bold">{formatCurrency(estAdvance)}</span>
                </div>
                <div className="flex items-center justify-between text-xs yr-text-muted">
                  <span>Remaining Balance</span>
                  <span>{formatCurrency(estRemaining)}</span>
                </div>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHireOpen(false)} className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="yr-btn-primary px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
              {submitting ? 'Sending...' : 'Send Hiring Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default WorkerProfilePage;
