-- Jalankan sekali di Supabase Dashboard > SQL Editor.
create table if not exists public.species (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('flora', 'fauna')),
  name text not null check (char_length(trim(name)) between 1 and 120),
  description text not null check (char_length(trim(description)) between 1 and 3000),
  iucn_status text not null check (iucn_status in ('EX', 'EW', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NE')),
  image_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint species_category_name_unique unique (category, name)
);

alter table public.species enable row level security;
grant select on public.species to anon, authenticated;
grant insert, update, delete on public.species to authenticated;

drop policy if exists "Public can view species" on public.species;
create policy "Public can view species" on public.species
  for select to anon, authenticated using (true);

drop policy if exists "Authenticated admins manage species" on public.species;
create policy "Authenticated admins manage species" on public.species
  for all to authenticated using (true) with check (true);
