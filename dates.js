/* Ημερομηνίες — αμείλικτες. Αργίες Ελλάδας + Ορθόδοξο Πάσχα.
   Πρωτόκολλο: ΜΟΝΟ τα δύο τρέχοντα προθέματα. Τα αποθηκευμένα δεν αλλάζουν ποτέ. */
window.TROXO_DATES = (() => {
'use strict';
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const todayStr = () => iso(new Date());
const fmt = v => v ? new Date(v + 'T12:00:00').toLocaleDateString('el-GR') : '—';
const sd = v => { if (!v) return '—'; const [y, m, d] = v.split('-'); return d + '/' + m + (y !== String(new Date().getFullYear()) ? '/' + y : ''); };
const plus = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 86400000);
const ageOf = d => d ? dayDiff(todayStr(), d) : 0;
function easter(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const m = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  const dt = new Date(y, m - 1, day); dt.setDate(dt.getDate() + 13); return dt;
}
function isHoliday(s) {
  const d = new Date(s + 'T12:00:00'), y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  if (['1-1','1-6','3-25','5-1','8-15','10-26','10-28','12-25','12-26'].includes(m + '-' + day)) return true;
  const e = easter(y);
  return [-48, -2, 1, 50].includes(Math.round((Date.UTC(y, m - 1, day) - Date.UTC(e.getFullYear(), e.getMonth(), e.getDate())) / 86400000));
}
const isWeekend = s => { const w = new Date(s + 'T12:00:00').getDay(); return w === 0 || w === 6; };
const isNonWorking = s => isWeekend(s) || isHoliday(s);
function shiftF(s) { const d = new Date(s + 'T12:00:00'); while (isNonWorking(iso(d))) d.setDate(d.getDate() + 1); return iso(d); }
function shiftB(s) { const d = new Date(s + 'T12:00:00'); while (isNonWorking(iso(d))) d.setDate(d.getDate() - 1); return iso(d); }
function addDays(s, n, dir) { if (!s) return ''; const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + Number(n)); return dir === 'backward' ? shiftB(iso(d)) : shiftF(iso(d)); }
const isDue = s => !!s && s <= todayStr();
const yy2 = d => String(d || todayStr()).slice(2, 4);
/* Μόνο δύο προθέματα, στο έτος της ΣΗΜΕΡΙΝΗΣ ημερομηνίας. */
const PROTO_PREFIXES = yr => ['2515/11-' + yr + '/', '2517/4-' + yr + '/'];
const protoYears = () => [String(new Date().getFullYear()).slice(2)];
const splitProtocol = p => {
  p = String(p || '').trim().toUpperCase();
  const m = /^(2515\/11-\d{2}\/|2517\/4-\d{2}\/)(.*)$/.exec(p);
  return m ? { prefix: m[1], num: m[2] } : { prefix: '', num: p };
};
/* Μέτρηση ψηφίων ΟΠΩΣ πληκτρολογούνται — τα αρχικά μηδενικά μετράνε. */
const autoPrefix = (n, yr) => {
  const s = String(n || '').replace(/\s/g, '');
  if (!/^\d+$/.test(s)) return '';
  return s.length === 3 ? '2515/11-' + yr + '/' : s.length === 2 ? '2517/4-' + yr + '/' : '';
};
return { iso, todayStr, fmt, sd, plus, dayDiff, ageOf, easter, isHoliday, isWeekend, isNonWorking, addDays, isDue, yy2, PROTO_PREFIXES, protoYears, splitProtocol, autoPrefix };
})();
