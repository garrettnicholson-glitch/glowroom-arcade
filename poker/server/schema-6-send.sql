-- Send money to a buddy who is broke. Money only moves from one bankroll to another, so none is made up.
create table public.poker_sends (
  id bigint generated always as identity primary key,
  from_id uuid not null references public.poker_players(id) on delete cascade,
  from_name text not null,
  to_id uuid not null references public.poker_players(id) on delete cascade,
  amount int not null check (amount between 10 and 500),
  at timestamptz not null default now(),
  seen boolean not null default false
);
create index poker_sends_to on public.poker_sends (to_id) where not seen;
alter table public.poker_sends enable row level security; revoke all on public.poker_sends from anon, authenticated; -- only the functions below touch it

-- who you could help: players under $100, most recently active first
create function public.poker_broke(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as
$$ declare me uuid; begin
  select id into me from public.poker_players where code_hash = public.poker_hash(p_code); if me is null then return '[]'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'money', p.money) order by p.playing_at desc nulls last, p.created_at desc)
    from (select * from public.poker_players where id <> me and money < 100 and (hands > 0 or playing_at > now() - interval '7 days') order by playing_at desc nulls last limit 20) p), '[]');
end $$;

create function public.poker_send(p_code text, p_to uuid, p_amount int) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare me public.poker_players; them public.poker_players; tied bigint; begin
  if p_amount is null or p_amount < 10 or p_amount > 500 then return jsonb_build_object('say', 'You can send $10 to $500 at a time.'); end if;
  select * into me from public.poker_players where code_hash = public.poker_hash(p_code); if me.id is null then return jsonb_build_object('say', 'That player code does not exist.'); end if;
  if me.id = p_to then return jsonb_build_object('say', 'You cannot send money to yourself.'); end if;
  perform 1 from public.poker_players where id in (me.id, p_to) order by id for update; -- both rows, always in the same order
  select * into me from public.poker_players where id = me.id; select * into them from public.poker_players where id = p_to;
  if them.id is null then return jsonb_build_object('say', 'That player is gone.'); end if;
  if them.money >= 100 then return jsonb_build_object('say', them.name || ' is not broke any more. They have $' || them.money || '.'); end if;
  select coalesce(sum(case when t.state->>'phase' not in ('idle', 'done') and (s->>'in')::boolean then (s->>'start')::bigint else (s->>'stack')::bigint end + coalesce((s->>'add')::bigint, 0)), 0)
    into tied from public.poker_tables t, jsonb_array_elements(t.state->'seats') s where t.kind = 'real' and t.pids @> array[me.id] and s->>'pid' = me.id::text;
  if me.money - tied < p_amount then return jsonb_build_object('say', case when tied > 0 then 'The rest of your cash is on the poker table.' else 'You only have $' || greatest(0, me.money - tied) || '.' end); end if;
  update public.poker_players set money = money - p_amount where id = me.id returning * into me;
  update public.poker_players set money = money + p_amount where id = them.id returning * into them;
  insert into public.poker_sends (from_id, from_name, to_id, amount) values (me.id, me.name, them.id, p_amount);
  return jsonb_build_object('money', me.money, 'to', them.name, 'their', them.money, 'me', public.poker_card(me));
end $$;

-- money your buddies sent you that you haven't been told about yet; telling you marks it seen
create function public.poker_inbox(p_code text) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare me uuid; got jsonb; begin
  select id into me from public.poker_players where code_hash = public.poker_hash(p_code); if me is null then return '[]'; end if;
  with s as (update public.poker_sends set seen = true where to_id = me and not seen returning from_name, amount, at)
  select coalesce(jsonb_agg(jsonb_build_object('from', from_name, 'amount', amount) order by at), '[]') into got from s;
  return got;
end $$;

revoke execute on function public.poker_broke(text), public.poker_send(text, uuid, int), public.poker_inbox(text) from public;
grant execute on function public.poker_broke(text), public.poker_send(text, uuid, int), public.poker_inbox(text) to anon, authenticated;
