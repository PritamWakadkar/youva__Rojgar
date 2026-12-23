import React, { useEffect, useState } from 'react';
import { Tag, Check, X, Loader2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/constants';

export const CouponSelector = ({
  amount = 0,
  appliesTo = 'BOOKING',
  appliedCoupon = null,
  onApply,
  onRemove,
}) => {
  const toast = useToast();
  const [code, setCode] = useState(appliedCoupon?.code || '');
  const [available, setAvailable] = useState([]);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/coupons/available', { params: { appliesTo } })
      .then(({ data }) => {
        if (active) setAvailable(data.coupons || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appliesTo]);

  const applyCode = async (targetCode) => {
    const clean = String(targetCode || code || '').trim().toUpperCase();
    if (!clean) {
      toast.info('Enter a coupon code first.');
      return;
    }
    setValidating(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: clean,
        amount: Number(amount) || 0,
        appliesTo,
      });
      setCode(data.code);
      onApply?.(data);
      toast.success(`Coupon ${data.code} applied! You save ${formatCurrency(data.discountAmount)}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Coupon could not be applied.'));
    } finally {
      setValidating(false);
    }
  };

  const handleRemove = () => {
    setCode('');
    onRemove?.();
  };

  return (
    <div className="p-3 rounded-xl border yr-border space-y-2.5" style={{ backgroundColor: 'var(--bg-secondary)' }}>
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider yr-text-muted">
        <Tag className="w-3.5 h-3.5" /> Apply Coupon Code
      </div>

      {appliedCoupon ? (
        <div
          className="flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs"
          style={{
            color: 'var(--status-success)',
            backgroundColor: 'var(--status-success-bg)',
            borderColor: 'var(--status-success)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Check className="w-3.5 h-3.5" />
            {appliedCoupon.code} applied — Saved {formatCurrency(appliedCoupon.discountAmount)}
          </span>
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex items-center gap-0.5 font-semibold underline cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Remove
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. ROJGAR20"
            className="yr-input text-xs uppercase font-mono py-2"
          />
          <button
            type="button"
            disabled={validating}
            onClick={() => applyCode(code)}
            className="yr-btn-primary px-4 py-2 rounded-xl text-xs font-semibold shrink-0 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
          >
            {validating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply'}
          </button>
        </div>
      )}

      {!appliedCoupon && available.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {available.slice(0, 5).map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => applyCode(c.code)}
              className="px-2.5 py-1 rounded-lg border yr-border text-[11px] font-semibold cursor-pointer hover:opacity-90"
              style={{ backgroundColor: 'var(--bg-primary)' }}
              title={c.description || ''}
            >
              <span className="font-mono font-bold">{c.code}</span>{' '}
              <span className="yr-text-muted">
                ({c.discountType === 'PERCENT' ? `${c.discountValue}% OFF` : `${formatCurrency(c.discountValue)} OFF`})
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CouponSelector;
