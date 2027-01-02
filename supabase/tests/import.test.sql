-- Importing a history: all or nothing, into the caller's own data, overwriting nothing.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anna@test.local', now()),
  ('cccccccc-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carl@test.local', now());
-- What is in the database must not matter. The rollback brings it back.
delete from public.profiles;
insert into public.allowlist (email) values ('anna@test.local');
insert into public.profiles (id, name) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'Anna'), ('cccccccc-0000-4000-8000-000000000000', 'Carl');

create function pg_temp.become(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', repeat(who, 8) || '-0000-4000-8000-000000000000', 'role', 'authenticated')::text, true)
$$;
create function pg_temp.played(match int, kills int) returns jsonb language sql as $$
  select jsonb_build_object('match', match, 'date', '2026-01-01', 'map', 'Kursk Day', 'type', 'Warfare', 'party', 'USA',
    'role', 'Medic', 'result', '5-0', 'infantry_kills', kills, 'deaths', 5, 'note', null)
$$;
set local role authenticated;

select pg_temp.become('a');
select throws_ok(
  $$ select public.import_history('[]', jsonb_build_array(pg_temp.played(1, 10), pg_temp.played(2, -1)), '[]', '{ABC}', '2020-01-01', 5, '2026-01-01') $$,
  '23514', null, 'one wrong match stops the import');
select is_empty('select 1 from public.matches union all select 1 from public.clan_tags union all select 1 from public.player_progress',
  'and nothing of it is left');

select lives_ok(
  $$ select public.import_history(
    '[]', jsonb_build_array(pg_temp.played(1, 10), pg_temp.played(2, 20) || '{"user_id": "cccccccc-0000-4000-8000-000000000000"}'),
    '[{"role": "Medic", "level": 3, "reached_on": null}]', '{ABC,DEF}', '2020-01-01', null, null) $$,
  'a member imports their history');
select results_eq('select match, infantry_kills from public.matches where user_id = auth.uid() order by match', $$ values (1, 10), (2, 20) $$,
  'every match is theirs, whatever the request says');

select lives_ok(
  $$ select public.import_history('[]', jsonb_build_array(pg_temp.played(1, 99), pg_temp.played(3, 30)),
    '[{"role": "Medic", "level": 9, "reached_on": null}]', '{ABC}', '2021-01-01', 7.5, '2026-01-02') $$,
  'a second import is accepted');
select results_eq('select match, infantry_kills from public.matches order by match', $$ values (1, 10), (2, 20), (3, 30) $$, 'it adds what is new, and overwrites no match');
select results_eq('select level::int from public.role_levels', array[3], 'nor a role level');
select results_eq('select started_on, hours_played, hours_on from public.player_progress', $$ values ('2020-01-01'::date, 7.5, '2026-01-02'::date) $$, 'and fills in only what was empty');

select lives_ok(
  $$ select public.import_history('[{"from": 1, "to": 4}]', jsonb_build_array(pg_temp.played(1, 40)), '[]', '{}', null, null, null) $$,
  'a match leaves its number to one of the history');
select results_eq('select match, infantry_kills from public.matches order by match', $$ values (1, 40), (2, 20), (3, 30), (4, 10) $$, 'and is kept under the new one');
select throws_ok(
  $$ select public.import_history('[{"from": 1, "to": 2}]', '[]', '[]', '{}', null, null, null) $$,
  '23505', null, 'a match cannot take the number of another');

select pg_temp.become('c');
select throws_ok($$ select public.import_history('[]', jsonb_build_array(pg_temp.played(1, 10)), '[]', '{}', null, null, null) $$,
  '42501', null, 'whoever is not on the allowlist imports nothing');
reset role;
set local role anon;
select throws_ok($$ select public.import_history('[]', '[]', '[]', '{}', null, null, null) $$, '42501', null, 'nor do signed-out visitors');

select * from finish();
rollback;
