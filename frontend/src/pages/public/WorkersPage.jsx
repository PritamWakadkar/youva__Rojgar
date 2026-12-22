import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Star, BadgeCheck, SlidersHorizontal, Users } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { WORKER_CATEGORIES, INDIAN_DISTRICTS, formatCurrency, getCategoryLabel } from '../../utils/constants';
import { EmptyState, ErrorState, Pagination, SkeletonCard, StatusBadge } from '../../components/common/UI';
import heroBg from '../../assets/hero-bg.jpg';

const WorkersPage = () => {
  const [searchParams] = useSearchParams();
  const { lang, t } = useLanguage();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'ALL',
    district: searchParams.get('district') || '',
    village: '',
    maxWage: '',
    minExperience: '',
    availability: 'ALL',
    minRating: '',
    page: 1,
  });

  const [workers, setWorkers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { ...filters, limit: 12 };
      if (params.category === 'ALL') delete params.category;
      if (params.availability === 'ALL') delete params.availability;
      Object.keys(params).forEach((k) => {
        if (params[k] === '' || params[k] === undefined) delete params[k];
      });
      const { data } = await api.get('/workers', { params });
      setWorkers(data.workers || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load workers directory.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  return (
    <div>
      <section className="relative overflow-hidden border-b yr-border bg-slate-950 text-white">
        <img src={heroBg} alt="Skilled workers on site" className="absolute inset-0 w-full h-full object-cover saturate-125 opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-emerald-950/60 to-sky-900/55" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-300">Verified Workforce</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">{t('nav.findWorkers')}</h1>
            <p className="text-neutral-300 text-sm mt-1.5">
              {pagination.total} skilled & daily-wage workers registered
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 yr-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Skill or trade..."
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
          <select
            value={filters.district}
            onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value, page: 1 }))}
            className="yr-input"
          >
            <option value="">All Districts</option>
            {INDIAN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input
            type="text"
            placeholder="Village / Town"
            value={filters.village}
            onChange={(e) => setFilters((f) => ({ ...f, village: e.target.value, page: 1 }))}
            className="yr-input"
          />
          <input
            type="number"
            placeholder="Max daily wage (₹)"
            value={filters.maxWage}
            onChange={(e) => setFilters((f) => ({ ...f, maxWage: e.target.value, page: 1 }))}
            className="yr-input"
          />
          <input
            type="number"
            min="0"
            placeholder="Min experience (yrs)"
            value={filters.minExperience}
            onChange={(e) => setFilters((f) => ({ ...f, minExperience: e.target.value, page: 1 }))}
            className="yr-input"
          />
          <select
            value={filters.availability}
            onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value, page: 1 }))}
            className="yr-input"
          >
            <option value="ALL">Any Availability</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
          </select>
          <select
            value={filters.minRating}
            onChange={(e) => setFilters((f) => ({ ...f, minRating: e.target.value, page: 1 }))}
            className="yr-input"
          >
            <option value="">Any Rating</option>
            <option value="4">4+ Stars</option>
            <option value="3">3+ Stars</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchWorkers} />
      ) : workers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No workers match these filters"
          description="Try resetting filters or selecting another district or category."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workers.map((w) => (
              <article key={w._id} className="yr-card yr-card-hover p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg overflow-hidden border yr-border shrink-0"
                      style={{ backgroundColor: 'var(--bg-secondary)' }}
                    >
                      {w.userId?.profileImage ? (
                        <img src={w.userId.profileImage} alt={w.userId.name} className="w-full h-full object-cover" />
                      ) : (
                        (w.userId?.name || 'W')[0].toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-bold text-base truncate">{w.userId?.name}</h2>
                        {w.verificationStatus === 'VERIFIED' && <BadgeCheck className="w-4 h-4 shrink-0" />}
                      </div>
                      <p className="text-xs yr-text-secondary truncate">{getCategoryLabel(w.categoryName, lang)}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <StatusBadge status={w.availability} />
                        <span className="text-xs inline-flex items-center gap-0.5 yr-text-secondary">
                          <Star className="w-3.5 h-3.5 fill-current" /> {w.rating || 'New'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {w.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {w.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2.5 py-0.5 rounded-full border yr-border"
                          style={{ backgroundColor: 'var(--bg-secondary)' }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm border-t yr-border pt-3">
                    <span className="inline-flex items-center gap-1 yr-text-secondary text-xs truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {[w.village, w.district].filter(Boolean).join(', ') || 'India'}
                    </span>
                    <span className="font-extrabold shrink-0">
                      {formatCurrency(w.dailyWage)}<span className="text-xs font-normal yr-text-muted">/day</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`/workers/${w._id}`}
                    className="yr-btn-secondary py-2 rounded-xl text-sm font-semibold text-center"
                  >
                    {t('sections.viewProfile')}
                  </Link>
                  <Link
                    to={`/workers/${w._id}?hire=1`}
                    className="yr-btn-primary py-2 rounded-xl text-sm font-semibold text-center"
                  >
                    {t('sections.hireNow')}
                  </Link>
                </div>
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
      </div>
    </div>
  );
};

export default WorkersPage;
