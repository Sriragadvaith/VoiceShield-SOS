import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 p-10 rounded-2xl border border-[var(--border)] bg-white text-[var(--muted)]"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="w-8 h-8 animate-spin text-[var(--teal)]" aria-hidden="true" />
      <p className="text-lg font-medium">{message}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Retry',
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl border border-[var(--terracotta)]/30 bg-[var(--terracotta-light)]"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-6 h-6 text-[var(--terracotta)] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-base font-medium text-[var(--text)]">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[56px] px-6 rounded-xl bg-[var(--forest)] text-white font-semibold text-base hover:opacity-90 cursor-pointer shrink-0 shadow-sm transition-opacity"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export function ConfirmationDialog({
  open, title, description, confirmLabel, cancelLabel, onConfirm, onCancel, critical = false,
}: {
  open: boolean; title: string; description: string; confirmLabel: string;
  cancelLabel: string; onConfirm: () => void; onCancel: () => void; critical?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-white p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <h2 id="confirm-dialog-title" className="text-2xl font-extrabold text-[var(--text)]">{title}</h2>
          <p className="text-lg text-[var(--muted)]">{description}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" onClick={onConfirm}
            className={`flex-1 min-h-[60px] px-6 rounded-xl font-bold text-lg cursor-pointer shadow-sm transition-colors ${
              critical ? 'bg-[var(--terracotta)] text-white hover:bg-[var(--critical)]' : 'bg-[var(--forest)] text-white hover:opacity-90'
            }`}
          >{confirmLabel}</button>
          <button type="button" onClick={onCancel}
            className="flex-1 min-h-[60px] px-6 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-lg hover:bg-[var(--surface-secondary)] cursor-pointer transition-colors"
          >{cancelLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function ToastNotification({ message, onClose }: { message: string | null; onClose?: () => void }) {
  if (!message) return null;
  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl bg-[var(--forest)] text-white shadow-lg border border-[var(--forest)] max-w-md"
      role="status"
      aria-live="polite"
    >
      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="text-base font-medium">{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Close notification" className="ml-2 p-1 rounded hover:bg-white/10 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
