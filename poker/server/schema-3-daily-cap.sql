-- You can win up to $500 a day (Ontario time) off the computers. Losing to them is still free. Adds two columns; no balances change.
alter table public.poker_players add column house_day date, add column house_won int not null default 0;

create or replace function public.poker_card(r public.poker_players) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('name', r.name, 'money', r.money, 'hands', r.hands, 'stats', r.stats, 'guard', r.guard, 'pan', r.pan,
     'pan_in', coalesce(greatest(0, ceil(extract(epoch from r.pan_at + interval '8 hours' - now()))), 0),
     'atm_in', coalesce(greatest(0, ceil(extract(epoch from r.atm_at + interval '30 minutes' - now()))), 0),
     'house_left', greatest(0, 500 - case when r.house_day = (now() at time zone 'America/Toronto')::date then r.house_won else 0 end),
     'gift', (now() at time zone 'America/Toronto')::date <= date '2027-01-01' and r.gift_day is distinct from (now() at time zone 'America/Toronto')::date) $$;

create or replace function public.poker_commit(p_table text, p_kind text, p_version int, p_state jsonb, p_deltas jsonb, p_pids uuid[]) returns boolean language plpgsql set search_path = '' as
$$ declare e jsonb; d bigint; today date := (now() at time zone 'America/Toronto')::date; won int; begin
  if p_version = 0 then
    insert into public.poker_tables (id, kind, version, state, pids) values (p_table, p_kind, 1, p_state, p_pids) on conflict do nothing;
  else
    update public.poker_tables set version = version + 1, state = p_state, pids = p_pids, updated_at = now() where id = p_table and version = p_version;
  end if;
  if not found then return false; end if;
  for e in select * from jsonb_array_elements(p_deltas) loop
    d := (e->>'d')::bigint;
    if p_kind = 'bots' and d > 0 then -- the house pays out only so much a day
      select case when p.house_day = today then p.house_won else 0 end into won from public.poker_players p where p.id = (e->>'pid')::uuid for update;
      d := least(d, greatest(0, 500 - coalesce(won, 0)));
      update public.poker_players p set house_day = today, house_won = coalesce(won, 0) + d where p.id = (e->>'pid')::uuid;
    end if;
    update public.poker_players p set money = greatest(0, p.money + d),
      hands = p.hands + case when coalesce((e->>'x')::boolean, false) then 0 else 1 end,
      stats = p.stats || coalesce((select jsonb_object_agg(k.key, coalesce((p.stats->>k.key)::int, 0) + k.value::int) from jsonb_each_text(coalesce(e->'s', '{}')) k), '{}')
      where p.id = (e->>'pid')::uuid;
  end loop;
  return true;
end $$;
