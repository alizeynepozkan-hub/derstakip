-- Video ödevi testleri (20261209000000_video_assignments.sql). Sadece yerel test veri tabanında çalıştırın.
-- rls_test.sql'den SONRA çalışır: onun oluşturduğu kullanıcıları kullanır (Ayşe: Elif ve Mert'in öğretmeni).
\set ON_ERROR_STOP 1

create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$
begin if cond then raise notice 'GEÇTİ  %', label; else raise exception 'KALDI  %', label; end if; end $$;
create or replace function pg_temp.fails(label text, stmt text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then raise notice 'GEÇTİ  % (hata: %)', label, sqlerrm; return; end;
  raise exception 'KALDI  % — hata bekleniyordu ama işlem başarılı oldu', label;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

set role authenticated;

-- ===== Öğretmen Ayşe =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.teacher_playlists (youtube_playlist_id, title) values ('PLabcdefghij1234567890', 'TYT Matematik');
select pg_temp.ok('Öğretmen playlist ekler (teacher_id otomatik)',
  (select teacher_id from public.teacher_playlists) = '00000000-0000-0000-0000-0000000000a1');
select pg_temp.fails('Aynı playlist iki kez eklenemez',
  $$insert into public.teacher_playlists (youtube_playlist_id) values ('PLabcdefghij1234567890')$$);
select pg_temp.fails('Geçersiz playlist kimliği reddedilir',
  $$insert into public.teacher_playlists (youtube_playlist_id) values ('x; drop table')$$);

insert into public.video_assignments (student_id, youtube_video_id, title, playlist_title, note)
  values ('00000000-0000-0000-0000-0000000000b1', 'dQw4w9WgXcQ', 'Türev 1', 'TYT Matematik', 'Not alarak izle');
select pg_temp.ok('Öğretmen öğrencisine video verir', (select count(*) from public.video_assignments) = 1);
select pg_temp.fails('Aynı video aynı öğrenciye iki kez verilemez',
  $$insert into public.video_assignments (student_id, youtube_video_id, title) values ('00000000-0000-0000-0000-0000000000b1', 'dQw4w9WgXcQ', 'Tekrar')$$);
select pg_temp.fails('Bağlı olmayan öğrenciye (Zeynep) video verilemez',
  $$insert into public.video_assignments (student_id, youtube_video_id, title) values ('00000000-0000-0000-0000-0000000000b3', 'dQw4w9WgXcQ', 'X')$$);
select pg_temp.fails('Geçersiz video kimliği reddedilir',
  $$insert into public.video_assignments (student_id, youtube_video_id, title) values ('00000000-0000-0000-0000-0000000000b1', 'kisa', 'X')$$);
insert into public.video_assignments (student_id, youtube_video_id, title)
  values ('00000000-0000-0000-0000-0000000000b2', 'dQw4w9WgXcQ', 'Türev 1');
select pg_temp.ok('Aynı video farklı öğrenciye verilebilir (Mert)', (select count(*) from public.video_assignments) = 2);

-- ===== Öğrenci Elif =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok('Öğrenci öğretmenin playlist''lerini GÖREMEZ', (select count(*) from public.teacher_playlists) = 0);
select pg_temp.ok('Öğrenci sadece kendine verilen videoyu görür', (select count(*) from public.video_assignments) = 1);
update public.video_assignments set watched_at = now();
select pg_temp.ok('Öğrenci videoyu izlendi olarak işaretler', (select watched_at is not null from public.video_assignments));
update public.video_assignments set watched_at = null;
select pg_temp.ok('Öğrenci işareti geri alabilir', (select watched_at is null from public.video_assignments));
select pg_temp.fails('Öğrenci video başlığını/notunu değiştiremez', $$update public.video_assignments set note = 'izlemesem de olur'$$);
select pg_temp.fails('Öğrenci kendine video ekleyemez',
  $$insert into public.video_assignments (teacher_id, student_id, youtube_video_id, title) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'abcdefghijk', 'X')$$);
select pg_temp.fails('Öğrenci playlist ekleyemez',
  $$insert into public.teacher_playlists (youtube_playlist_id) values ('PLzzzzzzzzzz1234567890')$$);
delete from public.video_assignments;

-- ===== Öğrenci Mert ve diğer öğretmen =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok('Mert sadece kendi videosunu görür', (select count(*) from public.video_assignments) = 1);
update public.video_assignments set watched_at = now();  -- sadece Mert'in kendi kaydını etkilemeli
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.ok('Başka öğretmen Ayşe''nin playlist ve video ödevlerini göremez',
  (select count(*) from public.teacher_playlists) = 0 and (select count(*) from public.video_assignments) = 0);
delete from public.teacher_playlists;
reset role;
select pg_temp.ok('Öğrencinin silme denemesi etkisiz; başka öğretmen playlist silemedi; Elif''in izleme kaydı Mert''ten etkilenmedi',
  (select count(*) from public.video_assignments) = 2 and (select count(*) from public.teacher_playlists) = 1
  and (select watched_at is null from public.video_assignments where student_id = '00000000-0000-0000-0000-0000000000b1'));

-- ===== Öğretmen geri alır =====
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update public.video_assignments set note = 'Güncel not' where student_id = '00000000-0000-0000-0000-0000000000b1';
delete from public.video_assignments where student_id = '00000000-0000-0000-0000-0000000000b2';
select pg_temp.ok('Öğretmen notu günceller ve ödevi geri alır',
  (select count(*) from public.video_assignments) = 1 and (select note from public.video_assignments) = 'Güncel not');
reset role;

set role anon;
select pg_temp.fails('Giriş yapmamış kullanıcı video ödevlerini okuyamaz', $$select * from public.video_assignments$$);
reset role;
\echo VİDEO TESTLERİ TAMAM
