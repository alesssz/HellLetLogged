-- Who can read and change what, on every table. Everything runs in a
-- transaction that is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- anna and ben are members, carl is not on the allowlist, dora is the
-- administrator, emil is on it but has not proved that the address is his.
insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anna@test.local', now()),
  ('bbbbbbbb-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@test.local', now()),
  ('cccccccc-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'carl@test.local', now()),
  ('dddddddd-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dora@test.local', now()),
  ('eeeeeeee-0000-4000-8000-000000000000', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'emil@test.local', null);
-- What is in the database must not matter. The rollback brings it back.
delete from public.allowlist;
delete from public.profiles;
insert into public.allowlist (email) values
  ('anna@test.local'), ('ben@test.local'), ('dora@test.local'), ('emil@test.local');
insert into public.profiles (id, name, is_admin) values
  ('aaaaaaaa-0000-4000-8000-000000000000', 'Anna', false),
  ('bbbbbbbb-0000-4000-8000-000000000000', 'Ben', false),
  ('cccccccc-0000-4000-8000-000000000000', 'Carl', false),
  ('dddddddd-0000-4000-8000-000000000000', 'Dora', true);
insert into public.matches (user_id, match, date, map, type, party, role, result, infantry_kills, deaths)
  select id, 1, '2026-01-01', 'Kursk Day', 'Warfare', 'USA', 'Medic', '5-0', 10, 5 from public.profiles;
insert into public.role_levels (user_id, role, level) select id, 'Medic', 3 from public.profiles;
insert into public.clan_tags (user_id, tag) select id, 'ABC' from public.profiles;
insert into public.player_progress (user_id, hours_played) select id, 100 from public.profiles;

create function pg_temp.become(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', repeat(who, 8) || '-0000-4000-8000-000000000000', 'role', 'authenticated')::text, true)
$$;

-- Every table is protected, those of the future included ---------------------
select is_empty(
  $$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity $$,
  'every table has row level security');
select is_empty(
  $$ select table_name, privilege_type from information_schema.role_table_grants
     where table_schema = 'public' and grantee in ('anon', 'PUBLIC') $$,
  'signed-out visitors have no privilege on any table');
select is_empty(
  $$ select proname from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'execute') $$,
  'nor can they run any function');

set local role authenticated;

-- What belongs to a user ------------------------------------------------------
create temporary table owned (name text, touch text, added text) on commit drop;
insert into owned values
  ('matches', 'note = ''x''', '(user_id, match, date, map, type, party, role, result, infantry_kills, deaths)
    values (%L, 2, ''2026-01-01'', ''Kursk Day'', ''Warfare'', ''USA'', ''Medic'', ''5-0'', 1, 1)'),
  ('role_levels', 'level = 4', '(user_id, role, level) values (%L, ''Sniper'', 1)'),
  ('clan_tags', 'tag = ''XYZ''', '(user_id, tag) values (%L, ''NEW'')'),
  ('player_progress', 'hours_played = 1', '(user_id, hours_played) values (%L, 1)');

select pg_temp.become('a');
select results_eq(format('select user_id from public.%I', name), array['aaaaaaaa-0000-4000-8000-000000000000'::uuid],
  'a member reads only their own ' || name) from owned;
select is_empty(format('update public.%I set %s where user_id <> auth.uid() returning 1', name, touch),
  'a member cannot change the ' || name || ' of others') from owned;
select is_empty(format('delete from public.%I where user_id <> auth.uid() returning 1', name),
  'a member cannot delete the ' || name || ' of others') from owned;
select isnt_empty(format('update public.%I set %s returning 1', name, touch),
  'a member changes their own ' || name) from owned;
select throws_ok(format($$ update public.%I set user_id = 'bbbbbbbb-0000-4000-8000-000000000000' $$, name), '42501', null,
  'a member cannot give their ' || name || ' to another') from owned;
select throws_ok(format('insert into public.%I ' || added, name, 'bbbbbbbb-0000-4000-8000-000000000000'), '42501', null,
  'a member cannot add ' || name || ' for another') from owned;
select throws_ok($$ insert into public.profiles (id, name) values ('eeeeeeee-0000-4000-8000-000000000000', 'Emil') $$, '42501', null,
  'nor create the profile of another');

-- Sharing ---------------------------------------------------------------------
select results_eq('select name from public.profiles', array['Anna'], 'members who do not share stay hidden');
select is_empty('select 1 from public.players()', 'nor are they among the players');
select pg_temp.become('b');
update public.profiles set shares_matches = true where id = auth.uid();
update public.matches set note = 'of ben' where user_id = auth.uid();
select is_empty('select 1 from public.players()', 'whoever shares is not among their own players');
select pg_temp.become('a');
select results_eq('select name from public.profiles order by name', array['Anna', 'Ben'], 'a member who shares appears to the others');
select results_eq(format('select count(*)::int from public.%I', name), array[2], 'the others read the shared ' || name) from owned;
select is_empty(format('update public.%I set %s where user_id <> auth.uid() returning 1', name, touch),
  'shared ' || name || ' cannot be changed') from owned;
select is_empty(format('delete from public.%I where user_id <> auth.uid() returning 1', name),
  'shared ' || name || ' cannot be deleted') from owned;
select is_empty($$ update public.profiles set name = 'x' where id <> auth.uid() returning 1 $$, 'nobody changes the profile of another');
select results_eq('select name, matches::int, won::int, kills::int, deaths::int, last_played from public.players()',
  $$ values ('Ben', 1, 1, 10, 5, '2026-01-01'::date) $$, 'the players are those who share, with their matches added up');

-- Notes -----------------------------------------------------------------------
select results_eq(
  $$ select column_name::text collate "default" from information_schema.columns where table_schema = 'public' and table_name = 'matches'
     and not has_column_privilege('public.matches', column_name, 'select') $$,
  array['note'], 'of a match, the note alone is not read with the rest');
select results_eq('select match, note from public.notes_of(auth.uid())', $$ values (1, 'x') $$, 'a member reads their own notes');
select is_empty($$ select 1 from public.notes_of('bbbbbbbb-0000-4000-8000-000000000000') $$, 'and not those of who shares');

reset role;
delete from public.allowlist where email = 'ben@test.local';
set local role authenticated;
select results_eq('select count(*)::int from public.matches', array[1], 'whoever leaves the allowlist stops sharing');
select is_empty('select 1 from public.players()', 'and is no longer among the players');
select pg_temp.become('b');
select is_empty(format('select 1 from public.%I', name), 'whoever leaves the allowlist no longer reads ' || name) from owned;
select is_empty('select 1 from public.notes_of(auth.uid())', 'nor their own notes');

-- Outside the allowlist -------------------------------------------------------
select pg_temp.become('c');
select is_empty(format('select 1 from public.%I', name), 'whoever is not on the allowlist reads no ' || name) from owned;
select is_empty('select 1 from public.profiles', 'whoever is not on the allowlist reads no profile, not even their own');
select throws_ok(format('insert into public.%I ' || added, name, auth.uid()), '42501', null, 'whoever is not on the allowlist adds no ' || name) from owned;
-- Without a condition, a statement does not go through the policies for reading.
select lives_ok(format('update public.%I set %s', name, touch), 'changing ' || name || ' does nothing') from owned;
select lives_ok(format('delete from public.%I', name), 'nor does deleting ' || name) from owned;
reset role;
select is_empty(format('select 1 from public.%I where user_id = ''cccccccc-0000-4000-8000-000000000000'' and %s', name, touch),
  'their ' || name || ' have not changed') from owned;
select isnt_empty(format('select 1 from public.%I where user_id = ''cccccccc-0000-4000-8000-000000000000''', name),
  'their ' || name || ' are still there') from owned;
set local role authenticated;
select results_eq('select is_member, is_admin from public.my_access()', $$ values (false, false) $$, 'they are told they are not a member');
select pg_temp.become('e');
select results_eq('select is_member from public.my_access()', array[false], 'an unconfirmed address does not count');
select throws_ok($$ insert into public.profiles (id, name) values (auth.uid(), 'Emil') $$, '42501', null, 'nor does it create a profile');

-- Administration --------------------------------------------------------------
select pg_temp.become('a');
select results_eq('select is_member, is_admin from public.my_access()', $$ values (true, false) $$, 'a member is told so');
select is_empty('select 1 from public.allowlist', 'a member does not read the allowlist');
select throws_ok($$ insert into public.allowlist (email) values ('x@test.local') $$, '42501', null, 'a member does not add to the allowlist');
select is_empty('delete from public.allowlist returning 1', 'a member does not remove from the allowlist');
select throws_ok('update public.profiles set is_admin = true', '42501', null, 'nobody makes themselves administrator');
select throws_ok($$ insert into public.profiles (id, name, is_admin) values (auth.uid(), 'Anna', true) $$, '42501', null, 'not even with a new profile');
select pg_temp.become('d');
select results_eq('select is_member, is_admin from public.my_access()', $$ values (true, true) $$, 'the administrator is told so');
select isnt_empty('select 1 from public.allowlist', 'the administrator reads the allowlist');
select lives_ok($$ insert into public.allowlist (email) values ('new@test.local') $$, 'the administrator adds to it');
select isnt_empty($$ delete from public.allowlist where email = 'new@test.local' returning 1 $$, 'the administrator removes from it');
select is_empty($$ delete from public.allowlist where email = 'dora@test.local' returning 1 $$, 'but cannot remove themselves');
select results_eq('select user_id from public.matches', array['dddddddd-0000-4000-8000-000000000000'::uuid],
  'the administrator does not read private matches');

reset role;
delete from public.allowlist where email = 'dora@test.local';
set local role authenticated;
select results_eq('select is_member, is_admin from public.my_access()', $$ values (false, false) $$, 'an administrator off the allowlist is one no more');

reset role;
set local role anon;
select throws_ok('select * from public.my_access()', '42501', null, 'signed-out visitors cannot even ask');
reset role;

-- Rules of the data -----------------------------------------------------------
select throws_ok(
  $$ insert into public.matches (user_id, match, date, map, type, party, role, result, infantry_kills, deaths)
     values ('aaaaaaaa-0000-4000-8000-000000000000', 1, '2026-01-01', 'Kursk Day', 'Warfare', 'USA', 'Medic', '5-0', 1, 1) $$,
  '23505', null, 'a match number is used once per user');
select throws_ok($$ update public.matches set headshots = -1 $$, '23514', null, 'negative values are refused');
select throws_ok($$ update public.matches set result = '0--5' $$, '23514', null, 'a malformed result is refused');
select throws_ok($$ insert into public.allowlist (email) values ('Upper@test.local') $$, '23514', null, 'emails are kept in lower case');

select * from finish();
rollback;
