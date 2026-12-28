import React from 'react';
import { X } from 'lucide-react';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="flex items-center gap-3 select-none">
    <img
      src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
      alt="DESAFUNDA"
      className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#E3E7EC]/60"
    />
    {!compact && (
      <div className="min-w-0">
        <div className="font-[var(--font-display)] text-[17px] tracking-[0.06em] text-[#111318] leading-tight whitespace-nowrap">
          <span className="font-bold">DES</span>
          <span className="font-normal">AFUNDA</span>
        </div>
        <div className="text-[11px] text-[#737B87] leading-tight whitespace-nowrap">
          Menos aperto. Mais controle.
        </div>
      </div>
    )}
  </div>
);

export const KpiCard: React.FC<{
  label: string;
  value: string;
  meta?: string;
  emphasis?: 'default' | 'navy' | 'ink';
}> = ({ label, value, meta, emphasis = 'default' }) => {
  const valueColor =
    emphasis === 'navy'
      ? 'text-[#142B49]'
      : emphasis === 'ink'
        ? 'text-[#111318]'
        : 'text-[#111318]';

  return (
    <div className="bg-white border border-[#E3E7EC] rounded-xl px-3.5 py-3.5 sm:px-5 sm:py-5 flex flex-col justify-between min-w-0">
      <div className="text-[11px] sm:text-xs font-medium text-[#737B87] leading-snug">
        {label}
      </div>
      <div
        className={`mt-1.5 sm:mt-2 font-[var(--font-display)] text-[17px] sm:text-[23px] font-semibold tracking-tight tabular-nums leading-tight break-words ${valueColor}`}
      >
        {value}
      </div>
      {meta ? (
        <div className="mt-1 sm:mt-1.5 text-[11px] text-[#737B87] tabular-nums leading-snug">
          {meta}
        </div>
      ) : null}
    </div>
  );
};

export const ProgressBar: React.FC<{
  value: number; // 0-100
  tone?: 'navy' | 'ink' | 'muted';
  height?: 'sm' | 'md';
}> = ({ value, tone = 'navy', height = 'sm' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const bg =
    tone === 'ink' ? 'bg-[#111318]' : tone === 'muted' ? 'bg-[#737B87]' : 'bg-[#142B49]';
  return (
    <div
      className={`w-full bg-[#F3F5F7] border border-[#E3E7EC] overflow-hidden rounded-sm ${
        height === 'md' ? 'h-2.5' : 'h-2'
      }`}
    >
      <div
        className={`h-full transition-transform origin-left duration-200 ${bg}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="py-8 px-4 sm:py-10 sm:px-6 text-center">
    <p className="text-sm font-semibold text-[#111318]">{title}</p>
    <p className="mt-1 text-xs text-[#737B87] max-w-md mx-auto leading-relaxed">{description}</p>
    {actionLabel && onAction ? (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#142B49] px-4 py-2 text-xs font-semibold text-white hover:bg-[#111318] transition-colors whitespace-nowrap"
      >
        {actionLabel}
      </button>
    ) : null}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  size?: 'md' | 'lg';
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ open, title, onClose, size = 'md', footer, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111318]/50 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        } max-h-[92vh] flex flex-col bg-white border border-[#E3E7EC] rounded-t-2xl sm:rounded-xl overflow-hidden pb-safe sm:pb-0`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#CBD2DC] mx-auto mt-2.5" aria-hidden="true" />
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-[#E3E7EC]">
          <h3 className="font-[var(--font-display)] text-base sm:text-lg font-semibold text-[#111318]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#737B87] hover:text-[#111318] hover:bg-[#F3F5F7]"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-4 sm:px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer ? (
          <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-t border-[#E3E7EC] bg-[#F3F5F7] flex items-center justify-end gap-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirmar', onConfirm, onCancel }) => (
  <Modal
    open={open}
    title={title}
    onClose={onCancel}
    footer={
      <>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E3E7EC] bg-white text-[#111318] hover:bg-[#F3F5F7] whitespace-nowrap"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-[#142B49] whitespace-nowrap"
        >
          {confirmLabel}
        </button>
      </>
    }
  >
    <p className="text-sm text-[#111318] leading-relaxed">{message}</p>
  </Modal>
);

export const Field: React.FC<{
  label: string;
  required?: boolean;
  className?: string;
  helper?: string;
  children: React.ReactNode;
}> = ({ label, required, className = '', helper, children }) => (
  <div className={`flex flex-col gap-1.5 ${className}`}>
    <label className="text-xs font-semibold text-[#111318]">
      {label}
      {required ? <span className="text-[#737B87] ml-0.5">*</span> : null}
    </label>
    {children}
    {helper ? <span className="text-[11px] text-[#737B87] leading-snug">{helper}</span> : null}
  </div>
);

export const inputCls =
  'w-full rounded-lg border border-[#E3E7EC] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#737B87]/70 transition-colors';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#142B49] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#111318] transition-colors whitespace-nowrap shrink-0 min-h-[42px]';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-[#E3E7EC] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#111318] hover:bg-[#F3F5F7] transition-colors whitespace-nowrap shrink-0 min-h-[42px]';

export const btnDangerCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#111318] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#142B49] transition-colors whitespace-nowrap shrink-0 min-h-[42px]';

export const ToastContainer: React.FC<{ messages: Array<{ id: number; text: string }> }> = ({
  messages,
}) => {
  if (!messages.length) return null;
  return (
    <div className="fixed toast-mobile-offset md:bottom-5 left-3.5 right-3.5 sm:left-auto sm:right-4 z-[60] flex flex-col gap-2 sm:max-w-sm">
      {messages.map((m) => (
        <div
          key={m.id}
          className="rounded-lg bg-[#111318] text-white px-4 py-2.5 text-xs font-medium border border-[#111318]"
        >
          {m.text}
        </div>
      ))}
    </div>
  );
};
