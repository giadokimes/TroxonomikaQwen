/* Τροχονομικά — πυρήνας: κατάσταση, αποθήκευση, κατάλογοι, ενέργειες.
   Δεν περιέχει rendering. Το ui.js συνδέεται μέσω των hooks A.render / A.openForm. */
window.TROXO_APP = (() => {
'use strict';
const A = {};
const T = window.TROXO, D = window.TROXO_DATES, FL = window.TROXO_FLOW;
A.REL = '30.0';
A.KEY = 'troxonomika_v2_cases';
A.LSK_BAK = 'troxonomika_v2_lastbackup';
A.LSK_VIEWS = 'troxonomika_v2_views';
A.LSK_PIN = 'troxonomika_v2_pinsvc';
const OLD_KEYS = ['troxonomika_final_v29','troxonomika_final_v28','troxonomika_final_v27','troxonomika_final_v26','troxonomika_final_v25'];

/* ---------- εργαλεία ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const LAT = {A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ'};
const toGreek = s => String(s ?? '').toUpperCase().replace(/[A-Z]/g, ch => LAT[ch] || ch);
const normPlate = s => toGreek(s).replace(/[\s\-–.]/g, '');
const fold = s => toGreek(String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
const normText = s => fold(s).replace(/\s+/g, ' ').trim();
const baseArticle = a => { const m = /^(\d{1,3})(?=[§\s(,.\-]|$)/.exec(String(a || '').trim()); return m && +m[1] > 0 && +m[1] <= 150 ? m[1] : ''; };
const lastBy = a => (a || []).slice().sort((x, y) => (x.d || '').localeCompare(y.d || '')).pop();
const stemW = w => w.length >= 5 ? w.replace(/(ΟΥΣ|ΟΥ|ΩΝ|ΗΣ|ΕΣ|ΑΣ|ΟΣ|ΟΝ|ΩΣ|Σ|Η|Α|Ο|Ω|Ε|Υ|Ι)$/, '') : w;
Object.assign(A, { $, esc, uid, clone, cap1, toGreek, normPlate, fold, normText, baseArticle, lastBy, D, FL, T });

/* ---------- διαθεσιμότητα ενοτήτων ---------- */
const MISSING = [];
if (!window.TROXO_DATES) MISSING.push('dates.js');
if (!window.TROXO_FLOW) MISSING.push('flow.js');
if (!T) MISSING.push('data.js');
if (!window.OcrParser) MISSING.push('parser.js');
if (!window.TROXO_DOCX) MISSING.push('docx.js');
A.DATA_ERR = MISSING.length
  ? ('Λείπουν ή δεν φορτώθηκαν: ' + MISSING.join(', ') + '. Έλεγξε τη σειρά των script στο index.html.')
  : (window.TROXO_ERROR || '');
A.MISSING = MISSING;

const { ST, FOLDERS, REMS, BLANK_DATES, phoneList, reconcile } = FL;
const { todayStr, plus, yy2, addDays } = D;
A.CATALOG = T ? T.catalog : [];
A.CATS = T ? T.cats : [];
A.SERVICES = T ? T.services : [];
A.SVC_INDEX = T ? T.svcIndex : [];
A.CITY_TITLE = T ? T.cityTitle : {};
A.VIOL = (T && T.viols) || ['Υπερβολική ταχύτητα','Μέθη','ΚΤΕΟ','Διόδια','Στάθμευση'];
A.FREQ_MAP = (T && T.freq) || {};
A.SVC_CITIES = [...new Set(Object.keys(A.CITY_TITLE).concat(A.SERVICES.map(s => fold(s.city)).filter(Boolean)))];
const PIN_KEY = 'ΥΠΟΔΙΕΥΘΥΝΣΗ ΤΡΟΧΑΙΑΣ ΘΕΣΣΑΛΟΝΙΚΗΣ';

/* ---------- κατάσταση ---------- */
A.cases = [];
A.folderF = 'all'; A.stateF = 'all'; A.invF = 'all'; A.sortF = 'flow'; A.q = '';
A.view = 'today'; A.prevView = 'today'; A.openId = null; A.waitOpen = false;
A.selMode = false; A.sel = new Set();
A.savedViews = []; A.activeView = -1;
A.pinSvc = localStorage.getItem(A.LSK_PIN) || PIN_KEY;
let bulkSnap = null, undoTimer = 0, locked = false;
A.render = () => {};
A.openForm = () => {};

/* ---------- αναζήτηση καταλόγων ---------- */
function searchCatalog(query, cat, limit) {
  const qf = normText(query), tk = qf ? qf.split(/\s+/).filter(Boolean) : [], qKey = qf.replace(/[§\s.]/g, '');
  const wantRep = /ΥΠΟΤΡΟΠ|1Η|2Η|3Η|ΔΕΥΤΕΡΗ|ΤΡΙΤΗ/.test(qf);
  let list = A.CATALOG;
  if (cat) list = list.filter(v => v.cat === cat);
  if (!tk.length) return list.slice(0, limit || 8);
  const hit = (v, t) => {
    if (v.hay.includes(t)) return true;
    const st = stemW(t);
    if (st.length >= 3 && v.stems.some(s => s.length >= 3 && (s.startsWith(st) || st.startsWith(s)))) return true;
    const k = t.replace(/[§\s.]/g, '');
    return k.length >= 2 && v.artKey.includes(k);
  };
  list = list.filter(v => tk.every(t => hit(v, t)));
  const score = v => {
    let s = (v.cat === 'υποτροπή' && !wantRep) ? 100 : 0;
    if (v.nameKey.startsWith(tk[0])) s += 0;
    else if (qKey.length >= 2 && v.artKey.startsWith(qKey)) s += 1;
    else if (v.nameKey.includes(tk[0])) s += 2;
    else s += 4;
    return s;
  };
  return list.slice().sort((a, b) => score(a) - score(b) || a.id - b.id).slice(0, limit || 8);
}
function svcFreq() {
  const m = new Map();
  A.cases.forEach(c => { if (c.service) { const k = fold(c.service); m.set(k, (m.get(k) || 0) + 1); } });
  return m;
}
function frequentServices(n) {
  const freq = svcFreq(), out = [], seen = new Set();
  const pin = A.SERVICES.find(s => fold(s.name) === A.pinSvc)
    || A.SERVICES.find(s => /ΥΠΟΔΙΕΥΘΥΝΣΗ ΤΡΟΧΑΙΑΣ ΘΕΣΣΑΛΟΝΙΚΗΣ/.test(fold(s.name)));
  if (pin) { out.push({ kind:'official', ...pin, pinned:true, uses: freq.get(fold(pin.name)) || 0 }); seen.add(fold(pin.name)); }
  A.SERVICES.map(s => ({ s, n: freq.get(fold(s.name)) || 0 }))
    .filter(x => x.n > 0 && !seen.has(fold(x.s.name)))
    .sort((a, b) => b.n - a.n || a.s.name.localeCompare(b.s.name))
    .forEach(x => { if (out.length < n) { out.push({ kind:'official', ...x.s, uses:x.n }); seen.add(fold(x.s.name)); } });
  if (out.length < n) {
    const hist = new Set(); A.cases.forEach(c => { if (c.service) hist.add(c.service); });
    [...hist].sort().forEach(nm => { if (out.length < n && !seen.has(fold(nm))) { out.push({ kind:'history', name:nm, uses: freq.get(fold(nm)) || 0 }); seen.add(fold(nm)); } });
  }
  return out.slice(0, n);
}
function searchServices(query, limit) {
  const qf = normText(query);
  if (!qf) return { rows: frequentServices(5), links: [], frequent: true };
  const tk = qf.split(/\s+/).filter(Boolean), match = h => tk.every(t => h.includes(t)), rows = [];
  const freq = svcFreq();
  A.SERVICES.forEach(s => { if (match(s.hay)) rows.push({ kind:'official', ...s, uses: freq.get(fold(s.name)) || 0 }); });
  const hist = new Set();
  A.cases.forEach(c => { if (c.service) hist.add(c.service); if (c.dates && c.dates.oosDest) hist.add(c.dates.oosDest); });
  [...hist].sort().forEach(nm => {
    if (match(fold(nm)) && !A.SERVICES.some(s => fold(s.name) === fold(nm))) rows.push({ kind:'history', name:nm, uses: freq.get(fold(nm)) || 0 });
  });
  A.SVC_CITIES.forEach(ct => {
    if (!match(ct)) return;
    ['ΤΤ ' + ct, 'ΑΤ ' + ct].forEach(nm => { if (!rows.some(r => fold(r.name) === fold(nm))) rows.push({ kind:'short', name:nm, uses:0 }); });
  });
  rows.sort((a, b) => (b.uses || 0) - (a.uses || 0)
    || (a.kind === 'official' ? 0 : a.kind === 'history' ? 1 : 2) - (b.kind === 'official' ? 0 : b.kind === 'history' ? 1 : 2)
    || a.name.localeCompare(b.name));
  const qn = fold(qf).replace(/[^Α-Ω]/g, '');
  const links = A.SVC_INDEX.filter(x => {
    const k = fold(x.nomos).replace(/[^Α-Ω]/g, '');
    return (qn.length >= 3 && (k.startsWith(qn) || qn.startsWith(k))) || match(x.hay);
  }).slice(0, 3);
  return { rows: rows.slice(0, limit || 8), links, frequent: false };
}
const serviceByFold = nm => { const f = fold(nm); return A.SERVICES.find(s => fold(s.name) === f) || null; };
Object.assign(A, { searchCatalog, frequentServices, searchServices, serviceByFold, svcFreq });

/* ---------- αποθήκευση ---------- */
function save() {
  if (locked) { alert('Μόνο για ανάγνωση — απέτυχε η μεταφορά δεδομένων.'); return; }
  try { localStorage.setItem(A.KEY, JSON.stringify(A.cases)); }
  catch (e) { toast('Αποτυχία αποθήκευσης: ' + e.message, 'err'); }
}
const get = id => A.cases.find(x => x.id === id);
function ensureDocType(c) {
  if (!c.docType) {
    if (c.violationType === 'Απόφαση') { c.docType = 'Απόφαση'; c.violationType = ''; }
    else if (c.violationType === 'Παραλαβή εγγράφου') { c.docType = 'Παραλαβή εγγράφου'; c.violationType = ''; }
    else c.docType = 'Κλήση';
  }
  return c;
}
function migrate(o) {
  const c = clone(o);
  c.id = c.id || uid();
  c.plate = normPlate(c.plate || c.ref || '');
  c.name = String(c.name || c.fullName || '').toUpperCase();
  c.service = normText(c.service || '');
  c.phone = String(c.phone || '');
  c.receivedDate = c.receivedDate || c.dateReceived || todayStr();
  c.folder = String(c.folder || '').replace(/^[0-9]\.\s*/, '');
  c.violationType = c.violationType || '';
  c.fine = c.fine || '';
  c.removalDays = Number(c.removalDays ?? c.suspDays ?? 0) || 0;
  c.removalWhat = c.removalWhat || 'license';
  c.requiresLicense = c.removalDays > 0;
  c.protocol = String(c.protocol || '').trim();      /* ΠΟΤΕ δεν αλλάζει */
  c.address = String(c.address || '').trim();
  c.notes = String(c.notes || '');
  c.vDate = c.vDate || ''; c.vPlace = c.vPlace || '';
  c.vArticle = baseArticle(c.vArticle) || '';
  c.endRoute = c.endRoute || '';
  c.dates = { ...BLANK_DATES, ...(c.dates || {}) };
  if (!c.dates.phone && c.phoneDate) c.dates.phone = c.phoneDate;
  if (!c.dates.susp && c.suspDate) c.dates.susp = c.suspDate;
  if (!Array.isArray(c.calls)) c.calls = c.dates.callRes ? [{ d:c.dates.phone || '', r:c.dates.callRes }] : [];
  if (!Array.isArray(c.appts)) c.appts = c.dates.appt ? [{ b:'', d:c.dates.appt, s:'citizen', res:'' }] : [];
  if (!Array.isArray(c.undo)) c.undo = [];
  c.history = c.history || []; c.flags = [];
  c.statePin = c.statePin && ST[c.statePin.s] ? c.statePin : null;
  c.moveTo = c.moveTo || '';
  ensureDocType(c); c.schema = 11; reconcile(c);
  return c;
}
function seedDemo() {
  const t = todayStr(), mk = o => migrate({ id: uid(), demo: true, schema: 11, ...o });
  const Y = yy2(t);
  return [
    mk({ plate:'ΙΚΑ2846', name:'ΠΑΠΑΔΟΠΟΥΛΟΣ ΓΕΩΡΓΙΟΣ ΤΟΥ ΝΙΚΟΛΑΟΥ', service:'ΥΠΟΔΙΕΥΘΥΝΣΗ ΤΡΟΧΑΙΑΣ ΘΕΣΣΑΛΟΝΙΚΗΣ', phone:'6971234567', receivedDate:plus(t,-2), docType:'Κλήση', violationType:'Υπερβολική ταχύτητα', vArticle:'24', fine:'350', removalDays:30, removalWhat:'license', folder:'Τηλέφωνα - Χωρίς ραντεβού', address:'Φιλαδελφείας 22', protocol:'2515/11-'+Y+'/451', vDate:plus(t,-9), vPlace:'39+370 χ/θ της Π.Ε.Ο. Λάρισας - Βόλου' }),
    mk({ plate:'ΜΝΗ7315', name:'ΙΩΑΝΝΟΥ ΜΑΡΙΑ ΤΟΥ ΧΡΗΣΤΟΥ', service:'ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΛΗΤΗΣ', phone:'6945551234', receivedDate:plus(t,-6), docType:'Κλήση', violationType:'ΜΗ ΧΡΗΣΗ ΚΡΑΝΟΥΣ (ΟΔΗΓΟΣ)', vArticle:'16', fine:'350', removalDays:30, removalWhat:'license', folder:'Τηλέφωνα - Με ραντεβού', address:'Πλατεία Παραμάνα 4', protocol:'2515/11-'+Y+'/452', vDate:plus(t,-12), vPlace:'13ο χλμ. της Ε.Ο. Θεσσαλονίκης - Σερρών', calls:[{ d:plus(t,-4), r:'booked' }], appts:[{ b:plus(t,-4), d:t, s:'call', res:'' }], dates:{ phone:plus(t,-4), callRes:'booked', appt:t } }),
    mk({ plate:'ΑΒΖ9042', name:'ΝΙΚΟΛΑΟΥ ΔΗΜΗΤΡΙΟΣ', service:'ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΒΕΡΟΙΑΣ', phone:'6932224466', receivedDate:plus(t,-11), docType:'Κλήση', removalDays:0, removalWhat:'license', folder:'Τηλέφωνα - Χωρίς ραντεβού' }),
    mk({ plate:'ΕΚΤ1568', name:'ΒΑΣΙΛΕΙΟΥ ΕΛΕΝΗ ΤΟΥ ΑΠΟΣΤΟΛΟΥ', service:'ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΧΑΛΚΗΔΟΝΟΣ', phone:'6988887777', receivedDate:plus(t,-60), docType:'Κλήση', removalDays:30, removalWhat:'license', folder:'Εκκρεμότητες - Καταχώρηση POL', address:'Αγίου Αθανασίου 33', dates:{ susp:plus(t,-40), polRem:plus(t,-39), return:plus(t,-10), phone:plus(t,-55), callRes:'booked' }, calls:[{ d:plus(t,-55), r:'booked' }] }),
    mk({ plate:'ΡΥΧ6273', name:'ΑΘΑΝΑΣΙΟΥ ΧΡΗΣΤΟΣ ΤΟΥ ΠΕΤΡΟΥ', service:'ΥΠΟΔΙΕΥΘΥΝΣΗ ΤΡΟΧΑΙΑΣ ΘΕΣΣΑΛΟΝΙΚΗΣ', phone:'', receivedDate:plus(t,-24), docType:'Κλήση', violationType:'ΚΙΝΗΣΗ ΣΤΗ ΛΕΑ', vArticle:'33', fine:'150', removalDays:40, removalWhat:'license', folder:'Προσκλήσεις - 1η πρόσκληση', address:'Παπανικολή 8', protocol:'2515/11-'+Y+'/318', vDate:plus(t,-30), vPlace:'12+500 χ/θ της Ν.Ε.Ο. Αθηνών - Λαμίας', dates:{ searchNone:plus(t,-22), inv1Create:plus(t,-20), inv1Send:plus(t,-20), inv1Proof:plus(t,-16), inv1Res:'ok' } }),
    mk({ plate:'ΟΖΗ3951', name:'ΓΕΩΡΓΙΟΥ ΑΙΚΑΤΕΡΙΝΗ', service:'ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΘΕΡΜΗΣ', phone:'6909090909', receivedDate:plus(t,-30), docType:'Απόφαση', removalDays:0, removalWhat:'license', folder:'Αναμονή αποδεικτικού', dates:{ phone:plus(t,-28), callRes:'noanswer', inv1Create:plus(t,-26), inv1Send:plus(t,-26), inv1Proof:plus(t,-20), inv1Res:'ok', inv2Create:plus(t,-8), inv2Send:plus(t,-8) }, calls:[{ d:plus(t,-28), r:'noanswer' }] }),
    mk({ plate:'ΤΑΜ8406', name:'ΣΤΑΥΡΟΥ ΝΙΚΟΛΑΟΣ ΤΟΥ ΘΩΜΑ', service:'ΥΠΟΔΙΕΥΘΥΝΣΗ ΤΡΟΧΑΙΑΣ ΘΕΣΣΑΛΟΝΙΚΗΣ', phone:'6977776666', receivedDate:plus(t,-90), docType:'Κλήση', removalDays:30, removalWhat:'license', folder:'', dates:{ susp:plus(t,-70), polRem:plus(t,-69), return:plus(t,-40), returned:plus(t,-40), polRet:plus(t,-39), phone:plus(t,-85), callRes:'booked' }, calls:[{ d:plus(t,-85), r:'booked' }] })
  ];
}
function load() {
  try { const cur = localStorage.getItem(A.KEY); if (cur) { A.cases = (JSON.parse(cur) || []).map(migrate); tick(); return; } } catch (e) {}
  for (const k of OLD_KEYS) {
    let arr = null; try { arr = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { continue; }
    if (!Array.isArray(arr) || !arr.length) continue;
    try {
      A.cases = arr.map(migrate); save(); tick();
      setTimeout(() => toast('Μεταφέρθηκαν ' + A.cases.length + ' υποθέσεις. Τα παλιά δεδομένα δεν διαγράφηκαν.', 'ok'), 500);
    } catch (e) { locked = true; A.cases = []; setTimeout(() => alert('Η μεταφορά απέτυχε. Δεν διαγράφηκε τίποτα.'), 400); }
    return;
  }
  A.cases = seedDemo(); save(); tick();
}
function loadViews() {
  try { A.savedViews = JSON.parse(localStorage.getItem(A.LSK_VIEWS) || '[]') || []; } catch (e) { A.savedViews = []; }
  if (!Array.isArray(A.savedViews)) A.savedViews = [];
}
const saveViews = () => localStorage.setItem(A.LSK_VIEWS, JSON.stringify(A.savedViews));
function tick() { let ch = false; A.cases.forEach(c => { if (reconcile(c)) ch = true; }); if (ch) save(); }
Object.assign(A, { save, get, migrate, load, loadViews, saveViews, tick, seedDemo, ensureDocType });

/* ---------- undo / toast ---------- */
function hideToast() { $('#undoBar').hidden = true; clearTimeout(undoTimer); }
function bulkUndoBar(label) {
  const b = $('#undoBar');
  b.dataset.id = ''; b.querySelector('span').textContent = label; b.hidden = false;
  clearTimeout(undoTimer); undoTimer = setTimeout(() => { hideToast(); bulkSnap = null; }, 9000);
  b.querySelector('button').onclick = () => {
    if (bulkSnap) { A.cases = bulkSnap.map(migrate); bulkSnap = null; save(); hideToast(); A.render(); toast('Αναιρέθηκε', 'ok'); }
  };
}
function snapshotAll() { bulkSnap = clone(A.cases); }
function showToast(c, label) {
  const b = $('#undoBar');
  b.dataset.id = c.id; b.querySelector('span').textContent = label; b.hidden = false;
  b.querySelector('button').onclick = () => { const cc = get(b.dataset.id); if (cc) undoLast(cc); };
  clearTimeout(undoTimer); undoTimer = setTimeout(hideToast, 9000);
}
function act(c, label, fn) {
  const before = clone(c);
  fn(); reconcile(c);
  c.undo = c.undo || [];
  c.undo.push({ l:label, t:Date.now(), snap:before });
  if (c.undo.length > 8) c.undo.shift();
  save(); A.render(); showToast(c, label);
}
function undoLast(c) {
  const u = (c.undo || []).pop(); if (!u) return;
  const i = A.cases.indexOf(c), r = migrate(u.snap);
  r.undo = c.undo; A.cases[i] = r;
  save(); hideToast(); A.render(); toast('Αναίρεση: ' + u.l, 'ok');
}
function toast(msg, kind) {
  const t = document.createElement('div');
  t.className = 'tst' + (kind ? ' ' + kind : '');
  t.textContent = msg;
  $('#toast').appendChild(t);
  setTimeout(() => t.remove(), 3400);
}
Object.assign(A, { hideToast, bulkUndoBar, snapshotAll, act, undoLast, toast });

/* ---------- wizard ---------- */
const dlgW = $('#dlgWizard');
function wiz(title, desc, body, btns) {
  $('#wT').textContent = title; $('#wD').textContent = desc || ''; $('#wB').innerHTML = body || '';
  const a = $('#wA'); a.innerHTML = '';
  btns.concat([{ t:'Άκυρο', c:'ghost' }]).forEach(b => {
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'btn ' + (b.c || ''); x.textContent = b.t;
    x.onclick = () => { if (b.v && !b.v()) return; dlgW.close(); if (b.f) b.f(); };
    a.append(x);
  });
  if (!dlgW.open) dlgW.showModal();
}
const dv = () => $('#wV').value;
const dIn = v => `<input type="date" id="wV" value="${v || todayStr()}">`;
const dateWiz = (t, d, cb) => wiz(t, d, dIn(), [{ t:'Αποθήκευση', c:'pri', v:dv, f:() => cb(dv()) }]);
Object.assign(A, { wiz, dv, dIn, dateWiz });

/* ---------- ενέργειες ---------- */
const syncCall = c => { const L = lastBy(c.calls); c.dates.phone = L ? (L.d || '') : ''; c.dates.callRes = L ? L.r : ''; };
const syncAppt = c => { const a = c.appts || [], L = a[a.length - 1]; c.dates.appt = L ? L.d : ''; };
function addAppt(c, d, b, s) {
  c.appts = c.appts || [];
  const prev = c.appts[c.appts.length - 1], dd = c.dates;
  if (prev && prev.d && prev.d < b && !dd.susp && !dd.docRecv) prev.res = 'missed';
  c.appts.push({ b, d, s: s || (prev && prev.res !== 'missed' ? 'change' : 'citizen'), res:'' });
  syncAppt(c);
}
const recCall = (c, d, r, appt) => act(c, 'Κλήση', () => {
  c.calls = c.calls || []; c.calls.push({ d, r });
  if (r === 'booked' && appt) addAppt(c, appt, d, 'call');
  syncCall(c);
});
const actSearch = c => wiz('Αποτέλεσμα αναζήτησης', 'Ημερομηνία αναζήτησης:', dIn(), [
  { t:'Βρέθηκε τηλέφωνο', c:'ok', v:dv, f:() => { const d = dv();
      wiz('Τηλέφωνο', 'Πληκτρολογήστε τον αριθμό:', '<input type="tel" id="wP">',
        [{ t:'Αποθήκευση', c:'pri', v:() => $('#wP').value.trim(), f:() => { const p = $('#wP').value.trim();
          act(c, 'Βρέθηκε τηλέφωνο', () => { c.phone = p; c.dates.searchNone = ''; c.dates.searchFound = d; }); } }]); } },
  { t:'Δεν βρέθηκε', c:'bad', v:dv, f:() => { const d = dv();
      act(c, 'Δεν βρέθηκε τηλέφωνο', () => { c.dates.searchNone = d; c.dates.searchFound = ''; }); } }
]);
const actCall = c => wiz('Έγινε κλήση', 'Ημερομηνία κλήσης:', dIn(), [
  { t:'Δεν απάντησε', c:'bad', v:dv, f:() => recCall(c, dv(), 'noanswer') },
  { t:'Έκλεισε ραντεβού', c:'ok', v:dv, f:() => { const d = dv(); dateWiz('Ημερομηνία ραντεβού', 'Επιλέξτε ημερομηνία:', v => recCall(c, d, 'booked', v)); } },
  { t:'Δεν έκλεισε ραντεβού', v:dv, f:() => recCall(c, dv(), 'informed') }
]);
const markNoShow = c => act(c, 'Δεν προσήλθε', () => {
  c.appts = c.appts || [];
  if (!c.appts.length && c.dates.appt) c.appts.push({ b:'', d:c.dates.appt, s:'call', res:'' });
  const L = c.appts[c.appts.length - 1]; if (L) L.res = 'missed';
});
const actAppt = c => dateWiz('Ραντεβού', 'Ημερομηνία ραντεβού:', v => act(c, 'Ραντεβού', () => addAppt(c, v, todayStr())));
const remOpts = cur => Object.entries(REMS).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(cap1(v))}</option>`).join('');
const actRemoval = c => wiz('Έγινε αφαίρεση',
  c.removalDays ? 'Ημερομηνία αφαίρεσης (' + c.removalDays + ' ημέρες):' : 'Ημερομηνία αφαίρεσης και ημέρες:',
  dIn() + (c.removalDays ? '' : '<input type="number" id="wN" min="1" placeholder="Ημέρες αφαίρεσης">') + `<select id="wW">${remOpts(c.removalWhat || 'license')}</select>`,
  [{ t:'Αποθήκευση', c:'pri', v:() => dv() && (c.removalDays || Number(($('#wN') || {}).value) > 0), f:() => {
    const d = dv(), n = c.removalDays || Number($('#wN').value), w = $('#wW').value;
    act(c, 'Αφαίρεση', () => { c.removalDays = n; c.requiresLicense = true; c.removalWhat = w; c.dates.susp = d; });
  } }]);
const actPolRem = c => dateWiz('POL αφαίρεσης', 'Ημερομηνία καταχώρησης στο POL:', v => act(c, 'POL αφαίρεσης', () => { c.dates.polRem = v; }));
const actPolRet = c => dateWiz('POL απόδοσης', 'Ημερομηνία καταχώρησης στο POL:', v => act(c, 'POL απόδοσης', () => { c.dates.polRet = v; }));
const actDeliver = c => dateWiz('Έγινε απόδοση', 'Ημερομηνία απόδοσης:', v => act(c, 'Απόδοση', () => { c.dates.returned = v; }));
const actReceived = c => dateWiz('Παρέλαβε το έγγραφο', 'Ημερομηνία παραλαβής:', v => act(c, 'Παραλαβή εγγράφου', () => { c.dates.docRecv = v; }));
const actApptOutcome = c => wiz('Εξέλιξη ραντεβού', 'Τι έγινε στο ραντεβού;', '', [
  { t:'Προσήλθε — έγινε αφαίρεση', c:'ok', f:() => actRemoval(c) },
  { t:'Προσήλθε — παρέλαβε το έγγραφο', f:() => actReceived(c) },
  { t:'Δεν προσήλθε', c:'bad', f:() => markNoShow(c) }
]);
const ORDW = ['', '1η', '2η', '3η'];
function makeInv(c, n) {
  const miss = FL.inviteMissing(c);
  const go = async when => {
    try { await window.TROXO_DOCX.send(c, n, when); toast('Πρόσκληση ' + n + 'ης δημιουργήθηκε', 'ok'); }
    catch (e) { console.error(e); alert('Σφάλμα δημιουργίας πρόσκλησης: ' + e.message); }
  };
  const create = () => dateWiz(`Δημιουργία ${n}ης πρόσκλησης`, 'Ημερομηνία δημιουργίας:', v => {
    act(c, `Δημιουργία ${n}ης πρόσκλησης`, () => { c.dates['inv' + n + 'Create'] = v; });
    go(v);
  });
  if (miss.length) {
    wiz('Ελλιπής πρόσκληση — εκδίδεται κανονικά',
      'Λείπουν στοιχεία. Το έγγραφο θα δημιουργηθεί με παύλες στα κενά:',
      '<ul class="misslist">' + miss.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>',
      [{ t:'Δημιουργία τώρα', c:'pri', f:create },
       { t:'Συμπλήρωση πρώτα', f:() => { if (c.id && get(c.id)) A.openForm(c.id, true); } }]);
    return;
  }
  dateWiz(`Δημιουργία ${n}ης πρόσκλησης`, 'Θα δημιουργηθεί αρχείο Word. Ημερομηνία δημιουργίας:', v => {
    act(c, `Δημιουργία ${n}ης πρόσκλησης`, () => { c.dates['inv' + n + 'Create'] = v; });
    go(v);
  });
}
const invite = (c, n) => dateWiz(`Στάλθηκε η ${ORDW[n]} πρόσκληση`, 'Ημερομηνία αποστολής:', v => act(c, `Αποστολή ${n}ης πρόσκλησης`, () => { c.dates['inv' + n + 'Send'] = v; }));
const proof = (c, n) => wiz(`Επέστρεψε το ${n}ο αποδεικτικό`, 'Ημερομηνία που αναγράφεται στο αποδεικτικό:', dIn(), [
  { t:'Βρέθηκε ή μένει εκεί', c:'ok', v:dv, f:() => { const d = dv(); act(c, `Αποδεικτικό ${n}ης`, () => { c.dates['inv' + n + 'Proof'] = d; c.dates['inv' + n + 'Res'] = 'ok'; }); } },
  { t:'Λάθος διεύθυνση / δεν μένει εκεί', c:'bad', v:dv, f:() => { const d = dv(); act(c, `Αποδεικτικό ${n}ης`, () => { c.dates['inv' + n + 'Proof'] = d; c.dates['inv' + n + 'Res'] = 'bad'; }); } }
]);
const actTransmit = c => dateWiz('Δημιουργία διαβιβαστικού', 'Ημερομηνία διαβιβαστικού:', v => act(c, 'Διαβιβαστικό', () => { c.dates.closed = v; c.dates.closedKind = c.dates.complaint ? 'complaint' : 'transmittal'; }));
const actComplaint = c => dateWiz('Υποβλήθηκε η μήνυση', 'Ημερομηνία υποβολής:', v => act(c, 'Μήνυση', () => { c.dates.complaint = v; }));
const actOOS = c => wiz('Εκτός αρμοδιότητας', 'Διαβίβαση σε άλλη υπηρεσία:',
  dIn() + '<input type="text" id="wDest" placeholder="Υπηρεσία προορισμού" autocomplete="off"><input type="text" id="wRsn" placeholder="Αιτιολογία" autocomplete="off">',
  [{ t:'Αποθήκευση', c:'pri', v:() => dv() && $('#wDest').value.trim(), f:() => {
    const d = dv(), dest = normText($('#wDest').value), r = $('#wRsn').value.trim().toUpperCase();
    act(c, 'Εκτός αρμοδιότητας', () => { c.dates.oos = d; c.dates.oosDest = dest; c.dates.oosReason = r; });
  } }]);
const ACT = {
  search:['Αποτέλεσμα αναζήτησης', actSearch], to_call:['Έγινε κλήση', actCall], informed:['Έκλεισε ραντεβού', actAppt],
  appointment:['Εξέλιξη ραντεβού', actApptOutcome], pol_rem:['Καταχωρήθηκε στο POL', actPolRem], pol_ret:['Καταχωρήθηκε στο POL', actPolRet],
  to_return:['Έγινε απόδοση', actDeliver],
  inv1_create:['Δημιουργία 1ης πρόσκλησης', c => makeInv(c, 1)], inv1_next:['Στάλθηκε η 1η πρόσκληση', c => invite(c, 1)], inv1_sent:['Επέστρεψε το 1ο αποδεικτικό', c => proof(c, 1)],
  inv2_create:['Δημιουργία 2ης πρόσκλησης', c => makeInv(c, 2)], inv2_next:['Στάλθηκε η 2η πρόσκληση', c => invite(c, 2)], inv2_sent:['Επέστρεψε το 2ο αποδεικτικό', c => proof(c, 2)],
  inv3_create:['Δημιουργία 3ης πρόσκλησης', c => makeInv(c, 3)], inv3_next:['Στάλθηκε η 3η πρόσκληση', c => invite(c, 3)], inv3_sent:['Επέστρεψε το 3ο αποδεικτικό', c => proof(c, 3)],
  transmittal:['Δημιουργία διαβιβαστικού', actTransmit], complaint:['Υποβλήθηκε η μήνυση', actComplaint]
};
const actFor = c => (c.state === 'transmittal' && c.dates.complaint) ? ['Δημιουργία διαβιβαστικού ενημέρωσης', actTransmit] : ACT[c.state];
function secondary(c) {
  const s = c.state, out = [];
  if (s === 'closed') return [['Άνοιγμα υπόθεσης', x => {
    if (confirm('Να ανοίξει ξανά η υπόθεση;')) act(x, 'Άνοιγμα υπόθεσης', () => { x.dates.closed = ''; x.dates.closedKind = ''; x.statePin = null; });
  }]];
  const li = [3, 2, 1].find(k => c.dates['inv' + k + 'Create']);
  if (li) out.push(['Λήψη ' + li + 'ης πρόσκλησης (Word)', x => {
    window.TROXO_DOCX.send(x, li, x.dates['inv' + li + 'Create'])
      .then(() => toast('Το αρχείο δημιουργήθηκε', 'ok'))
      .catch(e => alert('Σφάλμα: ' + e.message));
  }]);
  if (c.removalDays > 0 && !c.dates.susp) out.push(['Έγινε αφαίρεση', actRemoval]);
  if (!(c.removalDays > 0) && !c.dates.docRecv && !c.dates.susp) out.push(['Παρέλαβε το έγγραφο', actReceived]);
  if (c.dates.susp && !c.dates.returned) out.push(['Έγινε απόδοση', actDeliver]);
  if (!c.dates.oos) out.push(['Εκτός αρμοδιότητας', actOOS]);
  return out;
}
Object.assign(A, { addAppt, actFor, secondary, makeInv, ACT, ORDW, syncCall, syncAppt });
return A;
})();
