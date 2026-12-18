-- Log in from any device with your three letters and a four digit PIN. Existing players keep their money and pick a PIN once.
-- Names have to be unique before this runs. PINs are only ever stored hashed. To clear a forgotten one:
--   update public.poker_players set pin_hash = null, pin_fails = 0, pin_lock = null where name = 'XYZ';
create unique index poker_players_name on public.poker_players (name);
alter table public.poker_players add column pin_hash text, add column pin_fails int not null default 0, add column pin_lock timestamptz;
create table public.poker_devices ( -- every phone or computer that logged in holds its own secret code
  code_hash text primary key,
  player_id uuid not null references public.poker_players (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index poker_devices_player on public.poker_devices (player_id);
alter table public.poker_devices enable row level security;
revoke all on public.poker_devices from anon, authenticated;
grant select on public.poker_devices to service_role;

create function public.poker_pid(p_code text) returns uuid language sql stable set search_path = '' as
$$ select id from public.poker_players where code_hash = public.poker_hash(p_code)
   union all select player_id from public.poker_devices where code_hash = public.poker_hash(p_code) limit 1 $$;
-- everything that looked a player up by their first code now accepts any of their devices
do $do$ declare f record; d text; n int := 0; begin
  for f in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('poker_auth', 'poker_me', 'poker_pull') loop
    d := replace(pg_get_functiondef(f.oid), 'code_hash = public.poker_hash(p_code)', 'id = public.poker_pid(p_code)');
    if d like '%code_hash%' or d not like '%poker_pid%' then raise exception 'unexpected function body'; end if;
    execute d; n := n + 1;
  end loop;
  if n <> 3 then raise exception 'expected 3 functions, found %', n; end if;
end $do$;

create or replace function public.poker_card(r public.poker_players) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('name', r.name, 'money', r.money, 'hands', r.hands, 'stats', r.stats, 'guard', r.guard, 'pan', r.pan, 'pin', r.pin_hash is not null,
     'pan_in', coalesce(greatest(0, ceil(extract(epoch from r.pan_at + interval '8 hours' - now()))), 0),
     'atm_in', coalesce(greatest(0, ceil(extract(epoch from r.atm_at + interval '30 minutes' - now()))), 0),
     'house_left', greatest(0, 500 - case when r.house_day = (now() at time zone 'America/Toronto')::date then r.house_won else 0 end),
     'gift', (now() at time zone 'America/Toronto')::date <= date '2027-01-01' and r.gift_day is distinct from (now() at time zone 'America/Toronto')::date) $$;

create function public.poker_badpin(p_pin text) returns text language sql immutable set search_path = '' as
$$ select case when p_pin is null or p_pin !~ '^[0-9]{4}$' then 'The PIN is four numbers.' when p_pin ~ '^(.)\1{3}$' or p_pin in ('1234', '4321') then 'Too easy to guess. Pick a better PIN.' end $$;

-- p_new false: log in, or say the name is free. p_new true: start a new player.
create function public.poker_enter(p_name text, p_pin text, p_new boolean default false) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare r public.poker_players; nm text := upper(coalesce(p_name, '')); code text; b bytea; fails int; mins int; begin
  if nm !~ '^[A-Z]{3}$' then return jsonb_build_object('say', 'Use three letters.'); end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then return jsonb_build_object('say', 'The PIN is four numbers.'); end if;
  b := extensions.gen_random_bytes(12);
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 32, 1), '') into code from generate_series(0, 11) i;
  select * into r from public.poker_players where name = nm for update;
  if r.id is null then
    if not coalesce(p_new, false) then return jsonb_build_object('missing', true); end if;
    if public.poker_badpin(p_pin) is not null then return jsonb_build_object('say', public.poker_badpin(p_pin)); end if;
    begin
      insert into public.poker_players (code_hash, name, pin_hash) values (public.poker_hash(code), nm, extensions.crypt(p_pin, extensions.gen_salt('bf', 8))) returning * into r;
    exception when check_violation then return jsonb_build_object('say', 'Try three different letters.');
      when unique_violation then return jsonb_build_object('say', 'Somebody just took ' || nm || '. Try three different letters.'); end;
    return jsonb_build_object('code', code, 'me', public.poker_card(r));
  end if;
  if r.pin_hash is null then return jsonb_build_object('say', nm || ' is taken and has no PIN yet. If that is you, open poker on the phone or computer you usually play on and pick a PIN there first.'); end if;
  if r.pin_lock > now() then return jsonb_build_object('say', 'Too many wrong PINs for ' || nm || '. Try again in ' || ceil(extract(epoch from r.pin_lock - now()) / 60) || ' min.'); end if;
  if extensions.crypt(p_pin, r.pin_hash) <> r.pin_hash then
    fails := r.pin_fails + 1; mins := case when fails >= 5 then least(1440, 5 * 2 ^ least(fails - 5, 10))::int end;
    update public.poker_players set pin_fails = fails, pin_lock = case when mins is not null then now() + make_interval(mins => mins) end where id = r.id;
    return jsonb_build_object('say', case when mins is not null then 'Wrong PIN. ' || nm || ' is locked for ' || mins || ' min.' else 'Wrong PIN for ' || nm || '. ' || (5 - fails) || case when fails = 4 then ' try' else ' tries' end || ' left.' end);
  end if;
  update public.poker_players set pin_fails = 0, pin_lock = null where id = r.id;
  insert into public.poker_devices (code_hash, player_id) values (public.poker_hash(code), r.id);
  delete from public.poker_devices where player_id = r.id and code_hash in (select d.code_hash from public.poker_devices d where d.player_id = r.id order by d.created_at desc offset 20);
  return jsonb_build_object('code', code, 'me', public.poker_card(r));
end $$;

create function public.poker_setpin(p_code text, p_pin text) returns jsonb language plpgsql security definer set search_path = '' as
$$ declare r public.poker_players; begin
  if public.poker_badpin(p_pin) is not null then return jsonb_build_object('say', public.poker_badpin(p_pin)); end if;
  update public.poker_players set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), pin_fails = 0, pin_lock = null where id = public.poker_pid(p_code) returning * into r;
  if r.id is null then return jsonb_build_object('say', 'Log in first.'); end if;
  return jsonb_build_object('me', public.poker_card(r));
end $$;
revoke execute on function public.poker_pid(text), public.poker_badpin(text) from public, anon, authenticated;
grant execute on function public.poker_pid(text) to service_role;
revoke execute on function public.poker_enter(text, text, boolean), public.poker_setpin(text, text) from public;
grant execute on function public.poker_enter(text, text, boolean), public.poker_setpin(text, text) to anon, authenticated;
