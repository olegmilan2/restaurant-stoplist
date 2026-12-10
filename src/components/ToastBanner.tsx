import { AlertTriangle, Ban, CheckCircle2, X } from 'lucide-react';
import type { StopStatus } from '../types';

export interface ToastNotice {
  id: number;
  title: string;
  subtitle: string;
  status: StopStatus;
}

interface ToastBannerProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  return (
    <div className="fixed top-18 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md pointer-events-none">
      <div
        className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-xl animate-slide-up ${
          toast.status === 'out'
            ? 'bg-rose-950/95 border-rose-500/45 text-rose-100'
            : toast.status === 'low'
            ? 'bg-[#1B1A10]/95 border-[#F4DF2E]/50 text-zinc-100'
            : 'bg-emerald-950/95 border-emerald-500/45 text-emerald-100'
        }`}
      >
        {toast.status === 'out' ? (
          <Ban className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        ) : toast.status === 'low' ? (
          <AlertTriangle className="w-5 h-5 text-[#F4DF2E] shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        )}

        <div className="flex-1 min-w-0">
          <p className="text-sm font-extrabold leading-snug">{toast.title}</p>
          <p className="text-xs opacity-85 mt-0.5 leading-snug">{toast.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded-lg opacity-70 hover:opacity-100 transition cursor-pointer shrink-0"
          aria-label="Скрыть уведомление"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
