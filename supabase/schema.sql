-- Plak dit in Supabase > SQL Editor en druk op Run.
create table if not exists public.escape_games (
  code text primary key,
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.escape_players (
  id text primary key,
  code text not null references public.escape_games(code) on delete cascade,
  data jsonb not null default '{}'::jsonb
);
create index if not exists escape_players_code on public.escape_players(code);

alter table public.escape_games enable row level security;
alter table public.escape_players enable row level security;

-- Feestspel zonder accounts: iedereen met de publishable key kan in DEZE twee tabellen
-- lezen en schrijven. Gebruik daarom bijnamen en zet er niets gevoeligs in.
grant select, insert, update on public.escape_games, public.escape_players to anon;

drop policy if exists escape_games_all on public.escape_games;
create policy escape_games_all on public.escape_games for all to anon using (true) with check (true);
drop policy if exists escape_players_all on public.escape_players;
create policy escape_players_all on public.escape_players for all to anon using (true) with check (true);

-- Opruimen na het feest:
-- delete from public.escape_games;
