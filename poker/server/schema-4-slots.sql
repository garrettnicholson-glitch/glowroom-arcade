-- The slot machine. Free to pull; what it pays comes out of the same $500 a day the house is good for.
alter table public.poker_players add column spin_at timestamptz;
create function public.poker_spin(p_id uuid, p_win int) returns jsonb language plpgsql set search_path = '' as
$$ declare today date := (now() at time zone 'America/Toronto')::date; won int; pay int; begin
  select case when house_day = today then house_won else 0 end into won from public.poker_players
    where id = p_id and (spin_at is null or spin_at <= now() - interval '1500 milliseconds') for update;
  if not found then return null; end if;
  pay := least(greatest(p_win, 0), greatest(0, 500 - won));
  update public.poker_players set spin_at = now(), money = money + pay, house_day = today, house_won = won + pay where id = p_id;
  return jsonb_build_object('paid', pay);
end $$;
revoke execute on function public.poker_spin(uuid, int) from public, anon, authenticated;
grant execute on function public.poker_spin(uuid, int) to service_role;
