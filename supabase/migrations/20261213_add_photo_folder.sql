-- ==============================================================================
-- TAMBAHAN FOLDER FOTO GALERI & STORAGE BUCKET GALLERY
-- ==============================================================================

alter table public.photos
  add column if not exists folder_name text;

create index if not exists idx_photos_folder_name
  on public.photos (folder_name)
  where folder_name is not null;

insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do update set public = true;

drop policy if exists "Publik baca foto gallery" on storage.objects;
create policy "Publik baca foto gallery" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'gallery');

drop policy if exists "Admin kelola foto gallery" on storage.objects;
create policy "Admin kelola foto gallery" on storage.objects
  for all to authenticated
  using (bucket_id = 'gallery' and public.is_admin())
  with check (bucket_id = 'gallery' and public.is_admin());
