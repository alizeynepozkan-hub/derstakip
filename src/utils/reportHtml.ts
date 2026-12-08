/**
 * Haftalık raporların PDF'e dönüştürülen HTML belgeleri (A4).
 * - buildStudentReportHtml: tek öğrencinin haftalık gelişim raporu (veliye gönderilebilir).
 * - buildClassReportHtml: tüm öğrencilerin haftalık özet tablosu.
 * Dış kaynak (resim, font) kullanılmaz: telefonda internetsiz de aynı çıktıyı verir.
 */
import { colors } from '@/constants/theme';
import { EXAMS, findSubject } from '@/constants/exams';
import type { ReportExam, WeeklyReport } from '@/services/reports';
import type { Homework } from '@/types';
import { toDateString } from '@/utils/date';
import { formatFullDate, formatNet, formatShortDate, formatWeekRange } from '@/utils/format';

const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

const signed = (diff: number) => `${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${formatNet(Math.abs(diff))}`;

const CSS = `
@page { size: A4; margin: 14mm 12mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${colors.text}; font-size: 11.5px; line-height: 1.45;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { font-size: 20px; margin: 0; }
h2 { font-size: 13.5px; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 2px solid ${colors.primary}; color: ${colors.primary}; }
.top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid ${colors.border}; }
.brand { font-size: 10px; font-weight: 700; letter-spacing: .08em; color: ${colors.primary}; text-transform: uppercase; }
.muted { color: ${colors.textMuted}; }
.right { text-align: right; }
.stats { display: flex; gap: 8px; margin-top: 12px; }
.stat { flex: 1; border: 1px solid ${colors.border}; border-radius: 8px; padding: 8px 10px; background: ${colors.background}; }
.stat b { display: block; font-size: 17px; }
.stat span { font-size: 10px; color: ${colors.textMuted}; }
.bar { height: 5px; background: ${colors.border}; border-radius: 3px; margin-top: 5px; overflow: hidden; }
.bar i { display: block; height: 100%; background: ${colors.success}; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 10px; color: ${colors.textMuted}; font-weight: 600; padding: 5px 6px; border-bottom: 1px solid ${colors.border}; background: ${colors.background}; }
td { padding: 5px 6px; border-bottom: 1px solid ${colors.border}; vertical-align: top; }
tr, .stat, .exam, .note, .chart { page-break-inside: avoid; break-inside: avoid; }
.num { text-align: right; white-space: nowrap; }
.ok { color: ${colors.success}; font-weight: 600; }
.bad { color: ${colors.danger}; font-weight: 600; }
.wait { color: ${colors.warning}; font-weight: 600; }
.note { border-left: 3px solid ${colors.primary}; background: ${colors.primarySoft}; padding: 8px 10px; border-radius: 4px; white-space: pre-wrap; }
.exam { border: 1px solid ${colors.border}; border-radius: 8px; padding: 8px 10px; margin-bottom: 8px; }
.exam-head { display: flex; justify-content: space-between; margin-bottom: 4px; }
.chart { display: flex; align-items: flex-end; gap: 10px; height: 120px; padding: 6px 4px 0; border-bottom: 1px solid ${colors.border}; }
.col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
.col i { display: block; width: 60%; max-width: 46px; background: ${colors.primary}; border-radius: 4px 4px 0 0; }
.col b { font-size: 10px; margin-bottom: 2px; }
.labels { display: flex; gap: 10px; padding: 3px 4px 0; }
.labels span { flex: 1; text-align: center; font-size: 9px; color: ${colors.textMuted}; }
.empty { color: ${colors.textMuted}; font-style: italic; padding: 4px 0; }
.footer { margin-top: 22px; padding-top: 6px; border-top: 1px solid ${colors.border}; font-size: 9.5px; color: ${colors.textLight}; display: flex; justify-content: space-between; }
`;

function documentHtml(title: string, body: string, teacherName: string): string {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head><body>${body}
<div class="footer"><span>DersTakip${teacherName ? ' · Öğretmen: ' + esc(teacherName) : ''}</span><span>Oluşturulma: ${esc(formatFullDate(toDateString(new Date())))}</span></div>
</body></html>`;
}

function stat(value: string, label: string, ratio?: number) {
  return `<div class="stat"><b>${esc(value)}</b><span>${esc(label)}</span>${
    ratio != null ? `<div class="bar"><i style="width:${Math.min(100, ratio)}%"></i></div>` : ''
  }</div>`;
}

function homeworkStatusCell(h: Homework) {
  if (h.status === 'completed') return `<span class="ok">Tamamlandı${h.completedAt ? ' · ' + esc(formatShortDate(toDateString(new Date(h.completedAt)))) : ''}</span>`;
  if (h.status === 'late') return '<span class="bad">Gecikti</span>';
  return '<span class="wait">Devam ediyor</span>';
}

function examBlock(exam: ReportExam) {
  const def = EXAMS[exam.type];
  const diff = exam.previousNet == null ? '' : ` <span class="${exam.totalNet >= exam.previousNet ? 'ok' : 'bad'}">(${signed(exam.totalNet - exam.previousNet)} önceki ${esc(exam.type)} denemesine göre)</span>`;
  const rows = exam.results
    .map((r) => {
      const subject = findSubject(exam.type, r.subjectKey);
      return `<tr><td>${esc(subject?.name ?? r.subjectKey)}</td><td class="num">${r.correct}</td><td class="num">${r.wrong}</td><td class="num">${r.blank}</td><td class="num"><b>${esc(formatNet(r.net))}</b></td></tr>`;
    })
    .join('');
  return `<div class="exam"><div class="exam-head"><div><b>${esc(exam.name)}</b> <span class="muted">· ${esc(def.name)} · ${esc(formatShortDate(exam.date))}</span></div>
<div><b>${esc(formatNet(exam.totalNet))} net</b>${diff}</div></div>
<table><thead><tr><th>Ders</th><th class="num">Doğru</th><th class="num">Yanlış</th><th class="num">Boş</th><th class="num">Net</th></tr></thead><tbody>${rows}</tbody></table>
<div class="muted" style="font-size:9.5px;margin-top:3px">${def.wrongPerCorrect} yanlış 1 doğruyu götürür.</div></div>`;
}

function trendChart(report: WeeklyReport) {
  if (report.trend.length < 2) return '';
  const max = Math.max(...report.trend.map((e) => e.totalNet), 1);
  const cols = report.trend
    .map((e) => `<div class="col"><b>${esc(formatNet(e.totalNet))}</b><i style="height:${Math.max(2, (Math.max(0, e.totalNet) / max) * 85)}%"></i></div>`)
    .join('');
  const labels = report.trend.map((e) => `<span>${esc(formatShortDate(e.date))}</span>`).join('');
  return `<h2>${esc(report.trend[0].type)} Net Gelişimi (son ${report.trend.length} deneme)</h2><div class="chart">${cols}</div><div class="labels">${labels}</div>`;
}

/** Tek öğrencinin haftalık raporu. note: öğretmenin değerlendirmesi (boşsa bölüm gösterilmez). */
export function buildStudentReportHtml(report: WeeklyReport, teacherName: string, note: string): string {
  const { student, homeworkStats: hs, videoStats: vs } = report;
  const week = formatWeekRange(report.weekStart, report.weekEnd);
  const meta = [student.grade, student.target].filter(Boolean).join(' · ');

  const homeworkRows = report.homework
    .map(
      (h) =>
        `<tr><td>${esc(h.title)}</td><td>${esc(h.subject)}</td><td>${esc(formatShortDate(h.dueDate))}</td><td class="num">${h.solvedCount}/${h.questionCount}</td><td>${homeworkStatusCell(h)}</td></tr>`,
    )
    .join('');
  const videoRows = report.videos
    .map((v) => {
      const status = v.watchedAt
        ? `<span class="ok">İzledi · ${esc(formatShortDate(toDateString(new Date(v.watchedAt))))}</span>`
        : v.dueDate && v.dueDate < toDateString(new Date())
          ? '<span class="bad">İzlemedi</span>'
          : '<span class="wait">Henüz izlemedi</span>';
      return `<tr><td>${esc(v.title)}</td><td>${esc(v.dueDate ? formatShortDate(v.dueDate) : '—')}</td><td>${status}</td></tr>`;
    })
    .join('');
  const lessonRows = report.lessons
    .map((l) => `<tr><td>${esc(formatShortDate(l.date))}</td><td>${esc(l.startTime)}–${esc(l.endTime)}</td><td>${esc(l.subject)}</td><td>${esc(l.topic)}</td></tr>`)
    .join('');

  const body = `
<div class="top"><div><div class="brand">Haftalık Gelişim Raporu</div><h1>${esc(student.fullName)}</h1>${meta ? `<div class="muted">${esc(meta)}</div>` : ''}</div>
<div class="right"><b>${esc(week)}</b>${teacherName ? `<div class="muted">Öğretmen: ${esc(teacherName)}</div>` : ''}</div></div>
<div class="stats">
${stat(`${hs.completed}/${hs.total}`, 'Tamamlanan ödev', percent(hs.completed, hs.total))}
${stat(`${hs.solvedQuestions}/${hs.totalQuestions}`, 'Çözülen soru', percent(hs.solvedQuestions, hs.totalQuestions))}
${stat(`${vs.watched}/${vs.total}`, 'İzlenen video', percent(vs.watched, vs.total))}
${stat(String(report.exams.length), 'Deneme')}
${stat(String(report.lessons.length), 'Ders')}
</div>
${note.trim() ? `<h2>Öğretmen Değerlendirmesi</h2><div class="note">${esc(note.trim())}</div>` : ''}
<h2>Ödevler</h2>
${report.homework.length ? `<table><thead><tr><th>Ödev</th><th>Ders</th><th>Teslim</th><th class="num">Soru</th><th>Durum</th></tr></thead><tbody>${homeworkRows}</tbody></table>` : '<div class="empty">Bu hafta ödev yok.</div>'}
${hs.late ? `<div class="bad" style="margin-top:4px">${hs.late} ödev teslim tarihini geçti.</div>` : ''}
<h2>Video Ödevleri</h2>
${report.videos.length ? `<table><thead><tr><th>Video</th><th>Son tarih</th><th>Durum</th></tr></thead><tbody>${videoRows}</tbody></table>` : '<div class="empty">Bu hafta video ödevi yok.</div>'}
<h2>Denemeler</h2>
${report.exams.length ? report.exams.map(examBlock).join('') : '<div class="empty">Bu hafta deneme sınavı yok.</div>'}
${trendChart(report)}
${report.lessons.length ? `<h2>Dersler</h2><table><thead><tr><th>Tarih</th><th>Saat</th><th>Ders</th><th>Konu</th></tr></thead><tbody>${lessonRows}</tbody></table>` : ''}
`;
  return documentHtml(`${student.fullName} - Haftalık Rapor - ${week}`, body, teacherName);
}

/** Tüm öğrencilerin haftalık özet tablosu. */
export function buildClassReportHtml(reports: WeeklyReport[], weekStart: string, weekEnd: string, teacherName: string): string {
  const week = formatWeekRange(weekStart, weekEnd);
  const rows = reports
    .map((r) => {
      const hs = r.homeworkStats;
      const last = r.exams.at(-1);
      const examCell = last
        ? `${esc(formatNet(last.totalNet))} <span class="muted">${esc(last.type)}</span>${
            last.previousNet != null ? ` <span class="${last.totalNet >= last.previousNet ? 'ok' : 'bad'}">${signed(last.totalNet - last.previousNet)}</span>` : ''
          }`
        : '<span class="muted">—</span>';
      return `<tr><td><b>${esc(r.student.fullName)}</b><div class="muted">${esc([r.student.grade, r.student.target].filter(Boolean).join(' · '))}</div></td>
<td class="num">${hs.completed}/${hs.total}</td><td class="num">${hs.late ? `<span class="bad">${hs.late}</span>` : '0'}</td>
<td class="num">${hs.solvedQuestions}/${hs.totalQuestions}</td><td class="num">${r.videoStats.watched}/${r.videoStats.total}</td>
<td class="num">${r.exams.length}</td><td class="num">${examCell}</td></tr>`;
    })
    .join('');
  const sum = (f: (r: WeeklyReport) => number) => reports.reduce((s, r) => s + f(r), 0);
  const body = `
<div class="top"><div><div class="brand">Haftalık Sınıf Özeti</div><h1>${esc(week)}</h1><div class="muted">${reports.length} öğrenci</div></div>
${teacherName ? `<div class="right muted">Öğretmen: ${esc(teacherName)}</div>` : ''}</div>
<div class="stats">
${stat(`${sum((r) => r.homeworkStats.completed)}/${sum((r) => r.homeworkStats.total)}`, 'Tamamlanan ödev', percent(sum((r) => r.homeworkStats.completed), sum((r) => r.homeworkStats.total)))}
${stat(String(sum((r) => r.homeworkStats.solvedQuestions)), 'Çözülen soru')}
${stat(`${sum((r) => r.videoStats.watched)}/${sum((r) => r.videoStats.total)}`, 'İzlenen video', percent(sum((r) => r.videoStats.watched), sum((r) => r.videoStats.total)))}
${stat(String(sum((r) => r.exams.length)), 'Deneme')}
${stat(String(sum((r) => r.homeworkStats.late)), 'Geciken ödev')}
</div>
<h2>Öğrenciler</h2>
<table><thead><tr><th>Öğrenci</th><th class="num">Ödev</th><th class="num">Geciken</th><th class="num">Soru</th><th class="num">Video</th><th class="num">Deneme</th><th class="num">Son net</th></tr></thead><tbody>${rows}</tbody></table>
<div class="muted" style="margin-top:6px;font-size:9.5px">Son net: haftadaki son denemenin toplam neti ve aynı türdeki bir önceki denemeye göre değişim.</div>
`;
  return documentHtml(`Haftalık Sınıf Özeti - ${week}`, body, teacherName);
}
