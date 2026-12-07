-- =====================================================================
-- DersTakip — YouTube video ödevleri
--
-- Supabase panelinde: SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
-- (Önceki migration dosyaları daha önce çalıştırılmış olmalı.)
--
-- Tablolar
--   teacher_playlists  Öğretmenin video kütüphanesine eklediği YouTube playlist'leri (SADECE öğretmenin kendisi görür)
--   video_assignments  Öğrenciye ödev olarak verilen videolar ve izlendi bilgisi
--
-- Videoların listesi veri tabanında tutulmaz; playlist'ler her açıldığında "youtube-playlist" Edge Function'ı ile
-- YouTube'dan güncel olarak okunur. Ödev verilen videonun başlığı ve kapağı ödev kaydına kopyalanır
-- (video playlist'ten çıkarılsa bile öğrencinin ödevi bozulmaz).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) ÖĞRETMENİN PLAYLIST'LERİ
-- ---------------------------------------------------------------------
create table public.teacher_playlists (
  id                   uuid primary key default gen_random_uuid(),
  teacher_id           uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  youtube_playlist_id  text not null check (youtube_playlist_id ~ '^[A-Za-z0-9_-]{10,64}$'),
  title                text not null default '',
  channel_title        text not null default '',
  thumbnail_url        text not null default '',
  created_at           timestamptz not null default now(),
  unique (teacher_id, youtube_playlist_id)
);


-- ---------------------------------------------------------------------
-- 2) VİDEO ÖDEVLERİ
-- ---------------------------------------------------------------------
create table public.video_assignments (
  id                uuid primary key default gen_random_uuid(),
  teacher_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  student_id        uuid not null references public.profiles (id) on delete cascade,
  youtube_video_id  text not null check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title             text not null check (length(title) between 1 and 300),
  thumbnail_url     text not null default '',
  duration_seconds  integer check (duration_seconds >= 0),
  playlist_title    text not null default '',
  note              text not null default '' check (length(note) <= 500),   -- Öğretmenin öğrenciye notu
  due_date          date,                                                     -- İsteğe bağlı son izleme tarihi
  watched_at        timestamptz,                                              -- Öğrenci "İzledim" dediğinde dolar
  created_at        timestamptz not null default now(),
  unique (teacher_id, student_id, youtube_video_id)                           -- Aynı video aynı öğrenciye bir kez verilir
);
create index video_assignments_teacher_idx on public.video_assignments (teacher_id, created_at desc);
create index video_assignments_student_idx on public.video_assignments (student_id, created_at desc);

-- Öğrenci kendi video ödevinde sadece izlendi bilgisini değiştirebilir.
create function public.video_assignments_student_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select auth.uid()) = old.student_id and (select auth.uid()) is distinct from old.teacher_id then
    if (new.teacher_id, new.student_id, new.youtube_video_id, new.title, new.thumbnail_url,
        new.duration_seconds, new.playlist_title, new.note, new.due_date, new.created_at)
       is distinct from
       (old.teacher_id, old.student_id, old.youtube_video_id, old.title, old.thumbnail_url,
        old.duration_seconds, old.playlist_title, old.note, old.due_date, old.created_at) then
      raise exception 'Öğrenciler sadece videoyu izlendi olarak işaretleyebilir.';
    end if;
  end if;
  return new;
end;
$$;

create trigger video_assignments_student_guard
  before update on public.video_assignments
  for each row execute function public.video_assignments_student_guard();


-- ---------------------------------------------------------------------
-- 3) ERİŞİM İZİNLERİ ve ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.teacher_playlists enable row level security;
alter table public.video_assignments enable row level security;

revoke all on public.teacher_playlists, public.video_assignments from anon;
grant select, insert, update, delete on public.teacher_playlists, public.video_assignments to authenticated;

-- Playlist'ler: sadece sahibi olan öğretmen görür, ekler, değiştirir, siler (öğrenciler göremez).
create policy "teacher_playlists_select"
  on public.teacher_playlists for select to authenticated
  using (teacher_id = (select auth.uid()));

create policy "teacher_playlists_insert"
  on public.teacher_playlists for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.role_of(teacher_id) = 'teacher');

create policy "teacher_playlists_update"
  on public.teacher_playlists for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

create policy "teacher_playlists_delete"
  on public.teacher_playlists for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- Video ödevleri: öğretmen verdiklerini, öğrenci kendisine verilenleri görür.
create policy "video_assignments_select"
  on public.video_assignments for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

-- Öğretmen sadece kendi öğrencisine video verir.
create policy "video_assignments_insert"
  on public.video_assignments for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id));

-- Öğretmen ödevi, öğrenci izlendi bilgisini günceller (öğrencinin sınırı tetikleyicide).
create policy "video_assignments_update"
  on public.video_assignments for update to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()))
  with check (
    (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id))
    or student_id = (select auth.uid())
  );

-- Öğretmen verdiği video ödevini geri alır.
create policy "video_assignments_delete"
  on public.video_assignments for delete to authenticated
  using (teacher_id = (select auth.uid()));
