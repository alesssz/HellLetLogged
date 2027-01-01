-- Test users of the local stack, all with the password "hellletlogged". This
-- file never runs online.
create function pg_temp.add_user(id uuid, email text) returns void language sql as $$
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email,
    extensions.crypt('hellletlogged', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (user_id, provider_id, provider, identity_data, created_at, updated_at)
  values (id, id::text, 'email', jsonb_build_object('sub', id, 'email', email), now(), now());
$$;

select pg_temp.add_user('10000000-0000-4000-8000-000000000000', 'admin@hellletlogged.local');
select pg_temp.add_user('20000000-0000-4000-8000-000000000000', 'player@hellletlogged.local');
select pg_temp.add_user('30000000-0000-4000-8000-000000000000', 'outsider@hellletlogged.local');
-- For the automatic tests alone, which delete all of their data.
select pg_temp.add_user('40000000-0000-4000-8000-000000000000', 'tester@hellletlogged.local');
select pg_temp.add_user('50000000-0000-4000-8000-000000000000', 'importer@hellletlogged.local');

insert into public.allowlist (email) values
  ('admin@hellletlogged.local'), ('player@hellletlogged.local'), ('tester@hellletlogged.local'), ('importer@hellletlogged.local');
insert into public.profiles (id, name, is_admin) values ('10000000-0000-4000-8000-000000000000', 'Admin', true);
