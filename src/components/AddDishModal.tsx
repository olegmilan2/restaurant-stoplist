import { useEffect, useState } from 'react';
import { X, Plus, Ban, AlertTriangle, User } from 'lucide-react';
import type { StopCategory, StopStatus } from '../types';

interface AddDishModalProps {
  isOpen: boolean;
  defaultStaffName: string;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    category: StopCategory;
    status: StopStatus;
    portionsLeft: number | null;
    staffName: string;
  }) => void;
}

const CATEGORIES: StopCategory[] = ['Кухня', 'Бар', 'Десерты'];
const PORTION_PRESETS = [1, 2, 3, 4, 5];

export function AddDishModal({
  isOpen,
  defaultStaffName,
  onClose,
  onSubmit,
}: AddDishModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<StopCategory>('Кухня');
  const [mode, setMode] = useState<'out' | 'low'>('out');
  const [portions, setPortions] = useState<number>(2);
  const [staffName, setStaffName] = useState(defaultStaffName);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setMode('out');
    setPortions(2);
    setStaffName(defaultStaffName);
    setError(null);
  }, [isOpen, defaultStaffName]);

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

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Введите название блюда или напитка');
      return;
    }

    const cleanStaff = staffName.trim() || 'Персонал';
    onSubmit({
      name: trimmedName,
      category,
      status: mode,
      portionsLeft: mode === 'out' ? 0 : Math.max(1, portions),
      staffName: cleanStaff,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start pt-4 px-3 sm:items-center sm:p-4 justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Добавить позицию в стоп-лист"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85dvh] overflow-y-auto rounded-3xl bg-[#13141B] border border-white/[0.12] shadow-2xl animate-slide-up"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F4DF2E]" />
            <h2 className="text-base font-extrabold text-white">Добавить в стоп-лист</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Dish Name */}
          <div>
            <label
              htmlFor="dish-name-input"
              className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Название блюда / напитка
            </label>
            <input
              id="dish-name-input"
              type="text"
              autoFocus
              value={name}
              onFocus={handleInputFocus}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Например: Тартар из говядины или Апероль"
              className="w-full h-12 rounded-2xl bg-[#0A0A0E] border border-white/[0.1] px-4 text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F4DF2E]/70"
            />
            {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
          </div>

          {/* Category */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Категория
            </span>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`h-11 rounded-xl text-sm font-bold border transition active:scale-95 cursor-pointer ${
                      active
                        ? 'bg-[#F4DF2E] border-[#F4DF2E] text-[#0A0A0D]'
                        : 'bg-[#0A0A0E] border-white/[0.09] text-zinc-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status: Out vs Portions Left */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Статус
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('out')}
                className={`h-12 rounded-xl text-sm font-bold border flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer ${
                  mode === 'out'
                    ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                    : 'bg-[#0A0A0E] border-white/[0.09] text-zinc-400'
                }`}
              >
                <Ban className="w-4 h-4" />
                <span>Закончилось 🚫</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('low')}
                className={`h-12 rounded-xl text-sm font-bold border flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer ${
                  mode === 'low'
                    ? 'bg-[#F4DF2E]/20 border-[#F4DF2E] text-[#F4DF2E]'
                    : 'bg-[#0A0A0E] border-white/[0.09] text-zinc-400'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Остаток порций</span>
              </button>
            </div>

            {mode === 'low' && (
              <div className="mt-2.5 flex items-center gap-2">
                {PORTION_PRESETS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPortions(num)}
                    className={`flex-1 h-10 rounded-xl text-sm font-extrabold border transition active:scale-95 cursor-pointer tabular-nums ${
                      portions === num
                        ? 'bg-[#F4DF2E] border-[#F4DF2E] text-[#0A0A0D]'
                        : 'bg-[#0A0A0E] border-white/[0.09] text-zinc-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={portions}
                  onFocus={handleInputFocus}
                  onChange={(e) => setPortions(Math.max(1, Number(e.target.value) || 1))}
                  aria-label="Точный остаток порций"
                  className="w-16 h-10 rounded-xl bg-[#0A0A0E] border border-white/[0.1] text-center text-sm font-bold text-white focus:outline-none focus:border-[#F4DF2E] tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Staff Name */}
          <div>
            <label
              htmlFor="staff-name-input"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              <User className="w-3.5 h-3.5" />
              Имя сотрудника (запоминается)
            </label>
            <input
              id="staff-name-input"
              type="text"
              value={staffName}
              onFocus={handleInputFocus}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Например: Шеф Андрей или Официант Катя"
              className="w-full h-11 rounded-2xl bg-[#0A0A0E] border border-white/[0.1] px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F4DF2E]/70"
            />
          </div>
        </div>

        <div className="p-5 pt-2 safe-bottom">
          <button
            type="submit"
            className="w-full h-13 rounded-2xl bg-[#F4DF2E] hover:bg-[#fae74a] active:scale-[0.98] text-[#0A0A0D] text-base font-extrabold shadow-xl shadow-[#F4DF2E]/15 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Добавить в стоп-лист</span>
          </button>
        </div>
      </form>
    </div>
  );
}
