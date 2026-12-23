import React, { useEffect, useState } from 'react';
import {
  Users, HardHat, Building2, BadgeCheck, Briefcase, CalendarCheck,
  IndianRupee, Clock, TrendingUp, Activity, Crown,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from 'recharts';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { PageLoader, StatCard } from '../components/UI';
import { formatCurrency, formatDate } from '../utils/constants';

export const AdminOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Admin Dashboard</h1>
        <p className="text-sm yr-text-secondary">Live platform metrics computed directly from MongoDB.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard title="Total Users" value={s.totalUsers || 0} icon={Users} />
        <StatCard title="Total Workers" value={s.totalWorkers || 0} subtitle={`${s.activeWorkers || 0} active`} icon={HardHat} />
        <StatCard title="Total Employers" value={s.totalEmployers || 0} icon={Building2} />
        <StatCard title="Verified Workers" value={s.verifiedWorkers || 0} icon={BadgeCheck} />
        <StatCard title="Total Jobs" value={s.totalJobs || 0} subtitle={`${s.activeJobs || 0} active • ${s.completedJobs || 0} done`} icon={Briefcase} />
        <StatCard title="Total Bookings" value={s.totalBookings || 0} icon={CalendarCheck} />
        <StatCard title="Platform Revenue" value={formatCurrency(s.totalRevenue)} subtitle={`Commission: ${formatCurrency(s.totalCommission)}`} icon={IndianRupee} />
        <StatCard title="Today's Revenue" value={formatCurrency(s.todayRevenue)} icon={TrendingUp} />
        <StatCard title="Pending Payments" value={formatCurrency(s.pendingPayments)} icon={Clock} />
        <StatCard title="Pending Payouts" value={formatCurrency(s.pendingPayouts)} icon={Activity} />
        <StatCard title="Active Subscriptions" value={s.activeSubscriptions || 0} subtitle="Go ₹99 / Premium ₹199" icon={Crown} />
        <StatCard title="Subscription Revenue" value={formatCurrency(s.subscriptionRevenue)} icon={IndianRupee} />
      </div>

      <div className="yr-card p-5 space-y-3">
        <h2 className="font-bold text-base">Recent Admin Audit Activity</h2>
        {(data?.recentLogs || []).length === 0 ? (
          <p className="text-sm yr-text-secondary py-4">No administrative actions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
                <tr>
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Target</th>
                  <th className="py-2.5 pr-4">Admin</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y yr-border">
                {data.recentLogs.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{log.action}</td>
                    <td className="py-2.5 pr-4 text-xs yr-text-secondary">{log.targetType}</td>
                    <td className="py-2.5 pr-4 text-xs">{log.adminId?.name || 'Admin'}</td>
                    <td className="py-2.5 text-xs yr-text-muted">{formatDate(log.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminAnalyticsPage = () => {
  const { isDark } = useTheme();
  const [analytics, setAnalytics] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/analytics', { params: { days } })
      .then(({ data }) => setAnalytics(data.analytics))
      .finally(() => setLoading(false));
  }, [days]);

  if (loading) return <PageLoader />;

  const primary = isDark ? '#FFFFFF' : '#111111';
  const secondary = isDark ? '#737373' : '#737373';
  const grid = isDark ? '#303030' : '#E5E5E5';
  const pieColors = isDark
    ? ['#FFFFFF', '#BDBDBD', '#8A8A8A', '#5C5C5C', '#3A3A3A']
    : ['#111111', '#404040', '#737373', '#A3A3A3', '#D4D4D4'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Platform Analytics</h1>
          <p className="text-sm yr-text-secondary">Dynamic revenue, registrations, categories, and district trends.</p>
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="yr-input w-auto">
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 365 days</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="yr-card p-5 space-y-4">
          <h2 className="font-bold text-base">Daily Revenue & Commission</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.dailyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                <XAxis dataKey="_id" tick={{ fontSize: 11, fill: secondary }} />
                <YAxis tick={{ fontSize: 11, fill: secondary }} />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke={primary} strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="commission" stroke={secondary} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="yr-card p-5 space-y-4">
          <h2 className="font-bold text-base">Popular Job Categories</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.popularCategories || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                <XAxis dataKey="_id" tick={{ fontSize: 10, fill: secondary }} />
                <YAxis tick={{ fontSize: 11, fill: secondary }} />
                <Tooltip />
                <Bar dataKey="jobs" fill={primary} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="yr-card p-5 space-y-4">
          <h2 className="font-bold text-base">Top Districts by Workers</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.locationStats || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                <XAxis type="number" tick={{ fontSize: 11, fill: secondary }} />
                <YAxis dataKey="_id" type="category" width={95} tick={{ fontSize: 11, fill: secondary }} />
                <Tooltip />
                <Bar dataKey="workers" fill={primary} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="yr-card p-5 space-y-4">
          <h2 className="font-bold text-base">Bookings by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics?.bookingStats || []} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={85} label>
                  {(analytics?.bookingStats || []).map((entry, idx) => (
                    <Cell key={entry._id} fill={pieColors[idx % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
