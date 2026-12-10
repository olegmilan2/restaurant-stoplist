import { Ban, Check, Trash2, AlertTriangle, Clock } from 'lucide-react';
import type { StopListItem } from '../types';

interface DishCardProps {
  item: StopListItem;
  onDecrement: (item: StopListItem) => void;
  onMarkOut: (item: StopListItem) => void;
  onRestore: (item: StopListItem) => void;
  onDelete: (item: StopListItem) => void;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function DishCard({
  item,
  onDecrement,
  onMarkOut,
  onRestore,
  onDelete,
}: DishCardProps) {
  const isOut = item.status === 'out';
  const isLow = item.status === 'low';
  const isAvailable = item.status === 'available';

  return (
    <article
      className={`animate-slide-up relative rounded-2xl bg-[#13141A] border overflow-hidden shadow-lg shadow-black/40 transition-all ${
        isOut
          ? 'border-rose-500/35'
          : isLow
          ? 'border-[#F4DF2E]/40'
          : 'border-white/[0.08]'
      }`}
    >
      {/* Left semantic accent bar */}
      <div
        className={`absolute inset-y-0 left-0 w-1.5 ${
          isOut ? 'bg-rose-500' : isLow ? 'bg-[#F4DF2E]' : 'bg-emerald-500'
        }`}
      />

      <div className="pl-4 pr-3.5 py-3.5 space-y-3">
        {/* Top row: Title, status pill, delete */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="px-2 py-0.5 rounded-md bg-white/[0.07] text-zinc-300 text-[11px] font-semibold">
                {item.category}
              </span>

              {isOut && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-extrabold uppercase tracking-wide">
                  <Ban className="w-3 h-3" />
                  В стопе 🚫
                </span>
              )}

              {isLow && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4DF2E]/20 border border-[#F4DF2E]/45 text-[#F4DF2E] text-xs font-extrabold tabular-nums">
                  <AlertTriangle className="w-3 h-3" />
                  Осталось: {item.portions_left ?? 1} порц.
                </span>
              )}

              {isAvailable && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                  В продаже
                </span>
              )}
            </div>

            <h3
              className={`text-base sm:text-lg font-bold leading-snug break-words ${
                isOut ? 'text-zinc-300 line-through decoration-rose-500/70' : 'text-white'
              }`}
            >
              {item.name}
            </h3>

            <div className="flex items-center gap-2 mt-1 text-xs text-zinc-400">
              <span className="font-medium text-zinc-300">{item.updated_by || 'Персонал'}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3 text-zinc-500" />
                {formatTime(item.updated_at)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDelete(item)}
            className="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0 cursor-pointer"
            aria-label={`Удалить ${item.name}`}
            title="Удалить позицию"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* One-handed 1-click action buttons */}
        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onDecrement(item)}
            disabled={isOut}
            className="h-11 px-2 rounded-xl bg-[#F4DF2E]/12 hover:bg-[#F4DF2E]/22 active:scale-[0.97] border border-[#F4DF2E]/35 text-[#F4DF2E] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <span className="truncate">−1 порция</span>
          </button>

          <button
            type="button"
            onClick={() => onMarkOut(item)}
            disabled={isOut}
            className="h-11 px-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 active:scale-[0.97] border border-rose-500/40 text-rose-200 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <span className="truncate">В стоп 🚫</span>
          </button>

          <button
            type="button"
            onClick={() => onRestore(item)}
            disabled={isAvailable}
            className="h-11 px-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-[0.97] border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <span className="truncate">В продажу ✅</span>
          </button>
        </div>
      </div>
    </article>
  );
}
