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
  if (['VERIFIED', 'OPEN', 'COMPLETED', 'PAID', 'SUCCESS', 'CAPTURED', 'APPROVED', 'CONFIRMED', 'HIRED', 'AVAILABLE', 'ACTIVE'].includes(s)) {
    return { color: 'var(--status-success)', backgroundColor: 'var(--status-success-bg)', borderColor: 'transparent' };
  }
  if (['PENDING', 'PENDING_APPROVAL', 'SHORTLISTED', 'PROCESSING', 'IN_PROGRESS', 'ACCEPTED', 'CREATED'].includes(s)) {
    return { color: 'var(--status-warning)', backgroundColor: 'var(--status-warning-bg)', borderColor: 'transparent' };
  }
  if (['REJECTED', 'FAILED', 'CANCELLED', 'BLOCKED', 'REFUNDED'].includes(s)) {
    return { color: 'var(--status-danger)', backgroundColor: 'var(--status-danger-bg)', borderColor: 'transparent' };
  }
  return { color: 'var(--status-info)', backgroundColor: 'var(--status-info-bg)', borderColor: 'transparent' };
};
