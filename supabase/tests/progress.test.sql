-- Saving hours and levels: all or nothing, in place of the caller's own.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anna@test.local', now()),
  ('bbbbbbbb-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@test.local', now()),
  ('cccccccc-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carl@test.local', now());
-- What is in the database must not matter. The rollback brings it back.
delete from public.profiles;
insert into public.allowlist (email) values ('anna@test.local'), ('ben@test.local');
insert into public.profiles (id, name, shares_matches) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'Anna', false), ('bbbbbbbb-0000-4000-8000-000000000000', 'Ben', true),
  ('cccccccc-0000-4000-8000-000000000000', 'Carl', false);
insert into public.role_levels (user_id, role, level) select id, 'Medic', 3 from public.profiles;
insert into public.player_progress (user_id, hours_played) select id, 100 from public.profiles;

create function pg_temp.become(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', repeat(who, 8) || '-0000-4000-8000-000000000000', 'role', 'authenticated')::text, true)
$$;
set local role authenticated;

select pg_temp.become('a');
select lives_ok(
  $$ select public.save_progress('2020-04-19', 120.5, '2026-10-06', '[{"role": "Sniper", "level": 10, "reached_on": "2023-06-23"}, {"role": "Spotter", "level": 2, "reached_on": null}]') $$,
  'a member saves their hours and levels');
select results_eq('select role, level::int, reached_on from public.role_levels where user_id = auth.uid() order by role',
  $$ values ('Sniper', 10, '2023-06-23'::date), ('Spotter', 2, null) $$, 'in place of the levels before');
select results_eq('select started_on, hours_played, hours_on from public.player_progress where user_id = auth.uid()',
  $$ values ('2020-04-19'::date, 120.5, '2026-10-06'::date) $$, 'and of the hours');
select results_eq('select role, level::int from public.role_levels where user_id <> auth.uid()', $$ values ('Medic', 3) $$,
  'those of a member who shares stay as they are');

select throws_ok($$ select public.save_progress(null, null, null, '[{"role": "Medic", "level": 11, "reached_on": null}]') $$,
  '23514', null, 'a wrong level stops everything');
select results_eq('select count(*)::int from public.role_levels where user_id = auth.uid()', array[2], 'and nothing is lost');

select pg_temp.become('c');
select throws_ok($$ select public.save_progress(null, 1, null, '[]') $$, '42501', null, 'whoever is not on the allowlist saves nothing');
reset role;
set local role anon;
select throws_ok($$ select public.save_progress(null, 1, null, '[]') $$, '42501', null, 'nor do signed-out visitors');

select * from finish();
rollback;
