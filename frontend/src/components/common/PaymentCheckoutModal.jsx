import React, { useState } from 'react';
import {
  ShieldCheck, Smartphone, CreditCard, Building2, Wallet, Loader2, CheckCircle2, Info, Lock,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/constants';
import { Modal } from './UI';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PAYMENT_METHODS = [
  { id: 'RAZORPAY', label: 'Razorpay', desc: 'Instant popup checkout', icon: ShieldCheck },
  { id: 'UPI', label: 'UPI', desc: 'GPay, PhonePe, Paytm', icon: Smartphone },
  { id: 'CARD', label: 'Card', desc: 'Credit / Debit / RuPay', icon: CreditCard },
  { id: 'NETBANKING', label: 'NetBanking', desc: 'All major Indian banks', icon: Building2 },
  { id: 'WALLET', label: 'Wallet', desc: 'Paytm, Amazon Pay', icon: Wallet },
];

export const PaymentCheckoutModal = ({
  open,
  onClose,
  title = 'Complete Payment',
  description = '',
  orderData,
  verifyEndpoint = '/payments/verify',
  onSuccess,
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const [method, setMethod] = useState('RAZORPAY');
  const [upiId, setUpiId] = useState('');
  const [cardLast, setCardLast] = useState('');
  const [processing, setProcessing] = useState(false);

  if (!open || !orderData) return null;

  const amountInr = (orderData.order?.amount || 0) / 100 || orderData.payment?.amount || 0;
  const isSimulated = Boolean(orderData.isSimulated);
  const summary = orderData.summary || null;

  const handlePay = async () => {
    setProcessing(true);
    try {
      if (!isSimulated) {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          toast.error('Failed to load Razorpay Checkout SDK.');
          setProcessing(false);
          return;
        }
        const options = {
          key: orderData.keyId,
          amount: orderData.order.amount,
          currency: orderData.order.currency || 'INR',
          name: 'Youva Rojgar',
          description: description || title,
          order_id: orderData.order.id,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
            contact: user?.mobile || '',
          },
          handler: async (response) => {
            try {
              const { data } = await api.post(verifyEndpoint, {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                paymentMethod: method,
              });
              toast.success(data.message || 'Payment verified successfully!');
              onSuccess?.(data);
              onClose?.();
            } catch (err) {
              toast.error(extractErrorMessage(err));
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => setProcessing(false),
          },
          theme: { color: '#0F172A' },
        };
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (resp) => {
          toast.error(resp.error?.description || 'Payment failed.');
          setProcessing(false);
        });
        rzp.open();
        return;
      }

      // Razorpay-style dev popup verified server-side with HMAC-SHA256
      const simRes = await api.post('/payments/simulate', {
        orderId: orderData.order.id,
        paymentMethod: method,
      });

      const verifyRes = await api.post(verifyEndpoint, {
        razorpay_order_id: simRes.data.razorpay_order_id,
        razorpay_payment_id: simRes.data.razorpay_payment_id,
        razorpay_signature: simRes.data.razorpay_signature,
        paymentMethod: method,
      });

      toast.success(verifyRes.data.message || 'Payment completed successfully!');
      onSuccess?.(verifyRes.data);
      onClose?.();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Payment could not be completed.'));
    } finally {
      if (isSimulated) setProcessing(false);
    }
  };

  return (
    <Modal open={open} onClose={processing ? () => {} : onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        {/* Razorpay Brand Header */}
        <div
          className="rounded-xl p-4 text-white flex items-center justify-between gap-3"
          style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 100%)' }}
        >
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest opacity-80 font-semibold">
              Secured by Razorpay Checkout
            </p>
            <p className="text-sm font-bold truncate mt-0.5">{description || 'Youva Rojgar Payment'}</p>
            <p className="text-[11px] opacity-80 mt-0.5 font-mono truncate">{orderData.order?.id}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] uppercase opacity-75">Payable</p>
            <p className="text-2xl font-extrabold">{formatCurrency(amountInr)}</p>
          </div>
        </div>

        {/* Summary breakdown */}
        {summary && (summary.originalAmount > 0 || summary.totalAmount > 0) && (
          <div
            className="p-3.5 rounded-xl border yr-border text-xs space-y-1.5 yr-text-secondary"
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            {summary.totalAmount > 0 && summary.purpose !== 'SUBSCRIPTION' && (
              <div className="flex justify-between">
                <span>Total Booking Value</span>
                <span className="font-semibold">{formatCurrency(summary.totalAmount)}</span>
              </div>
            )}
            {summary.originalAmount > 0 && summary.discountAmount > 0 && (
              <>
                <div className="flex justify-between">
                  <span>Order Subtotal</span>
                  <span>{formatCurrency(summary.originalAmount)}</span>
                </div>
                <div className="flex justify-between font-bold" style={{ color: 'var(--status-success)' }}>
                  <span>Coupon ({summary.couponCode})</span>
                  <span>-{formatCurrency(summary.discountAmount)}</span>
                </div>
              </>
            )}
            {summary.alreadyPaid > 0 && (
              <div className="flex justify-between">
                <span>Already Paid</span>
                <span>{formatCurrency(summary.alreadyPaid)}</span>
              </div>
            )}
            {summary.remainingAfter > 0 && (
              <div className="flex justify-between">
                <span>Remaining After This Payment</span>
                <span className="font-semibold">{formatCurrency(summary.remainingAfter)}</span>
              </div>
            )}
            {summary.purpose !== 'SUBSCRIPTION' && summary.commissionPercent !== undefined && (
              <div className="flex justify-between">
                <span>Platform Fee ({summary.commissionPercent}%)</span>
                <span>{formatCurrency(summary.commission)}</span>
              </div>
            )}
          </div>
        )}

        {isSimulated && (
          <div
            className="flex items-start gap-2.5 p-3 rounded-xl text-xs border"
            style={{
              backgroundColor: 'var(--status-info-bg)',
              color: 'var(--status-info)',
              borderColor: 'transparent',
            }}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Razorpay Test Popup Mode:</strong> Add live/test <code>RAZORPAY_KEY_ID</code> &amp;{' '}
              <code>RAZORPAY_KEY_SECRET</code> in <code>.env</code> to switch to real Razorpay servers.
              This popup verifies via HMAC-SHA256 on your backend.
            </span>
          </div>
        )}

        {/* Payment Method Selector */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider yr-text-muted">
            Select Payment Option
          </p>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((pm) => {
              const Icon = pm.icon;
              const active = method === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setMethod(pm.id)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    pm.id === 'RAZORPAY' ? 'col-span-2 flex items-center justify-between' : ''
                  }`}
                  style={{
                    borderColor: active ? 'var(--text-primary)' : 'var(--border-color)',
                    backgroundColor: active ? 'var(--bg-secondary)' : 'var(--bg-card)',
                  }}
                >
                  <div className={pm.id === 'RAZORPAY' ? 'flex items-center gap-2.5' : ''}>
                    <div className="flex items-center justify-between mb-1">
                      <Icon className="w-4 h-4" />
                      {active && pm.id !== 'RAZORPAY' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold leading-tight">{pm.label}</p>
                      <p className="text-[11px] yr-text-muted">{pm.desc}</p>
                    </div>
                  </div>
                  {active && pm.id === 'RAZORPAY' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {method === 'UPI' && (
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="Enter UPI ID (e.g. name@okaxis)"
            className="yr-input text-sm"
          />
        )}

        {method === 'CARD' && (
          <input
            type="text"
            maxLength={19}
            value={cardLast}
            onChange={(e) => setCardLast(e.target.value)}
            placeholder="Card Number (test mode — optional)"
            className="yr-input text-sm font-mono"
          />
        )}

        <div className="flex items-center gap-2 text-[11px] yr-text-muted">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>256-bit encrypted • HMAC-SHA256 verified • Instant receipt</span>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            className="yr-btn-secondary px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={handlePay}
            className="yr-btn-primary flex-1 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
              </>
            ) : (
              <>Pay {formatCurrency(amountInr)} Now</>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default PaymentCheckoutModal;
