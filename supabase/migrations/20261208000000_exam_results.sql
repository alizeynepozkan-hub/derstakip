-- =====================================================================
-- DersTakip — Deneme sınavı sistemi (ders bazında doğru / yanlış / net)
--
-- Supabase panelinde: SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
-- (İlk şema dosyası 20261207000000_init.sql daha önce çalıştırılmış olmalı.)
--
-- Eklenenler
--   exams.exam_type   Deneme türü: LGS, TYT veya AYT
--   exam_subjects     Her sınavın dersleri ve soru sayıları (sabit tanım tablosu)
--   exam_results      Her denemenin ders bazında doğru / yanlış sayısı ve neti
--   save_exam()       Denemeyi ve tüm ders sonuçlarını tek işlemde kaydeder
--
-- Net hesabı (veri tabanında yapılır, uygulama değiştiremez):
--   LGS      : net = doğru - yanlış / 3   (3 yanlış 1 doğruyu götürür, MEB)
--   TYT, AYT : net = doğru - yanlış / 4   (4 yanlış 1 doğruyu götürür, ÖSYM)
--   Boş bırakılan soru nete etki etmez. exams.total_net = derslerin netleri toplamı (otomatik).
--
-- Yetki: deneme sonuçlarını sadece öğrencinin öğretmeni girer, düzenler ve siler.
--        Öğrenci kendi sonuçlarını ve gelişimini sadece görüntüler.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) DENEME TÜRÜ
-- ---------------------------------------------------------------------
-- Önceden girilmiş (ders ayrıntısı olmayan) denemeler TYT kabul edilir.
alter table public.exams add column exam_type text not null default 'TYT'
  constraint exams_exam_type_check check (exam_type in ('LGS', 'TYT', 'AYT'));
alter table public.exams alter column exam_type drop default;

-- exam_results, (deneme, tür) çiftine bağlanır: sonucun türü denemenin türüyle her zaman aynıdır.
alter table public.exams add constraint exams_id_type_key unique (id, exam_type);
create index exams_student_type_date_idx on public.exams (student_id, exam_type, exam_date desc);


-- ---------------------------------------------------------------------
-- 2) SINAV DERSLERİ (sabit tanımlar)
--    Uygulamadaki src/constants/exams.ts ile birebir aynı olmalıdır.
--    Kaynaklar: MEB LGS (90 soru), ÖSYM YKS kılavuzu (TYT 120, AYT 160 soru).
-- ---------------------------------------------------------------------
create table public.exam_subjects (
  exam_type       text not null check (exam_type in ('LGS', 'TYT', 'AYT')),
  subject_key     text not null,
  section_key     text not null,   -- Testin anahtarı (örn. TYT 'fen' = Fizik + Kimya + Biyoloji)
  name            text not null,
  question_count  integer not null check (question_count > 0),
  sort_order      integer not null,
  primary key (exam_type, subject_key)
);

insert into public.exam_subjects (exam_type, subject_key, section_key, name, question_count, sort_order) values
  -- LGS: Sözel bölüm (50 soru) + Sayısal bölüm (40 soru)
  ('LGS', 'turkce',    'sozel',   'Türkçe',                                    20, 1),
  ('LGS', 'inkilap',   'sozel',   'T.C. İnkılap Tarihi ve Atatürkçülük',      10, 2),
  ('LGS', 'din',       'sozel',   'Din Kültürü ve Ahlak Bilgisi',             10, 3),
  ('LGS', 'ingilizce', 'sozel',   'İngilizce',                                10, 4),
  ('LGS', 'matematik', 'sayisal', 'Matematik',                                20, 5),
  ('LGS', 'fen',       'sayisal', 'Fen Bilimleri',                            20, 6),
  -- TYT (120 soru)
  ('TYT', 'turkce',    'turkce',    'Türkçe',          40, 1),
  ('TYT', 'tarih',     'sosyal',    'Tarih',            5, 2),
  ('TYT', 'cografya',  'sosyal',    'Coğrafya',         5, 3),
  ('TYT', 'felsefe',   'sosyal',    'Felsefe',          5, 4),
  ('TYT', 'din',       'sosyal',    'Din Kültürü',      5, 5),
  ('TYT', 'matematik', 'matematik', 'Temel Matematik', 40, 6),
  ('TYT', 'fizik',     'fen',       'Fizik',            7, 7),
  ('TYT', 'kimya',     'fen',       'Kimya',            7, 8),
  ('TYT', 'biyoloji',  'fen',       'Biyoloji',         6, 9),
  -- AYT (4 test × 40 soru; öğrenci sadece kendi puan türünün testlerini çözer)
  ('AYT', 'edebiyat',  'tde_sb1',   'Türk Dili ve Edebiyatı', 24, 1),
  ('AYT', 'tarih1',    'tde_sb1',   'Tarih-1',                10, 2),
  ('AYT', 'cografya1', 'tde_sb1',   'Coğrafya-1',              6, 3),
  ('AYT', 'tarih2',    'sb2',       'Tarih-2',                11, 4),
  ('AYT', 'cografya2', 'sb2',       'Coğrafya-2',             11, 5),
  ('AYT', 'felsefe',   'sb2',       'Felsefe Grubu',          12, 6),
  ('AYT', 'din',       'sb2',       'Din Kültürü',             6, 7),
  ('AYT', 'matematik', 'matematik', 'Matematik',              40, 8),
  ('AYT', 'fizik',     'fen',       'Fizik',                  14, 9),
  ('AYT', 'kimya',     'fen',       'Kimya',                  13, 10),
  ('AYT', 'biyoloji',  'fen',       'Biyoloji',               13, 11);


-- ---------------------------------------------------------------------
-- 3) DERS BAZINDA SONUÇLAR
-- ---------------------------------------------------------------------
create table public.exam_results (
  exam_id      uuid not null,
  exam_type    text not null,
  subject_key  text not null,
  correct      integer not null check (correct >= 0),
  wrong        integer not null check (wrong >= 0),
  -- Net veri tabanında hesaplanır; LGS'de 3, YKS'de 4 yanlış 1 doğruyu götürür.
  net          numeric(8, 4) generated always as (
                 correct - wrong::numeric / (case when exam_type = 'LGS' then 3 else 4 end)
               ) stored,
  primary key (exam_id, subject_key),
  foreign key (exam_id, exam_type) references public.exams (id, exam_type) on delete cascade,
  foreign key (exam_type, subject_key) references public.exam_subjects (exam_type, subject_key)
);

-- Doğru + yanlış, dersin soru sayısını aşamaz (boş = soru sayısı - doğru - yanlış).
create function public.exam_results_check_counts()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_subject public.exam_subjects%rowtype;
begin
  select * into v_subject from public.exam_subjects
  where exam_type = new.exam_type and subject_key = new.subject_key;

  if new.correct + new.wrong > v_subject.question_count then
    raise exception '% dersinde doğru + yanlış sayısı soru sayısını (%) aşamaz.', v_subject.name, v_subject.question_count;
  end if;
  return new;
end;
$$;

create trigger exam_results_check_counts
  before insert or update on public.exam_results
  for each row execute function public.exam_results_check_counts();

-- Denemenin toplam neti, ders netlerinin toplamı olarak otomatik güncellenir.
create function public.exam_results_update_total()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_exam uuid := coalesce(new.exam_id, old.exam_id);
begin
  update public.exams
  set total_net = round(coalesce((select sum(net) from public.exam_results where exam_id = v_exam), 0), 2)
  where id = v_exam;
  return null;
end;
$$;

create trigger exam_results_update_total
  after insert or update or delete on public.exam_results
  for each row execute function public.exam_results_update_total();


-- ---------------------------------------------------------------------
-- 4) DENEMEYİ TEK İŞLEMDE KAYDETME
--    p_exam_id null ise yeni deneme açar, değilse mevcut denemeyi ve tüm ders sonuçlarını değiştirir.
--    p_results: [{"subject_key": "turkce", "correct": 15, "wrong": 3}, ...]
--    security invoker: tüm satır güvenlik kuralları (RLS) çağıranın yetkisiyle uygulanır.
-- ---------------------------------------------------------------------
create function public.save_exam(
  p_exam_id    uuid,
  p_student_id uuid,
  p_exam_type  text,
  p_name       text,
  p_exam_date  date,
  p_results    jsonb
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_teacher_of(p_student_id) then
    raise exception 'Deneme sonucunu sadece öğrencinin öğretmeni girebilir.';
  end if;
  if trim(coalesce(p_name, '')) = '' then
    raise exception 'Deneme adını yaz.';
  end if;
  if p_exam_date is null or p_exam_date > current_date + 1 then
    raise exception 'Deneme tarihi ileri bir tarih olamaz.';
  end if;
  if jsonb_typeof(p_results) is distinct from 'array' or jsonb_array_length(p_results) = 0 then
    raise exception 'En az bir dersin sonucunu gir.';
  end if;

  if p_exam_id is null then
    insert into public.exams (student_id, name, exam_date, exam_type, total_net)
    values (p_student_id, trim(p_name), p_exam_date, p_exam_type, 0)
    returning id into v_id;
  else
    -- Önce eski ders sonuçları silinir (deneme türü değişebilir), sonra deneme güncellenir.
    delete from public.exam_results r
    using public.exams e
    where r.exam_id = e.id and e.id = p_exam_id and e.student_id = p_student_id;

    update public.exams
    set name = trim(p_name), exam_date = p_exam_date, exam_type = p_exam_type
    where id = p_exam_id and student_id = p_student_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Deneme bulunamadı. Silinmiş olabilir.';
    end if;
  end if;

  insert into public.exam_results (exam_id, exam_type, subject_key, correct, wrong)
  select v_id, p_exam_type, r ->> 'subject_key', (r ->> 'correct')::integer, (r ->> 'wrong')::integer
  from jsonb_array_elements(p_results) as r;

  return v_id;
end;
$$;


-- ---------------------------------------------------------------------
-- 5) ERİŞİM İZİNLERİ ve ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.exam_subjects enable row level security;
alter table public.exam_results  enable row level security;

revoke all on public.exam_subjects, public.exam_results from anon;
grant select on public.exam_subjects to authenticated;
grant select, insert, update, delete on public.exam_results to authenticated;

revoke execute on function public.save_exam(uuid, uuid, text, text, date, jsonb) from public, anon;
grant execute on function public.save_exam(uuid, uuid, text, text, date, jsonb) to authenticated;

-- Ders tanımları: giriş yapan herkes okur, kimse değiştiremez.
create policy "exam_subjects_select"
  on public.exam_subjects for select to authenticated
  using (true);

-- Ders sonuçları: denemeyi görebilen (öğrencinin kendisi ve öğretmeni) sonuçlarını da görür.
create policy "exam_results_select"
  on public.exam_results for select to authenticated
  using (exists (select 1 from public.exams e where e.id = exam_id));

-- Ders sonuçları: sadece öğrencinin öğretmeni ekler / değiştirir / siler.
create policy "exam_results_insert"
  on public.exam_results for insert to authenticated
  with check (exists (select 1 from public.exams e where e.id = exam_id and public.is_teacher_of(e.student_id)));

create policy "exam_results_update"
  on public.exam_results for update to authenticated
  using (exists (select 1 from public.exams e where e.id = exam_id and public.is_teacher_of(e.student_id)))
  with check (exists (select 1 from public.exams e where e.id = exam_id and public.is_teacher_of(e.student_id)));

create policy "exam_results_delete"
  on public.exam_results for delete to authenticated
  using (exists (select 1 from public.exams e where e.id = exam_id and public.is_teacher_of(e.student_id)));

-- Denemeler: artık sadece öğretmen girer / düzenler / siler (öğrenci sadece görüntüler).
drop policy "exams_insert" on public.exams;
drop policy "exams_update" on public.exams;
drop policy "exams_delete" on public.exams;

create policy "exams_insert"
  on public.exams for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_teacher_of(student_id));

create policy "exams_update"
  on public.exams for update to authenticated
  using (public.is_teacher_of(student_id))
  with check (public.is_teacher_of(student_id));

create policy "exams_delete"
  on public.exams for delete to authenticated
  using (public.is_teacher_of(student_id));
