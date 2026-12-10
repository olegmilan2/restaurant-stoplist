import { useEffect } from 'react';
import { X, Bell, Trash2, Clock } from 'lucide-react';
import type { ShiftLogEntry } from '../types';

interface ShiftLogSheetProps {
  isOpen: boolean;
  entries: ShiftLogEntry[];
  onClose: () => void;
  onClear: () => void;
}

function formatLogTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function ShiftLogSheet({ isOpen, entries, onClose, onClear }: ShiftLogSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Журнал изменений за смену"
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#13141B] border border-white/[0.12] shadow-2xl max-h-[84vh] flex flex-col overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#F4DF2E]" />
            <h2 className="text-base font-extrabold text-white">Журнал смены</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-white/[0.08] text-zinc-300 tabular-nums">
              {entries.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 hover:text-rose-300 px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Очистить</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white transition cursor-pointer"
              aria-label="Закрыть журнал"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 safe-bottom">
          {entries.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="w-8 h-8 text-zinc-600 mx-auto mb-2.5" />
              <p className="text-sm text-zinc-400">Изменений за эту смену пока нет</p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl bg-[#1A1C25] border border-white/[0.07] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wide ${
                      entry.status === 'out'
                        ? 'text-rose-400'
                        : entry.status === 'low'
                        ? 'text-[#F4DF2E]'
                        : 'text-emerald-400'
                    }`}
                  >
                    {entry.summary}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 tabular-nums shrink-0">
                    <Clock className="w-3 h-3" />
                    {formatLogTime(entry.timestamp)}
                  </span>
                </div>

                <p className="text-sm font-bold text-white">{entry.dishName}</p>
                <p className="text-xs text-zinc-400">
                  {entry.category} • {entry.updatedBy}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
