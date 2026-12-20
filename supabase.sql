-- Run once in Supabase: SQL Editor -> New query -> paste -> Run
create table if not exists public.coach_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- Lock it down: no public access. The app uses your secret/service_role key on the server, which bypasses RLS.
alter table public.coach_state enable row level security;
