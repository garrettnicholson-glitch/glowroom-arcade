-- Poker money and tables. Players and tables can only be touched by the server function;
-- the public key can call just the three read-only helpers at the bottom.
create table public.poker_players (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  name text not null check (name ~ '^[A-Z]{3}$' and name <> all (array['ASS','SEX','FUK','FCK','FUC','CUM','TIT','DIK','DCK','FAG','NIG','KKK','WTF'])),
  look int not null default floor(random() * 8),
  money bigint not null default 1000 check (money >= 0),
  hands int not null default 0,
  playing text check (playing in ('bots','real')),
  playing_at timestamptz,
  created_at timestamptz not null default now()
);
create index poker_players_money on public.poker_players (money desc);
create index poker_players_playing on public.poker_players (playing_at);
create table public.poker_tables (
  id text primary key,
  kind text not null check (kind in ('bots','real')),
  version int not null,
  state jsonb not null,
  pids uuid[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.poker_players enable row level security;
alter table public.poker_tables enable row level security;
revoke all on public.poker_players, public.poker_tables from anon, authenticated;

create function public.poker_hash(p_code text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(upper(p_code), 'UTF8')), 'hex') $$;

create function public.poker_create(p_code text, p_name text) returns jsonb language sql set search_path = '' as
$$ insert into public.poker_players (code_hash, name) values (public.poker_hash(p_code), p_name)
   returning jsonb_build_object('id', id, 'name', name, 'money', money, 'look', look) $$;

create function public.poker_auth(p_code text, p_kind text) returns jsonb language plpgsql set search_path = '' as
$$ declare r public.poker_players; begin
  if p_kind is null then select * into r from public.poker_players where code_hash = public.poker_hash(p_code);
  else update public.poker_players set playing = p_kind, playing_at = now() where code_hash = public.poker_hash(p_code) returning * into r; end if;
  if r.id is null then return null; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'money', r.money, 'look', r.look);
end $$;

create function public.poker_get(p_table text) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('state', t.state, 'version', t.version, 'seen', coalesce(
     (select jsonb_object_agg(p.id, coalesce(floor(extract(epoch from p.playing_at) * 1000), 0)) from public.poker_players p where p.id = any (t.pids) and p.playing = t.kind), '{}'))
   from public.poker_tables t where t.id = p_table $$;

-- saves a table and pays everyone in one step, and only if nobody else saved it first
create function public.poker_commit(p_table text, p_kind text, p_version int, p_state jsonb, p_deltas jsonb, p_pids uuid[]) returns boolean language plpgsql set search_path = '' as
$$ begin
  if p_version = 0 then
    insert into public.poker_tables (id, kind, version, state, pids) values (p_table, p_kind, 1, p_state, p_pids) on conflict do nothing;
  else
    update public.poker_tables set version = version + 1, state = p_state, pids = p_pids, updated_at = now() where id = p_table and version = p_version;
  end if;
  if not found then return false; end if;
  update public.poker_players p set money = greatest(0, p.money + d.d), hands = p.hands + 1
    from (select (e->>'pid')::uuid as pid, sum((e->>'d')::bigint) as d from jsonb_array_elements(p_deltas) e group by 1) d where p.id = d.pid;
  return true;
end $$;

-- public helpers
create function public.poker_me(p_code text, p_here boolean default false) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare r public.poker_players; begin
  if p_here then update public.poker_players set playing = 'bots', playing_at = now() where code_hash = public.poker_hash(p_code); end if;
  select * into r from public.poker_players where code_hash = public.poker_hash(p_code);
  if r.id is null then return null; end if;
  return jsonb_build_object('name', r.name, 'money', r.money, 'hands', r.hands, 'place', case when r.hands > 0 then (select count(*) + 1 from public.poker_players where hands > 0 and money > r.money) end);
end $$;
create function public.poker_lobby() returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('bots', count(*) filter (where playing = 'bots'), 'real', coalesce(jsonb_agg(name order by name) filter (where playing = 'real'), '[]'))
   from public.poker_players where playing_at > now() - interval '45 seconds' $$;
create function public.poker_top(p_n int default 10) returns table (name text, money bigint, hands int) language sql stable security definer set search_path = '' as
$$ select p.name, p.money, p.hands from public.poker_players p where p.hands > 0 order by p.money desc, p.hands, p.created_at limit least(greatest(p_n, 1), 50) $$;

revoke execute on function public.poker_hash(text), public.poker_create(text,text), public.poker_auth(text,text), public.poker_get(text), public.poker_commit(text,text,int,jsonb,jsonb,uuid[]) from public, anon, authenticated;
revoke execute on function public.poker_me(text,boolean), public.poker_lobby(), public.poker_top(int) from public;
grant execute on function public.poker_hash(text), public.poker_create(text,text), public.poker_auth(text,text), public.poker_get(text), public.poker_commit(text,text,int,jsonb,jsonb,uuid[]) to service_role;
grant execute on function public.poker_me(text,boolean), public.poker_lobby(), public.poker_top(int) to anon, authenticated;
grant select, insert, update on public.poker_players, public.poker_tables to service_role;
