-- Tambahkan dukungan beberapa foto per produk KUPS.
alter table public.kups_products
  add column if not exists image_paths text[] not null default '{}';

-- Pertahankan foto produk lama sebagai foto pertama.
update public.kups_products
set image_paths = array[image_path]
where image_path is not null
  and coalesce(array_length(image_paths, 1), 0) = 0;
