-- The hours played are those of a day: counted up to today, the hours a day would
-- fall on their own. Those already here came from a workbook, with its last match.
alter table public.player_progress add column hours_on date;
update public.player_progress as progress
set hours_on = (select max(date) from public.matches where user_id = progress.user_id)
where hours_played is not null;

drop function public.import_history(jsonb, jsonb, jsonb, text[], date, numeric);

create function public.import_history(
  moves jsonb, new_matches jsonb, new_role_levels jsonb, new_clan_tags text[], new_started_on date, new_hours_played numeric,
  new_hours_on date
) returns void
language sql security invoker set search_path = '' as $$
  update public.matches set match = move."to"
  from jsonb_to_recordset(moves) as move ("from" integer, "to" integer)
  where user_id = (select auth.uid()) and match = move."from";

  insert into public.matches
  select row.*
  from jsonb_array_elements(new_matches) as element,
    jsonb_populate_record(null::public.matches, element || jsonb_build_object(
      'id', gen_random_uuid(), 'user_id', (select auth.uid()), 'created_at', now()
    )) as row
  on conflict (user_id, match) do nothing;

  insert into public.role_levels (role, level, reached_on)
  select role, level, reached_on from jsonb_to_recordset(new_role_levels) as (role text, level smallint, reached_on date)
  on conflict (user_id, role) do nothing;

  insert into public.clan_tags (tag) select unnest(new_clan_tags) on conflict (user_id, tag) do nothing;

  insert into public.player_progress as here (started_on, hours_played, hours_on)
  values (new_started_on, new_hours_played, new_hours_on)
  on conflict (user_id) do update set
    started_on = coalesce(here.started_on, excluded.started_on),
    hours_played = coalesce(here.hours_played, excluded.hours_played),
    hours_on = coalesce(here.hours_on, excluded.hours_on);
$$;

revoke all on function public.import_history(jsonb, jsonb, jsonb, text[], date, numeric, date) from public, anon;
grant execute on function public.import_history(jsonb, jsonb, jsonb, text[], date, numeric, date) to authenticated;

-- In one transaction, or a failure could leave the levels deleted.
create function public.save_progress(
  new_started_on date, new_hours_played numeric, new_hours_on date, new_role_levels jsonb
) returns void
language sql security invoker set search_path = '' as $$
  delete from public.role_levels where user_id = (select auth.uid());

  insert into public.role_levels (role, level, reached_on)
  select role, level, reached_on from jsonb_to_recordset(new_role_levels) as (role text, level smallint, reached_on date);

  insert into public.player_progress (started_on, hours_played, hours_on) values (new_started_on, new_hours_played, new_hours_on)
  on conflict (user_id) do update set
    started_on = excluded.started_on, hours_played = excluded.hours_played, hours_on = excluded.hours_on;
$$;

revoke all on function public.save_progress(date, numeric, date, jsonb) from public, anon;
grant execute on function public.save_progress(date, numeric, date, jsonb) to authenticated;
