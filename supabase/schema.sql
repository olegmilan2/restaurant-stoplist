-- Таблица живого стоп-листа ресторана Public Beach Club
create table if not exists public.stop_list (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Кухня', 'Бар', 'Десерты')),
  status text not null check (status in ('out', 'low', 'available')),
  portions_left integer,
  updated_by text not null default 'Персонал',
  updated_at timestamptz not null default now()
);

-- Полная репликация для корректных Realtime-событий UPDATE / DELETE
alter table public.stop_list replica identity full;

-- Включаем Realtime для таблицы stop_list
alter publication supabase_realtime add table public.stop_list;

-- RLS-политики (открытый доступ для персонала по anon-ключу)
alter table public.stop_list enable row level security;

create policy "Allow staff read stop_list"
  on public.stop_list for select
  using (true);

create policy "Allow staff insert stop_list"
  on public.stop_list for insert
  with check (true);

create policy "Allow staff update stop_list"
  on public.stop_list for update
  using (true)
  with check (true);

create policy "Allow staff delete stop_list"
  on public.stop_list for delete
  using (true);
