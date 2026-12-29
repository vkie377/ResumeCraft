import { useEffect } from 'react';
import { Check, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const toneClasses =
    toast.tone === 'error'
      ? 'border-[#e3c0c0] bg-status-err-bg text-status-err'
      : toast.tone === 'success'
        ? 'border-sage-line bg-surface text-ink'
        : 'border-line bg-surface text-ink';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm"
    >
      <div className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${toneClasses}`}>
        {toast.tone === 'error' ? (
          <AlertCircle className="h-4 w-4 shrink-0" />
        ) : toast.tone === 'success' ? (
          <Check className="h-4 w-4 shrink-0 text-sage" />
        ) : null}
        <span className="leading-snug">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink rc-transition"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
