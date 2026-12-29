-- Saves an imported history in one transaction, as separate requests could leave
-- half of it behind. It runs with the caller's own permissions.
create function public.import_history(
  new_matches jsonb, new_role_levels jsonb, new_clan_tags text[], new_started_on date, new_hours_played numeric
) returns void
language sql security invoker set search_path = '' as $$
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

  insert into public.player_progress as here (started_on, hours_played) values (new_started_on, new_hours_played)
  on conflict (user_id) do update set
    started_on = coalesce(here.started_on, excluded.started_on),
    hours_played = coalesce(here.hours_played, excluded.hours_played);
$$;

revoke all on function public.import_history(jsonb, jsonb, text[], date, numeric) from public, anon;
grant execute on function public.import_history(jsonb, jsonb, text[], date, numeric) to authenticated;
