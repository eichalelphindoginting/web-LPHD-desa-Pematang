-- Jalankan sekali di Supabase Dashboard > SQL Editor.
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  alt text not null,
  caption text,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  excerpt text not null,
  body text not null,
  status text not null default 'published' check (status in ('draft', 'published')),
  published_at timestamptz not null default now(),
  cover_photo_id uuid references public.photos(id) on delete set null
);

alter table public.photos enable row level security;
alter table public.news enable row level security;
grant select on public.photos, public.news to anon, authenticated;
grant insert, update, delete on public.photos, public.news to authenticated;

drop policy if exists "Public can view photos" on public.photos;
create policy "Public can view photos" on public.photos
  for select to anon, authenticated using (true);
drop policy if exists "Authenticated admins manage photos" on public.photos;
create policy "Authenticated admins manage photos" on public.photos
  for all to authenticated using (true) with check (true);

drop policy if exists "Public can view published news" on public.news;
create policy "Public can view published news" on public.news
  for select to anon, authenticated using (status = 'published');
drop policy if exists "Authenticated admins manage news" on public.news;
create policy "Authenticated admins manage news" on public.news
  for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lphd-media', 'lphd-media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view LPHD media" on storage.objects;
create policy "Public can view LPHD media" on storage.objects
  for select to anon, authenticated using (bucket_id = 'lphd-media');
drop policy if exists "Authenticated admins upload LPHD media" on storage.objects;
create policy "Authenticated admins upload LPHD media" on storage.objects
  for insert to authenticated with check (bucket_id = 'lphd-media');
drop policy if exists "Authenticated admins update LPHD media" on storage.objects;
create policy "Authenticated admins update LPHD media" on storage.objects
  for update to authenticated using (bucket_id = 'lphd-media') with check (bucket_id = 'lphd-media');
drop policy if exists "Authenticated admins delete LPHD media" on storage.objects;
create policy "Authenticated admins delete LPHD media" on storage.objects
  for delete to authenticated using (bucket_id = 'lphd-media');
