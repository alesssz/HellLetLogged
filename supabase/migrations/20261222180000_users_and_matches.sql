-- Users, the allowlist, matches and the data beside them, with who can reach what.
-- The API acts as the signed-in user, so these policies hold for every request.

create table public.allowlist (
  email       text primary key check (email = lower(btrim(email)) and email like '_%@_%'),
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  name            text not null check (char_length(btrim(name)) between 1 and 60),
  -- Set by hand in the database: the API has no privilege on this column.
  is_admin        boolean not null default false,
  shares_matches  boolean not null default false,
  created_at      timestamptz not null default now()
);

-- One column for each field that is not calculated, named after its id in
-- shared/src/fields.ts. Calculated fields are left out so that they can never
-- contradict the values they come from. Lists such as maps are checked by the
-- API: a second copy here would need a migration for every new map.
-- An empty value means it was not recorded, which is not the same as zero.
create table public.matches (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  match                integer not null check (match >= 0),
  date                 date not null,
  map                  text not null check (char_length(map) between 1 and 60),
  type                 text not null check (char_length(type) between 1 and 60),
  level                integer check (level >= 0),
  party                text not null check (char_length(party) between 1 and 60),
  role                 text not null check (char_length(role) between 1 and 60),
  result               text not null check (result ~ '^[0-9]-[0-9]$'),
  infantry_kills       integer not null check (infantry_kills >= 0),
  commander_kills      integer check (commander_kills >= 0),
  officer_kills        integer check (officer_kills >= 0),
  headshots            integer check (headshots >= 0),
  team_kills           integer check (team_kills >= 0),
  longest_kill         integer check (longest_kill >= 0),
  longest_headshot     integer check (longest_headshot >= 0),
  deaths               integer not null check (deaths >= 0),
  artillery_deaths     integer check (artillery_deaths >= 0),
  nemesis              text check (char_length(nemesis) between 1 and 200),
  nemesis_kills        integer check (nemesis_kills >= 0),
  victim               text check (char_length(victim) between 1 and 200),
  victim_kills         integer check (victim_kills >= 0),
  accuracy             numeric(5, 4) check (accuracy between 0 and 1),
  kd_ratio             numeric(7, 2) check (kd_ratio >= 0),
  kill_streak          integer check (kill_streak >= 0),
  longest_life         integer check (longest_life >= 0),
  shortest_life        integer check (shortest_life >= 0),
  average_life         integer check (average_life >= 0),
  vehicle_kills        integer check (vehicle_kills >= 0),
  kills_in_vehicle     integer check (kills_in_vehicle >= 0),
  roadkills            integer check (roadkills >= 0),
  artillery_kills      integer check (artillery_kills >= 0),
  at_gun_kills         integer check (at_gun_kills >= 0),
  melee_kills          integer check (melee_kills >= 0),
  grenade_kills        integer check (grenade_kills >= 0),
  mine_kills           integer check (mine_kills >= 0),
  satchel_kills        integer check (satchel_kills >= 0),
  melee_deaths         integer check (melee_deaths >= 0),
  shots_fired          integer check (shots_fired >= 0),
  shots_hit            integer check (shots_hit >= 0),
  grenades_thrown      integer check (grenades_thrown >= 0),
  sector_captures      integer check (sector_captures >= 0),
  revives              integer check (revives >= 0),
  times_revived        integer check (times_revived >= 0),
  bandages_used        integer check (bandages_used >= 0),
  supplies_delivered   integer check (supplies_delivered >= 0),
  structures_built     integer check (structures_built >= 0),
  nodes_built          integer check (nodes_built >= 0),
  at_guns_built        integer check (at_guns_built >= 0),
  structures_destroyed integer check (structures_destroyed >= 0),
  outposts_destroyed   integer check (outposts_destroyed >= 0),
  garrisons_destroyed  integer check (garrisons_destroyed >= 0),
  munitions_spent      integer check (munitions_spent >= 0),
  fuel_spent           integer check (fuel_spent >= 0),
  manpower_spent       integer check (manpower_spent >= 0),
  abilities_used       integer check (abilities_used >= 0),
  times_given_up       integer check (times_given_up >= 0),
  times_bandaged       integer check (times_bandaged >= 0),
  deploys_at_base      integer check (deploys_at_base >= 0),
  deploys_at_garrison  integer check (deploys_at_garrison >= 0),
  deploys_at_outpost   integer check (deploys_at_outpost >= 0),
  deploys_at_airhead   integer check (deploys_at_airhead >= 0),
  deploys_at_half_track integer check (deploys_at_half_track >= 0),
  kill_score           integer check (kill_score >= 0),
  attack_score         integer check (attack_score >= 0),
  defence_score        integer check (defence_score >= 0),
  support_score        integer check (support_score >= 0),
  squad_score          integer check (squad_score >= 0),
  server               text check (char_length(server) between 1 and 200),
  note                 text check (char_length(note) between 1 and 5000),
  created_at           timestamptz not null default now(),
  unique (user_id, match)
);

comment on column public.matches.kd_ratio is
  'As recorded: the game counts kills in vehicle in it, and older entries vehicles destroyed.';

create table public.role_levels (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  role        text not null check (char_length(role) between 1 and 60),
  level       smallint not null check (level between 1 and 10),
  reached_on  date,
  primary key (user_id, role)
);

create table public.clan_tags (
  user_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tag      text not null check (char_length(btrim(tag)) between 1 and 30),
  primary key (user_id, tag)
);

create table public.player_progress (
  user_id       uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  started_on    date,
  hours_played  numeric(7, 1) check (hours_played >= 0)
);

-- Who is who ------------------------------------------------------------------
-- These functions read tables the caller cannot, so they run as their owner. The
-- `private` schema is not exposed by the API.

create schema private;

-- The address must be confirmed: otherwise anyone could register with that of a
-- member. It is read from the account, as the token can be an hour old.
create function private.is_member(user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.allowlist a on a.email = lower(u.email)
    where u.id = user_id and u.email_confirmed_at is not null
  )
$$;

create function private.is_admin(user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member(user_id) and exists (
    select 1 from public.profiles p where p.id = user_id and p.is_admin
  )
$$;

-- Whoever leaves the allowlist could no longer turn sharing off: it stops with them.
create function private.is_sharing(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member(owner) and exists (
    select 1 from public.profiles p where p.id = owner and p.shares_matches
  )
$$;

create function private.current_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u where u.id = (select auth.uid())
$$;

-- What the API asks on every request, to refuse it with a clear reason.
create function public.my_access()
returns table (user_id uuid, email text, is_member boolean, is_admin boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, lower(u.email), private.is_member(u.id), private.is_admin(u.id)
  from auth.users u where u.id = (select auth.uid())
$$;

revoke all on all functions in schema private from public;
revoke all on function public.my_access() from public, anon;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;
grant execute on function public.my_access() to authenticated;

-- Privileges ------------------------------------------------------------------
-- Explicit, because a project can be set to grant everything on new tables.

alter default privileges in schema public revoke all on tables from anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;

grant select, insert, delete on public.allowlist to authenticated;
grant select, insert (id, name), update (name, shares_matches) on public.profiles to authenticated;
grant select, insert, update, delete
  on public.matches, public.role_levels, public.clan_tags, public.player_progress to authenticated;

-- Row Level Security ----------------------------------------------------------
-- `(select …)` lets Postgres evaluate a function once per query, not per row.

alter table public.allowlist enable row level security;
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.role_levels enable row level security;
alter table public.clan_tags enable row level security;
alter table public.player_progress enable row level security;

create policy "administrators read the allowlist" on public.allowlist
  for select to authenticated using ((select private.is_admin((select auth.uid()))));
create policy "administrators add to the allowlist" on public.allowlist
  for insert to authenticated with check ((select private.is_admin((select auth.uid()))));
create policy "administrators remove others from the allowlist" on public.allowlist
  for delete to authenticated using (
    (select private.is_admin((select auth.uid()))) and email <> (select private.current_email())
  );

create policy "members read their profile and those of who shares" on public.profiles
  for select to authenticated using (
    (select private.is_member((select auth.uid()))) and (id = (select auth.uid()) or private.is_sharing(id))
  );
create policy "members create their profile" on public.profiles
  for insert to authenticated with check (
    (select private.is_member((select auth.uid()))) and id = (select auth.uid())
  );
create policy "members change their profile" on public.profiles
  for update to authenticated using (
    (select private.is_member((select auth.uid()))) and id = (select auth.uid())
  );

create policy "members read their own and what is shared" on public.matches
  for select to authenticated using (
    (select private.is_member((select auth.uid()))) and (user_id = (select auth.uid()) or private.is_sharing(user_id))
  );
create policy "members add their own" on public.matches
  for insert to authenticated with check (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members change their own" on public.matches
  for update to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members delete their own" on public.matches
  for delete to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );

create policy "members read their own and what is shared" on public.role_levels
  for select to authenticated using (
    (select private.is_member((select auth.uid()))) and (user_id = (select auth.uid()) or private.is_sharing(user_id))
  );
create policy "members add their own" on public.role_levels
  for insert to authenticated with check (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members change their own" on public.role_levels
  for update to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members delete their own" on public.role_levels
  for delete to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );

create policy "members read their own and what is shared" on public.clan_tags
  for select to authenticated using (
    (select private.is_member((select auth.uid()))) and (user_id = (select auth.uid()) or private.is_sharing(user_id))
  );
create policy "members add their own" on public.clan_tags
  for insert to authenticated with check (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members change their own" on public.clan_tags
  for update to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members delete their own" on public.clan_tags
  for delete to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );

create policy "members read their own and what is shared" on public.player_progress
  for select to authenticated using (
    (select private.is_member((select auth.uid()))) and (user_id = (select auth.uid()) or private.is_sharing(user_id))
  );
create policy "members add their own" on public.player_progress
  for insert to authenticated with check (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members change their own" on public.player_progress
  for update to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
create policy "members delete their own" on public.player_progress
  for delete to authenticated using (
    (select private.is_member((select auth.uid()))) and user_id = (select auth.uid())
  );
