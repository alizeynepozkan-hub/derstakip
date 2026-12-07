-- =====================================================================
-- DersTakip — ilk veri tabanı şeması
--
-- Supabase panelinde: SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
-- (Supabase CLI kullanıyorsan: supabase db push)
--
-- Tablolar
--   profiles          Her kullanıcının adı ve rolü (öğretmen / öğrenci)
--   teacher_students  Hangi öğrenci hangi öğretmene bağlı (+ sınıf, hedef)
--   lessons           Ders programı
--   homework          Ödev ve soru takibi
--   exams             Deneme sınavı sonuçları (toplam net)
--
-- Güvenlik (Row Level Security): her kullanıcı sadece kendi verisini,
-- öğretmen ise sadece kendisine bağlı öğrencilerin verisini görebilir.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) PROFİLLER
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  role        text not null check (role in ('teacher', 'student')),
  created_at  timestamptz not null default now()
);

-- Kayıt olunca (auth.users'a satır eklenince) profil otomatik oluşturulur.
-- Ad ve rol, uygulamanın signUp çağrısında gönderdiği metadata'dan okunur.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    case when new.raw_user_meta_data ->> 'role' = 'teacher' then 'teacher' else 'student' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 2) ÖĞRETMEN–ÖĞRENCİ BAĞLANTISI
-- ---------------------------------------------------------------------
create table public.teacher_students (
  teacher_id  uuid not null references public.profiles (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  grade       text not null default '',   -- Örn: "12. Sınıf"
  target      text not null default '',   -- Örn: "YKS - Sayısal"
  created_at  timestamptz not null default now(),
  primary key (teacher_id, student_id)
);
create index teacher_students_student_idx on public.teacher_students (student_id);


-- ---------------------------------------------------------------------
-- 3) YARDIMCI FONKSİYONLAR (RLS kurallarında kullanılır)
--    security definer: RLS'e takılmadan kontrol yapar, sonsuz döngüyü önler.
-- ---------------------------------------------------------------------
create function public.role_of(p_user uuid)
returns text
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = p_user $$;

-- Giriş yapan kullanıcı, verilen öğrencinin öğretmeni mi?
create function public.is_teacher_of(p_student uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.teacher_students
    where teacher_id = (select auth.uid()) and student_id = p_student
  )
$$;

-- Giriş yapan kullanıcı, verilen öğretmenin öğrencisi mi?
create function public.is_student_of(p_teacher uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.teacher_students
    where student_id = (select auth.uid()) and teacher_id = p_teacher
  )
$$;

-- Öğretmen, e-posta adresiyle kayıtlı bir öğrenciyi kendine bağlar.
-- (Öğrenci profillerini doğrudan arayamadığı için bu fonksiyon üzerinden yapılır.)
create function public.add_student_by_email(p_email text, p_grade text default '', p_target text default '')
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_student uuid;
begin
  if public.role_of((select auth.uid())) is distinct from 'teacher' then
    raise exception 'Sadece öğretmenler öğrenci ekleyebilir.';
  end if;

  select id into v_student
  from public.profiles
  where lower(email) = lower(trim(p_email)) and role = 'student';

  if v_student is null then
    raise exception 'Bu e-posta ile kayıtlı bir öğrenci bulunamadı.';
  end if;

  insert into public.teacher_students (teacher_id, student_id, grade, target)
  values ((select auth.uid()), v_student, coalesce(p_grade, ''), coalesce(p_target, ''))
  on conflict (teacher_id, student_id) do update
    set grade = excluded.grade, target = excluded.target;

  return v_student;
end;
$$;


-- ---------------------------------------------------------------------
-- 4) DERS PROGRAMI
-- ---------------------------------------------------------------------
create table public.lessons (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  subject     text not null,
  topic       text not null default '',
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  created_at  timestamptz not null default now(),
  constraint lessons_time_check check (ends_at > starts_at)
);
create index lessons_teacher_time_idx on public.lessons (teacher_id, starts_at);
create index lessons_student_time_idx on public.lessons (student_id, starts_at);


-- ---------------------------------------------------------------------
-- 5) ÖDEVLER
-- ---------------------------------------------------------------------
create table public.homework (
  id              uuid primary key default gen_random_uuid(),
  teacher_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  student_id      uuid not null references public.profiles (id) on delete cascade,
  title           text not null,
  subject         text not null,
  due_date        date not null,
  question_count  integer not null default 0 check (question_count >= 0),
  solved_count    integer not null default 0,
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  constraint homework_solved_check check (solved_count between 0 and question_count)
);
create index homework_teacher_due_idx on public.homework (teacher_id, due_date);
create index homework_student_due_idx on public.homework (student_id, due_date);

-- Öğrenci kendi ödevinde sadece çözülen soru sayısını ve tamamlanma durumunu değiştirebilir.
create function public.homework_student_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select auth.uid()) = old.student_id and (select auth.uid()) is distinct from old.teacher_id then
    if (new.teacher_id, new.student_id, new.title, new.subject, new.due_date, new.question_count)
       is distinct from
       (old.teacher_id, old.student_id, old.title, old.subject, old.due_date, old.question_count) then
      raise exception 'Öğrenciler sadece çözülen soru sayısını güncelleyebilir.';
    end if;
  end if;
  return new;
end;
$$;

create trigger homework_student_guard
  before update on public.homework
  for each row execute function public.homework_student_guard();


-- ---------------------------------------------------------------------
-- 6) DENEME SINAVLARI
-- ---------------------------------------------------------------------
create table public.exams (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_by  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null,
  exam_date   date not null default current_date,
  total_net   numeric(6, 2) not null,
  created_at  timestamptz not null default now()
);
create index exams_student_date_idx on public.exams (student_id, exam_date desc);


-- ---------------------------------------------------------------------
-- 7) ERİŞİM İZİNLERİ ve ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.teacher_students enable row level security;
alter table public.lessons          enable row level security;
alter table public.homework         enable row level security;
alter table public.exams            enable row level security;

-- Giriş yapmamış kullanıcılar (anon) hiçbir tabloya erişemez.
revoke all on public.profiles, public.teacher_students, public.lessons, public.homework, public.exams from anon;
grant select, insert, update, delete on public.teacher_students, public.lessons, public.homework, public.exams to authenticated;
-- Profillerde sadece okuma ve ad güncelleme serbest (rol değiştirilemez).
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

revoke execute on function public.add_student_by_email(text, text, text) from public, anon;
grant execute on function public.add_student_by_email(text, text, text) to authenticated;

-- profiles
-- Profil: kendini, öğrencilerini ve öğretmenlerini gör
create policy "profiles_select"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_teacher_of(id) or public.is_student_of(id));

-- Profil: sadece kendi adını güncelle
create policy "profiles_update"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- teacher_students
-- Bağlantı: öğretmen ve öğrenci kendi bağlantılarını görür
create policy "teacher_students_select"
  on public.teacher_students for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

-- Bağlantı: öğretmen kendi öğrencisini ekler
create policy "teacher_students_insert"
  on public.teacher_students for insert to authenticated
  with check (
    teacher_id = (select auth.uid())
    and public.role_of(teacher_id) = 'teacher'
    and public.role_of(student_id) = 'student'
  );

-- Bağlantı: öğretmen kendi öğrencisini günceller
create policy "teacher_students_update"
  on public.teacher_students for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and public.role_of(student_id) = 'student');

-- Bağlantı: öğretmen kendi öğrencisini çıkarır
create policy "teacher_students_delete"
  on public.teacher_students for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- lessons
-- Ders: öğretmen ve öğrenci kendi derslerini görür
create policy "lessons_select"
  on public.lessons for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

-- Ders: öğretmen kendi öğrencisine ders ekler
create policy "lessons_insert"
  on public.lessons for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id));

-- Ders: öğretmen kendi dersini günceller
create policy "lessons_update"
  on public.lessons for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id));

-- Ders: öğretmen kendi dersini siler
create policy "lessons_delete"
  on public.lessons for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- homework
-- Ödev: öğretmen ve öğrenci kendi ödevlerini görür
create policy "homework_select"
  on public.homework for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

-- Ödev: öğretmen kendi öğrencisine ödev verir
create policy "homework_insert"
  on public.homework for insert to authenticated
  with check (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id));

-- Ödev: öğretmen ödevi, öğrenci ilerlemesini günceller
create policy "homework_update"
  on public.homework for update to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()))
  with check (
    (teacher_id = (select auth.uid()) and public.is_teacher_of(student_id))
    or student_id = (select auth.uid())
  );

-- Ödev: öğretmen kendi ödevini siler
create policy "homework_delete"
  on public.homework for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- exams
-- Deneme: öğrenci kendi, öğretmen öğrencilerinin sonuçlarını görür
create policy "exams_select"
  on public.exams for select to authenticated
  using (student_id = (select auth.uid()) or public.is_teacher_of(student_id));

-- Deneme: öğrenci kendine, öğretmen öğrencisine sonuç ekler
create policy "exams_insert"
  on public.exams for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (student_id = (select auth.uid()) or public.is_teacher_of(student_id))
  );

-- Deneme: öğrenci kendi, öğretmen öğrencisinin sonucunu günceller
create policy "exams_update"
  on public.exams for update to authenticated
  using (student_id = (select auth.uid()) or public.is_teacher_of(student_id))
  with check (student_id = (select auth.uid()) or public.is_teacher_of(student_id));

-- Deneme: öğrenci kendi, öğretmen öğrencisinin sonucunu siler
create policy "exams_delete"
  on public.exams for delete to authenticated
  using (student_id = (select auth.uid()) or public.is_teacher_of(student_id));
