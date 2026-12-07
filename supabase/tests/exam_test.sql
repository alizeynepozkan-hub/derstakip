-- Deneme sistemi testleri (20261208000000_exam_results.sql). Sadece yerel test veri tabanında çalıştırın.
-- rls_test.sql'den SONRA çalışır: onun oluşturduğu kullanıcıları ve denemeleri kullanır.
\set ON_ERROR_STOP 1

-- create or replace: rls_test.sql ile aynı oturumda çalıştırılırsa da hata vermez.
create or replace function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.ok(label text, cond boolean) returns void language plpgsql as $$
begin if cond then raise notice 'GEÇTİ  %', label; else raise exception 'KALDI  %', label; end if; end $$;
create or replace function pg_temp.fails(label text, stmt text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then raise notice 'GEÇTİ  % (hata: %)', label, sqlerrm; return; end;
  raise exception 'KALDI  % — hata bekleniyordu ama işlem başarılı oldu', label;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

select pg_temp.ok('Eski denemeler TYT türüne geçirildi', (select bool_and(exam_type = 'TYT') from public.exams) and (select count(*) from public.exams) = 2);
select pg_temp.ok('Ders tanımları: LGS 90, TYT 120, AYT 160 soru',
  (select sum(question_count) from public.exam_subjects where exam_type = 'LGS') = 90
  and (select sum(question_count) from public.exam_subjects where exam_type = 'TYT') = 120
  and (select sum(question_count) from public.exam_subjects where exam_type = 'AYT') = 160);
select pg_temp.ok('AYT testleri 40''ar soru',
  (select bool_and(s = 40) from (select sum(question_count) s from public.exam_subjects where exam_type = 'AYT' group by section_key) t));

set role authenticated;

-- ===== Öğretmen Ayşe, öğrencisi Elif'e LGS denemesi girer =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
insert into ids select 'lgs1', public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'LGS', ' LGS Deneme 1 ', current_date,
  '[{"subject_key":"turkce","correct":15,"wrong":3},{"subject_key":"matematik","correct":12,"wrong":6},{"subject_key":"fen","correct":18,"wrong":2},{"subject_key":"ingilizce","correct":0,"wrong":3}]');
select pg_temp.ok('LGS: 15D 3Y = 14 net (3 yanlış 1 doğruyu götürür)',
  (select net from public.exam_results where exam_id = (select id from ids where name = 'lgs1') and subject_key = 'turkce') = 14);
select pg_temp.ok('LGS: 12D 6Y = 10 net', (select net from public.exam_results where exam_id = (select id from ids where name = 'lgs1') and subject_key = 'matematik') = 10);
select pg_temp.ok('LGS: 0D 3Y = -1 net', (select net from public.exam_results where exam_id = (select id from ids where name = 'lgs1') and subject_key = 'ingilizce') = -1);
select pg_temp.ok('LGS toplam net = 14 + 10 + 17,33 - 1 = 40,33 ve ad boşluksuz kaydedildi',
  (select total_net = 40.33 and name = 'LGS Deneme 1' and exam_type = 'LGS' from public.exams where id = (select id from ids where name = 'lgs1')));

insert into ids select 'tyt1', public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'TYT', 'TYT Deneme 3', current_date,
  '[{"subject_key":"turkce","correct":30,"wrong":8},{"subject_key":"fizik","correct":5,"wrong":2}]');
select pg_temp.ok('TYT: 30D 8Y = 28 net, 5D 2Y = 4,5 net (4 yanlış 1 doğruyu götürür); toplam 32,5',
  (select total_net from public.exams where id = (select id from ids where name = 'tyt1')) = 32.5);

select pg_temp.fails('Doğru + yanlış soru sayısını aşamaz (LGS Türkçe 18D 3Y > 20)',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'LGS', 'X', current_date, '[{"subject_key":"turkce","correct":18,"wrong":3}]')$$);
select pg_temp.fails('Sınavda olmayan ders girilemez (LGS''de Fizik yok)',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'LGS', 'X', current_date, '[{"subject_key":"fizik","correct":1,"wrong":0}]')$$);
select pg_temp.fails('Negatif doğru sayısı girilemez',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'TYT', 'X', current_date, '[{"subject_key":"turkce","correct":-1,"wrong":0}]')$$);
select pg_temp.fails('Ders sonucu olmadan deneme kaydedilemez',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'TYT', 'X', current_date, '[]')$$);
select pg_temp.fails('İleri tarihli deneme girilemez',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'TYT', 'X', current_date + 10, '[{"subject_key":"turkce","correct":1,"wrong":0}]')$$);
select pg_temp.fails('Bağlı olmayan öğrenciye (Zeynep) deneme girilemez',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b3', 'TYT', 'X', current_date, '[{"subject_key":"turkce","correct":1,"wrong":0}]')$$);
select pg_temp.fails('Hatalı kayıt yarım kalmaz: geçersiz ikinci ders tüm kaydı iptal eder',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'TYT', 'Yarım', current_date, '[{"subject_key":"turkce","correct":1,"wrong":0},{"subject_key":"yok","correct":1,"wrong":0}]')$$);
select pg_temp.ok('...ve "Yarım" adlı deneme oluşmadı', not exists (select 1 from public.exams where name = 'Yarım'));

-- Düzenleme: LGS denemesi TYT'ye çevrilir, eski ders sonuçları silinir
select public.save_exam((select id from ids where name = 'lgs1'), '00000000-0000-0000-0000-0000000000b1', 'TYT', 'Düzeltilmiş', current_date - 1,
  '[{"subject_key":"matematik","correct":20,"wrong":4}]');
select pg_temp.ok('Düzenleme: tür TYT oldu, tek ders kaldı, toplam 19',
  (select exam_type = 'TYT' and total_net = 19 and name = 'Düzeltilmiş' from public.exams where id = (select id from ids where name = 'lgs1'))
  and (select count(*) from public.exam_results where exam_id = (select id from ids where name = 'lgs1')) = 1);
select pg_temp.fails('Sonucu olan denemenin türü doğrudan değiştirilemez (sonuçlarla tutarsız olur)',
  $$update public.exams set exam_type = 'AYT' where id = (select id from ids where name = 'tyt1')$$);

-- ===== Öğrenci Elif: görür ama değiştiremez =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok('Öğrenci kendi ders sonuçlarını görür (1 + 2 satır)', (select count(*) from public.exam_results) = 3);
select pg_temp.ok('Öğrenci ders tanımlarını okur', (select count(*) from public.exam_subjects) = 26);
select pg_temp.fails('Öğrenci deneme kaydedemez',
  $$select public.save_exam(null, '00000000-0000-0000-0000-0000000000b1', 'TYT', 'Kendi', current_date, '[{"subject_key":"turkce","correct":40,"wrong":0}]')$$);
select pg_temp.fails('Öğrenci tabloya doğrudan deneme ekleyemez',
  $$insert into public.exams (name, exam_type, total_net) values ('Sahte', 'TYT', 120)$$);
update public.exam_results set correct = 40 where subject_key = 'turkce';
update public.exams set total_net = 120;
delete from public.exams;
reset role;
select pg_temp.ok('Öğrencinin güncelleme/silme denemeleri hiçbir satırı etkilemedi',
  (select correct from public.exam_results where exam_id = (select id from ids where name = 'tyt1') and subject_key = 'turkce') = 30
  and (select count(*) from public.exams) = 4 and (select max(total_net) from public.exams) < 120);
set role authenticated;
select pg_temp.fails('Ders tanımları değiştirilemez', $$update public.exam_subjects set question_count = 99$$);
reset role;
select pg_temp.ok('...ders tanımları aynı kaldı', (select max(question_count) from public.exam_subjects) = 40);

-- ===== Diğer öğrenci ve diğer öğretmen =====
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok('Mert, Elif''in ders sonuçlarını göremez', (select count(*) from public.exam_results) = 0);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.ok('Başka öğretmen Elif''in sonuçlarını göremez', (select count(*) from public.exam_results) = 0);
select pg_temp.fails('Başka öğretmen Elif''in denemesini düzenleyemez',
  $$select public.save_exam((select id from ids where name = 'tyt1'), '00000000-0000-0000-0000-0000000000b1', 'TYT', 'X', current_date, '[{"subject_key":"turkce","correct":1,"wrong":0}]')$$);

-- ===== Silme: ders sonuçları da silinir =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
delete from public.exams where id = (select id from ids where name = 'tyt1');
reset role;
select pg_temp.ok('Deneme silinince ders sonuçları da silindi',
  not exists (select 1 from public.exam_results where exam_id = (select id from ids where name = 'tyt1')));

set role anon;
select pg_temp.fails('Giriş yapmamış kullanıcı ders sonuçlarını okuyamaz', $$select * from public.exam_results$$);
reset role;
\echo DENEME TESTLERİ TAMAM
