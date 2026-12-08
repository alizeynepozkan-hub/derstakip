-- =====================================================================
-- DersTakip — Günlük program (saat saat çalışma planı)
--
-- Supabase panelinde: SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
-- (Önceki migration dosyaları daha önce çalıştırılmış olmalı.)
--
-- plan_items: öğretmenin öğrencisi için bir günün tek bir zaman bloğu
--   (ör. 15.30-16.30 Matematik · Kareköklü İfadeler · 30 soru, 16.30-16.40 Dinlenme, 08.20-15.00 Okul).
-- Hafta sonu dahil her gün için ayrı plan yapılır. Öğrenci kendi planını görür ve blokları "yaptım" diye işaretler.
-- copy_plan_day: bir günün planını seçilen günlere tek işlemde kopyalar.
-- =====================================================================

create table public.plan_items (
  id              uuid primary key default gen_random_uuid(),
  teacher_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  student_id      uuid not null references public.profiles (id) on delete cascade,
  plan_date       date not null,
  start_time      time not null,
  end_time        time,                                     -- Boş olabilir (ör. "23.20 Gün sonu değerlendirmesi")
  -- study: ders çalışma · private: özel ders · school: okul · rest: dinlenme · meal: yemek
  -- review: tekrar / hata defteri · exam: deneme sınavı · reading: kitap okuma · other: diğer
  kind            text not null check (kind in ('study', 'private', 'school', 'rest', 'meal', 'review', 'exam', 'reading', 'other')),
  exam_type       text check (exam_type in ('LGS', 'TYT', 'AYT')),
  subject_key     text check (length(subject_key) between 1 and 40),
  topic           text not null default '' check (length(topic) <= 200),
  subtopic        text not null default '' check (length(subtopic) <= 200),
  question_count  integer check (question_count between 1 and 1000),
  title           text not null default '' check (length(title) <= 120),   -- Ders dışı bloklarda başlık (ör. "Ali Öğretmen Özel Ders")
  detail          text not null default '' check (length(detail) <= 300),  -- Ek açıklama (ör. "Özel Ders Soru Bankası")
  done_at         timestamptz,                                              -- Öğrenci "yaptım" dediğinde dolar
  created_at      timestamptz not null default now(),
  constraint plan_items_time_order check (end_time is null or end_time > start_time),
  constraint plan_items_study_subject check (kind <> 'study' or subject_key is not null)
);
create index plan_items_student_day_idx on public.plan_items (student_id, plan_date, start_time);
create index plan_items_teacher_day_idx on public.plan_items (teacher_id, plan_date);

-- Öğrenci kendi planında sadece "yaptım" işaretini değiştirebilir.
create function public.plan_items_student_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select auth.uid()) = old.student_id and (select auth.uid()) is distinct from old.teacher_id then
    if (new.teacher_id, new.student_id, new.plan_date, new.start_time, new.end_time, new.kind, new.exam_type,
        new.subject_key, new.topic, new.subtopic, new.question_count, new.title, new.detail, new.created_at)
       is distinct from
       (old.teacher_id, old.student_id, old.plan_date, old.start_time, old.end_time, old.kind, old.exam_type,
        old.subject_key, old.topic, old.subtopic, old.question_count, old.title, old.detail, old.created_at) then
      raise exception 'Öğrenciler programı değiştiremez, sadece yapıldı olarak işaretleyebilir.';
    end if;
  end if;
  return new;
end;
$$;

create trigger plan_items_student_guard
  before update on public.plan_items
  for each row execute function public.plan_items_student_guard();


-- ---------------------------------------------------------------------
-- ERİŞİM İZİNLERİ ve ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.plan_items enable row level security;
revoke all on public.plan_items from anon;
grant select, insert, update, delete on public.plan_items to authenticated;

create policy "plan_items_select"
  on public.plan_items for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

create policy "plan_items_insert"
  on public.plan_items for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id));

create policy "plan_items_update"
  on public.plan_items for update to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()))
  with check (
    (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id))
    or student_id = (select auth.uid())
  );

create policy "plan_items_delete"
  on public.plan_items for delete to authenticated
  using (teacher_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- GÜN KOPYALAMA: p_from gününün planını p_to günlerine kopyalar (tek işlem).
-- p_replace = true ise hedef günlerdeki mevcut plan önce silinir; false ise üstüne eklenir.
-- Kopyalanan blokların "yaptım" işaretleri kopyalanmaz. Döndürür: oluşturulan blok sayısı.
-- ---------------------------------------------------------------------
create function public.copy_plan_day(p_student_id uuid, p_from date, p_to date[], p_replace boolean default true)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_teacher_of(p_student_id) then
    raise exception 'Bu öğrenci için program yapma yetkin yok.';
  end if;
  if p_to is null or cardinality(p_to) = 0 then
    raise exception 'Kopyalanacak gün seçilmedi.';
  end if;
  if cardinality(p_to) > 62 then
    raise exception 'Tek seferde en fazla 62 güne kopyalanabilir.';
  end if;
  if p_from = any (p_to) then
    raise exception 'Bir gün kendi üzerine kopyalanamaz.';
  end if;
  if not exists (
    select 1 from public.plan_items
    where teacher_id = (select auth.uid()) and student_id = p_student_id and plan_date = p_from
  ) then
    raise exception 'Kopyalanacak günde program yok.';
  end if;

  if p_replace then
    delete from public.plan_items
    where teacher_id = (select auth.uid()) and student_id = p_student_id and plan_date = any (p_to);
  end if;

  insert into public.plan_items
    (teacher_id, student_id, plan_date, start_time, end_time, kind, exam_type, subject_key, topic, subtopic,
     question_count, title, detail)
  select (select auth.uid()), i.student_id, d.day, i.start_time, i.end_time, i.kind, i.exam_type, i.subject_key,
         i.topic, i.subtopic, i.question_count, i.title, i.detail
  from public.plan_items i
  cross join (select distinct unnest(p_to) as day) d
  where i.teacher_id = (select auth.uid()) and i.student_id = p_student_id and i.plan_date = p_from;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.copy_plan_day(uuid, date, date[], boolean) from public, anon;
grant execute on function public.copy_plan_day(uuid, date, date[], boolean) to authenticated;
