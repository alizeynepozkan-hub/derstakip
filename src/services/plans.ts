/**
 * Günlük program (plan_items).
 * - Öğretmen: öğrencisi için herhangi bir güne (hafta sonu dahil) saat saat bloklar ekler, düzenler, siler,
 *   bir günü başka günlere kopyalar, boş güne hazır iskelet ekler.
 * - Öğrenci: kendi programını görür, blokları "yaptım" diye işaretler.
 */
import type { PlanTemplate } from '@/constants/plan';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';
import type { ExamType, PlanItem, PlanKind } from '@/types';

import { unwrap } from './mappers';

export function toPlanItem(row: Tables<'plan_items'>): PlanItem {
  return {
    id: row.id,
    studentId: row.student_id,
    date: row.plan_date,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time ? row.end_time.slice(0, 5) : null,
    kind: row.kind,
    examType: row.exam_type,
    subjectKey: row.subject_key,
    topic: row.topic,
    subtopic: row.subtopic,
    questionCount: row.question_count,
    title: row.title,
    detail: row.detail,
    doneAt: row.done_at,
  };
}

/** Öğrencinin [from, to] tarihleri arasındaki tüm blokları (tarih ve saate göre sıralı). */
export async function getPlanItems(studentId: string, from: string, to: string): Promise<PlanItem[]> {
  const rows = unwrap(
    await supabase
      .from('plan_items')
      .select('*')
      .eq('student_id', studentId)
      .gte('plan_date', from)
      .lte('plan_date', to)
      .order('plan_date')
      .order('start_time'),
  );
  return rows.map(toPlanItem);
}

export interface PlanItemInput {
  startTime: string;
  endTime: string | null;
  kind: PlanKind;
  examType: ExamType | null;
  subjectKey: string | null;
  topic: string;
  subtopic: string;
  questionCount: number | null;
  title: string;
  detail: string;
}

function toColumns(input: PlanItemInput) {
  return {
    start_time: input.startTime,
    end_time: input.endTime,
    kind: input.kind,
    exam_type: input.subjectKey ? input.examType : null,
    subject_key: input.subjectKey,
    topic: input.topic.trim().slice(0, 200),
    subtopic: input.subtopic.trim().slice(0, 200),
    question_count: input.questionCount,
    title: input.title.trim().slice(0, 120),
    detail: input.detail.trim().slice(0, 300),
  };
}

export async function createPlanItem(studentId: string, date: string, input: PlanItemInput): Promise<void> {
  unwrap(await supabase.from('plan_items').insert({ student_id: studentId, plan_date: date, ...toColumns(input) }));
}

export async function updatePlanItem(id: string, input: PlanItemInput): Promise<void> {
  const rows = unwrap(await supabase.from('plan_items').update(toColumns(input)).eq('id', id).select('id'));
  if (rows.length === 0) throw new Error('Blok bulunamadı. Silinmiş olabilir.');
}

export async function deletePlanItem(id: string): Promise<void> {
  unwrap(await supabase.from('plan_items').delete().eq('id', id));
}

/** Günün tüm bloklarını siler. */
export async function clearPlanDay(studentId: string, date: string): Promise<void> {
  unwrap(await supabase.from('plan_items').delete().eq('student_id', studentId).eq('plan_date', date));
}

/** Boş bir güne hazır iskeleti (okul, yemek, gün sonu...) ekler. */
export async function applyPlanTemplate(studentId: string, date: string, template: PlanTemplate): Promise<void> {
  unwrap(
    await supabase.from('plan_items').insert(
      template.blocks.map((b) => ({
        student_id: studentId,
        plan_date: date,
        start_time: b.start,
        end_time: b.end,
        kind: b.kind,
        title: b.title,
        detail: b.detail ?? '',
      })),
    ),
  );
}

/** Günün programını seçilen günlere kopyalar. replace=true: hedef günlerdeki eski program silinir. Döndürür: blok sayısı. */
export async function copyPlanDay(studentId: string, from: string, to: string[], replace: boolean): Promise<number> {
  return unwrap(await supabase.rpc('copy_plan_day', { p_student_id: studentId, p_from: from, p_to: to, p_replace: replace }));
}

/** Öğrenci: bloğu yapıldı / yapılmadı olarak işaretler. */
export async function setPlanItemDone(id: string, done: boolean): Promise<void> {
  const rows = unwrap(
    await supabase
      .from('plan_items')
      .update({ done_at: done ? new Date().toISOString() : null })
      .eq('id', id)
      .select('id'),
  );
  if (rows.length === 0) throw new Error('Blok bulunamadı. Öğretmenin programı değiştirmiş olabilir.');
}
