import React from 'react';
import { X, Loader2, Inbox, AlertTriangle, Check, XCircle } from 'lucide-react';
import { getStatusStyle } from '../../utils/constants';

/**
 * ApprovalActionButtons
 * Renders Approve & Reject buttons in fixed slots.
 * Once approved, the Approve slot shows "Approved" (disabled green state).
 * Once rejected, the Reject slot shows "Rejected" (disabled red state).
 */
export const ApprovalActionButtons = ({
  state = 'PENDING', // 'PENDING' | 'APPROVED' | 'REJECTED'
  onApprove,
  onReject,
  approveLabel = 'Approve',
  approvedLabel = 'Approved',
  rejectLabel = 'Reject',
  rejectedLabel = 'Rejected',
  loadingAction = null, // 'APPROVE' | 'REJECT' | null
  disabled = false,
  size = 'sm',
}) => {
  const isApproved = state === 'APPROVED';
  const isRejected = state === 'REJECTED';
  const isBusy = Boolean(loadingAction);
  const pad = size === 'xs' ? 'px-2.5 py-1 text-xs rounded-lg' : 'px-3.5 py-2 text-xs rounded-xl';

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={onApprove}
        disabled={disabled || isBusy || isApproved}
        className={`${pad} font-semibold inline-flex items-center gap-1.5 border transition cursor-pointer disabled:cursor-default ${
          isApproved ? '' : isRejected ? 'yr-btn-secondary opacity-70' : 'yr-btn-primary'
        }`}
        style={
          isApproved
            ? {
                color: 'var(--status-success)',
                backgroundColor: 'var(--status-success-bg)',
                borderColor: 'var(--status-success)',
              }
            : undefined
        }
        aria-pressed={isApproved}
      >
        {loadingAction === 'APPROVE' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isApproved ? (
          <Check className="w-3.5 h-3.5" />
        ) : null}
        <span>{isApproved ? approvedLabel : approveLabel}</span>
      </button>

      <button
        type="button"
        onClick={onReject}
        disabled={disabled || isBusy || isRejected}
        className={`${pad} font-semibold inline-flex items-center gap-1.5 border transition cursor-pointer disabled:cursor-default ${
          isRejected ? '' : isApproved ? 'yr-btn-secondary opacity-70' : 'yr-btn-secondary'
        }`}
        style={
          isRejected
            ? {
                color: 'var(--status-danger)',
                backgroundColor: 'var(--status-danger-bg)',
                borderColor: 'var(--status-danger)',
              }
            : undefined
        }
        aria-pressed={isRejected}
      >
        {loadingAction === 'REJECT' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isRejected ? (
          <XCircle className="w-3.5 h-3.5" />
        ) : null}
        <span>{isRejected ? rejectedLabel : rejectLabel}</span>
      </button>
    </div>
  );
};

export const StatusBadge = ({ status, label }) => {
  const style = getStatusStyle(status);
  const text = label || String(status || '').replace(/_/g, ' ');
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap border"
      style={style}
    >
      {text.toLowerCase()}
    </span>
  );
};

export const StatCard = ({ title, value, subtitle, icon: Icon }) => (
  <div className="yr-card yr-card-hover p-5 flex flex-col justify-between gap-3">
    <div className="flex items-start justify-between gap-2">
      <p className="text-sm font-medium yr-text-secondary">{title}</p>
      {Icon && (
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border yr-border"
          style={{ backgroundColor: 'var(--bg-secondary)' }}
        >
          <Icon className="w-4 h-4" />
        </div>
      )}
    </div>
    <div>
      <p className="text-2xl sm:text-3xl font-bold tracking-tight">{value}</p>
      {subtitle && <p className="text-xs yr-text-muted mt-1">{subtitle}</p>}
    </div>
  </div>
);

export const SkeletonCard = () => (
  <div className="yr-card p-5 space-y-3">
    <div className="flex items-center gap-3">
      <div className="yr-skeleton w-12 h-12 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="yr-skeleton h-4 w-2/3" />
        <div className="yr-skeleton h-3 w-1/2" />
      </div>
    </div>
    <div className="yr-skeleton h-3 w-full" />
    <div className="yr-skeleton h-3 w-4/5" />
    <div className="yr-skeleton h-9 w-full rounded-xl mt-2" />
  </div>
);

export const PageLoader = ({ label = 'Loading...' }) => (
  <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 yr-text-secondary">
    <Loader2 className="w-7 h-7 animate-spin" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title = 'Nothing here yet', description, action }) => (
  <div className="yr-card p-10 flex flex-col items-center text-center gap-3">
    <div
      className="w-12 h-12 rounded-2xl flex items-center justify-center border yr-border"
      style={{ backgroundColor: 'var(--bg-secondary)' }}
    >
      <Icon className="w-6 h-6 yr-text-secondary" />
    </div>
    <h3 className="text-base font-semibold">{title}</h3>
    {description && <p className="text-sm yr-text-secondary max-w-md">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const ErrorState = ({ message = 'Unable to load data.', onRetry }) => (
  <div className="yr-card p-8 flex flex-col items-center text-center gap-3">
    <AlertTriangle className="w-7 h-7" style={{ color: 'var(--status-danger)' }} />
    <p className="text-sm font-medium">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
      >
        Try Again
      </button>
    )}
  </div>
);

export const Modal = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`yr-card w-full ${maxWidth} max-h-[90vh] overflow-y-auto p-6 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b yr-border">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center yr-btn-secondary cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const Pagination = ({ page, pages, onPageChange }) => {
  if (!pages || pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-40 cursor-pointer"
      >
        Previous
      </button>
      <span className="text-sm yr-text-secondary px-3">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
        className="yr-btn-secondary px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-40 cursor-pointer"
      >
        Next
      </button>
    </div>
  );
};
