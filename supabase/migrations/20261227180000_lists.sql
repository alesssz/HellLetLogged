-- The lists a match draws from, the same for every player. The administrator
-- keeps them, so that a new map needs no new version of the app. `kind` is what
-- the app has to know of an entry besides its name: the landscape that stands for
-- a map, the mode of a type, the side of a party, the category of a role. A hidden
-- entry is no longer offered, but the matches that have it keep it.
do $$
declare
  list record;
begin
  for list in select * from (values
    ('maps', array['beach', 'bocage', 'bridge', 'desert', 'forest', 'ruins', 'snow', 'steppe']),
    ('types', array['Warfare', 'Offensive', 'Skirmish']),
    ('parties', array['Allies', 'Axis']),
    ('roles', array['Commander', 'Infantry', 'Artillery', 'Armor', 'Recon'])
  ) as lists (name, kinds) loop
    execute format('create table public.%I (
      name    text primary key check (name = btrim(name) and char_length(name) between 1 and 60),
      kind    text not null check (kind = any (%L::text[])),
      hidden  boolean not null default false
    )', list.name, list.kinds);
    execute format('revoke all on public.%I from anon, authenticated', list.name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', list.name);
    execute format('alter table public.%I enable row level security', list.name);
    execute format('create policy "members read the %1$s" on public.%1$I
      for select to authenticated using ((select private.is_member((select auth.uid()))))', list.name);
    execute format('create policy "administrators add %1$s" on public.%1$I
      for insert to authenticated with check ((select private.is_admin((select auth.uid()))))', list.name);
    execute format('create policy "administrators change %1$s" on public.%1$I
      for update to authenticated using ((select private.is_admin((select auth.uid()))))', list.name);
    execute format('create policy "administrators remove %1$s" on public.%1$I
      for delete to authenticated using ((select private.is_admin((select auth.uid()))))', list.name);
  end loop;
end
$$;

insert into public.maps (name, kind) values
  ('Carentan Day', 'ruins'),
  ('Carentan Night', 'ruins'),
  ('Driel Day', 'bridge'),
  ('Driel Dusk', 'bridge'),
  ('El Alamein Day', 'desert'),
  ('El Alamein Dusk', 'desert'),
  ('Elsenborn Ridge Day', 'snow'),
  ('Elsenborn Ridge Dawn', 'snow'),
  ('Elsenborn Ridge Night', 'snow'),
  ('Foy Day', 'snow'),
  ('Foy Night', 'snow'),
  ('Hill 400', 'forest'),
  ('Hürtgen Forest Day', 'forest'),
  ('Hürtgen Forest Night', 'forest'),
  ('Juno Beach Day', 'beach'),
  ('Juno Beach Night', 'beach'),
  ('Kharkov Day', 'steppe'),
  ('Kharkov Night', 'steppe'),
  ('Kursk Day', 'steppe'),
  ('Kursk Night', 'steppe'),
  ('Mortain Day', 'bocage'),
  ('Mortain Dusk', 'bocage'),
  ('Omaha Beach Day', 'beach'),
  ('Omaha Beach Dusk', 'beach'),
  ('Purple Heart Lane Day', 'bocage'),
  ('Purple Heart Lane Night', 'bocage'),
  ('Remagen Day', 'bridge'),
  ('Remagen Night', 'bridge'),
  ('Sainte-Marie-du-Mont Day', 'bocage'),
  ('Sainte-Marie-du-Mont Night', 'bocage'),
  ('Sainte-Mère-Église Day', 'bocage'),
  ('Sainte-Mère-Église Night', 'bocage'),
  ('Smolensk Day', 'ruins'),
  ('Smolensk Dusk', 'ruins'),
  ('Smolensk Night', 'ruins'),
  ('Stalingrad Day', 'ruins'),
  ('Stalingrad Night', 'ruins'),
  ('Tobruk Day', 'desert'),
  ('Tobruk Dusk', 'desert'),
  ('Tobruk Dawn', 'desert'),
  ('Utah Beach Day', 'beach'),
  ('Utah Beach Night', 'beach');

insert into public.types (name, kind) values
  ('Warfare', 'Warfare'),
  ('Offensive US', 'Offensive'),
  ('Offensive Ger', 'Offensive'),
  ('Offensive URSS', 'Offensive'),
  ('Offensive UK', 'Offensive'),
  ('Offensive Can', 'Offensive'),
  ('Skirmish', 'Skirmish');

insert into public.parties (name, kind) values
  ('Canada', 'Allies'),
  ('Germany', 'Axis'),
  ('Great Britain', 'Allies'),
  ('URSS', 'Allies'),
  ('USA', 'Allies');

insert into public.roles (name, kind) values
  ('Anti-Tank', 'Infantry'),
  ('Artillery Engineer', 'Artillery'),
  ('Artillery Observer', 'Artillery'),
  ('Artillery Support', 'Artillery'),
  ('Assault', 'Infantry'),
  ('Automatic Rifleman', 'Infantry'),
  ('Commander', 'Commander'),
  ('Crewman', 'Armor'),
  ('Engineer', 'Infantry'),
  ('Machine Gunner', 'Infantry'),
  ('Medic', 'Infantry'),
  ('Officer', 'Infantry'),
  ('Rifleman', 'Infantry'),
  ('Sniper', 'Recon'),
  ('Spotter', 'Recon'),
  ('Support', 'Infantry'),
  ('Tank Commander', 'Armor');

-- A match cannot have what is not in the lists. A new name reaches the matches of
-- every player, those the administrator cannot read included.
alter table public.matches
  add foreign key (map) references public.maps (name) on update cascade,
  add foreign key (type) references public.types (name) on update cascade,
  add foreign key (party) references public.parties (name) on update cascade,
  add foreign key (role) references public.roles (name) on update cascade;
alter table public.role_levels
  add foreign key (role) references public.roles (name) on update cascade;
