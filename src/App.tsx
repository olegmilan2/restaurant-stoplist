import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X, User, AlertTriangle } from 'lucide-react';
import type {
  FilterTab,
  ShiftLogEntry,
  StopCategory,
  StopListItem,
  StopStatus,
} from './types';
import {
  LOCAL_STORAGE_LOG_KEY,
  SOUND_ENABLED_KEY,
  STAFF_NAME_KEY,
  supabase,
  SUPABASE_URL,
} from './lib/supabase';
import { playAlertSound, unlockAudio } from './lib/sound';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showSystemNotification,
  type NotificationState,
} from './lib/notifications';
import { Header, type SyncStatus } from './components/Header';
import { DishCard } from './components/DishCard';
import { AddDishModal } from './components/AddDishModal';
import { ShiftLogSheet } from './components/ShiftLogSheet';
import { ToastBanner, type ToastNotice } from './components/ToastBanner';

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'out', label: 'В стопе 🚫' },
  { id: 'low', label: 'Мало порций ⚠️' },
  { id: 'Кухня', label: 'Кухня' },
  { id: 'Бар', label: 'Бар' },
  { id: 'Десерты', label: 'Десерты' },
];

function describeStatus(status: StopStatus, portionsLeft: number | null): string {
  if (status === 'out') return 'В стопе 🚫';
  if (status === 'low') return `Осталось ${portionsLeft ?? 1} порц. ⚠️`;
  return 'Вернули в продажу ✅';
}

function loadShiftLog(): ShiftLogEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function App() {
  const [items, setItems] = useState<StopListItem[]>([]);
  const [shiftLog, setShiftLog] = useState<ShiftLogEntry[]>(() => loadShiftLog());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    supabase ? 'connecting' : 'error'
  );
  const [syncError, setSyncError] = useState<string | null>(() =>
    supabase ? null : 'Не заданы VITE_SUPABASE_URL или VITE_SUPABASE_ANON_KEY'
  );
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [staffName, setStaffName] = useState<string>(
    () => localStorage.getItem(STAFF_NAME_KEY) || 'Персонал'
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(SOUND_ENABLED_KEY);
    return saved === null ? true : saved === 'true';
  });
  const [notifState, setNotifState] = useState<NotificationState>(() =>
    getNotificationPermission()
  );
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const recentLocalMutationsRef = useRef<Set<string>>(new Set());
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_LOG_KEY, JSON.stringify(shiftLog.slice(0, 80)));
    } catch {
      // ignore
    }
  }, [shiftLog]);

  useEffect(() => {
    localStorage.setItem(STAFF_NAME_KEY, staffName);
  }, [staffName]);

  useEffect(() => {
    localStorage.setItem(SOUND_ENABLED_KEY, String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notifyStaffEvent = useCallback((item: StopListItem, isRemote: boolean) => {
    const summary = describeStatus(item.status, item.portions_left);
    const logEntry: ShiftLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dishId: item.id,
      dishName: item.name,
      category: item.category,
      status: item.status,
      portionsLeft: item.portions_left,
      updatedBy: item.updated_by || 'Персонал',
      summary,
      timestamp: item.updated_at || new Date().toISOString(),
      read: !isRemote,
    };

    setShiftLog((prev) => [logEntry, ...prev].slice(0, 80));

    if (isRemote) {
      if (soundEnabledRef.current) {
        playAlertSound(item.status);
      }
      const title = `${summary}: ${item.name}`;
      const subtitle = `${item.category} • Обновил: ${item.updated_by || 'Сотрудник'}`;
      setToast({
        id: Date.now(),
        title,
        subtitle,
        status: item.status,
      });
      void showSystemNotification(title, subtitle);
    }
  }, []);

  // Strict Supabase sync: initial fetch + Realtime (public:stop_list) + 3-second polling
  useEffect(() => {
    if (!supabase) {
      setSyncStatus('error');
      setSyncError('Не заданы переменные VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY');
      return;
    }

    let active = true;
    const sb = supabase;

    async function fetchStopList(isPoll: boolean) {
      try {
        const { data, error } = await sb
          .from('stop_list')
          .select('id, name, category, status, portions_left, updated_by, updated_at')
          .order('updated_at', { ascending: false });

        if (!active) return;

        if (error) {
          setSyncStatus('error');
          setSyncError(`Ошибка подключения к Supabase (${SUPABASE_URL}): ${error.message}`);
          return;
        }

        setSyncStatus('online');
        setSyncError(null);
        if (!Array.isArray(data)) return;

        const nextRows = data as StopListItem[];
        const prevMap = new Map(itemsRef.current.map((item) => [item.id, item]));

        if (isPoll) {
          for (const row of nextRows) {
            const prev = prevMap.get(row.id);
            const changed =
              !prev ||
              prev.updated_at !== row.updated_at ||
              prev.status !== row.status ||
              prev.portions_left !== row.portions_left ||
              prev.name !== row.name;

            if (changed && !recentLocalMutationsRef.current.has(row.id)) {
              notifyStaffEvent(row, true);
            }
          }
        }

        const hasDiff =
          nextRows.length !== itemsRef.current.length ||
          nextRows.some((row) => {
            const prev = prevMap.get(row.id);
            return (
              !prev ||
              prev.updated_at !== row.updated_at ||
              prev.status !== row.status ||
              prev.portions_left !== row.portions_left ||
              prev.name !== row.name ||
              prev.category !== row.category ||
              prev.updated_by !== row.updated_by
            );
          });

        if (!isPoll || hasDiff) {
          setItems(nextRows);
        }
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Сетевая ошибка / CORS';
        setSyncStatus('error');
        setSyncError(
          `Не удалось подключиться к ${SUPABASE_URL}: ${msg}. Укажите URL вашего проекта вида https://<id>.supabase.co.`
        );
      }
    }

    void fetchStopList(false);

    const channel = sb
      .channel('public:stop_list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stop_list' },
        (payload) => {
          if (!active) return;

          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string })?.id;
            if (oldId) {
              setItems((prev) => prev.filter((x) => x.id !== oldId));
            }
            return;
          }

          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as StopListItem | undefined;
            if (!row?.id) return;

            const isLocalEcho = recentLocalMutationsRef.current.has(row.id);
            setItems((prev) => {
              const exists = prev.some((x) => x.id === row.id);
              const updated = exists
                ? prev.map((x) => (x.id === row.id ? row : x))
                : [row, ...prev];
              return updated.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
            });

            if (!isLocalEcho) {
              notifyStaffEvent(row, true);
            }
          }
        }
      )
      .subscribe((status) => {
        if (!active) return;
        if (status === 'SUBSCRIBED') {
          setSyncStatus((prev) => (prev === 'error' ? prev : 'online'));
        }
      });

    const pollTimer = window.setInterval(() => {
      void fetchStopList(true);
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
      void sb.removeChannel(channel);
    };
  }, [notifyStaffEvent]);

  const markLocalMutation = (id: string) => {
    recentLocalMutationsRef.current.add(id);
    window.setTimeout(() => {
      recentLocalMutationsRef.current.delete(id);
    }, 5000);
  };

  const persistUpsert = useCallback(
    async (item: StopListItem) => {
      unlockAudio();
      if (!supabase) {
        setSyncStatus('error');
        setSyncError('Supabase клиент не инициализирован');
        return;
      }

      markLocalMutation(item.id);
      const prevItems = itemsRef.current;

      setItems((prev) => {
        const exists = prev.some((x) => x.id === item.id);
        return exists ? prev.map((x) => (x.id === item.id ? item : x)) : [item, ...prev];
      });

      const { error } = await supabase.from('stop_list').upsert(item);
      if (error) {
        setItems(prevItems);
        setSyncStatus('error');
        setSyncError(`Ошибка записи в Supabase: ${error.message}`);
        setToast({
          id: Date.now(),
          title: 'Не удалось сохранить в Supabase',
          subtitle: error.message,
          status: 'out',
        });
        return;
      }

      setSyncStatus('online');
      setSyncError(null);
      if (soundEnabledRef.current) {
        playAlertSound(item.status);
      }
      notifyStaffEvent(item, false);
      setToast({
        id: Date.now(),
        title: `${describeStatus(item.status, item.portions_left)}: ${item.name}`,
        subtitle: `Обновил: ${item.updated_by}`,
        status: item.status,
      });
    },
    [notifyStaffEvent]
  );

  const handleAddDish = ({
    name,
    category,
    status,
    portionsLeft,
    staffName: enteredStaff,
  }: {
    name: string;
    category: StopCategory;
    status: StopStatus;
    portionsLeft: number | null;
    staffName: string;
  }) => {
    setStaffName(enteredStaff);
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const newItem: StopListItem = {
      id,
      name,
      category,
      status,
      portions_left: portionsLeft,
      updated_by: enteredStaff,
      updated_at: new Date().toISOString(),
    };
    void persistUpsert(newItem);
  };

  const handleDecrement = (item: StopListItem) => {
    if (item.status === 'out') return;
    const current = item.portions_left;
    let nextPortions: number;
    let nextStatus: StopStatus;

    if (current === null) {
      nextPortions = 3;
      nextStatus = 'low';
    } else if (current > 1) {
      nextPortions = current - 1;
      nextStatus = 'low';
    } else {
      nextPortions = 0;
      nextStatus = 'out';
    }

    void persistUpsert({
      ...item,
      status: nextStatus,
      portions_left: nextPortions,
      updated_by: staffName.trim() || 'Персонал',
      updated_at: new Date().toISOString(),
    });
  };

  const handleMarkOut = (item: StopListItem) => {
    void persistUpsert({
      ...item,
      status: 'out',
      portions_left: 0,
      updated_by: staffName.trim() || 'Персонал',
      updated_at: new Date().toISOString(),
    });
  };

  const handleRestore = (item: StopListItem) => {
    void persistUpsert({
      ...item,
      status: 'available',
      portions_left: null,
      updated_by: staffName.trim() || 'Персонал',
      updated_at: new Date().toISOString(),
    });
  };

  const handleDelete = async (item: StopListItem) => {
    if (!supabase) return;
    markLocalMutation(item.id);
    const prevItems = itemsRef.current;
    setItems((prev) => prev.filter((x) => x.id !== item.id));

    const { error } = await supabase.from('stop_list').delete().eq('id', item.id);
    if (error) {
      setItems(prevItems);
      setSyncStatus('error');
      setSyncError(`Ошибка удаления из Supabase: ${error.message}`);
    }
  };

  const handleRequestNotifications = async () => {
    unlockAudio();
    const res = await requestNotificationPermission();
    setNotifState(res);
    if (res === 'granted') {
      void showSystemNotification(
        'PUBLIC Стоп-лист',
        'Системные уведомления для зала и кухни включены'
      );
    }
  };

  const handleToggleSound = () => {
    unlockAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playAlertSound('low');
      return next;
    });
  };

  const handleOpenLog = () => {
    setIsLogOpen(true);
    setShiftLog((prev) => prev.map((e) => (e.read ? e : { ...e, read: true })));
  };

  const unreadLogCount = useMemo(
    () => shiftLog.filter((entry) => !entry.read).length,
    [shiftLog]
  );

  const tabCounts = useMemo(() => {
    return {
      all: items.length,
      out: items.filter((i) => i.status === 'out').length,
      low: items.filter((i) => i.status === 'low').length,
      Кухня: items.filter((i) => i.category === 'Кухня').length,
      Бар: items.filter((i) => i.category === 'Бар').length,
      Десерты: items.filter((i) => i.category === 'Десерты').length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const statusOrder: Record<StopStatus, number> = { out: 0, low: 1, available: 2 };

    return items
      .filter((item) => {
        if (q && !item.name.toLowerCase().includes(q)) return false;
        if (activeTab === 'out') return item.status === 'out';
        if (activeTab === 'low') return item.status === 'low';
        if (activeTab === 'Кухня' || activeTab === 'Бар' || activeTab === 'Десерты') {
          return item.category === activeTab;
        }
        return true;
      })
      .sort((a, b) => {
        const sDiff = statusOrder[a.status] - statusOrder[b.status];
        if (sDiff !== 0) return sDiff;
        return b.updated_at.localeCompare(a.updated_at);
      });
  }, [items, search, activeTab]);

  return (
    <div className="min-h-screen bg-[#0A0A0D] text-zinc-100 relative overflow-x-hidden">
      {/* Subtle PUBLIC yellow ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[300px] bg-[radial-gradient(ellipse_at_top,_rgba(244,223,46,0.12),_transparent_70%)]"
      />

      <Header
        syncStatus={syncStatus}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        notifState={notifState}
        onRequestNotifications={handleRequestNotifications}
        unreadLogCount={unreadLogCount}
        onOpenLog={handleOpenLog}
      />

      <main className="relative z-10 max-w-3xl mx-auto px-3.5 sm:px-5 pt-4 pb-28 sm:pb-12 space-y-4">
        {syncError && (
          <div className="rounded-2xl bg-rose-950/60 border border-rose-500/40 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold">Нет связи с таблицей stop_list в Supabase</p>
              <p className="text-rose-200/80 mt-0.5 break-words">{syncError}</p>
            </div>
          </div>
        )}

        {/* Staff Identity + Primary Add CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-2 flex-1 h-12 px-3.5 rounded-2xl bg-[#13141A] border border-white/[0.08]">
            <User className="w-4 h-4 text-[#F4DF2E] shrink-0" />
            <span className="text-xs text-zinc-400 shrink-0">Вы:</span>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Имя сотрудника"
              aria-label="Имя сотрудника"
              className="w-full bg-transparent text-sm font-semibold text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              setIsAddOpen(true);
            }}
            className="hidden sm:inline-flex items-center justify-center gap-2 h-12 px-5 rounded-2xl bg-[#F4DF2E] hover:bg-[#fae74a] active:scale-[0.98] text-[#0A0A0D] text-sm font-extrabold shadow-lg shadow-[#F4DF2E]/15 transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.75]" />
            <span>Добавить в стоп</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по блюдам…"
            aria-label="Поиск по блюдам"
            className="w-full h-12 pl-11 pr-10 rounded-2xl bg-[#13141A] border border-white/[0.08] text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F4DF2E]/60 transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Очистить поиск"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count = tabCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap border transition active:scale-95 cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#F4DF2E] border-[#F4DF2E] text-[#0A0A0D] shadow-md shadow-[#F4DF2E]/15'
                    : 'bg-[#13141A] hover:bg-[#191B23] border-white/[0.08] text-zinc-300'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                    active ? 'bg-black/15 text-[#0A0A0D]' : 'bg-white/[0.08] text-zinc-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Stop List Cards */}
        {filteredItems.length === 0 ? (
          <div className="rounded-3xl bg-[#13141A] border border-white/[0.07] px-6 py-14 text-center">
            <p className="text-base font-bold text-white">
              {syncStatus === 'connecting'
                ? 'Загрузка стоп-листа из Supabase…'
                : 'Позиции не найдены'}
            </p>
            <p className="text-sm text-zinc-400 mt-1">
              {syncStatus === 'online'
                ? 'Добавьте первое блюдо в стоп-лист или измените фильтр'
                : 'Проверьте подключение к Supabase'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => (
              <DishCard
                key={item.id}
                item={item}
                onDecrement={handleDecrement}
                onMarkOut={handleMarkOut}
                onRestore={handleRestore}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>

      {/* One-handed Sticky Bottom Mobile Action Button */}
      <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pt-2 bg-gradient-to-t from-[#0A0A0D] via-[#0A0A0D]/90 to-transparent safe-bottom pointer-events-none">
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            setIsAddOpen(true);
          }}
          className="pointer-events-auto w-full h-14 rounded-2xl bg-[#F4DF2E] active:scale-[0.98] text-[#0A0A0D] text-base font-extrabold shadow-[0_12px_36px_rgba(244,223,46,0.28)] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.75]" />
          <span>Добавить в стоп</span>
        </button>
      </div>

      <AddDishModal
        isOpen={isAddOpen}
        defaultStaffName={staffName}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddDish}
      />

      <ShiftLogSheet
        isOpen={isLogOpen}
        entries={shiftLog}
        onClose={() => setIsLogOpen(false)}
        onClear={() => setShiftLog([])}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
