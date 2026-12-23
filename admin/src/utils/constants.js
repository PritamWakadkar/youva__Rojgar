export const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getStatusStyle = (status) => {
  const s = String(status || '').toUpperCase();
  if (['VERIFIED', 'OPEN', 'COMPLETED', 'PAID', 'SUCCESS', 'CAPTURED', 'APPROVED', 'CONFIRMED', 'HIRED', 'AVAILABLE', 'ACTIVE', 'PREMIUM'].includes(s)) {
    return { color: 'var(--status-success)', backgroundColor: 'var(--status-success-bg)', borderColor: 'transparent' };
  }
  if (['PENDING', 'PENDING_APPROVAL', 'SHORTLISTED', 'PROCESSING', 'IN_PROGRESS', 'ACCEPTED', 'CREATED', 'PARTIAL', 'GO'].includes(s)) {
    return { color: 'var(--status-warning)', backgroundColor: 'var(--status-warning-bg)', borderColor: 'transparent' };
  }
  if (['REJECTED', 'FAILED', 'CANCELLED', 'BLOCKED', 'REFUNDED', 'EXPIRED'].includes(s)) {
    return { color: 'var(--status-danger)', backgroundColor: 'var(--status-danger-bg)', borderColor: 'transparent' };
  }
  return { color: 'var(--status-info)', backgroundColor: 'var(--status-info-bg)', borderColor: 'transparent' };
};

export const formatPaymentPurpose = (purpose, advancePercent) => {
  switch (purpose) {
    case 'BOOKING_ADVANCE':
      return advancePercent ? `Advance (${advancePercent}%)` : 'Advance';
    case 'BOOKING_BALANCE':
      return 'Balance';
    case 'SUBSCRIPTION':
      return 'Subscription';
    case 'BOOKING_FULL':
    default:
      return 'Full';
  }
};
