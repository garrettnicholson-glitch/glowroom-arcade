-- Card guards, login treats and the bank machine. Adds to what is there; nobody's money is changed.
alter table public.poker_players
  add column stats jsonb not null default '{}', add column guard text,
  add column pan int not null default 0, add column pan_at timestamptz, add column gift_day date, add column atm_at timestamptz;

create function public.poker_card(r public.poker_players) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('name', r.name, 'money', r.money, 'hands', r.hands, 'stats', r.stats, 'guard', r.guard, 'pan', r.pan,
     'pan_in', coalesce(greatest(0, ceil(extract(epoch from r.pan_at + interval '8 hours' - now()))), 0),
     'atm_in', coalesce(greatest(0, ceil(extract(epoch from r.atm_at + interval '30 minutes' - now()))), 0),
     'gift', (now() at time zone 'America/Toronto')::date <= date '2027-01-01' and r.gift_day is distinct from (now() at time zone 'America/Toronto')::date) $$;

create or replace function public.poker_create(p_code text, p_name text) returns jsonb language sql set search_path = '' as
$$ insert into public.poker_players as p (code_hash, name) values (public.poker_hash(p_code), p_name)
   returning public.poker_card(p) || jsonb_build_object('id', p.id, 'look', p.look) $$;

create or replace function public.poker_auth(p_code text, p_kind text) returns jsonb language plpgsql set search_path = '' as
$$ declare r public.poker_players; begin
  if p_kind is null then select * into r from public.poker_players where code_hash = public.poker_hash(p_code);
  else update public.poker_players set playing = p_kind, playing_at = now() where code_hash = public.poker_hash(p_code) returning * into r; end if;
  if r.id is null then return null; end if;
  return public.poker_card(r) || jsonb_build_object('id', r.id, 'look', r.look);
end $$;

create or replace function public.poker_get(p_table text) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('state', t.state, 'version', t.version,
     'seen', coalesce((select jsonb_object_agg(p.id, coalesce(floor(extract(epoch from p.playing_at) * 1000), 0)) from public.poker_players p where p.id = any (t.pids) and p.playing = t.kind), '{}'),
     'cash', coalesce((select jsonb_object_agg(p.id, p.money) from public.poker_players p where p.id = any (t.pids)), '{}'))
   from public.poker_tables t where t.id = p_table $$;

create or replace function public.poker_commit(p_table text, p_kind text, p_version int, p_state jsonb, p_deltas jsonb, p_pids uuid[]) returns boolean language plpgsql set search_path = '' as
$$ declare e jsonb; begin
  if p_version = 0 then
    insert into public.poker_tables (id, kind, version, state, pids) values (p_table, p_kind, 1, p_state, p_pids) on conflict do nothing;
  else
    update public.poker_tables set version = version + 1, state = p_state, pids = p_pids, updated_at = now() where id = p_table and version = p_version;
  end if;
  if not found then return false; end if;
  for e in select * from jsonb_array_elements(p_deltas) loop
    update public.poker_players p set money = greatest(0, p.money + (e->>'d')::bigint),
      hands = p.hands + case when coalesce((e->>'x')::boolean, false) then 0 else 1 end,
      stats = p.stats || coalesce((select jsonb_object_agg(k.key, coalesce((p.stats->>k.key)::int, 0) + k.value::int) from jsonb_each_text(coalesce(e->'s', '{}')) k), '{}')
      where p.id = (e->>'pid')::uuid;
  end loop;
  return true;
end $$;

-- every treat checks its own clock in the same step that pays it, so tapping twice only pays once
create function public.poker_reward(p_id uuid, p_what text) returns jsonb language plpgsql set search_path = '' as
$$ declare got int; full_pan boolean; day date := (now() at time zone 'America/Toronto')::date; begin
  if p_what = 'brownie' then
    got := 50 + floor(random() * 11)::int * 10;
    update public.poker_players set pan = (pan + 1) % 6, pan_at = now(), money = money + got + case when pan = 5 then 500 else 0 end,
      stats = case when pan = 5 then stats || jsonb_build_object('ticket', coalesce((stats->>'ticket')::int, 0) + 1) else stats end
      where id = p_id and (pan_at is null or pan_at <= now() - interval '8 hours') returning pan = 0 into full_pan;
    if not found then return null; end if;
    return jsonb_build_object('got', got + case when full_pan then 500 else 0 end, 'ticket', full_pan);
  elsif p_what = 'gift' then
    got := 100 + floor(random() * 9)::int * 50;
    update public.poker_players set gift_day = day, money = money + got where id = p_id and day <= date '2027-01-01' and gift_day is distinct from day;
  elsif p_what = 'atm' then
    got := 200;
    update public.poker_players set atm_at = now(), money = money + got where id = p_id and money < 50 and (atm_at is null or atm_at <= now() - interval '30 minutes');
  else return null; end if;
  if not found then return null; end if;
  return jsonb_build_object('got', got);
end $$;

create or replace function public.poker_me(p_code text, p_here boolean default false) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare r public.poker_players; begin
  if p_here then update public.poker_players set playing = 'bots', playing_at = now() where code_hash = public.poker_hash(p_code); end if;
  select * into r from public.poker_players where code_hash = public.poker_hash(p_code);
  if r.id is null then return null; end if;
  return public.poker_card(r) || jsonb_build_object('place', case when r.hands > 0 then (select count(*) + 1 from public.poker_players where hands > 0 and money > r.money) end);
end $$;

revoke execute on function public.poker_card(public.poker_players), public.poker_reward(uuid, text) from public, anon, authenticated;
grant execute on function public.poker_card(public.poker_players), public.poker_reward(uuid, text) to service_role;
