/**
 * Günlük ve haftalık programın PDF'e dönüştürülen HTML'i (A4).
 * Görünüm öğretmenin plan görsellerine benzer: her satırda renkli şerit, saat, büyük başlık ve alt satır;
 * okul / dinlenme / yemek satırları sade. Dış kaynak (resim, font) kullanılmaz.
 */
import { PLAN_KINDS } from '@/constants/plan';
import { colors } from '@/constants/theme';
import type { PlanItem } from '@/types';
import { addDays, parseLocalDate, toDateString } from '@/utils/date';
import { formatFullDate, formatLongDate, formatWeekRange } from '@/utils/format';
import { formatMinutes, formatTimeRange, planItemColor, planItemSubtitle, planItemTitle, planSubject, sortPlanItems, summarizeDay } from '@/utils/plan';

const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const CSS = `
@page { size: A4; margin: 12mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${colors.text}; font-size: 12px; line-height: 1.4;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.head { border-radius: 12px; padding: 14px 18px; background: ${colors.primary}; color: ${colors.white}; display: flex; justify-content: space-between; align-items: flex-end; }
.head small { display: block; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; opacity: .85; font-weight: 700; }
.head h1 { margin: 2px 0 0; font-size: 22px; }
.head .date { text-align: right; font-size: 13px; font-weight: 600; }
.summary { display: flex; gap: 8px; margin: 10px 0 12px; }
.summary div { flex: 1; border: 1px solid ${colors.border}; border-radius: 8px; padding: 6px 10px; background: ${colors.background}; }
.summary b { display: block; font-size: 16px; }
.summary span { font-size: 10px; color: ${colors.textMuted}; }
.row { display: flex; align-items: center; gap: 10px; padding: 7px 10px 7px 0; border-bottom: 1px solid ${colors.border}; page-break-inside: avoid; break-inside: avoid; }
.bar { width: 6px; align-self: stretch; border-radius: 3px; }
.time { width: 82px; font-weight: 700; font-variant-numeric: tabular-nums; font-size: 12.5px; }
.body { flex: 1; }
.title { font-size: 14.5px; font-weight: 700; }
.sub { font-size: 11.5px; color: ${colors.text}; margin-top: 1px; }
.kind { font-size: 9.5px; color: ${colors.textMuted}; text-transform: uppercase; letter-spacing: .05em; }
.passive .title { font-size: 12.5px; font-weight: 600; color: ${colors.textMuted}; }
.box { width: 16px; height: 16px; border: 1.5px solid ${colors.textLight}; border-radius: 4px; }
.box.done { background: ${colors.success}; border-color: ${colors.success}; }
.empty { color: ${colors.textMuted}; font-style: italic; padding: 8px 0; }
.note { margin-top: 14px; font-size: 10.5px; color: ${colors.textMuted}; }
.week { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; align-items: start; }
.day { border: 1px solid ${colors.border}; border-radius: 10px; padding: 8px 10px; page-break-inside: avoid; break-inside: avoid; }
.day h2 { margin: 0 0 4px; font-size: 13px; color: ${colors.primary}; display: flex; justify-content: space-between; }
.day h2 span { color: ${colors.textMuted}; font-weight: 500; font-size: 10.5px; }
.day .row { padding: 4px 0; gap: 6px; }
.day .time { width: 66px; font-size: 10.5px; }
.day .title { font-size: 11.5px; }
.day .sub { font-size: 10px; }
.day .passive .title { font-size: 10.5px; }
.day .bar { width: 4px; }
.footer { margin-top: 16px; padding-top: 6px; border-top: 1px solid ${colors.border}; font-size: 9.5px; color: ${colors.textLight}; display: flex; justify-content: space-between; }
`;

function rowHtml(item: PlanItem, withBox: boolean): string {
  const meta = PLAN_KINDS[item.kind];
  const subject = planSubject(item);
  const subtitle = planItemSubtitle(item);
  const kindLabel = [meta.label, subject && item.examType ? item.examType : ''].filter(Boolean).join(' · ');
  return `<div class="row${meta.checkable ? '' : ' passive'}">
  <i class="bar" style="background:${planItemColor(item)}"></i>
  <div class="time">${esc(formatTimeRange(item))}</div>
  <div class="body">
    <div class="title">${subject && meta.hasSubject ? `${subject.emoji} ` : ''}${esc(planItemTitle(item))}</div>
    ${subtitle ? `<div class="sub">${esc(subtitle)}</div>` : ''}
    ${meta.checkable ? `<div class="kind">${esc(kindLabel)}</div>` : ''}
  </div>
  ${withBox && meta.checkable ? `<i class="box${item.doneAt ? ' done' : ''}"></i>` : ''}
</div>`;
}

function documentHtml(title: string, body: string, teacherName: string): string {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head><body>${body}
<div class="footer"><span>${teacherName ? `Hazırlayan: ${esc(teacherName)}` : ''}</span><span>Oluşturma: ${esc(formatFullDate(toDateString(new Date())))}</span></div>
</body></html>`;
}

/** Tek günün programı: büyük satırlar, her çalışma bloğunun yanında işaretleme kutusu (çıktı alıp işaretlemek için). */
export function buildDayPlanHtml(items: PlanItem[], date: string, studentName: string, teacherName: string): string {
  const sorted = sortPlanItems(items);
  const s = summarizeDay(sorted);
  const body = `
<div class="head">
  <div><small>Günlük Çalışma Programı</small><h1>${esc(studentName)}</h1></div>
  <div class="date">${esc(formatLongDate(parseLocalDate(date)))}<br>${esc(parseLocalDate(date).getFullYear())}</div>
</div>
<div class="summary">
  <div><b>${esc(s.studyMinutes ? formatMinutes(s.studyMinutes) : '—')}</b><span>Ders çalışma süresi</span></div>
  <div><b>${s.questions || '—'}</b><span>Hedef soru</span></div>
  <div><b>${s.checkable}</b><span>Görev</span></div>
</div>
${sorted.length ? sorted.map((it) => rowHtml(it, true)).join('') : '<div class="empty">Bu gün için program yok.</div>'}
<div class="note">Her görevi bitirdiğinde yanındaki kutuyu işaretle. Gün sonunda yapamadıklarını öğretmenine bildir.</div>`;
  return documentHtml(`${studentName} — ${formatFullDate(date)} programı`, body, teacherName);
}

/** Haftanın programı (Pazartesi–Pazar), iki sütunlu gün kartları. */
export function buildWeekPlanHtml(items: PlanItem[], weekStart: string, studentName: string, teacherName: string): string {
  const monday = parseLocalDate(weekStart);
  const days = Array.from({ length: 7 }, (_, i) => toDateString(addDays(monday, i)));
  const weekEnd = days[6];
  const total = summarizeDay(items);
  const cards = days
    .map((day) => {
      const dayItems = sortPlanItems(items.filter((it) => it.date === day));
      const s = summarizeDay(dayItems);
      const info = [s.studyMinutes ? formatMinutes(s.studyMinutes) : '', s.questions ? `${s.questions} soru` : ''].filter(Boolean).join(' · ');
      return `<div class="day"><h2>${esc(formatLongDate(parseLocalDate(day)))}<span>${esc(info)}</span></h2>
${dayItems.length ? dayItems.map((it) => rowHtml(it, false)).join('') : '<div class="empty">Program yok</div>'}</div>`;
    })
    .join('');
  const body = `
<div class="head">
  <div><small>Haftalık Çalışma Programı</small><h1>${esc(studentName)}</h1></div>
  <div class="date">${esc(formatWeekRange(weekStart, weekEnd))}</div>
</div>
<div class="summary">
  <div><b>${esc(total.studyMinutes ? formatMinutes(total.studyMinutes) : '—')}</b><span>Haftalık ders çalışma</span></div>
  <div><b>${total.questions || '—'}</b><span>Hedef soru</span></div>
  <div><b>${total.checkable}</b><span>Görev</span></div>
</div>
<div class="week">${cards}</div>`;
  return documentHtml(`${studentName} — haftalık program`, body, teacherName);
}
