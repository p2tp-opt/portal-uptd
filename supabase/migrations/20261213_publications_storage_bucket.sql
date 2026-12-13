-- ==============================================================================
-- OPSIONAL: BUCKET SUPABASE STORAGE UNTUK DOKUMEN SOP / PUBLIKASI (> 3 MB)
-- Jalankan di Dashboard Supabase > SQL Editor bila ingin menyimpan file PDF besar
-- langsung di Supabase Storage bucket 'publications'.
-- ==============================================================================

insert into storage.buckets (id, name, public)
values ('publications', 'publications', true)
on conflict (id) do update set public = true;

drop policy if exists "Publik baca dokumen publications" on storage.objects;
create policy "Publik baca dokumen publications" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'publications');

drop policy if exists "Admin kelola dokumen publications" on storage.objects;
create policy "Admin kelola dokumen publications" on storage.objects
  for all to authenticated
  using (bucket_id = 'publications' and public.is_admin())
  with check (bucket_id = 'publications' and public.is_admin());
