import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Crown, Sparkles, ShieldCheck, Zap, XCircle } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/constants';
import { PageLoader, StatusBadge } from '../../components/common/UI';
import PaymentCheckoutModal from '../../components/common/PaymentCheckoutModal';
import CouponSelector from '../../components/common/CouponSelector';

const PricingPage = ({ embedded = false }) => {
  const { isAuthenticated, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [current, setCurrent] = useState({ plan: 'FREE', status: 'ACTIVE', expiresAt: null });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const [checkoutOrder, setCheckoutOrder] = useState(null);
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const plansRes = await api.get('/subscriptions/plans');
      setPlans(plansRes.data.plans || []);
      if (isAuthenticated) {
        const meRes = await api.get('/subscriptions/me');
        setCurrent(meRes.data.current || { plan: 'FREE', status: 'ACTIVE' });
        setHistory(meRes.data.history || []);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSelectPlan = async (plan) => {
    if (plan.price === 0) return;
    if (!isAuthenticated) {
      toast.info('Please log in to subscribe to a plan.');
      navigate('/login');
      return;
    }
    setBusyPlan(plan.id);
    try {
      const { data } = await api.post('/subscriptions/order', {
        planId: plan.id,
        couponCode: appliedCoupon?.code || '',
      });
      setCheckoutPlan(plan);
      setCheckoutOrder(data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyPlan(null);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const { data } = await api.put('/subscriptions/cancel');
      toast.success(data.message || 'Subscription cancelled.');
      await refreshUser?.();
      load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader label="Loading subscription plans..." />;

  const activePlanId =
    current?.status === 'ACTIVE' ? String(current?.plan || 'FREE').toUpperCase() : 'FREE';

  const getIcon = (id) => {
    if (id === 'PREMIUM') return Crown;
    if (id === 'GO') return Zap;
    return ShieldCheck;
  };

  return (
    <div className={embedded ? 'space-y-8' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10'}>
      {/* Header */}
      <div className={embedded ? 'space-y-1' : 'text-center space-y-3 max-w-2xl mx-auto'}>
        {!embedded && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border yr-border" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <Sparkles className="w-3.5 h-3.5" /> Simple Monthly Plans
          </span>
        )}
        <h1 className={embedded ? 'text-2xl font-extrabold tracking-tight' : 'text-3xl sm:text-5xl font-extrabold tracking-tight'}>
          {embedded ? 'My Subscription & Plans' : 'Plans Starting at Just ₹99/month'}
        </h1>
        <p className="text-sm sm:text-base yr-text-secondary">
          Lower your platform fee, unlock priority visibility, and hire or get hired faster with Go (₹99) and Premium (₹199).
        </p>
      </div>

      {/* Active Plan Banner */}
      {isAuthenticated && (
        <div className="yr-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs font-bold uppercase tracking-wider yr-text-muted">Current Active Plan</p>
              <StatusBadge status={activePlanId} />
              <StatusBadge status={current?.status || 'ACTIVE'} />
            </div>
            <p className="text-lg font-extrabold">
              {activePlanId === 'PREMIUM'
                ? 'Premium Plan — ₹199/month (0% platform fee)'
                : activePlanId === 'GO'
                ? 'Go Plan — ₹99/month (3% platform fee)'
                : 'Free Plan — ₹0/month (5% platform fee)'}
            </p>
            {current?.expiresAt && activePlanId !== 'FREE' && (
              <p className="text-xs yr-text-muted">Valid until {formatDate(current.expiresAt)}</p>
            )}
          </div>
          {activePlanId !== 'FREE' && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="yr-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
            >
              <XCircle className="w-4 h-4" />
              {cancelling ? 'Cancelling...' : 'Cancel Plan'}
            </button>
          )}
        </div>
      )}

      {/* Coupon Box for Subscriptions */}
      {isAuthenticated && (
        <div className="max-w-md mx-auto">
          <CouponSelector
            amount={99}
            appliesTo="SUBSCRIPTION"
            appliedCoupon={appliedCoupon}
            onApply={(c) => setAppliedCoupon(c)}
            onRemove={() => setAppliedCoupon(null)}
          />
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const Icon = getIcon(plan.id);
          const isCurrent = activePlanId === plan.id;
          const isPopular = Boolean(plan.popular);

          return (
            <div
              key={plan.id}
              className={`yr-card p-6 flex flex-col justify-between gap-6 relative ${
                isPopular || plan.id === 'PREMIUM' ? 'ring-1' : ''
              }`}
              style={
                isPopular
                  ? { borderColor: 'var(--text-primary)', boxShadow: 'var(--shadow-lg)' }
                  : undefined
              }
            >
              {isPopular && (
                <span
                  className="absolute -top-3 left-6 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
                  style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)' }}
                >
                  Most Popular
                </span>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center border yr-border" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {isCurrent && <StatusBadge status="ACTIVE" label="Current Plan" />}
                </div>

                <div>
                  <h2 className="text-xl font-extrabold">{plan.name}</h2>
                  <p className="text-xs yr-text-secondary mt-0.5">{plan.tagline}</p>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">{formatCurrency(plan.price)}</span>
                  <span className="text-sm yr-text-muted">/ month</span>
                </div>

                <ul className="space-y-2.5 text-sm pt-2 border-t yr-border">
                  {(plan.features || []).map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--status-success)' }} />
                      <span className="yr-text-secondary">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.price === 0 ? (
                <button
                  type="button"
                  disabled
                  className="yr-btn-secondary w-full py-2.5 rounded-xl text-sm font-semibold opacity-70"
                >
                  {isCurrent ? 'Current Free Plan' : 'Included Free'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isCurrent || busyPlan === plan.id}
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 disabled:cursor-default ${
                    isPopular || plan.id === 'PREMIUM' ? 'yr-btn-primary' : 'yr-btn-secondary'
                  }`}
                >
                  {isCurrent
                    ? `Active (${plan.name})`
                    : busyPlan === plan.id
                    ? 'Preparing Checkout...'
                    : `Choose ${plan.name} — ${formatCurrency(plan.price)}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Billing History */}
      {isAuthenticated && history.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Subscription History</h2>
          <div className="yr-card overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="border-b yr-border text-left text-xs uppercase yr-text-muted">
                <tr>
                  <th className="p-4">Plan</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">Validity</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y yr-border">
                {history.map((h) => (
                  <tr key={h._id}>
                    <td className="p-4 font-bold">{h.planName}</td>
                    <td className="p-4 font-semibold">{formatCurrency(h.price)}</td>
                    <td className="p-4 text-xs">{h.paymentMethod || h.paymentId?.paymentMethod || '—'}</td>
                    <td className="p-4 text-xs yr-text-secondary">
                      {h.startDate ? `${formatDate(h.startDate)} → ${formatDate(h.endDate)}` : '—'}
                    </td>
                    <td className="p-4"><StatusBadge status={h.status} /></td>
                    <td className="p-4 font-mono text-xs">{h.paymentId?.receiptNumber || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PaymentCheckoutModal
        open={Boolean(checkoutOrder)}
        onClose={() => {
          setCheckoutOrder(null);
          setCheckoutPlan(null);
        }}
        title={`Subscribe to ${checkoutPlan?.name || ''} Plan`}
        description={`${checkoutPlan?.name || ''} monthly membership (${formatCurrency(checkoutPlan?.price || 0)}/month)`}
        orderData={checkoutOrder}
        verifyEndpoint="/subscriptions/verify"
        onSuccess={async () => {
          await refreshUser?.();
          load();
        }}
      />
    </div>
  );
};

export default PricingPage;
