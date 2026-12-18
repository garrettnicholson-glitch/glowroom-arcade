-- The slot machine now takes a bet and has no daily limit. The reels are picked here, and chips sitting on the real-people
-- table can't be bet. Pays must match REELS in poker/goods.js (the tests compare them).
create function public.poker_pull(p_code text, p_stake int) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare
  r public.poker_players; stops text[] := array['steak','steak','steak','steak','steak','axe','axe','axe','axe','axe','truck','truck','truck','truck','gun','gun','gun','bear','bear','eagle'];
  a text := stops[1 + floor(random() * 20)::int]; b text := stops[1 + floor(random() * 20)::int]; c text := stops[1 + floor(random() * 20)::int];
  hit text; mult int := 0; tied bigint;
begin
  if p_stake not in (5, 10, 25, 50) or p_stake is null then return jsonb_build_object('say', 'That is not a bet.'); end if;
  select * into r from public.poker_players where code_hash = public.poker_hash(p_code) for update;
  if r.id is null then return jsonb_build_object('say', 'That player code does not exist.'); end if;
  if r.spin_at > clock_timestamp() - interval '1500 milliseconds' then return jsonb_build_object('say', 'Easy there. Let it stop first.'); end if;
  select coalesce(sum(case when t.state->>'phase' not in ('idle', 'done') and (s->>'in')::boolean then (s->>'start')::bigint else (s->>'stack')::bigint end + coalesce((s->>'add')::bigint, 0)), 0)
    into tied from public.poker_tables t, jsonb_array_elements(t.state->'seats') s where t.kind = 'real' and t.pids @> array[r.id] and s->>'pid' = r.id::text;
  if r.money - tied < p_stake then return jsonb_build_object('say', case when tied > 0 then 'The rest of your cash is on the poker table.' else 'You need $' || p_stake || ' for that bet.' end); end if;
  if a = b or a = c then hit := a; elsif b = c then hit := b; end if;
  if a = b and b = c then mult := case a when 'steak' then 4 when 'axe' then 5 when 'truck' then 7 when 'gun' then 15 when 'bear' then 30 else 100 end;
  elsif hit is not null then mult := case hit when 'steak' then 1 when 'axe' then 1 when 'truck' then 2 when 'gun' then 2 when 'bear' then 3 else 5 end; end if;
  update public.poker_players p set spin_at = clock_timestamp(), money = p.money - p_stake + p_stake * mult where p.id = r.id returning * into r;
  return jsonb_build_object('r', jsonb_build_array(a, b, c), 'paid', p_stake * mult, 'money', r.money, 'me', public.poker_card(r));
end $$;
revoke execute on function public.poker_pull(text, int) from public;
grant execute on function public.poker_pull(text, int) to anon, authenticated;
