import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, MapPin, Calendar, Users, Clock, SlidersHorizontal, Briefcase } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { WORKER_CATEGORIES, formatCurrency, formatDate, getCategoryLabel } from '../../utils/constants';
import { EmptyState, ErrorState, Modal, Pagination, SkeletonCard, StatusBadge } from '../../components/common/UI';
import workersBg from '../../assets/workers-bg.jpg';

const JobsPage = () => {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { lang, t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'ALL',
    location: searchParams.get('location') || '',
    jobType: 'ALL',
    minWage: '',
    date: '',
    maxExperience: '',
    page: 1,
  });

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [selectedJob, setSelectedJob] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [proposedWage, setProposedWage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { ...filters, limit: 12 };
      if (params.category === 'ALL') delete params.category;
      if (params.jobType === 'ALL') delete params.jobType;
      Object.keys(params).forEach((k) => {
        if (params[k] === '' || params[k] === undefined) delete params[k];
      });
      const { data } = await api.get('/jobs', { params });
      setJobs(data.jobs || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load jobs. Make sure the backend server is running.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const openApplyModal = (job) => {
    if (!isAuthenticated) {
      toast.info('Please log in as a Worker to apply for jobs.');
      navigate('/login');
      return;
    }
    if (user?.role !== 'WORKER') {
      toast.error('Only Worker accounts can apply for jobs.');
      return;
    }
    setSelectedJob(job);
    setProposedWage(String(job.dailyWage || ''));
    setCoverNote('');
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    try {
      await api.post('/applications', {
        jobId: selectedJob._id,
        coverNote,
        proposedWage: proposedWage ? Number(proposedWage) : selectedJob.dailyWage,
      });
      toast.success('Application submitted successfully!');
      setSelectedJob(null);
      fetchJobs();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="relative overflow-hidden border-b yr-border bg-slate-950 text-white">
        <img src={workersBg} alt="Construction site crew" className="absolute inset-0 w-full h-full object-cover saturate-125 opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-indigo-950/65 to-orange-900/50" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-300">Daily Opportunities</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">{t('nav.findJobs')}</h1>
            <p className="text-neutral-300 text-sm mt-1.5">
              {pagination.total} open daily-wage jobs available across India
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="bg-white text-black px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 lg:hidden cursor-pointer w-fit"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* Filters */}
      <div className={`yr-card p-4 mb-6 ${showFilters ? 'block' : 'hidden lg:block'}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 yr-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search title, skill..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              className="yr-input pl-9"
            />
          </div>
          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
            className="yr-input"
          >
            <option value="ALL">All Categories</option>
            {WORKER_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.name}>{getCategoryLabel(c.name, lang)}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Location / district"
            value={filters.location}
            onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value, page: 1 }))}
            className="yr-input"
          />
          <input
            type="number"
            placeholder="Min wage (₹/day)"
            value={filters.minWage}
            onChange={(e) => setFilters((f) => ({ ...f, minWage: e.target.value, page: 1 }))}
            className="yr-input"
          />
          <select
            value={filters.jobType}
            onChange={(e) => setFilters((f) => ({ ...f, jobType: e.target.value, page: 1 }))}
            className="yr-input"
          >
            <option value="ALL">All Job Types</option>
            <option value="DAILY_WAGE">Daily Wage</option>
            <option value="SHORT_TERM">Short Term</option>
            <option value="CONTRACT">Contract</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value, page: 1 }))}
            className="yr-input"
            aria-label="Start date"
          />
          <input
            type="number"
            min="0"
            placeholder="Max required exp (yrs)"
            value={filters.maxExperience}
            onChange={(e) => setFilters((f) => ({ ...f, maxExperience: e.target.value, page: 1 }))}
            className="yr-input"
          />
          <button
            type="button"
            onClick={() =>
              setFilters({
                search: '', category: 'ALL', location: '', jobType: 'ALL',
                minWage: '', date: '', maxExperience: '', page: 1,
              })
            }
            className="yr-btn-secondary rounded-xl py-2 text-sm font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchJobs} />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching jobs found"
          description="Try broadening your search, removing a location filter, or checking another category."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {jobs.map((job) => (
              <article key={job._id} className="yr-card yr-card-hover p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={job.jobType} />
                    <span className="text-base font-extrabold">
                      {formatCurrency(job.dailyWage)}<span className="text-xs font-normal yr-text-muted">/day</span>
                    </span>
                  </div>
                  <div>
                    <h2 className="text-base font-bold leading-snug">{job.title}</h2>
                    <p className="text-xs yr-text-secondary mt-0.5">
                      {job.employerId?.companyName || 'Employer'} • {getCategoryLabel(job.categoryName, lang)}
                    </p>
                  </div>
                  <p className="text-sm yr-text-secondary line-clamp-3">{job.description}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs yr-text-muted pt-1">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 shrink-0" /> {formatDate(job.jobDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 shrink-0" /> {job.requiredWorkers} needed
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 shrink-0" /> {job.duration} day(s)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openApplyModal(job)}
                  className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  {t('sections.applyNow')}
                </button>
              </article>
            ))}
          </div>
          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </>
      )}

      <Modal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={`Apply: ${selectedJob?.title || ''}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div className="p-3 rounded-xl border yr-border text-sm" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <p className="font-semibold">{selectedJob?.employerId?.companyName || 'Employer'}</p>
            <p className="yr-text-secondary text-xs mt-0.5">
              {selectedJob?.location} • {formatCurrency(selectedJob?.dailyWage)}/day • {selectedJob?.duration} day(s)
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Proposed Daily Wage (₹)</label>
            <input
              type="number"
              min="100"
              value={proposedWage}
              onChange={(e) => setProposedWage(e.target.value)}
              className="yr-input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Message to Employer (optional)</label>
            <textarea
              rows={3}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Mention your experience, tools available, and readiness..."
              className="yr-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSelectedJob(null)} className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="yr-btn-primary px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer">
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>
      </div>
    </div>
  );
};

export default JobsPage;
