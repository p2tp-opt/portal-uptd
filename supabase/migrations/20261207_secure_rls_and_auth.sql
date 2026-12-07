-- ==============================================================================
-- MIGRASI KEAMANAN RLS & ADMIN USERS (Sesuai SCHEMA.md & SECURITY.md)
-- Jalankan skrip ini di Dashboard Supabase > SQL Editor, lalu tambahkan
-- user operator dari Authentication > Users ke tabel public.admin_users.
-- ==============================================================================

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor', 'operator')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

-- Hapus policy tulis-bebas lama untuk peran anon/publik
drop policy if exists "Operator dapat mengelola berita" on public.news;
drop policy if exists "Operator dapat mengelola agenda" on public.agenda;
drop policy if exists "Operator dapat mengelola publikasi" on public.publications;
drop policy if exists "Operator dapat mengelola foto" on public.photos;
drop policy if exists "Operator dapat mengelola video" on public.videos;
drop policy if exists "Operator dapat mengelola profil" on public.site_profile;

-- Perketat baca publik (hanya published untuk tabel berstatus)
drop policy if exists "Publik dapat membaca berita" on public.news;
create policy "Publik dapat membaca berita" on public.news
  for select to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Publik dapat membaca publikasi" on public.publications;
create policy "Publik dapat membaca publikasi" on public.publications
  for select to anon, authenticated
  using (status = 'published' or public.is_admin());

-- Hanya admin terautentikasi yang dapat menulis/mengubah/menghapus
create policy "Admin kelola berita" on public.news
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin kelola agenda" on public.agenda
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin kelola publikasi" on public.publications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin kelola foto" on public.photos
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin kelola video" on public.videos
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin kelola profil" on public.site_profile
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin baca admin_users" on public.admin_users;
create policy "Admin baca admin_users" on public.admin_users
  for select to authenticated
  using (public.is_admin());
