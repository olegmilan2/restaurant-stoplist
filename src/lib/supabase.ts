import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { StopListItem } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

/**
 * Checks whether VITE_SUPABASE_URL points to an actual Supabase API project
 * (not the marketing homepage https://supabase.co).
 */
export function hasValidProjectUrl(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
  try {
    const parsed = new URL(SUPABASE_URL);
    return parsed.hostname !== 'supabase.co' && parsed.hostname !== 'www.supabase.co';
  } catch {
    return false;
  }
}

export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      })
    : null;

export const LOCAL_STORAGE_ITEMS_KEY = 'public_stoplist_items_v1';
export const LOCAL_STORAGE_LOG_KEY = 'public_stoplist_shift_log_v1';
export const STAFF_NAME_KEY = 'public_stoplist_staff_name_v1';
export const SOUND_ENABLED_KEY = 'public_stoplist_sound_v1';

export function getInitialLocalItems(): StopListItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }

  const now = new Date().toISOString();
  // Seed realistic initial items for immediate restaurant kitchen/bar usability
  return [
    {
      id: 'seed-1',
      name: 'Тартар из тунца с авокадо',
      category: 'Кухня',
      status: 'out',
      portions_left: 0,
      updated_by: 'Шеф Андрей',
      updated_at: now,
    },
    {
      id: 'seed-2',
      name: 'Стейк Рибай Prime',
      category: 'Кухня',
      status: 'low',
      portions_left: 2,
      updated_by: 'Повар Максим',
      updated_at: now,
    },
    {
      id: 'seed-3',
      name: 'Маракуйя Сауэр',
      category: 'Бар',
      status: 'low',
      portions_left: 3,
      updated_by: 'Бармен Алина',
      updated_at: now,
    },
    {
      id: 'seed-4',
      name: 'Баскский чизкейк',
      category: 'Десерты',
      status: 'out',
      portions_left: 0,
      updated_by: 'Кондитер Оля',
      updated_at: now,
    },
    {
      id: 'seed-5',
      name: 'Осьминог на гриле',
      category: 'Кухня',
      status: 'available',
      portions_left: null,
      updated_by: 'Шеф Андрей',
      updated_at: now,
    },
  ];
}
