import React from 'react';
import { Loader2, Inbox, X } from 'lucide-react';
import { getStatusStyle } from '../utils/constants';

export const StatusBadge = ({ status }) => (
  <span
    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap border"
    style={getStatusStyle(status)}
  >
    {String(status || '').replace(/_/g, ' ').toLowerCase()}
  </span>
);

export const StatCard = ({ title, value, subtitle, icon: Icon }) => (
  <div className="yr-card p-5 flex flex-col justify-between gap-3">
    <div className="flex items-start justify-between gap-2">
      <p className="text-sm font-medium yr-text-secondary">{title}</p>
      {Icon && (
        <div className="w-9 h-9 rounded-xl flex items-center justify-center border yr-border shrink-0" style={{ backgroundColor: 'var(--bg-secondary)' }}>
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

export const PageLoader = ({ label = 'Loading...' }) => (
  <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 yr-text-secondary">
    <Loader2 className="w-7 h-7 animate-spin" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState = ({ title = 'No records yet', description }) => (
  <div className="yr-card p-10 flex flex-col items-center text-center gap-2">
    <Inbox className="w-7 h-7 yr-text-muted" />
    <h3 className="text-base font-semibold">{title}</h3>
    {description && <p className="text-sm yr-text-secondary max-w-md">{description}</p>}
  </div>
);

export const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" onClick={onClose}>
      <div className="yr-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-4 mb-4 border-b yr-border">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="yr-btn-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
};
