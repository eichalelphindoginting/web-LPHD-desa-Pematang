-- Jalankan sekali di Supabase Dashboard > SQL Editor.
create table if not exists public.kups_products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  price text not null check (char_length(trim(price)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 1500),
  image_path text,
  created_at timestamptz not null default now()
);

create index if not exists kups_products_created_at_idx on public.kups_products (created_at desc);
alter table public.kups_products enable row level security;
grant select on public.kups_products to anon, authenticated;
grant insert, update, delete on public.kups_products to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'kups_products' and policyname = 'Public can view KUPS products'
  ) then
    create policy "Public can view KUPS products" on public.kups_products
      for select to anon, authenticated using (true);
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'kups_products' and policyname = 'Authenticated admins manage KUPS products'
  ) then
    create policy "Authenticated admins manage KUPS products" on public.kups_products
      for all to authenticated using (true) with check (true);
  end if;
end $$;
