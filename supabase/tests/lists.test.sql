-- The lists a match draws from: read by every member, changed by the administrator
-- alone, and never at odds with the matches.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anna@test.local', now()),
  ('cccccccc-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carl@test.local', now()),
  ('dddddddd-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dora@test.local', now());
-- What is in the database must not matter. The rollback brings it back.
delete from public.profiles;
insert into public.allowlist (email) values ('anna@test.local'), ('dora@test.local');
insert into public.profiles (id, name, is_admin) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'Anna', false), ('dddddddd-0000-4000-8000-000000000000', 'Dora', true);
insert into public.maps (name, kind) values ('Atlantis Day', 'beach'), ('Unused Day', 'beach');
insert into public.types (name, kind) values ('Atlantis type', 'Warfare');
insert into public.parties (name, kind) values ('Atlantis party', 'Allies');
insert into public.roles (name, kind) values ('Atlantis role', 'Infantry');
insert into public.matches (user_id, match, date, map, type, party, role, result, infantry_kills, deaths) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 1, '2026-01-01', 'Atlantis Day', 'Atlantis type', 'Atlantis party', 'Atlantis role', '5-0', 10, 5);
insert into public.role_levels (user_id, role, level) values ('aaaaaaaa-0000-4000-8000-000000000000', 'Atlantis role', 3);

create temporary table lists (name text, field text, used text) on commit drop;
insert into lists values ('maps', 'map', 'Atlantis Day'), ('types', 'type', 'Atlantis type'), ('parties', 'party', 'Atlantis party'), ('roles', 'role', 'Atlantis role');
grant select on lists to authenticated;

create function pg_temp.become(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', repeat(who, 8) || '-0000-4000-8000-000000000000', 'role', 'authenticated')::text, true)
$$;
set local role authenticated;

select pg_temp.become('a');
select isnt_empty(format('select 1 from public.%I', name), 'a member reads the ' || name) from lists;
select throws_ok(format('insert into public.%I (name, kind) select ''New'', kind from public.%I limit 1', name, name), '42501', null, 'but does not add ' || name) from lists;
select is_empty(format('update public.%I set hidden = true returning 1', name), 'nor change ' || name) from lists;
select is_empty(format('delete from public.%I returning 1', name), 'nor remove ' || name) from lists;

select pg_temp.become('c');
select is_empty(format('select 1 from public.%I', name), 'whoever is not on the allowlist reads no ' || name) from lists;

select pg_temp.become('d');
select lives_ok(format('insert into public.%I (name, kind) select ''New'', kind from public.%I limit 1', name, name), 'the administrator adds ' || name) from lists;
select isnt_empty(format('delete from public.%I where name = ''New'' returning 1', name), 'and removes ' || name || ' no match has') from lists;
select throws_ok(format('delete from public.%I where name = %L', name, used), '23503', null, 'but not ' || name || ' in use, even in matches they cannot read') from lists;
select throws_ok(format('update public.%I set kind = ''Nonsense''', name), '23514', null, name || ' have a known kind') from lists;
select isnt_empty(format('update public.%I set name = ''Renamed'' where name = %L returning 1', name, used), 'the administrator renames ' || name) from lists;

select pg_temp.become('a');
select results_eq('select map, type, party, role from public.matches', $$ values ('Renamed', 'Renamed', 'Renamed', 'Renamed') $$, 'and the matches of everybody follow');
select results_eq('select role from public.role_levels', array['Renamed'], 'and the role levels');
select throws_ok(format('update public.matches set %I = ''Nowhere''', field), '23503', null, 'a match has only ' || name || ' of the list') from lists;

select * from finish();
rollback;
