-- Plak dit in Supabase > SQL Editor en druk op Run. Werkt ook in een bestaand project.
--
-- Beveiliging: de tabellen staan in een apart schema dat de API niet aanbiedt.
-- De app kan alleen de vier functies hieronder aanroepen.
--
-- Had je het v1.0-schema al uitgevoerd? Verwijder dan de oude, open tabellen:
--   drop table if exists public.escape_players, public.escape_games;

create schema if not exists escape_private;
revoke all on schema escape_private from public, anon, authenticated;

create table if not exists escape_private.games (
  code text primary key,
  host_hash text not null,
  state jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists escape_private.players (
  code text not null references escape_private.games(code) on delete cascade,
  id text not null,
  token_hash text not null,
  data jsonb not null,
  primary key (code, id)
);
alter table escape_private.games enable row level security;
alter table escape_private.players enable row level security;

create or replace function public.escape_create(p_code text, p_token text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_code is null or p_code !~ '^[A-Z2-9]{8}$' or coalesce(length(p_token), 0) < 32 then
    raise exception 'ongeldige aanvraag';
  end if;
  delete from escape_private.games where created_at < now() - interval '14 days';
  if (select count(*) from escape_private.games) >= 200 then
    raise exception 'te veel spellen, ruim eerst op';
  end if;
  insert into escape_private.games (code, host_hash, state)
  values (p_code, md5(p_token), '{"phase":"lobby","room":0}'::jsonb);
end $$;

create or replace function public.escape_load(p_code text)
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'state', g.state,
    'players', coalesce((select jsonb_agg(p.data || jsonb_build_object('id', p.id) order by p.id)
                         from escape_private.players p where p.code = g.code), '[]'::jsonb))
  from escape_private.games g where g.code = p_code
$$;

-- Alleen de spelleider of een aangemelde speler van dit spel mag het spel verder zetten.
create or replace function public.escape_state(p_code text, p_token text, p_state jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_state is null or jsonb_typeof(p_state) <> 'object' or length(p_state::text) > 500 then
    raise exception 'ongeldige aanvraag';
  end if;
  update escape_private.games g set state = p_state
  where g.code = p_code
    and (g.host_hash = md5(p_token)
         or exists (select 1 from escape_private.players p where p.code = g.code and p.token_hash = md5(p_token)));
  if not found then raise exception 'geen toegang'; end if;
end $$;

-- Een speler kan alleen worden aangepast door de telefoon die hem heeft aangemaakt.
create or replace function public.escape_player(p_code text, p_token text, p_id text, p_data jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_id !~ '^[a-z0-9]{8,24}$' or coalesce(length(p_token), 0) < 32
     or p_data is null or length(p_data::text) > 2000
     or jsonb_typeof(p_data) is distinct from 'object'
     or jsonb_typeof(p_data->'name') is distinct from 'string'
     or length(p_data->>'name') not between 1 and 20
     or coalesce(p_data->>'level', '') !~ '^[0-3]$'
     or jsonb_typeof(p_data->'input') is distinct from 'object' then
    raise exception 'ongeldige aanvraag';
  end if;
  perform 1 from escape_private.games where code = p_code for update;
  if not found then raise exception 'spel niet gevonden'; end if;
  update escape_private.players set data = p_data
  where code = p_code and id = p_id and token_hash = md5(p_token);
  if found then return; end if;
  if (select count(*) from escape_private.players where code = p_code) >= 30 then
    raise exception 'dit spel is vol';
  end if;
  insert into escape_private.players (code, id, token_hash, data)
  values (p_code, p_id, md5(p_token), p_data);
end $$;

revoke all on function public.escape_create(text, text), public.escape_load(text),
  public.escape_state(text, text, jsonb), public.escape_player(text, text, text, jsonb) from public;
grant execute on function public.escape_create(text, text), public.escape_load(text),
  public.escape_state(text, text, jsonb), public.escape_player(text, text, text, jsonb) to anon;

notify pgrst, 'reload schema';

-- Opruimen na het feest:
-- delete from escape_private.games;
