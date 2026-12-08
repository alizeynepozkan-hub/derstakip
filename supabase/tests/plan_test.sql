-- Günlük program testleri (20261210000000_daily_plans.sql). Sadece yerel test veri tabanında çalıştırın.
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

-- ===== Öğretmen Ayşe, Elif için Salı planı =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.plan_items (student_id, plan_date, start_time, end_time, kind, title) values
  ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '08:20', '15:00', 'school', 'Okul'),
  ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '15:00', '15:30', 'rest', 'Eve Geçiş + Dinlenme');
insert into public.plan_items (student_id, plan_date, start_time, end_time, kind, exam_type, subject_key, topic, question_count, detail) values
  ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '15:30', '16:30', 'study', 'LGS', 'matematik', 'Kareköklü İfadeler', 30, 'Özel Ders Ödev'),
  ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '16:40', '17:20', 'study', 'LGS', 'fen', 'Basınç', 30, '');
insert into public.plan_items (student_id, plan_date, start_time, kind, title) values
  ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '23:20', 'other', 'Gün Sonu Değerlendirmesi');
select pg_temp.ok('Öğretmen günlük plan oluşturur (5 blok, bitişsiz blok dahil)', (select count(*) from public.plan_items) = 5);
select pg_temp.fails('Bitiş saati başlangıçtan önce olamaz',
  $$insert into public.plan_items (student_id, plan_date, start_time, end_time, kind) values ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '17:00', '16:00', 'rest')$$);
select pg_temp.fails('Ders bloğunda ders seçilmeli',
  $$insert into public.plan_items (student_id, plan_date, start_time, kind) values ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '18:00', 'study')$$);
select pg_temp.fails('Geçersiz blok türü reddedilir',
  $$insert into public.plan_items (student_id, plan_date, start_time, kind) values ('00000000-0000-0000-0000-0000000000b1', '2026-12-08', '18:00', 'oyun')$$);
select pg_temp.fails('Bağlı olmayan öğrenciye (Zeynep) plan yapılamaz',
  $$insert into public.plan_items (student_id, plan_date, start_time, kind) values ('00000000-0000-0000-0000-0000000000b3', '2026-12-08', '18:00', 'rest')$$);

-- Hafta sonu dahil kopyalama
select pg_temp.ok('Salı planı Çarşamba, Cumartesi ve Pazar''a kopyalanır (3 x 5 = 15 blok)',
  public.copy_plan_day('00000000-0000-0000-0000-0000000000b1', '2026-12-08', array['2026-12-09', '2026-12-12', '2026-12-13']::date[]) = 15);
select pg_temp.ok('Pazar günü 5 blok var', (select count(*) from public.plan_items where plan_date = '2026-12-13') = 5);
select public.copy_plan_day('00000000-0000-0000-0000-0000000000b1', '2026-12-08', array['2026-12-13']::date[], true);
select pg_temp.ok('Tekrar kopyalama (değiştir) çift kayıt oluşturmaz',
  (select count(*) from public.plan_items where plan_date = '2026-12-13') = 5);
select public.copy_plan_day('00000000-0000-0000-0000-0000000000b1', '2026-12-08', array['2026-12-13']::date[], false);
select pg_temp.ok('Üstüne ekle seçeneği mevcut planı korur',
  (select count(*) from public.plan_items where plan_date = '2026-12-13') = 10);
select pg_temp.fails('Gün kendi üzerine kopyalanamaz',
  $$select public.copy_plan_day('00000000-0000-0000-0000-0000000000b1', '2026-12-08', array['2026-12-08']::date[])$$);
select pg_temp.fails('Boş gün kopyalanamaz',
  $$select public.copy_plan_day('00000000-0000-0000-0000-0000000000b1', '2026-12-20', array['2026-12-21']::date[])$$);
select pg_temp.fails('Bağlı olmayan öğrencinin günü kopyalanamaz',
  $$select public.copy_plan_day('00000000-0000-0000-0000-0000000000b3', '2026-12-08', array['2026-12-09']::date[])$$);

-- ===== Öğrenci Elif =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok('Öğrenci kendi planını görür', (select count(*) from public.plan_items where plan_date = '2026-12-08') = 5);
update public.plan_items set done_at = now() where plan_date = '2026-12-08' and kind = 'study';
select pg_temp.ok('Öğrenci ders bloklarını yapıldı olarak işaretler',
  (select count(*) from public.plan_items where plan_date = '2026-12-08' and done_at is not null) = 2);
select pg_temp.fails('Öğrenci konuyu değiştiremez', $$update public.plan_items set topic = 'Kolay konu' where kind = 'study'$$);
select pg_temp.fails('Öğrenci saati değiştiremez', $$update public.plan_items set start_time = '20:00' where kind = 'study'$$);
select pg_temp.fails('Öğrenci kendine blok ekleyemez',
  $$insert into public.plan_items (teacher_id, student_id, plan_date, start_time, kind) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '2026-12-08', '19:00', 'rest')$$);
select pg_temp.fails('Öğrenci gün kopyalayamaz',
  $$select public.copy_plan_day('00000000-0000-0000-0000-0000000000b1', '2026-12-08', array['2026-12-10']::date[])$$);
delete from public.plan_items;

-- ===== Mert ve diğer öğretmen =====
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok('Mert, Elif''in planını göremez', (select count(*) from public.plan_items) = 0);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select pg_temp.ok('Başka öğretmen Ayşe''nin planlarını göremez', (select count(*) from public.plan_items) = 0);
delete from public.plan_items;
reset role;
select pg_temp.ok('Öğrencinin ve başka öğretmenin silme denemesi etkisiz; kopyalarda yapıldı işareti yok',
  (select count(*) from public.plan_items) = 25
  and (select count(*) from public.plan_items where done_at is not null and plan_date <> '2026-12-08') = 0);

set role anon;
select pg_temp.fails('Giriş yapmamış kullanıcı planları okuyamaz', $$select * from public.plan_items$$);
reset role;
\echo PROGRAM TESTLERİ TAMAM
