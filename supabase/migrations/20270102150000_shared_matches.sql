-- A note is the player's own, also when they share their matches. Row Level
-- Security decides on whole rows, so the column is read only through a function.
-- A column added later needs its own grant.
revoke select on public.matches from authenticated;
do $$
begin
  execute (
    select format('grant select (%s) on public.matches to authenticated', string_agg(quote_ident(column_name), ', '))
    from information_schema.columns
    where table_schema = 'public' and table_name = 'matches' and column_name <> 'note'
  );
end
$$;

-- Nothing for an owner who is not the caller. It reads what the caller cannot, so
-- it runs as its owner.
create function public.notes_of(owner uuid) returns table (match integer, note text)
language sql stable security definer set search_path = '' as $$
  select m.match, m.note from public.matches m
  where m.user_id = owner and owner = (select auth.uid()) and private.is_member(owner) and m.note is not null
$$;

-- The other members who share. Row Level Security leaves out everybody else.
create function public.players()
returns table (id uuid, name text, matches bigint, won bigint, kills bigint, deaths bigint, last_played date)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.name, count(m.match), count(m.match) filter (where left(m.result, 1) > right(m.result, 1)),
    coalesce(sum(m.infantry_kills), 0), coalesce(sum(m.deaths), 0), max(m.date)
  from public.profiles p left join public.matches m on m.user_id = p.id
  where p.id <> (select auth.uid())
  group by p.id
$$;

revoke all on function public.notes_of(uuid), public.players() from public, anon;
grant execute on function public.notes_of(uuid), public.players() to authenticated;
