import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, ArrowRight, BadgeCheck, Star, ShieldCheck,
  Clock, Wallet, Users, Briefcase, CheckCircle2, ChevronDown,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { SkeletonCard, StatusBadge } from '../../components/common/UI';
import { WORKER_CATEGORIES, formatCurrency, formatDate, getCategoryLabel } from '../../utils/constants';
import api from '../../services/api';
import RotatingBackground from '../../components/common/RotatingBackground';
import ctaBg from '../../assets/cta-bg.jpg';

const Home = () => {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [homeData, setHomeData] = useState({
    categories: WORKER_CATEGORIES.map((c) => ({ ...c, availableWorkers: 0 })),
    featuredWorkers: [],
    latestJobs: [],
    stats: { workersCount: 0, employersCount: 0, openJobsCount: 0, completedBookingsCount: 0 },
  });
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get('/public/homepage')
      .then(({ data }) => {
        if (active && data.success) {
          setHomeData({
            categories: data.categories?.length ? data.categories : homeData.categories,
            featuredWorkers: data.featuredWorkers || [],
            latestJobs: data.latestJobs || [],
            stats: data.stats || homeData.stats,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (location.trim()) params.set('location', location.trim());
    if (category && category !== 'ALL') params.set('category', category);
    navigate(`/jobs?${params.toString()}`);
  };

  const steps = [
    { num: '01', title: 'Create Free Account', desc: 'Register in under a minute using your mobile number and email as a Worker or Employer.' },
    { num: '02', title: 'Post or Discover Work', desc: 'Employers post daily-wage jobs or browse verified workers by skill, wage, and village.' },
    { num: '03', title: 'Track Daily Attendance', desc: 'Both worker and employer confirm check-in, check-out, and completed days transparently.' },
    { num: '04', title: 'Verified Digital Payments', desc: 'Pay securely through Razorpay with clear receipts and tracked worker payouts.' },
  ];

  const benefits = [
    { icon: ShieldCheck, title: 'Verified Profiles', desc: 'Admin-reviewed worker and employer profiles with clear verification badges.' },
    { icon: Wallet, title: 'Transparent Daily Wages', desc: 'Agreed daily rate × verified days worked. Zero hidden deductions.' },
    { icon: Clock, title: 'Real-Time Updates', desc: 'Instant Socket.IO alerts for job matches, applications, bookings, and attendance.' },
    { icon: Users, title: 'Urban & Rural Reach', desc: 'Designed in Marathi, Hindi, and English for effortless use on any smartphone.' },
  ];

  const testimonials = [
    {
      name: 'Santosh Jadhav',
      role: 'Mason (Mistri) • Pune',
      quote: 'Before Youva Rojgar I waited at the naka every morning. Now contractors call me directly with confirmed daily rates.',
    },
    {
      name: 'Rajesh Patil',
      role: 'Agricultural Employer • Nashik',
      quote: 'Hiring seasonal farm labour during harvest is now organized. Attendance and wage records save hours of bookkeeping.',
    },
    {
      name: 'Meena Shinde',
      role: 'Housekeeping Specialist • Nagpur',
      quote: 'The Marathi interface is very easy to use. I can see every approved day and my payment status on my phone.',
    },
  ];

  const faqs = [
    {
      q: 'Is registration free for workers?',
      a: 'Yes. Workers can create their profile, list their skills, set their expected daily wage, and apply for jobs completely free.',
    },
    {
      q: 'How are daily wages calculated?',
      a: 'Wages are calculated strictly from mutually confirmed attendance: Agreed Daily Wage × Verified Working Days (half-day = 0.5 day).',
    },
    {
      q: 'How are payments secured?',
      a: 'Employer payments are processed through Razorpay (UPI, cards, net banking) with backend HMAC signature and webhook verification.',
    },
    {
      q: 'Which languages does Youva Rojgar support?',
      a: 'The entire platform supports Marathi (मराठी), Hindi (हिंदी), and English, switchable anytime from the top bar.',
    },
  ];

  return (
    <div>
      {/* HERO SECTION WITH ROTATING COLORFUL BACKGROUND IMAGES */}
      <RotatingBackground className="border-b yr-border" intervalMs={4500}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 lg:pt-28 pb-10 sm:pb-12">
          <div className="max-w-4xl mx-auto text-center space-y-6 yr-fade-up">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-white/15 text-white border border-white/30 backdrop-blur-md shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
              {t('hero.badge')}
            </span>

            <div className="space-y-2.5">
              <p className="text-lg sm:text-2xl font-bold text-amber-200 tracking-wide drop-shadow">
                {t('taglineMarathi')}
              </p>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] yr-gradient-text drop-shadow-md">
                {t('hero.title')}
              </h1>
            </div>

            <p className="text-base sm:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed drop-shadow-sm">
              {t('hero.subtitle')}
            </p>

            {/* Elevated Glass Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="p-2.5 sm:p-3 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-2.5 text-left shadow-2xl mt-8 border border-white/30 backdrop-blur-xl"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.96)', color: '#111111' }}
            >
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full h-11 rounded-xl pl-10 pr-3 text-sm bg-neutral-100 text-neutral-900 placeholder:text-neutral-500 border border-neutral-200 focus:outline-none focus:border-black"
                />
              </div>
              <div className="md:col-span-3 relative">
                <MapPin className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={t('hero.locationPlaceholder')}
                  className="w-full h-11 rounded-xl pl-10 pr-3 text-sm bg-neutral-100 text-neutral-900 placeholder:text-neutral-500 border border-neutral-200 focus:outline-none focus:border-black"
                />
              </div>
              <div className="md:col-span-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-11 rounded-xl px-3 text-sm bg-neutral-100 text-neutral-900 border border-neutral-200 focus:outline-none focus:border-black cursor-pointer"
                >
                  <option value="ALL">{t('hero.allCategories')}</option>
                  {WORKER_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.name}>
                      {getCategoryLabel(c.name, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="md:col-span-2 h-11 bg-black hover:bg-neutral-800 text-white rounded-xl px-4 text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{t('hero.searchBtn')}</span>
              </button>
            </form>

            {/* Primary Black & White CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/register?role=WORKER"
                className="w-full sm:w-auto bg-white text-black hover:bg-neutral-200 px-7 py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition shadow-lg"
              >
                {t('hero.registerWorker')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register?role=EMPLOYER"
                className="w-full sm:w-auto bg-black/70 text-white hover:bg-black border border-white/45 px-7 py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 backdrop-blur-md transition"
              >
                {t('hero.hireWorker')}
              </Link>
            </div>
          </div>

          {/* Live Platform Stats Glass Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-12 max-w-5xl mx-auto">
            {[
              { label: 'Registered Workers', value: homeData.stats.workersCount },
              { label: 'Verified Employers', value: homeData.stats.employersCount },
              { label: 'Open Daily Jobs', value: homeData.stats.openJobsCount },
              { label: 'Completed Bookings', value: homeData.stats.completedBookingsCount },
            ].map((s) => (
              <div key={s.label} className="yr-glass-dark rounded-2xl p-5 text-center text-white">
                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {loading ? '—' : s.value.toLocaleString('en-IN')}
                </p>
                <p className="text-xs sm:text-sm text-white/80 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </RotatingBackground>

      {/* POPULAR CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('sections.popularCategories')}</h2>
            <p className="yr-text-secondary text-sm sm:text-base mt-1">{t('sections.popularCategoriesSub')}</p>
          </div>
          <Link to="/workers" className="text-sm font-semibold inline-flex items-center gap-1 hover:underline shrink-0">
            {t('sections.viewAll')} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {homeData.categories.map((cat, idx) => {
            const tileGradients = [
              'from-amber-500 to-orange-600',
              'from-emerald-500 to-teal-600',
              'from-sky-500 to-blue-600',
              'from-violet-500 to-indigo-600',
              'from-rose-500 to-pink-600',
            ];
            const grad = tileGradients[idx % tileGradients.length];
            return (
              <Link
                key={cat.slug || cat.name}
                to={`/workers?category=${encodeURIComponent(cat.name)}`}
                className="yr-card yr-card-hover p-4 flex flex-col justify-between gap-4 group"
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-br ${grad} text-white shadow-sm group-hover:scale-105 transition`}
                >
                  <CategoryIcon name={cat.icon} className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                    {lang === 'mr' && cat.nameMr
                      ? cat.nameMr
                      : lang === 'hi' && cat.nameHi
                      ? cat.nameHi
                      : getCategoryLabel(cat.name, lang)}
                  </h3>
                  <p className="text-xs yr-text-muted mt-1">
                    {cat.availableWorkers || 0} {t('sections.availableWorkers')}
                  </p>
                </div>
                <span className="text-xs font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition">
                  {t('sections.explore')} <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED WORKERS */}
      <section className="border-y yr-border yr-surface-secondary py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('sections.featuredWorkers')}</h2>
              <p className="yr-text-secondary text-sm sm:text-base mt-1">{t('sections.featuredWorkersSub')}</p>
            </div>
            <Link to="/workers" className="text-sm font-semibold inline-flex items-center gap-1 hover:underline shrink-0">
              {t('sections.viewAll')} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : homeData.featuredWorkers.length === 0 ? (
            <div className="yr-card p-8 text-center yr-text-secondary text-sm">
              Workers registered on Youva Rojgar will appear here.{' '}
              <Link to="/register?role=WORKER" className="font-semibold underline" style={{ color: 'var(--text-primary)' }}>
                Be the first worker to join!
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {homeData.featuredWorkers.map((w) => (
                <div key={w._id} className="yr-card yr-card-hover p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-base shrink-0 overflow-hidden border yr-border"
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
                        <h3 className="font-bold text-base truncate">{w.userId?.name}</h3>
                        {w.verificationStatus === 'VERIFIED' && (
                          <BadgeCheck className="w-4 h-4 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs yr-text-secondary truncate">{w.categoryName}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs yr-text-muted">
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="w-3.5 h-3.5 fill-current" /> {w.rating || 'New'}
                        </span>
                        <span>•</span>
                        <span>{w.experience || 0} yrs exp</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm border-t yr-border pt-3">
                    <span className="inline-flex items-center gap-1 yr-text-secondary truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {w.district || w.workLocation || 'India'}
                    </span>
                    <span className="font-bold shrink-0">
                      {formatCurrency(w.dailyWage)}<span className="text-xs font-normal yr-text-muted"> {t('sections.perDay')}</span>
                    </span>
                  </div>
                  <Link
                    to={`/workers/${w._id}`}
                    className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold text-center"
                  >
                    {t('sections.viewProfile')}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* LATEST JOBS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('sections.latestJobs')}</h2>
            <p className="yr-text-secondary text-sm sm:text-base mt-1">{t('sections.latestJobsSub')}</p>
          </div>
          <Link to="/jobs" className="text-sm font-semibold inline-flex items-center gap-1 hover:underline shrink-0">
            {t('sections.viewAll')} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : homeData.latestJobs.length === 0 ? (
          <div className="yr-card p-8 text-center yr-text-secondary text-sm">
            No open jobs posted yet.{' '}
            <Link to="/register?role=EMPLOYER" className="font-semibold underline" style={{ color: 'var(--text-primary)' }}>
              Post the first daily-wage job!
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {homeData.latestJobs.map((job) => (
              <div key={job._id} className="yr-card yr-card-hover p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge status={job.jobType} />
                    <span className="font-extrabold text-base">
                      {formatCurrency(job.dailyWage)}<span className="text-xs font-normal yr-text-muted">/day</span>
                    </span>
                  </div>
                  <h3 className="font-bold text-base leading-snug">{job.title}</h3>
                  <p className="text-xs yr-text-secondary">
                    {job.employerId?.companyName || 'Employer'} • {job.categoryName}
                  </p>
                  <p className="text-sm yr-text-secondary line-clamp-2">{job.description}</p>
                </div>
                <div className="border-t yr-border pt-3 flex items-center justify-between text-xs yr-text-muted">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </span>
                  <span>{formatDate(job.jobDate)}</span>
                </div>
                <Link
                  to={`/jobs?highlight=${job._id}`}
                  className="yr-btn-primary w-full py-2.5 rounded-xl text-sm font-semibold text-center"
                >
                  {t('sections.applyNow')}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-y yr-border yr-surface-secondary py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('sections.howItWorks')}</h2>
            <p className="yr-text-secondary text-sm sm:text-base mt-2">
              Simple four-step workflow built for fast hiring, fair attendance, and reliable payouts.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s) => (
              <div key={s.num} className="yr-card p-6 space-y-3">
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg border yr-border inline-block" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  {s.num}
                </span>
                <h3 className="text-base font-bold">{s.title}</h3>
                <p className="text-sm yr-text-secondary leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE YOUVA ROJGAR — BENTO GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{t('sections.whyChoose')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="yr-card yr-card-hover p-6 flex items-start gap-4">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border yr-border"
                  style={{ backgroundColor: 'var(--bg-secondary)' }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">{b.title}</h3>
                  <p className="text-sm yr-text-secondary mt-1 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="border-y yr-border yr-surface-secondary py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center mb-10">
            {t('sections.testimonials')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {testimonials.map((item) => (
              <div key={item.name} className="yr-card p-6 flex flex-col justify-between gap-4">
                <p className="text-sm yr-text-secondary leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                <div className="border-t yr-border pt-3">
                  <p className="text-sm font-bold">{item.name}</p>
                  <p className="text-xs yr-text-muted">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FULL-BLEED COLORFUL CTA BANNER (RURAL & URBAN INDIA) */}
      <section className="relative overflow-hidden border-y yr-border bg-slate-950 text-white">
        <img
          src={ctaBg}
          alt="Farmland at sunrise symbolizing rural and agricultural employment"
          className="absolute inset-0 w-full h-full object-cover object-center saturate-125 contrast-105"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(95deg, rgba(15,23,42,0.88) 0%, rgba(124,45,18,0.62) 55%, rgba(6,78,59,0.58) 100%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-neutral-300">
              Built for Rural & Urban India
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
              Ready to find reliable daily work or hire verified talent today?
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Join Youva Rojgar in Marathi, Hindi, or English — zero middlemen, mutually verified attendance, and transparent digital wage records.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/register?role=WORKER"
              className="bg-white text-black hover:bg-neutral-200 px-7 py-3.5 rounded-xl text-sm font-bold text-center transition shadow-lg"
            >
              Join as Worker
            </Link>
            <Link
              to="/register?role=EMPLOYER"
              className="bg-black/75 text-white hover:bg-black border border-white/40 px-7 py-3.5 rounded-xl text-sm font-bold text-center backdrop-blur-md transition"
            >
              Hire Workers
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center mb-8">
          {t('sections.faq')}
        </h2>
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div key={faq.q} className="yr-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm sm:text-base cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm yr-text-secondary leading-relaxed border-t yr-border pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
