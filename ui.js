/* Τροχονομικά — εμφάνιση, φόρμα, προβολές, εκτύπωση, συμβάντα. */
(() => {
'use strict';
const A = window.TROXO_APP;
if (!A) { document.body.insertAdjacentHTML('afterbegin', '<div class="strip err"><span>Λείπει το app.js.</span></div>'); return; }
A.REL = '32.0';
const D = A.D, FL = A.FL, P = window.OcrParser, DX = window.TROXO_DOCX;
const { $, esc, clone, cap1, normPlate, fold, normText, baseArticle, lastBy, get, save, act, toast, wiz, dv, dIn, dateWiz, migrate } = A;
const { todayStr, fmt, sd, ageOf, addDays, yy2, PROTO_PREFIXES, protoYears, splitProtocol, autoPrefix } = D;
const { ST, FOLDERS, REMS, BLANK_DATES, FINAL, phoneList, lastAppt, liveAppt, lastProof, proofNo,
  groupOf, GRP, ACTIONABLE, groupSort, toneOf, invDone, dueOf, pendingLabel, whenText, stepInfo,
  inviteMissing, hasPatronymic, timeline, stOf } = FL;
const { CATALOG, CATS, SERVICES, VIOL, FREQ_MAP } = A;

/* ---------- ΕΚΤΥΠΩΣΗ: αλφαβητικά + γεμάτα φύλλα ---------- */
const PRINT = (() => {
  const GEO = { area: 167, min: 6.2, max: 18 };
  const base = n => String(n || '').toUpperCase().split(/\s+(?:ΤΟΥ|ΤΗΣ)\s+/)[0].trim();
  const surname = n => base(n).split(/\s+/)[0] || '';
  const given = n => base(n).split(/\s+/).slice(1).join(' ');
  const cmp = (x, y) => String(x || '').localeCompare(String(y || ''), 'el', { sensitivity: 'base' });
  const collate = list => list.slice().sort((a, b) =>
    cmp(surname(a.name), surname(b.name)) || cmp(given(a.name), given(b.name)) || cmp(a.plate, b.plate));
  function plan(n) {
    if (n <= 0) { const rowH = GEO.min; return { pages: 1, per: 0, sheets: [{ count: 0, rowH, blanks: Math.floor(GEO.area / rowH) }] }; }
    const maxRows = Math.floor(GEO.area / GEO.min);
    const pages = Math.max(1, Math.ceil(n / maxRows));
    const per = Math.ceil(n / pages);
    const sheets = []; let left = n;
    for (let i = 0; i < pages; i++) {
      const count = Math.min(per, left); left -= count;
      const rowH = Math.min(GEO.max, Math.max(GEO.min, GEO.area / Math.max(count, 1)));
      const slots = Math.max(count, Math.floor(GEO.area / rowH));
      sheets.push({ count, rowH, blanks: slots - count });
    }
    return { pages, per, sheets };
  }
  return { GEO, surname, given, collate, plan };
})();
window.TROXO_PRINT = PRINT;

const stepPct = c => { const { S, i } = stepInfo(c); return Math.max(6, Math.round(100 * i / S.length)); };
const stepper = c => { const { S, i } = stepInfo(c);
  return `<div class="steps"><div class="bar">${S.map((l, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}</div><span>${esc(c.state === 'closed' ? 'Ολοκληρώθηκε' : 'Βήμα ' + (i + 1) + ' από ' + S.length + ' · ' + S[i] + ' · προσκλήσεις ' + invDone(c) + '/3')}</span></div>`; };
const plateChip = (p, cls = '') => {
  const s = normPlate(p), m = /^([Α-Ω]{3})(\d{4})$/.exec(s);
  return `<span class="plate ${cls}"><span class="eu"><i>★</i>GR</span><span class="num">${esc(m ? m[1] + '-' + m[2] : (s || '—'))}</span></span>`;
};
const apptTag = c => (c.state !== 'appointment' && c.state !== 'closed' && c.dates.appt && c.dates.appt >= todayStr() && !c.dates.susp) ? 'Ραντεβού ' + sd(c.dates.appt) : '';
const IC_PHONE = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
const IC_CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>';
function ageLine(c, k) {
  if (k === 'start') { const a = ageOf(c.receivedDate); return { txt:'από ' + sd(c.receivedDate) + ' · ' + a + ' ' + (a === 1 ? 'ημέρα' : 'ημέρες'), hot:a > 7 }; }
  if (k === 'proof') { const p = lastProof(c), a = ageOf(p); return { txt:proofNo(c) + 'ο αποδεικτικό ' + sd(p) + ' · ' + a + ' ' + (a === 1 ? 'ημέρα' : 'ημέρες'), hot:a >= 10 }; }
  if (k === 'send') { const a = ageOf(c.receivedDate); return { txt:'παραλαβή ' + sd(c.receivedDate) + ' · ' + a + ' ημ.', hot:a > 20 }; }
  return null;
}
function rowHTML(c, badge, k) {
  const s = stOf(c), pls = (c.state === 'closed' || A.selMode) ? [] : phoneList(c.phone);
  const cls = [k ? toneOf(c, k) : (FINAL.includes(c.state) && c.state !== 'closed' ? 'o' : ''), A.sel.has(c.id) ? 'sel' : ''].filter(Boolean).join(' ');
  const n = invDone(c), lead = badge ? '' : pendingLabel(c), age = k ? ageLine(c, k) : null;
  const wt = whenText(c), at = apptTag(c);
  const sv = [c.service, c.vArticle ? 'άρθρο ' + c.vArticle : ''].filter(Boolean).join(' · ');
  return `<div class="rc ${cls}" data-open="${c.id}">${A.selMode ? `<span class="rc-box">${A.sel.has(c.id) ? '✓' : ''}</span>` : ''}
    <div class="rc-m"><div class="rc-t">${plateChip(c.plate, 'sm')}<span class="nm">${esc(c.name)}</span>${n ? `<em>${n}/3</em>` : ''}</div>
      ${badge || lead ? `<div class="rc-s">${badge ? `<span class="bd t-${s.t}">${esc(s.l)}</span>` : ''}${esc(lead)}</div>` : ''}
      ${age ? `<div class="rc-age${age.hot ? ' hot' : ''}">${esc(age.txt)}</div>` : ''}
      ${wt || at ? `<div class="rc-w">${esc([wt, at].filter(Boolean).join(' · '))}</div>` : ''}
      ${sv ? `<div class="rc-w">${esc(sv)}</div>` : ''}
      ${c.moveTo ? `<div class="rc-f">Φάκελος → ${esc(c.moveTo)}</div>` : ''}
      <div class="rc-p"><i style="width:${stepPct(c)}%"></i></div></div>
    ${pls.length ? `<a class="rc-call" href="${esc('tel:' + pls[0].replace(/[^\d+]/g, ''))}" aria-label="Κλήση ${esc(pls[0])}">${IC_PHONE}</a>` : ''}
    ${A.selMode ? '' : `<span class="rc-chev">${IC_CHEV}</span>`}</div>`;
}
const safeRow = (c, b, k) => {
  try { return rowHTML(c, b, k); }
  catch (e) { console.error(e); return `<div class="rc o" data-open="${c.id}"><div class="rc-m"><div class="rc-t">${plateChip(c.plate, 'sm')}<span class="nm">${esc(c.name)}</span></div><div class="rc-s">Σφάλμα εμφάνισης</div></div></div>`; }
};
function renderToday() {
  const g = {};
  A.cases.forEach(c => { const k = groupOf(c); if (k) (g[k] = g[k] || []).push(c); });
  let h = '';
  GRP.forEach(([k, label, tone, note]) => {
    const a = g[k]; if (!a || !a.length) return;
    a.sort(groupSort(k));
    if (k === 'wait' || k === 'susp') {
      h += `<button class="gh ${tone}" data-grp="${k}"><span>${label}</span><b>${a.length}</b><span class="gc">${A.waitOpen ? 'Απόκρυψη' : 'Εμφάνιση'}</span></button>`;
      if (A.waitOpen) h += a.map(c => safeRow(c, false, k)).join('');
      return;
    }
    h += `<div class="gh ${tone}"><span>${label}</span><b>${a.length}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>` + a.map(c => safeRow(c, false, k)).join('');
  });
  const mv = {}; A.cases.forEach(c => { if (c.moveTo) mv[c.moveTo] = (mv[c.moveTo] || 0) + 1; });
  const mk = Object.keys(mv);
  if (mk.length) h += `<div class="gh"><span>Μετακίνηση φακέλων</span><b>${mk.reduce((s, k) => s + mv[k], 0)}</b></div>`
    + mk.map(f => `<button class="btn ghost sm" data-mvall="${esc(f)}" style="width:100%;margin-bottom:8px">Μετακινήθηκαν στο «${esc(f)}» (${mv[f]})</button>`).join('');
  $('#todayList').innerHTML = h || '<div class="empty">Δεν υπάρχουν εκκρεμότητες.</div>';
}
const flowRank = c => { const i = GRP.findIndex(x => x[0] === groupOf(c)); return i < 0 ? 99 : i; };
function sortCases(list) {
  const a = list.slice();
  if (A.sortF === 'due') a.sort((x, y) => (dueOf(x) || '9999').localeCompare(dueOf(y) || '9999'));
  else if (A.sortF === 'recv') a.sort((x, y) => (y.receivedDate || '').localeCompare(x.receivedDate || ''));
  else if (A.sortF === 'plate') a.sort((x, y) => x.plate.localeCompare(y.plate));
  else if (A.sortF === 'alpha') return PRINT.collate(a);
  else a.sort((x, y) => (x.state === 'closed') - (y.state === 'closed') || flowRank(x) - flowRank(y) || groupSort(groupOf(x) || 'wait')(x, y));
  return a;
}
function filteredCases() {
  const ql = fold(A.q).trim();
  const hay = c => fold([c.name, c.plate, c.folder, c.phone, c.service, c.protocol, c.address, c.vArticle,
    c.violationType, c.vPlace, c.notes, fmt(c.receivedDate),
    ...Object.values(c.dates || {}).filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).map(fmt)].join(' '));
  return A.cases.filter(c =>
    (A.stateF === 'all' || c.state === A.stateF) &&
    (A.folderF === 'all' || (c.folder || '(χωρίς φάκελο)') === A.folderF) &&
    (A.invF === 'all' || (c.state !== 'closed' && invDone(c) === Number(A.invF))) &&
    (!ql || hay(c).includes(ql)));
}
function renderViews() {
  $('#viewsRow').innerHTML = A.savedViews.map((v, i) => `<span class="vchip${i === A.activeView ? ' on' : ''}" draggable="true" data-vi="${i}">
    <button data-vmv="${i}|-1" aria-label="Αριστερά">◀</button><button class="lbl" data-vapply="${i}">${esc(v.name)}</button>
    <button data-vmv="${i}|1" aria-label="Δεξιά">▶</button><button data-vdel="${i}" aria-label="Διαγραφή">×</button></span>`).join('');
}
function renderCases() {
  const sc = {}, fm = {}, ic = { 0:0, 1:0, 2:0, 3:0 };
  A.cases.forEach(c => {
    sc[c.state] = (sc[c.state] || 0) + 1;
    const f = c.folder || '(χωρίς φάκελο)'; fm[f] = (fm[f] || 0) + 1;
    if (c.state !== 'closed') ic[invDone(c)]++;
  });
  $('#fsState').textContent = A.stateF === 'all' ? 'Όλες' : (ST[A.stateF] || {}).l || A.stateF;
  $('#fsFolder').textContent = A.folderF === 'all' ? 'Όλοι' : A.folderF;
  $('#fsInv').textContent = A.invF === 'all' ? 'Όλες' : A.invF === '0' ? 'Καμία' : A.invF;
  $('#fsSort').textContent = { flow:'Ροή', due:'Προθεσμία', recv:'Παραλαβή', plate:'Πινακίδα', alpha:'Αλφαβ.' }[A.sortF];
  $('#btnClearF').hidden = A.stateF === 'all' && A.folderF === 'all' && A.invF === 'all' && !A.q;
  $('#btnSelMode').textContent = A.selMode ? '✕ Έξοδος επιλογής' : '☑ Επιλογή πολλών';
  renderViews();
  $('#casesList').innerHTML = sortCases(filteredCases()).map(c => safeRow(c, true, null)).join('') || '<div class="empty">Δεν βρέθηκαν υποθέσεις.</div>';
  renderCases.opts = { sc, fm, ic };
  renderBulk();
}
function renderBulk() {
  document.body.classList.toggle('selmode', A.selMode && A.view === 'cases');
  $('#bulkBar').hidden = !(A.selMode && A.view === 'cases');
  $('#bulkN').textContent = A.sel.size + ' επιλεγμένες';
  $('#bulkMove').disabled = !A.sel.size;
}
function renderMenu() {
  const last = localStorage.getItem(A.LSK_BAK);
  $('#lastBackup').textContent = last ? 'Τελευταίο: ' + new Date(Number(last)).toLocaleDateString('el-GR') : 'Δεν έχει γίνει ακόμα';
  const act = A.cases.filter(c => c.state !== 'closed').length;
  const src = A.T ? ('violations ' + (A.T.dataVersion || '—')) : '⚠ ' + A.DATA_ERR;
  $('#menuSum').innerHTML = `${act} ενεργές · ${A.cases.length - act} ολοκληρωμένες<br>
    <span style="font-size:11px">${esc(src)} · app ${esc(A.REL)} · ${CATALOG.length} παραβάσεις · ${SERVICES.length} υπηρεσίες · ${A.SVC_INDEX.length} ενότητες</span>`;
}
const evText = r => `${r.t} στις ${sd(r.d)}` + (r.res ? ` (${r.res})` : '') + (r.note ? ` (${r.note})` : '');
const calLink = c => {
  if (!c.dates.appt) return '#';
  const d = c.dates.appt.replace(/-/g, '');
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(`Ραντεβού: ${c.name} (${c.plate})`)
    + `&dates=${d}T090000/${d}T093000&ctz=Europe/Athens&details=` + encodeURIComponent(`Τηλ: ${c.phone || '—'} | Φάκελος: ${c.folder || '—'}`);
};
function detailHTML(c) {
  const s = stOf(c), a = A.actFor(c), k = groupOf(c), cls = toneOf(c, k);
  const pls = c.state === 'closed' ? [] : phoneList(c.phone);
  const nl = pendingLabel(c), wt = whenText(c), tl = timeline(c);
  const nO = A.cases.filter(x => x.id !== c.id && normPlate(x.plate) === normPlate(c.plate)).length;
  const nP = A.cases.filter(x => x.id !== c.id && fold(x.name) === fold(c.name)).length;
  const hit = A.serviceByFold(c.service);
  let sec = '';
  if (c.state === 'appointment') sec += `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(calLink(c))}">Προσθήκη στο Google Calendar</a>`;
  A.secondary(c).forEach((x, i) => { sec += `<button class="btn ghost" data-b="${c.id}|${i}">${esc(x[0])}</button>`; });
  const apptBtn = !FINAL.includes(c.state)
    ? `<button class="btn appt" data-r="${c.id}">${liveAppt(c) ? 'Αλλαγή ραντεβού · ' + sd(lastAppt(c).d) : 'Κλείσιμο ραντεβού'}</button>` : '';
  const svcLine = hit
    ? `${esc(hit.name)}<br><span style="font-size:12px;color:var(--dim)">${esc([hit.addr || 'Δεν αναγράφεται οδός στην επίσημη πηγή', hit.tk, hit.city].filter(Boolean).join(' · '))}</span>`
    : esc(c.service);
  const det = [
    c.service && `<span><b>Υπηρεσία ανάθεσης:</b> ${svcLine}</span>`,
    c.folder && `<span><b>Φάκελος:</b> ${esc(c.folder)}</span>`,
    c.docType && `<span><b>Τι αφορά:</b> ${esc(c.docType)}</span>`,
    c.fine && `<span><b>Πρόστιμο:</b> ${esc(c.fine)} €</span>`,
    (c.removalDays > 0 || c.dates.susp) && `<span><b>Αφαίρεση:</b> ${c.removalDays > 0 ? esc(c.removalDays) + ' ημέρες' : '—'} · ${esc(REMS[c.removalWhat] || REMS.license)}</span>`,
    `<span><b>Πρωτόκολλο:</b> ${c.protocol ? esc(c.protocol) : '<i style="color:var(--amber)">εκκρεμεί χειροκίνητη καταχώρηση</i>'}</span>`,
    c.address && `<span><b>Διεύθυνση:</b> ${esc(c.address)}</span>`,
    c.violationType && `<span><b>Παράβαση:</b> ${esc(c.violationType)}</span>`,
    c.vArticle && `<span><b>Άρθρο:</b> ${esc(c.vArticle)}</span>`,
    c.vDate && `<span><b>Ημ. παράβασης:</b> ${esc(fmt(c.vDate))}</span>`,
    c.vPlace && `<span><b>Τόπος:</b> ${esc(c.vPlace)}</span>`,
    `<span><b>Παραλαβή εγγράφου:</b> ${esc(fmt(c.receivedDate))} · ${ageOf(c.receivedDate)} ημ.</span>`
  ].filter(Boolean).join('');
  return `<div class="d-hd"><div class="d-pl-row">${plateChip(c.plate, 'big')}</div>
    <div class="d-nm">${esc(c.name)}${c.demo ? ' <span class="bd t-info">ΔΕΙΓΜΑ</span>' : ''}</div>
    <div><span class="bd t-${s.t}">${esc(s.l)}</span></div></div>
    ${pls.length ? `<div class="tels">${pls.map(x => `<a class="tel" href="${esc('tel:' + x.replace(/[^\d+]/g, ''))}">Κλήση ${esc(x)}</a>`).join('')}</div>` : ''}
    <div class="d-next ${cls}"><small>Επόμενη ενέργεια</small>
      ${a ? `<button class="btn pri big" data-a="${c.id}">${esc(a[0])}</button>` : (nl ? `<strong>${esc(nl)}</strong>` : '')}
      ${wt ? `<span>${esc(wt)}</span>` : ''}${apptTag(c) ? `<span>${esc(apptTag(c))}</span>` : ''}</div>
    ${apptBtn}
    ${c.moveTo ? `<div class="mvbox"><span>Μετακίνηση φακέλου: <b>${esc(c.moveTo)}</b></span><button class="btn ghost" data-mv="${c.id}">Μετακινήθηκε</button></div>` : ''}
    ${stepper(c)}
    ${sec ? `<details class="more"><summary>Άλλες ενέργειες</summary><div class="sec">${sec}</div></details>` : ''}
    <h3 class="d-h">Ιστορικό</h3>
    <ol class="tl">${tl.map((r, i) => `<li><i>${i + 1}</i><span>${esc(evText(r))}</span></li>`).join('')}${nl && c.state !== 'closed' ? `<li class="nx"><i>›</i><span>Επόμενο: ${esc(nl)}${wt ? ' · ' + esc(wt) : ''}</span></li>` : ''}</ol>
    <h3 class="d-h">Στοιχεία</h3><div class="det">${det}</div>${c.notes ? `<div class="notes">${esc(c.notes)}</div>` : ''}
    ${nO ? `<button class="linkbtn" data-p="${esc(normPlate(c.plate))}">Άλλες υποθέσεις με την ίδια πινακίδα: ${nO}</button>` : ''}
    ${nP ? `<button class="linkbtn" data-p="${esc(c.name)}">Άλλες υποθέσεις του ίδιου προσώπου: ${nP}</button>` : ''}
    <div class="row"><button class="btn" data-e="${c.id}">Επεξεργασία</button>${(c.undo || []).length ? `<button class="btn ghost" data-u="${c.id}">Αναίρεση: ${esc(c.undo[c.undo.length - 1].l)}</button>` : ''}</div>`;
}
function checkBackup() {
  const last = localStorage.getItem(A.LSK_BAK);
  $('#backupWarning').hidden = !(!last || (Date.now() - Number(last)) > 7 * 86400000);
}
function renderDemo() {
  const n = A.cases.filter(c => c.demo).length;
  $('#demoBanner').hidden = !n;
  $('#demoCount').textContent = n + ' υποθέσεις';
}
function renderData() { $('#dataBanner').hidden = !A.DATA_ERR; $('#dataBannerTxt').textContent = A.DATA_ERR; }
function render() {
  A.tick();
  if (A.view === 'case' && !get(A.openId)) { A.view = A.prevView; A.openId = null; }
  document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== 'view-' + A.view; });
  const navOn = A.view === 'case' ? A.prevView : A.view;
  document.querySelectorAll('.nav [data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === navOn));
  $('#btnBack').hidden = A.view !== 'case';
  $('#viewTitle').textContent = { today:'Σήμερα', cases:'Υποθέσεις', menu:'Μενού', case:'Υπόθεση' }[A.view];
  $('#viewSub').textContent = A.view === 'today' ? new Date().toLocaleDateString('el-GR', { weekday:'long', day:'numeric', month:'numeric' }) : '';
  const un = A.cases.filter(c => ACTIONABLE.includes(groupOf(c))).length;
  const nb = $('#nbToday'); nb.hidden = !un; nb.textContent = un;
  if (A.view === 'today') renderToday();
  else if (A.view === 'cases') renderCases();
  else if (A.view === 'menu') renderMenu();
  else $('#caseBody').innerHTML = get(A.openId) ? detailHTML(get(A.openId)) : '';
  checkBackup(); renderDemo(); renderData(); renderBulk();
}
A.render = render;
function setView(v, id) {
  if (v === 'case') { if (A.view !== 'case') A.prevView = A.view; A.openId = id; history.pushState({ v:'case' }, ''); }
  else A.openId = null;
  A.view = v; render(); scrollTo(0, 0);
}
function openPick(title, opts, cur, cb) {
  $('#pickT').textContent = title;
  const box = $('#pickB'); box.innerHTML = '';
  opts.forEach(o => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pickopt' + (o.v === cur ? ' on' : '');
    b.innerHTML = `<span>${esc(o.l)}</span>` + (o.n != null ? `<b>${o.n}</b>` : '');
    b.onclick = () => { $('#dlgPick').close(); cb(o.v); };
    box.appendChild(b);
  });
  $('#dlgPick').showModal();
}
$('#btnPickClose').onclick = () => $('#dlgPick').close();

/* ---------- φόρμα ---------- */
const F = $('#caseForm'), dlgF = $('#dlgForm'), E = F.elements;
function buildViolSelect() {
  const cur = E.violationType.value;
  E.violationType.innerHTML = '<option value="">—</option>' + VIOL.map(v => `<option>${esc(v)}</option>`).join('') + '<option value="custom">Άλλο (ελεύθερο κείμενο)…</option>';
  E.violationType.value = cur && [...VIOL, 'custom'].includes(cur) ? cur : '';
}
function folderOpts(cur) {
  let h = '<option value="">—</option>'; const std = [];
  for (const [g, subs] of Object.entries(FOLDERS))
    h += `<optgroup label="${esc(g)}">` + subs.map(s => { const v = subs.length === 1 ? g : g + ' - ' + s; std.push(v); return `<option value="${esc(v)}">${esc(s)}</option>`; }).join('') + '</optgroup>';
  const extra = [...new Set(A.cases.map(c => c.folder).filter(f => f && !std.includes(f)))].sort();
  if (extra.length) h += '<optgroup label="Προσαρμοσμένοι">' + extra.map(f => `<option value="${esc(f)}">${esc(f)}</option>`).join('') + '</optgroup>';
  $('#fFolder').innerHTML = h + '<option value="custom">+ Νέος φάκελος…</option>';
  if (!cur) $('#fFolder').value = '';
  else { $('#fFolder').value = cur; if ($('#fFolder').value !== cur) $('#fFolder').value = ''; }
}
function allFolders() {
  const std = [];
  for (const [g, subs] of Object.entries(FOLDERS)) subs.forEach(s => std.push(subs.length === 1 ? g : g + ' - ' + s));
  return std.concat([...new Set(A.cases.map(c => c.folder).filter(f => f && !std.includes(f)))].sort());
}
const toggles = () => {
  $('#fFolderCustomWrap').hidden = $('#fFolder').value !== 'custom';
  const cu = $('#fViol').value === 'custom';
  $('#fViolCustomWrap').hidden = !cu;
  if (cu) renderViolSug(); else $('#violSug').hidden = true;
};
function checkPlate(val) {
  const v = normPlate(val), w = $('#plateWarning'), id = String(F.dataset.id || '');
  const others = A.cases.filter(c => String(c.id) !== id && normPlate(c.plate) === v);
  let msg = '';
  if (v && others.length) {
    const a = others.filter(c => c.state !== 'closed').length;
    msg = (others.length === 1 ? 'Υπάρχει ήδη 1 άλλη υπόθεση' : 'Υπάρχουν ήδη ' + others.length + ' άλλες υποθέσεις') + ' με αυτή την πινακίδα (' + a + ' ενεργές).';
  } else if (v && !/^[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ]{3}[0-9]{4}$/.test(v)) msg = 'Η πινακίδα δεν έχει τη μορφή ΑΑΑ1234 με επιτρεπόμενα γράμματα. Έλεγξέ την.';
  w.textContent = msg; w.hidden = !msg;
}
E.plate.addEventListener('input', e => {
  const el = e.target, p = el.selectionStart, b = el.value.length;
  el.value = normPlate(el.value);
  const np = Math.max(0, p - (b - el.value.length));
  el.setSelectionRange(np, np); checkPlate(el.value);
});

/* --- υπενθυμίσεις ανά πεδίο --- */
const H = {};
function setupHints() {
  Object.values(H).forEach(el => el.remove());
  for (const k in H) delete H[k];
  const add = (input, key) => {
    const lab = input.closest('label') || input.parentNode;
    const s = document.createElement('small');
    s.className = 'fhint'; s.hidden = true; s.textContent = 'Λείπει για την πρόσκληση';
    lab.appendChild(s); H[key] = s;
  };
  add(E.plate, 'plate'); add(E.name, 'name'); add($('#fService'), 'service');
  add(E.protocolNum, 'protocol'); add(E.address, 'address');
  add(E.vDate, 'vDate'); add(E.vArticle, 'vArticle'); add(E.vPlace, 'vPlace');
}
function updateHints() {
  if (!H.plate) return;
  const c = F.dataset.id ? get(F.dataset.id) : null;
  const on = !!c && c.state !== 'closed';
  const set = (el, missing, msg) => { el.hidden = !on || !missing; if (msg) el.textContent = msg; };
  set(H.plate, !normPlate(E.plate.value), 'Λείπει για την πρόσκληση');
  const nm = E.name.value.trim();
  const noPat = !!nm && !hasPatronymic(nm);
  set(H.name, !nm || noPat, !nm ? 'Λείπει για την πρόσκληση' : 'Λείπει το πατρώνυμο (… ΤΟΥ …)');
  set(H.service, !normText(E.service.value), 'Λείπει για την πρόσκληση');
  set(H.protocol, !buildProtocol(), 'Λείπει για την πρόσκληση');
  set(H.address, !E.address.value.trim(), 'Λείπει για την πρόσκληση');
  const miss = [!E.vDate.value, !baseArticle(E.vArticle.value), !E.vPlace.value.trim()];
  set(H.vDate, miss[0], 'Λείπει για την πρόσκληση');
  set(H.vArticle, miss[1], 'Λείπει για την πρόσκληση');
  set(H.vPlace, miss[2], 'Λείπει για την πρόσκληση');
  const n = miss.filter(Boolean).length;
  const sum = $('#advViolSum');
  if (sum) sum.innerHTML = 'Στοιχεία παράβασης (για την πρόσκληση)' + (on && n ? ` <span class="advmiss">· ${n} λείπουν</span>` : '');
}
F.addEventListener('input', updateHints);

let violCat = '';
function renderViolChips() {
  $('#violChips').innerHTML = ['', ...CATS].map(c => {
    const n = c ? CATALOG.filter(v => v.cat === c).length : CATALOG.length;
    return `<button type="button" data-vcat="${esc(c)}" class="${violCat === c ? 'on' : ''}">${c ? esc(c) : 'Όλα'}<i>${n}</i></button>`;
  }).join('');
}
function violRow(v) {
  const fine = /^\d+$/.test(String(v.fine)) ? v.fine + ' €' : (v.fine || '—');
  const b = [`<i class="cat">${esc(v.cat)}</i>`, `<i class="fine">${esc(fine)}</i>`];
  if (v.cat === 'υποτροπή') b.push('<i class="rep">ΥΠΟΤΡΟΠΗ</i>');
  if (v.criminal) b.push('<i class="crim">ΠΛΗΜΜΕΛΗΜΑ</i>');
  if (v.pts) b.push(`<i class="pts">ΣΕΣΟ ${v.pts}</i>`);
  if (v.half) b.push('<i class="half">½ πρόστιμο</i>');
  return `<div class="sug-i"><button type="button" class="pick" data-vid="${v.id}">
    <span class="t"><b>${esc(v.name)}</b><span class="art">${esc(v.base || '—')}</span></span>
    <span class="m">${b.join('')}</span>
    <span class="dt" hidden data-dt="${v.id}">${esc(v.info || v.details || '')}<br><b>Πλήρης παραπομπή:</b> ${esc(v.article)}${v.suspend && v.suspend !== '-' ? `<br><b>Νόμος:</b> ${esc(v.suspend)}` : ''}${v.offloader ? `<br><b>Υπεύθυνος φόρτωσης:</b> ${esc(v.offloader)} €` : ''}</span>
    </button><button type="button" class="info" data-vinfo="${v.id}" aria-label="Στοιχεία νόμου">i</button></div>`;
}
function renderViolSug() {
  const qy = $('#fViolOther').value;
  const res = A.searchCatalog(qy, violCat, (violCat && !normText(qy)) ? 60 : 8);
  renderViolChips();
  $('#violSug').hidden = false;
  $('#violSugN').textContent = res.length ? res.length : '';
  $('#violSugL').innerHTML = !CATALOG.length
    ? '<div class="sug-e">Ο κατάλογος δεν φορτώθηκε.<br>' + esc(A.DATA_ERR) + '<br>Γράψε ελεύθερα και συμπλήρωσε το άρθρο χειροκίνητα.</div>'
    : res.length ? res.map(violRow).join('')
    : `<div class="sug-e">${normText(qy) || violCat ? 'Καμία αντιστοίχιση.<br>Γράψε ελεύθερα — το άρθρο το βάζεις μόνος σου.' : 'Γράψε λέξη-κλειδί ή αριθμό άρθρου (π.χ. «κράνος», «ΑμεΑ», «ΛΕΑ», «βυτιοφόρο», «38») ή διάλεξε κατηγορία.'}</div>`;
}
$('#violChips').addEventListener('click', e => { const b = e.target.closest('[data-vcat]'); if (!b) return; violCat = b.dataset.vcat; renderViolSug(); });
$('#violSugL').addEventListener('click', e => {
  const inf = e.target.closest('[data-vinfo]');
  if (inf) { const dt = $('#violSugL').querySelector(`[data-dt="${inf.dataset.vinfo}"]`); if (dt) { dt.hidden = !dt.hidden; inf.textContent = dt.hidden ? 'i' : '×'; } return; }
  const b = e.target.closest('[data-vid]'); if (!b) return;
  const v = CATALOG.find(x => x.id === +b.dataset.vid); if (!v) return;
  $('#fViolOther').value = v.name;
  E.vArticle.value = v.base || '';
  const p = $('#violPicked');
  p.innerHTML = `<span>✓</span><span>${v.base ? `Άρθρο <code>${esc(v.base)}</code>` : 'Χωρίς αριθμό άρθρου ΚΟΚ — συμπλήρωσέ το χειροκίνητα'} · ${esc(v.article)}<br>Οι ημέρες και το «Προς αφαίρεση» <b>δεν άλλαξαν</b>.</span>`;
  p.hidden = false; $('#violSug').hidden = true;
  updateHints();
  toast(v.base ? 'Συμπληρώθηκε άρθρο ' + v.base : 'Επιλέχθηκε παράβαση χωρίς αριθμό άρθρου', 'ok');
});
$('#violSugX').onclick = () => { $('#violSug').hidden = true; };
$('#fViolOther').addEventListener('input', () => { $('#violPicked').hidden = true; renderViolSug(); });
$('#fViolOther').addEventListener('focus', () => { if ($('#fViol').value === 'custom') renderViolSug(); });

function svcRow(r, scope) {
  const uses = r.uses ? `<i class="uses">${r.uses} υποθέσεις</i>` : '';
  if (r.kind === 'official') return `<button type="button" class="sug-i" data-svc="${esc(r.name)}" data-scope="${scope}" style="display:block">
    <span class="t"><b>${esc(r.name)}</b><span class="art" style="color:var(--cyan);background:var(--infobg)">${esc(r.nomos || r.region || '')}</span></span>
    <span class="ad">${esc([r.addr || 'Δεν αναγράφεται οδός στην επίσημη πηγή', r.tk, r.city].filter(Boolean).join(' · '))}</span>
    <span class="m"><i class="cat">${esc(r.cat || 'Υπηρεσία')}</i>${r.pinned ? '<i class="pin">καρφιτσωμένη</i>' : ''}${uses}<i>επίσημο ΕΛ.ΑΣ.</i></span></button>`;
  return `<button type="button" class="sug-i" data-svc="${esc(r.name)}" data-scope="${scope}" style="display:block">
    <span class="t"><b>${esc(r.name)}</b></span><span class="m"><i>${r.kind === 'history' ? 'από το ιστορικό σου' : 'σύντομη μορφή'}</i>${uses}</span></button>`;
}
function renderSvcSug(scope) {
  const inp = scope === 'oos' ? $('#fOosDest') : $('#fService');
  const box = $(scope === 'oos' ? '#oosSug' : '#svcSug');
  const list = $(scope === 'oos' ? '#oosSugL' : '#svcSugL');
  const n = $(scope === 'oos' ? '#oosSugN' : '#svcSugN');
  const { rows, links, frequent } = A.searchServices(inp.value, 8);
  if (scope === 'oos' && !normText(inp.value)) { box.hidden = true; return; }
  box.hidden = false;
  n.textContent = frequent ? 'συχνές' : (rows.length ? rows.length : '');
  list.innerHTML = (rows.length ? rows.map(r => svcRow(r, scope)).join('') : '<div class="sug-e">Καμία υπηρεσία στον κατάλογο. Γράψε ελεύθερα την ονομασία.</div>')
    + links.map(l => `<a class="sug-link" href="${esc(l.url)}" target="_blank" rel="noopener">↗ Επίσημες υπηρεσίες Νομού ${esc(l.nomos)}</a>`).join('');
}
const svcInfoHtml = hit => `${esc([hit.addr || 'Δεν αναγράφεται οδός στην επίσημη πηγή', hit.tk, hit.city].filter(Boolean).join(' · '))}${hit.url ? ` · <a href="${esc(hit.url)}" target="_blank" rel="noopener">επίσημη πηγή</a>` : ''}`;
function applySvc(name, scope) {
  (scope === 'oos' ? $('#fOosDest') : $('#fService')).value = name;
  $(scope === 'oos' ? '#oosSug' : '#svcSug').hidden = true;
  if (scope !== 'oos') {
    const hit = A.serviceByFold(name), i = $('#svcInfo');
    if (hit) { i.innerHTML = svcInfoHtml(hit); i.hidden = false; } else i.hidden = true;
  }
  updateHints();
}
$('#svcSugL').addEventListener('click', e => { const b = e.target.closest('[data-svc]'); if (b) applySvc(b.dataset.svc, 'main'); });
$('#oosSugL').addEventListener('click', e => { const b = e.target.closest('[data-svc]'); if (b) applySvc(b.dataset.svc, 'oos'); });
$('#svcSugX').onclick = () => { $('#svcSug').hidden = true; };
$('#oosSugX').onclick = () => { $('#oosSug').hidden = true; };
$('#fService').addEventListener('input', () => { renderSvcSug('main'); $('#svcInfo').hidden = true; });
$('#fService').addEventListener('focus', () => renderSvcSug('main'));
$('#fOosDest').addEventListener('input', () => renderSvcSug('oos'));
$('#fOosDest').addEventListener('focus', () => renderSvcSug('oos'));

const DF = { searchFound:'d_searchFound', searchNone:'d_searchNone', inv1Create:'d_inv1Create', inv1Send:'d_inv1Send', inv1Proof:'d_inv1Proof', inv1Res:'d_inv1Res', inv2Create:'d_inv2Create', inv2Send:'d_inv2Send', inv2Proof:'d_inv2Proof', inv2Res:'d_inv2Res', inv3Create:'d_inv3Create', inv3Send:'d_inv3Send', inv3Proof:'d_inv3Proof', inv3Res:'d_inv3Res', susp:'d_susp', return:'d_return', polRem:'d_polRem', returned:'d_returned', polRet:'d_polRet', docRecv:'d_docRecv', oos:'d_oos', oosDest:'d_oosDest', oosReason:'d_oosReason', complaint:'d_complaint', closed:'d_closed', closedKind:'d_closedKind' };
const DL = { searchFound:'Βρέθηκε τηλέφωνο', searchNone:'Δεν βρέθηκε τηλέφωνο', susp:'Αφαίρεση', polRem:'POL αφαίρεσης', returned:'Απόδοση', polRet:'POL απόδοσης', docRecv:'Παραλαβή εγγράφου', oos:'Εκτός αρμοδιότητας', oosDest:'Υπηρεσία προορισμού', oosReason:'Αιτιολογία', complaint:'Μήνυση', closed:'Κλείσιμο', closedKind:'Είδος κλεισίματος' };
[1, 2, 3].forEach(n => { DL['inv' + n + 'Create'] = n + 'η δημιουργία'; DL['inv' + n + 'Send'] = n + 'η αποστολή'; DL['inv' + n + 'Proof'] = n + 'ο αποδεικτικό'; DL['inv' + n + 'Res'] = n + 'ο αποδεικτικό (αποτέλεσμα)'; });
F.querySelectorAll('.adv input[type=date]:not([readonly])').forEach(inp => {
  const w = document.createElement('span'); w.className = 'dw';
  inp.parentNode.insertBefore(w, inp); w.append(inp);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'clr'; b.textContent = 'Καθαρισμός';
  b.onclick = () => { inp.value = ''; updateHints(); }; w.append(b);
});
const CALLOPT = [['noanswer','Δεν απάντησε'], ['informed','Δεν έκλεισε ραντεβού'], ['booked','Έκλεισε ραντεβού']];
const callRow = k => `<div class="er"><input type="date" class="cd" value="${esc(k.d || '')}"><select class="cr">${CALLOPT.map(o => `<option value="${o[0]}"${o[0] === k.r ? ' selected' : ''}>${o[1]}</option>`).join('')}</select><button type="button" class="x" aria-label="Διαγραφή">×</button></div>`;
const apptRow = a => `<div class="er" data-s="${esc(a.s || '')}"><label>Κλείστηκε<input type="date" class="ab" value="${esc(a.b || '')}"></label><label>Ραντεβού<input type="date" class="ad" value="${esc(a.d || '')}"></label><button type="button" class="x" aria-label="Διαγραφή">×</button></div>`;
const readCalls = () => [...F.querySelectorAll('#callRows .er')].map(r => ({ d:r.querySelector('.cd').value, r:r.querySelector('.cr').value }));
function readAppts() {
  const a = [...F.querySelectorAll('#apptRows .er')].map(r => ({ b:r.querySelector('.ab').value, d:r.querySelector('.ad').value, s:r.dataset.s || 'citizen', res:'' })).filter(x => x.d);
  a.sort((x, y) => (x.b || x.d).localeCompare(y.b || y.d) || x.d.localeCompare(y.d));
  a.forEach((x, i) => { const nx = a[i + 1]; if (nx) x.res = (nx.b ? x.d < nx.b : x.d < todayStr()) ? 'missed' : ''; });
  a.forEach((x, i) => { if (x.s !== 'call') x.s = i > 0 && a[i - 1].res !== 'missed' ? 'change' : 'citizen'; });
  return a;
}
F.addEventListener('click', e => { const x = e.target.closest('.er .x'); if (x) x.closest('.er').remove(); });
$('#addCall').onclick = () => $('#callRows').insertAdjacentHTML('beforeend', callRow({ d:todayStr(), r:'noanswer' }));
$('#addAppt').onclick = () => $('#apptRows').insertAdjacentHTML('beforeend', apptRow({ b:todayStr(), d:'', s:'citizen' }));

function fillProto(cur) {
  const opts = [];
  protoYears().forEach(y => PROTO_PREFIXES(y).forEach(p => opts.push(p)));
  if (cur && !opts.includes(cur)) opts.unshift(cur);
  E.protocolPrefix.innerHTML = '<option value="">— πρόθεμα —</option>' + opts.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
  E.protocolPrefix.value = cur || '';
}
const buildProtocol = () => { const n = String(E.protocolNum.value || '').replace(/\s/g, '').toUpperCase(); return n ? (E.protocolPrefix.value || '') + n : ''; };
E.protocolNum.addEventListener('input', () => {
  const raw = String(E.protocolNum.value || '').trim();
  const sp = splitProtocol(raw);
  if (sp.prefix) { fillProto(sp.prefix); E.protocolNum.value = sp.num; updateHints(); return; }
  if (!E.protocolPrefix.value) { const p = autoPrefix(raw, yy2(todayStr())); if (p) fillProto(p); }
});
E.protocolPrefix.addEventListener('change', updateHints);
E.service.addEventListener('change', () => { E.service.value = normText(E.service.value); });
E.d_oosDest.addEventListener('change', () => { E.d_oosDest.value = normText(E.d_oosDest.value); });
$('#fViol').onchange = () => {
  toggles();
  const t = E.violationType.value, m = FREQ_MAP[t];
  if (m && m.article && (!E.vArticle.value.trim() || VIOL.some(v => FREQ_MAP[v] && FREQ_MAP[v].article && FREQ_MAP[v].article === E.vArticle.value.trim()))) E.vArticle.value = m.article;
  if (t === 'custom') { $('#violPicked').hidden = true; violCat = ''; setTimeout(() => $('#fViolOther').focus(), 60); }
  updateHints();
};
$('#fFolder').onchange = toggles;

function openForm(id, adv) {
  const c = id ? get(id) : null;
  F.reset(); F.dataset.id = id || ''; buildViolSelect();
  const sm = $('#scanMsg'); sm.hidden = true; sm.textContent = '';
  ['#violSug', '#svcSug', '#oosSug', '#violPicked', '#svcInfo'].forEach(s => $(s).hidden = true);
  violCat = '';
  $('#formTitle').textContent = c ? 'Επεξεργασία υπόθεσης' : 'Νέα υπόθεση';
  $('#pasteBlock').hidden = !!c;
  $('#btnFormDelete').hidden = !c;
  E.manualState.innerHTML = '<option value="auto">Αυτόματο — υπολογισμός από τα δεδομένα</option>' + Object.keys(ST).map(k => `<option value="${k}">${ST[k].l}</option>`).join('');
  folderOpts(c ? c.folder : '');
  $('#callRows').innerHTML = (c ? c.calls || [] : []).map(callRow).join('');
  $('#apptRows').innerHTML = (c ? c.appts || [] : []).map(apptRow).join('');
  F.querySelectorAll('details.adv,details.sub').forEach(d => d.open = false);
  if (adv) F.querySelectorAll('details.adv').forEach(d => d.open = true);
  if (c) {
    E.plate.value = c.plate; E.name.value = c.name; E.service.value = c.service || ''; E.phone.value = c.phone || '';
    E.receivedDate.value = c.receivedDate;
    if (VIOL.includes(c.violationType)) E.violationType.value = c.violationType;
    else if (c.violationType) { E.violationType.value = 'custom'; E.violationOther.value = c.violationType; }
    E.docType.value = c.docType || 'Κλήση'; E.fine.value = c.fine || '';
    E.removalDays.value = c.removalDays || ''; E.removalWhat.value = c.removalWhat || 'license'; E.notes.value = c.notes || '';
    const sp = splitProtocol(c.protocol);
    fillProto(sp.prefix); E.protocolNum.value = sp.num;
    E.address.value = c.address || '';
    E.manualState.value = c.statePin ? c.statePin.s : 'auto';
    E.vDate.value = c.vDate || ''; E.vPlace.value = c.vPlace || ''; E.vArticle.value = c.vArticle || ''; E.endRoute.value = c.endRoute || '';
    Object.entries(DF).forEach(([k, n]) => { E[n].value = c.dates[k] || ''; });
    if (c.folder && $('#fFolder').value === '') { $('#fFolder').value = 'custom'; E.folderCustom.value = c.folder; }
    checkPlate(c.plate);
    const hit = A.serviceByFold(c.service);
    if (hit) { $('#svcInfo').innerHTML = svcInfoHtml(hit); $('#svcInfo').hidden = false; }
  } else {
    E.receivedDate.value = todayStr(); E.docType.value = 'Κλήση'; E.removalWhat.value = 'license';
    fillProto(''); E.protocolNum.value = ''; E.address.value = '';
    $('#plateWarning').hidden = true; E.manualState.value = 'auto';
  }
  setupHints(); toggles(); updateHints(); dlgF.showModal();
}
A.openForm = openForm;
const showV = v => !v ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(v) ? sd(v) : v === 'ok' ? 'βρέθηκε' : v === 'bad' ? 'δεν βρέθηκε' : v === 'transmittal' ? 'Διαβιβαστικό' : v === 'complaint' ? 'Μήνυση' : v;
F.addEventListener('submit', e => {
  e.preventDefault();
  const id = F.dataset.id || A.uid(), old = get(id);
  const folder = E.folderSelect.value === 'custom' ? E.folderCustom.value.trim().toUpperCase() : E.folderSelect.value;
  const days = Number(E.removalDays.value) || 0, what = E.removalWhat.value || 'license';
  const Dt = { ...BLANK_DATES, ...(old ? old.dates : {}) };
  Object.entries(DF).forEach(([k, n]) => { Dt[k] = E[n].value; });
  const calls = readCalls(), appts = readAppts(), Lc = lastBy(calls);
  Dt.phone = Lc ? Lc.d : ''; Dt.callRes = Lc ? Lc.r : '';
  Dt.appt = appts.length ? appts[appts.length - 1].d : '';
  Dt.oosDest = normText(Dt.oosDest);
  if (Dt.susp && !days) { alert('Για ημερομηνία αφαίρεσης συμπλήρωσε τις ημέρες αφαίρεσης.'); return; }
  if (Dt.returned && !Dt.susp) { alert('Η απόδοση προϋποθέτει ημερομηνία αφαίρεσης.'); return; }
  if (Dt.polRem && !Dt.susp) { alert('Το POL αφαίρεσης προϋποθέτει ημερομηνία αφαίρεσης.'); return; }
  if (Dt.polRet && !Dt.returned) { alert('Το POL απόδοσης προϋποθέτει ημερομηνία απόδοσης.'); return; }
  if (Dt.oos && !String(Dt.oosDest || '').trim()) { alert('Συμπλήρωσε την υπηρεσία προορισμού για το «Εκτός αρμοδιότητας».'); return; }
  Dt.closedKind = Dt.closed ? (Dt.closedKind || 'transmittal') : '';
  if (Dt.susp && days) Dt.return = addDays(Dt.susp, days);
  const rec = {
    id, plate: normPlate(E.plate.value), name: E.name.value.trim().toUpperCase(), service: normText(E.service.value),
    phone: E.phone.value.trim(), receivedDate: E.receivedDate.value, folder,
    violationType: E.violationType.value === 'custom' ? E.violationOther.value.trim().toUpperCase() : E.violationType.value,
    docType: E.docType.value || 'Κλήση', fine: E.fine.value.trim(),
    requiresLicense: days > 0, removalDays: days, removalWhat: what,
    protocol: buildProtocol(), address: E.address.value.trim(), notes: E.notes.value.trim().toUpperCase(),
    vDate: E.vDate.value, vPlace: E.vPlace.value.trim(), vArticle: baseArticle(E.vArticle.value), endRoute: E.endRoute.value,
    state: old ? old.state : 'search', statePin: old ? (old.statePin || null) : null,
    history: old ? (old.history || []) : [], calls, appts, undo: old ? (old.undo || []) : [],
    dates: Dt, flags: [], moveTo: old ? (old.moveTo || '') : '', demo: old ? old.demo : false, schema: 11
  };
  const ms = E.manualState.value;
  if (ms && ms !== 'auto' && ST[ms]) { const nat = FL.naturalState(rec); rec.statePin = (ms === nat) ? null : { s:ms, base:nat }; }
  else rec.statePin = null;
  if (old) {
    const lines = [];
    Object.keys(DF).forEach(k => { if (k === 'return') return; const a = old.dates[k] || '', b = Dt[k] || ''; if (a !== b) lines.push(DL[k] + ': ' + showV(a) + ' → ' + showV(b)); });
    if (JSON.stringify(old.calls || []) !== JSON.stringify(calls)) lines.push('Κλήσεις: ' + (old.calls || []).length + ' → ' + calls.length);
    const strip = a => JSON.stringify((a || []).map(x => [x.b, x.d]));
    if (strip(old.appts) !== strip(appts)) lines.push('Ραντεβού: ' + (old.appts || []).length + ' → ' + appts.length);
    if ((old.removalDays || 0) !== days) lines.push('Ημέρες αφαίρεσης: ' + (old.removalDays || '—') + ' → ' + (days || '—'));
    if (days && (old.removalWhat || 'license') !== what) lines.push('Προς αφαίρεση: ' + cap1(REMS[old.removalWhat || 'license']) + ' → ' + cap1(REMS[what]));
    if (old.protocol !== rec.protocol) lines.push('Πρωτόκολλο: ' + (old.protocol || '—') + ' → ' + (rec.protocol || '—'));
    if (lines.length && !confirm('Θα αλλάξουν:\n' + lines.join('\n') + '\n\nΣυνέχεια;')) return;
    rec.undo.push({ l:'Διόρθωση στοιχείων', t:Date.now(), snap:clone(old) });
    if (rec.undo.length > 8) rec.undo.shift();
    A.cases[A.cases.indexOf(old)] = rec;
  } else A.cases.unshift(rec);
  FL.reconcile(rec);
  if (rec.moveTo && rec.moveTo === rec.folder) rec.moveTo = '';
  save(); render(); dlgF.close();
  toast(old ? 'Αποθηκεύτηκε η διόρθωση' : 'Νέα υπόθεση: ' + rec.plate, 'ok');
});
$('#btnFormCancel').onclick = () => dlgF.close();
$('#btnFormDelete').onclick = () => {
  const c = get(F.dataset.id); if (!c) return;
  if (!confirm('Οριστική διαγραφή της υπόθεσης ' + c.plate + ';')) return;
  A.snapshotAll();
  A.cases = A.cases.filter(x => x.id !== c.id);
  save(); render(); dlgF.close(); A.bulkUndoBar('Διαγραφή ' + c.plate);
};

/* ---------- επικόλληση εγγράφου ---------- */
const SCAN_LBL = { plate:'Πινακίδα', name:'Ονοματεπώνυμο', service:'Υπηρεσία ανάθεσης', address:'Διεύθυνση', violationType:'Παράβαση', docType:'Τι αφορά', fine:'Πρόστιμο', removalDays:'Ημέρες αφαίρεσης', removalWhat:'Προς αφαίρεση', vDate:'Ημερομηνία παράβασης', vPlace:'Τόπος', vArticle:'Άρθρο', endRoute:'Τέλος διαδικασίας' };
const ROUTE_L = { '':'κατά τον κανόνα', complaint:'μήνυση', transmittal:'διαβιβαστικό' };
const scanShow = (k, v) => !v ? '—' : k === 'removalWhat' ? cap1(REMS[v] || v) : k === 'endRoute' ? ROUTE_L[v] : k === 'vDate' ? sd(v) : String(v);
const scanCur = k => {
  if (k === 'violationType') return E.violationType.value === 'custom' ? E.violationOther.value.trim().toUpperCase() : E.violationType.value;
  if (k === 'removalWhat') return E.removalDays.value ? E.removalWhat.value : '';
  if (k === 'plate') return normPlate(E.plate.value);
  if (k === 'name') return E.name.value.trim().toUpperCase();
  return String(E[k].value || '').trim();
};
function applyScanFromPaste(text) {
  if (!P) { alert('Δεν φορτώθηκε το parser.js.'); return; }
  const sm = $('#scanMsg'), res = P.parseDocument(text), o = P.toForm(res);
  const keys = Object.keys(SCAN_LBL).filter(k => o[k] !== undefined && o[k] !== '');
  const lines = keys.filter(k => scanCur(k) && scanCur(k) !== String(o[k])).map(k => SCAN_LBL[k] + ': ' + scanShow(k, scanCur(k)) + ' → ' + scanShow(k, o[k]));
  if (lines.length && !confirm('Θα αλλάξουν:\n' + lines.join('\n') + '\n\nΣυνέχεια;')) { sm.hidden = true; return; }
  keys.forEach(k => {
    const v = o[k];
    if (k === 'plate') { E.plate.value = normPlate(v); checkPlate(E.plate.value); }
    else if (k === 'service') E.service.value = normText(v);
    else if (k === 'violationType') {
      if (VIOL.includes(v)) { E.violationType.value = v; toggles(); const m = FREQ_MAP[v]; if (m && m.article && !E.vArticle.value.trim()) E.vArticle.value = m.article; }
      else { E.violationType.value = 'custom'; E.violationOther.value = v; toggles(); }
    } else E[k].value = v;
  });
  const cur = E.notes.value.split('\n').map(x => x.trim()).filter(Boolean), have = cur.map(x => x.toUpperCase());
  const add = (o.notes || []).filter(x => !have.includes(x.toUpperCase()));
  if (add.length) E.notes.value = cur.concat(add).join('\n');
  const msg = [keys.length ? 'Συμπληρώθηκαν: ' + keys.map(k => SCAN_LBL[k]).concat(add.length ? ['Σημειώσεις'] : []).join(', ') + '.' : 'Δεν αναγνωρίστηκε τίποτα. Έλεγξε ότι επικόλλησες το κείμενο του εγγράφου.'];
  (res.warnings || []).forEach(w => msg.push('Έλεγξε: ' + w));
  (o.info || []).forEach(i => msg.push('ℹ ' + i));
  msg.push('Ο αριθμός πρωτοκόλλου ΔΕΝ συμπληρώνεται αυτόματα — καταχώρησέ τον χειροκίνητα.');
  const left = [['τηλέφωνο', E.phone.value], ['πρωτόκολλο', E.protocolNum.value], ['φάκελος', E.folderSelect.value]].filter(x => !String(x[1] || '').trim()).map(x => x[0]);
  if (left.length) msg.push('Μένουν: ' + left.join(', ') + '.');
  sm.textContent = msg.join('\n'); sm.hidden = false;
  updateHints();
}
$('#btnPaste').onclick = () => wiz('Συμπλήρωση από έγγραφο', 'Επικόλλησε το κείμενο από το MakeACopy.',
  '<textarea id="wTx" rows="9" style="width:100%;box-sizing:border-box" placeholder="Επικόλληση κειμένου"></textarea>',
  [{ t:'Συμπλήρωση', c:'pri', v:() => { const ok = $('#wTx').value.trim().length > 30; if (!ok) alert('Επικόλλησε πρώτα το κείμενο του εγγράφου.'); return ok; }, f:() => applyScanFromPaste($('#wTx').value) }]);
function pickInv(draft) {
  wiz('Δημιουργία πρόσκλησης', 'Ποια πρόσκληση;', '', [1, 2, 3].map(n => ({
    t: n + 'η πρόσκληση', c: n === 1 ? 'pri' : '',
    f: () => DX.send(draft, n, todayStr()).then(() => toast('Το αρχείο δημιουργήθηκε', 'ok')).catch(e => alert('Σφάλμα: ' + e.message))
  })));
}
$('#btnGenInv').onclick = () => {
  const draft = { plate:normPlate(E.plate.value), name:E.name.value.trim().toUpperCase(), protocol:buildProtocol(),
    address:E.address.value.trim(), service:normText(E.service.value), vDate:E.vDate.value,
    vPlace:E.vPlace.value.trim(), vArticle:baseArticle(E.vArticle.value) };
  const miss = inviteMissing(draft);
  if (miss.length) {
    wiz('Ελλιπής πρόσκληση — εκδίδεται κανονικά', 'Λείπουν στοιχεία. Το έγγραφο θα έχει παύλες στα κενά:',
      '<ul class="misslist">' + miss.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>',
      [{ t:'Δημιουργία τώρα', c:'pri', f:() => pickInv(draft) }, { t:'Συμπλήρωση πρώτα' }]);
    return;
  }
  pickInv(draft);
};

/* ---------- προβολές / μαζικές ---------- */
$('#btnSaveView').onclick = () => {
  const name = prompt('Όνομα προβολής:', 'Η προβολή μου');
  if (!name || !name.trim()) return;
  A.savedViews.push({ name:name.trim().slice(0, 28), stateF:A.stateF, folderF:A.folderF, invF:A.invF, sortF:A.sortF, q:A.q });
  A.activeView = A.savedViews.length - 1; A.saveViews(); renderCases(); toast('Η προβολή αποθηκεύτηκε', 'ok');
};
$('#viewsRow').addEventListener('click', e => {
  const ap = e.target.closest('[data-vapply]');
  if (ap) {
    const v = A.savedViews[+ap.dataset.vapply]; if (!v) return;
    A.stateF = v.stateF; A.folderF = v.folderF; A.invF = v.invF; A.sortF = v.sortF; A.q = v.q || '';
    $('#searchInput').value = A.q; A.activeView = +ap.dataset.vapply; render(); toast('Προβολή: ' + v.name, 'ok'); return;
  }
  const del = e.target.closest('[data-vdel]');
  if (del) { const i = +del.dataset.vdel, nm = A.savedViews[i].name; A.savedViews.splice(i, 1); A.activeView = -1; A.saveViews(); renderCases(); toast('Διαγράφηκε: ' + nm, 'ok'); return; }
  const mv = e.target.closest('[data-vmv]');
  if (mv) {
    const [i, d] = mv.dataset.vmv.split('|').map(Number), j = i + d;
    if (j < 0 || j >= A.savedViews.length) return;
    const t = A.savedViews[i]; A.savedViews[i] = A.savedViews[j]; A.savedViews[j] = t;
    if (A.activeView === i) A.activeView = j; else if (A.activeView === j) A.activeView = i;
    A.saveViews(); renderCases();
  }
});
let dragI = null;
$('#viewsRow').addEventListener('dragstart', e => {
  const c = e.target.closest('[data-vi]'); if (!c) return;
  dragI = +c.dataset.vi; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', String(dragI)); } catch (x) {}
});
$('#viewsRow').addEventListener('dragover', e => {
  const c = e.target.closest('[data-vi]'); if (!c || dragI === null) return;
  e.preventDefault();
  $('#viewsRow').querySelectorAll('.vchip').forEach(x => x.classList.remove('over'));
  c.classList.add('over');
});
$('#viewsRow').addEventListener('drop', e => {
  const c = e.target.closest('[data-vi]'); if (!c || dragI === null) return;
  e.preventDefault();
  const j = +c.dataset.vi;
  if (j !== dragI) { const t = A.savedViews[dragI]; A.savedViews.splice(dragI, 1); A.savedViews.splice(j, 0, t); A.activeView = j; A.saveViews(); }
  dragI = null; renderCases();
});
$('#viewsRow').addEventListener('dragend', () => { dragI = null; $('#viewsRow').querySelectorAll('.vchip').forEach(x => x.classList.remove('drag', 'over')); });
$('#btnSelMode').onclick = () => { A.selMode = !A.selMode; A.sel.clear(); render(); };
$('#bulkDone').onclick = () => { A.selMode = false; A.sel.clear(); render(); };
$('#bulkAll').onclick = () => {
  const l = filteredCases();
  if (A.sel.size === l.length) A.sel.clear(); else l.forEach(c => A.sel.add(c.id));
  renderCases();
};
$('#bulkMove').onclick = () => {
  if (!A.sel.size) return;
  openPick('Μετακίνηση ' + A.sel.size + ' υποθέσεων', allFolders().map(f => ({ v:f, l:f })), '', dest => {
    if (!dest || !confirm('Μετακίνηση ' + A.sel.size + ' υποθέσεων στον φάκελο «' + dest + '»;')) return;
    A.snapshotAll();
    let n = 0;
    A.cases.forEach(c => { if (A.sel.has(c.id)) { c.folder = dest; c.moveTo = ''; n++; } });
    save(); A.sel.clear(); A.selMode = false; render();
    A.bulkUndoBar('Μετακίνηση ' + n + ' υποθέσεων');
    toast(n + ' υποθέσεις μετακινήθηκαν', 'ok');
  });
};

/* ---------- γενικά συμβάντα ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('dialog') || e.target.closest('.bulkbar')) return;
  if (A.selMode && A.view === 'cases') {
    const row = e.target.closest('[data-open]');
    if (row) { const id = row.dataset.open; if (A.sel.has(id)) A.sel.delete(id); else A.sel.add(id); renderCases(); return; }
  }
  const t = e.target.closest('[data-nav],[data-open],[data-a],[data-b],[data-r],[data-e],[data-p],[data-mv],[data-u],[data-grp],[data-filter],[data-mvall]');
  if (!t || e.target.closest('.rc-call')) return;
  const d = t.dataset;
  if (d.nav) { A.openId = null; A.view = d.nav; render(); scrollTo(0, 0); return; }
  if (d.grp) { A.waitOpen = !A.waitOpen; render(); return; }
  if (d.filter) {
    renderCases();
    const { sc, fm, ic } = renderCases.opts;
    if (d.filter === 'state') openPick('Φάση', [{ v:'all', l:'Όλες', n:A.cases.length }].concat(Object.keys(ST).filter(k => sc[k]).map(k => ({ v:k, l:ST[k].l, n:sc[k] }))), A.stateF, v => { A.stateF = v; A.activeView = -1; render(); });
    else if (d.filter === 'folder') openPick('Φάκελος', [{ v:'all', l:'Όλοι', n:A.cases.length }].concat(Object.keys(fm).sort().map(f => ({ v:f, l:f, n:fm[f] }))), A.folderF, v => { A.folderF = v; A.activeView = -1; render(); });
    else if (d.filter === 'inv') openPick('Αριθμός προσκλήσεων', [{ v:'all', l:'Όλες' }, { v:'0', l:'Καμία', n:ic[0] }, { v:'1', l:'1 πρόσκληση', n:ic[1] }, { v:'2', l:'2 προσκλήσεις', n:ic[2] }, { v:'3', l:'3 προσκλήσεις', n:ic[3] }], A.invF, v => { A.invF = v; A.activeView = -1; render(); });
    else openPick('Ταξινόμηση', [{ v:'flow', l:'Ροή «Σήμερα»' }, { v:'alpha', l:'Αλφαβητικά (επώνυμο)' }, { v:'due', l:'Προθεσμία' }, { v:'recv', l:'Ημ. παραλαβής' }, { v:'plate', l:'Πινακίδα' }], A.sortF, v => { A.sortF = v; A.activeView = -1; render(); });
    return;
  }
  if (d.open) { setView('case', d.open); return; }
  if (d.p) { A.q = d.p; $('#searchInput').value = A.q; A.stateF = 'all'; A.folderF = 'all'; A.invF = 'all'; A.activeView = -1; A.view = 'cases'; render(); scrollTo(0, 0); return; }
  if (d.mvall) {
    const list = A.cases.filter(x => x.moveTo === d.mvall);
    if (list.length && confirm('Μετακινήθηκαν ' + list.length + ' φάκελοι στο «' + d.mvall + '»;')) {
      A.snapshotAll();
      list.forEach(x => { x.folder = x.moveTo; x.moveTo = ''; });
      save(); render(); A.bulkUndoBar('Μετακίνηση ' + list.length + ' φακέλων');
    }
    return;
  }
  const id = d.a || d.r || d.e || d.mv || d.u || (d.b || '').split('|')[0];
  const c = get(id); if (!c) return;
  if (d.a) { const a = A.actFor(c); if (a) a[1](c); }
  else if (d.b) { const x = A.secondary(c)[Number(d.b.split('|')[1])]; if (x) x[1](c); }
  else if (d.r) dateWiz('Ραντεβού', 'Ημερομηνία ραντεβού:', v => act(c, 'Ραντεβού', () => A.addAppt(c, v, todayStr())));
  else if (d.e) openForm(c.id, true);
  else if (d.u) A.undoLast(c);
  else if (d.mv && c.moveTo) { c.folder = c.moveTo; c.moveTo = ''; save(); render(); }
});
$('#btnBack').onclick = () => history.back();
window.addEventListener('popstate', () => { if (A.view === 'case') { A.view = A.prevView; A.openId = null; render(); } });
$('#searchInput').oninput = e => { A.q = e.target.value; A.activeView = -1; if (A.view !== 'cases') A.view = 'cases'; render(); };
$('#btnClearF').onclick = () => { A.stateF = 'all'; A.folderF = 'all'; A.invF = 'all'; A.q = ''; A.activeView = -1; $('#searchInput').value = ''; render(); };
$('#btnNew').onclick = () => openForm(null);
$('#btnBwClose').onclick = () => { $('#backupWarning').hidden = true; };
$('#btnDataRetry').onclick = () => location.reload();
$('#btnDemoClear').onclick = () => {
  const n = A.cases.filter(c => c.demo).length; if (!n) return;
  if (!confirm('Διαγραφή ' + n + ' υποθέσεων επίδειξης; Οι πραγματικές δεν επηρεάζονται.')) return;
  A.snapshotAll();
  A.cases = A.cases.filter(c => !c.demo);
  save(); render(); A.bulkUndoBar('Διαγραφή ' + n + ' δειγμάτων'); toast('Τα δείγματα διαγράφηκαν', 'ok');
};
$('#btnExport').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(A.cases, null, 2)], { type:'application/json' }));
  a.download = 'ypotheseis_' + todayStr() + '.json'; a.click();
  localStorage.setItem(A.LSK_BAK, Date.now()); checkBackup(); toast('Backup κατέβηκε', 'ok');
};
$('#btnImport').onclick = () => $('#importFile').click();
$('#importFile').onchange = e => {
  const input = e.target, file = input.files[0]; if (!file) return;
  const r = new FileReader();
  r.onerror = () => { alert('Δεν μπόρεσα να διαβάσω το αρχείο.'); input.value = ''; };
  r.onload = ev => {
    const prev = localStorage.getItem(A.KEY);
    try {
      const text = String(ev.target.result || '').replace(/^\uFEFF/, '');
      if (text.includes('"manifest_version"') || text.includes('"start_url"')) throw new Error('Επιλέξατε το manifest.json. Επιλέξτε αρχείο Backup.');
      const parsed = JSON.parse(text);
      let arr = Array.isArray(parsed) ? parsed : null;
      if (!arr && parsed && typeof parsed === 'object') arr = Object.values(parsed).find(Array.isArray) || null;
      if (!arr) throw new Error('Το αρχείο δεν περιέχει λίστα υποθέσεων.');
      arr = arr.filter(x => x && typeof x === 'object');
      if (!arr.length) throw new Error('Το αρχείο δεν περιέχει υποθέσεις.');
      const hd = A.cases.some(c => c.demo);
      if (!confirm('Βρέθηκαν ' + arr.length + ' υποθέσεις. Η επαναφορά αντικαθιστά τις τρέχουσες.' + (hd ? ' Τα δείγματα θα αφαιρεθούν.' : '') + '\n\nΣυνέχεια;')) { input.value = ''; return; }
      if (prev) localStorage.setItem('troxonomika_v2_before_restore', prev);
      A.cases = arr.map(migrate);
      if (hd) A.cases = A.cases.filter(c => !c.demo || arr.some(x => x.id === c.id && x.demo));
      A.tick(); save(); render();
      alert('Επιτυχής επαναφορά: ' + A.cases.length + ' υποθέσεις.');
    } catch (err) {
      console.error(err);
      if (prev) localStorage.setItem(A.KEY, prev); else localStorage.removeItem(A.KEY);
      try { A.cases = prev ? JSON.parse(prev).map(migrate) : []; render(); } catch (e2) {}
      alert('Σφάλμα: ' + err.message + (prev ? '\nΤα προηγούμενα δεδομένα διατηρήθηκαν.' : ''));
    }
    input.value = '';
  };
  r.readAsText(file);
};

/* ---------- ΕΚΤΥΠΩΣΗ ---------- */
function buildPrint() {
  const list = PRINT.collate(A.cases);
  const pl = PRINT.plan(list.length);
  const cols = [
    ['4%', 'Α/Α'], ['9%', 'Πινακίδα'], ['24%', 'Ονοματεπώνυμο'], ['10%', 'Τηλέφωνο'],
    ['5%', 'Άρθρο'], ['16%', 'Κατάσταση'], ['8%', 'Ραντεβού'], ['8%', 'Απόδοση'],
    ['6%', 'Προσκλ.'], ['10%', 'Φάκελος']
  ];
  const cg = '<colgroup>' + cols.map(c => `<col style="width:${c[0]}">`).join('') + '</colgroup>';
  const th = '<thead><tr>' + cols.map((c, i) => `<th class="${i === 0 || i === 4 || i === 8 ? 'ctr' : ''}">${esc(c[1])}</th>`).join('') + '</tr></thead>';
  const stamp = new Date().toLocaleDateString('el-GR') + ' ' + new Date().toLocaleTimeString('el-GR', { hour:'2-digit', minute:'2-digit' });
  let idx = 0, html = '';
  pl.sheets.forEach((sh, si) => {
    let body = '';
    for (let i = 0; i < sh.count; i++) {
      const c = list[idx++];
      const pl8 = normPlate(c.plate), pm = /^([Α-Ω]{3})(\d{4})$/.exec(pl8);
      body += `<tr style="height:${sh.rowH.toFixed(2)}mm">
        <td class="ctr">${idx}</td>
        <td class="mono">${esc(pm ? pm[1] + '-' + pm[2] : (pl8 || '—'))}</td>
        <td class="nm">${esc(c.name || '—')}</td>
        <td class="mono">${esc(c.phone || '—')}</td>
        <td class="ctr">${esc(c.vArticle || '—')}</td>
        <td>${esc((ST[c.state] || {}).l || '—')}</td>
        <td class="ctr">${esc(c.dates.appt ? sd(c.dates.appt) : '—')}</td>
        <td class="ctr">${esc(c.dates.return ? sd(c.dates.return) : '—')}</td>
        <td class="ctr">${invDone(c)}/3</td>
        <td class="fo">${esc(c.folder || '—')}</td></tr>`;
    }
    for (let i = 0; i < sh.blanks; i++) {
      body += `<tr class="blank" style="height:${sh.rowH.toFixed(2)}mm"><td class="ctr">&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`;
    }
    if (!list.length) body = `<tr style="height:${sh.rowH.toFixed(2)}mm"><td colspan="10" class="ctr">Δεν υπάρχουν υποθέσεις</td></tr>` + body;
    html += `<section class="sheet">
      <div class="sh"><div class="sh-t">ΚΑΤΑΣΤΑΣΗ ΥΠΟΘΕΣΕΩΝ · ΑΛΦΑΒΗΤΙΚΑ ΑΝΑ ΕΠΩΝΥΜΟ</div>
        <div class="sh-m">${esc(stamp)} · Σύνολο ${list.length} · Σελίδα ${si + 1}/${pl.pages}</div></div>
      <table>${cg}${th}<tbody>${body}</tbody></table>
      <div class="sf"><span>Α.Τ. ΚΑΛΑΜΑΡΙΑΣ · Γρ. Παραβάσεων</span><span>Σελίδα ${si + 1} από ${pl.pages}</span></div>
    </section>`;
  });
  $('#printArea').innerHTML = html;
  return pl;
}
$('#btnPrint').onclick = () => {
  const pl = buildPrint();
  toast('Εκτύπωση: ' + A.cases.length + ' υποθέσεις αλφαβητικά · ' + pl.pages + ' γεμάτα φύλλα', 'ok');
  setTimeout(() => window.print(), 120);
};
window.addEventListener('afterprint', () => { const p = $('#printArea'); if (p) p.innerHTML = ''; });

$('#btnDiag').onclick = () => {
  if (!window.troxoSelfTest) { toast('Δεν φορτώθηκε το selftest.js', 'err'); return; }
  const all = window.troxoSelfTest();
  $('#diagOut').hidden = false;
  toast(all ? 'Αυτοέλεγχος: όλα επιτυχημένα' : 'Αυτοέλεγχος: υπάρχουν προβλήματα', all ? 'ok' : 'err');
};

/* ---------- εκκίνηση ---------- */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
buildViolSelect();
A.loadViews();
A.load();
render();
try { if (window.troxoSelfTest) { const ok = window.troxoSelfTest(); $('#diagOut').hidden = true; console.log('Αυτοέλεγχος:', ok ? 'OK' : 'FAIL'); } }
catch (e) { console.error('Σφάλμα αυτοελέγχου', e); }
let lastDay = todayStr();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastDay = todayStr(); A.tick(); render(); } });
setInterval(() => { if (todayStr() !== lastDay) { lastDay = todayStr(); A.tick(); render(); } }, 60000);
document.addEventListener('keydown', e => { if (e.key === 'Escape') ['#violSug', '#svcSug', '#oosSug'].forEach(s => $(s).hidden = true); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();