-- Güvenlik (RLS) testleri. Sadece yerel test veri tabanında çalıştırın, Supabase projesinde DEĞİL.
-- Çalıştırma: supabase/tests/README.md
\set ON_ERROR_STOP 1
-- Test kullanıcıları (kayıt = auth.users'a ekleme → tetikleyici profili oluşturur)
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','ayse@okul.com','{"full_name":"Ayşe Kara","role":"teacher"}'),
 ('00000000-0000-0000-0000-0000000000a2','mehmet@okul.com','{"full_name":"Mehmet Ak","role":"teacher"}'),
 ('00000000-0000-0000-0000-0000000000b1','elif@mail.com','{"full_name":"Elif Yılmaz","role":"student"}'),
 ('00000000-0000-0000-0000-0000000000b2','mert@mail.com','{"full_name":"Mert Kaya","role":"student"}'),
 ('00000000-0000-0000-0000-0000000000b3','zeynep@mail.com','{"full_name":"Zeynep Demir"}'),
 ('00000000-0000-0000-0000-0000000000b4','hacker@mail.com','{"full_name":"X","role":"admin"}');

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$
begin if cond then raise notice 'GEÇTİ  %', label; else raise exception 'KALDI  %', label; end if; end $$;
-- Hata vermesi beklenen ifadeyi çalıştırır
create function pg_temp.fails(label text, stmt text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then raise notice 'GEÇTİ  % (hata: %)', label, sqlerrm; return; end;
  raise exception 'KALDI  % — hata bekleniyordu ama işlem başarılı oldu', label;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

select pg_temp.ok('Profil tetikleyicisi 6 profil oluşturdu', (select count(*) from public.profiles) = 6);
select pg_temp.ok('Rolü belirtilmeyen ve geçersiz rol "student" oldu',
  (select bool_and(role='student') from public.profiles where email in ('zeynep@mail.com','hacker@mail.com')));

set role authenticated;

-- ===== Öğretmen Ayşe =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok('Öğretmen e-postayla öğrenci ekler (Elif)', public.add_student_by_email('ELIF@mail.com ', '12. Sınıf', 'YKS - Sayısal') is not null);
select pg_temp.ok('Öğretmen e-postayla öğrenci ekler (Mert)', public.add_student_by_email('mert@mail.com') is not null);
select pg_temp.fails('Öğretmen, öğretmen hesabını öğrenci olarak ekleyemez', $$select public.add_student_by_email('mehmet@okul.com')$$);
select pg_temp.fails('Olmayan e-posta eklenemez', $$select public.add_student_by_email('yok@mail.com')$$);
select pg_temp.ok('Öğretmen kendini + 2 öğrencisini görür (3 profil)', (select count(*) from public.profiles) = 3);
select pg_temp.ok('Öğretmen bağlı olmayan Zeynep''i göremez', not exists (select 1 from public.profiles where email='zeynep@mail.com'));
select pg_temp.fails('Öğretmen doğrudan tabloya bağlantı ekleyip başka öğretmeni öğrenci yapamaz',
  $$insert into public.teacher_students (teacher_id, student_id) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2')$$);
insert into public.lessons (student_id, subject, topic, starts_at, ends_at)
  values ('00000000-0000-0000-0000-0000000000b1','Matematik','Türev', now(), now() + interval '1 hour');
select pg_temp.ok('Öğretmen kendi öğrencisine ders ekler (teacher_id otomatik)', (select teacher_id from public.lessons limit 1) = '00000000-0000-0000-0000-0000000000a1');
select pg_temp.fails('Öğretmen bağlı olmayan öğrenciye ders ekleyemez',
  $$insert into public.lessons (student_id, subject, starts_at, ends_at) values ('00000000-0000-0000-0000-0000000000b3','Fizik', now(), now() + interval '1 hour')$$);
select pg_temp.fails('Bitiş saati başlangıçtan önce olamaz',
  $$insert into public.lessons (student_id, subject, starts_at, ends_at) values ('00000000-0000-0000-0000-0000000000b1','Fizik', now(), now() - interval '1 hour')$$);
insert into public.homework (student_id, title, subject, due_date, question_count)
  values ('00000000-0000-0000-0000-0000000000b1','Türev Test 3','Matematik', current_date + 1, 40);
insert into public.exams (student_id, name, total_net) values ('00000000-0000-0000-0000-0000000000b1','TYT Deneme 1', 78.25);
select pg_temp.ok('Öğretmen öğrencisine ödev ve deneme sonucu ekler', (select count(*) from public.homework) = 1 and (select count(*) from public.exams) = 1);
select pg_temp.fails('Öğretmen rolünü değiştiremez', $$update public.profiles set role='student' where id = auth.uid()$$);

-- ===== Öğrenci Elif =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok('Öğrenci kendi dersini, ödevini, denemesini görür',
  (select count(*) from public.lessons) = 1 and (select count(*) from public.homework) = 1 and (select count(*) from public.exams) = 1);
select pg_temp.ok('Öğrenci öğretmeni Ayşe''nin profilini görür', exists (select 1 from public.profiles where full_name='Ayşe Kara'));
select pg_temp.ok('Öğrenci diğer öğrenciyi (Mert) göremez', not exists (select 1 from public.profiles where email='mert@mail.com'));
update public.homework set solved_count = 28;
select pg_temp.ok('Öğrenci çözdüğü soru sayısını günceller', (select solved_count from public.homework) = 28);
select pg_temp.fails('Öğrenci ödevin başlığını değiştiremez', $$update public.homework set title = 'Kolay ödev'$$);
select pg_temp.fails('Çözülen soru, toplam soruyu aşamaz', $$update public.homework set solved_count = 99$$);
select pg_temp.fails('Öğrenci ders ekleyemez',
  $$insert into public.lessons (teacher_id, student_id, subject, starts_at, ends_at) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000b1','X', now(), now() + interval '1 hour')$$);
select pg_temp.fails('Öğrenci öğrenci ekleyemez', $$select public.add_student_by_email('mert@mail.com')$$);
insert into public.exams (name, total_net) values ('TYT Deneme 2', 83.5);
select pg_temp.ok('Öğrenci kendi deneme sonucunu ekler', (select count(*) from public.exams) = 2);
select pg_temp.fails('Öğrenci başkası adına deneme ekleyemez',
  $$insert into public.exams (student_id, name, total_net) values ('00000000-0000-0000-0000-0000000000b2','Sahte', 100)$$);
update public.profiles set full_name = 'Elif Yılmaz K.' where id = auth.uid();
select pg_temp.ok('Öğrenci kendi adını günceller', (select full_name from public.profiles where id = auth.uid()) = 'Elif Yılmaz K.');
select pg_temp.fails('Öğrenci kendini öğretmen yapamaz', $$update public.profiles set role='teacher' where id = auth.uid()$$);

-- ===== Öğrenci Mert (aynı öğretmen, farklı öğrenci) =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok('Mert, Elif''in ders/ödev/denemelerini göremez',
  (select count(*) from public.lessons) = 0 and (select count(*) from public.homework) = 0 and (select count(*) from public.exams) = 0);
update public.homework set solved_count = 0;
select pg_temp.ok('Mert, Elif''in ödevini değiştiremez', (select solved_count from public.homework where true) is null);

-- ===== Diğer öğretmen Mehmet =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.ok('Başka öğretmen Ayşe''nin öğrencilerini ve verilerini göremez',
  (select count(*) from public.profiles) = 1 and (select count(*) from public.exams) = 0 and (select count(*) from public.teacher_students) = 0);
delete from public.lessons;
reset role;
select pg_temp.ok('Başka öğretmen Ayşe''nin dersini silemez', (select count(*) from public.lessons) = 1);
select pg_temp.ok('Elif''in sorusu değişmedi (Mert yazamadı)', (select solved_count from public.homework) = 28);

-- ===== Giriş yapmamış kullanıcı =====
set role anon;
select pg_temp.fails('Giriş yapmamış kullanıcı profilleri okuyamaz', $$select * from public.profiles$$);
select pg_temp.fails('Giriş yapmamış kullanıcı öğrenci ekleyemez', $$select public.add_student_by_email('elif@mail.com')$$);
reset role;
\echo TÜM TESTLER TAMAM
