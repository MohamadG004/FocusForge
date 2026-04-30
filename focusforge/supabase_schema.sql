-- ═══════════════════════════════════════════════════════════════
-- FocusForge — Supabase Database Setup
-- Run this entire script in the Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════════

-- ── Enable UUID extension ────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── TASKS ────────────────────────────────────────────────────────
create table if not exists public.tasks (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null,
  completed   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Index for fast user queries
create index if not exists tasks_user_id_idx on public.tasks(user_id);

-- Row Level Security: users only see their own tasks
alter table public.tasks enable row level security;

create policy "tasks: select own" on public.tasks
  for select using (auth.uid() = user_id);

create policy "tasks: insert own" on public.tasks
  for insert with check (auth.uid() = user_id);

create policy "tasks: update own" on public.tasks
  for update using (auth.uid() = user_id);

create policy "tasks: delete own" on public.tasks
  for delete using (auth.uid() = user_id);

-- ── FOCUS SESSIONS ───────────────────────────────────────────────
create table if not exists public.focus_sessions (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  task_id     uuid references public.tasks(id) on delete set null,
  duration    integer not null,   -- minutes
  completed   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists focus_sessions_user_id_idx on public.focus_sessions(user_id);
create index if not exists focus_sessions_created_at_idx on public.focus_sessions(created_at);

alter table public.focus_sessions enable row level security;

create policy "sessions: select own" on public.focus_sessions
  for select using (auth.uid() = user_id);

create policy "sessions: insert own" on public.focus_sessions
  for insert with check (auth.uid() = user_id);

create policy "sessions: update own" on public.focus_sessions
  for update using (auth.uid() = user_id);

-- ── DISTRACTIONS ─────────────────────────────────────────────────
create table if not exists public.distractions (
  id          uuid primary key default uuid_generate_v4(),
  session_id  uuid not null references public.focus_sessions(id) on delete cascade,
  type        text not null default 'general',
  created_at  timestamptz not null default now()
);

create index if not exists distractions_session_id_idx on public.distractions(session_id);

alter table public.distractions enable row level security;

-- Allow access via join on focus_sessions owned by the user
create policy "distractions: select via session" on public.distractions
  for select using (
    exists (
      select 1 from public.focus_sessions s
      where s.id = distractions.session_id
        and s.user_id = auth.uid()
    )
  );

create policy "distractions: insert via session" on public.distractions
  for insert with check (
    exists (
      select 1 from public.focus_sessions s
      where s.id = distractions.session_id
        and s.user_id = auth.uid()
    )
  );

-- ── USER STATS ───────────────────────────────────────────────────
create table if not exists public.user_stats (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  xp               integer not null default 0,
  level            integer not null default 0,
  streak           integer not null default 0,
  last_active_date date
);

alter table public.user_stats enable row level security;

create policy "stats: select own" on public.user_stats
  for select using (auth.uid() = user_id);

create policy "stats: insert own" on public.user_stats
  for insert with check (auth.uid() = user_id);

create policy "stats: update own" on public.user_stats
  for update using (auth.uid() = user_id);

-- ── AUTO-CREATE USER STATS ROW ON SIGNUP ─────────────────────────
-- This trigger creates a user_stats row automatically
-- when a new user signs up via Supabase Auth.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.user_stats (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
