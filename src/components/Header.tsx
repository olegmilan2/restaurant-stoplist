import { Bell, BellRing, Volume2, VolumeX, CheckCircle2, Wifi, WifiOff, Loader2 } from 'lucide-react';
import type { NotificationState } from '../lib/notifications';

export type SyncStatus = 'connecting' | 'online' | 'error';

interface HeaderProps {
  syncStatus: SyncStatus;
  soundEnabled: boolean;
  onToggleSound: () => void;
  notifState: NotificationState;
  onRequestNotifications: () => void;
  unreadLogCount: number;
  onOpenLog: () => void;
}

export function Header({
  syncStatus,
  soundEnabled,
  onToggleSound,
  notifState,
  onRequestNotifications,
  unreadLogCount,
  onOpenLog,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0A0A0D]/90 backdrop-blur-xl safe-top">
      <div className="max-w-3xl mx-auto px-3.5 sm:px-5 h-16 flex items-center justify-between gap-2">
        {/* Brand Emblem + Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo.png"
            alt="PUBLIC Beach Club"
            className="w-11 h-11 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(244,223,46,0.22)]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                Стоп-лист
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shrink-0 border ${
                  syncStatus === 'online'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : syncStatus === 'connecting'
                    ? 'bg-[#F4DF2E]/15 text-[#F4DF2E] border-[#F4DF2E]/35'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                }`}
                title={
                  syncStatus === 'online'
                    ? 'Подключено к Supabase Realtime'
                    : syncStatus === 'connecting'
                    ? 'Подключение к Supabase…'
                    : 'Ошибка подключения к Supabase'
                }
              >
                {syncStatus === 'online' ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <Wifi className="w-2.5 h-2.5" />
                    <span>ОНЛАЙН</span>
                  </>
                ) : syncStatus === 'connecting' ? (
                  <>
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    <span>ПОДКЛЮЧЕНИЕ</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-2.5 h-2.5" />
                    <span>ОШИБКА БД</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 truncate leading-none mt-0.5">
              PUBLIC Beach Club • Зал и Кухня
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {notifState !== 'unsupported' && (
            <button
              type="button"
              onClick={onRequestNotifications}
              className={`inline-flex items-center gap-1.5 h-10 px-2.5 sm:px-3 rounded-xl text-xs font-bold border transition active:scale-95 cursor-pointer ${
                notifState === 'granted'
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-[#F4DF2E] hover:bg-[#fae74a] border-[#F4DF2E] text-[#0A0A0D] shadow-md shadow-[#F4DF2E]/15'
              }`}
              title={
                notifState === 'granted'
                  ? 'Системные уведомления включены'
                  : 'Включить уведомления'
              }
            >
              {notifState === 'granted' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Уведомления вкл</span>
                </>
              ) : (
                <>
                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Включить уведомления</span>
                  <span className="sm:hidden">Увед.</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer ${
              soundEnabled
                ? 'bg-[#F4DF2E]/15 border-[#F4DF2E]/40 text-[#F4DF2E]'
                : 'bg-white/[0.05] border-white/[0.08] text-zinc-500 hover:text-zinc-300'
            }`}
            aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
            title={soundEnabled ? 'Звук уведомлений включён' : 'Звук уведомлений выключен'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenLog}
            className="relative w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.09] text-zinc-200 flex items-center justify-center transition active:scale-95 cursor-pointer"
            aria-label="Журнал изменений за смену"
            title="Журнал изменений за смену"
          >
            <Bell className="w-4 h-4" />
            {unreadLogCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md tabular-nums">
                {unreadLogCount > 99 ? '99+' : unreadLogCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
