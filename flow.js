/* Φάσεις, ιεραρχία «Σήμερα», έλεγχοι πληρότητας. Καμία εξάρτηση από το DOM. */
window.TROXO_FLOW = (() => {
'use strict';
const D = window.TROXO_DATES;
const { addDays, isDue, todayStr, ageOf } = D;
const upPlain = s => String(s ?? '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const hasPatronymic = n => /(?:^|\s)(ΤΟΥ|ΤΗΣ)\s+\S/.test(upPlain(n));
const ST = {
 search:{l:'Προς Αναζήτηση',t:'info',a:'Εκκρεμεί αναζήτηση τηλεφώνου'},
 to_call:{l:'Προς Κλήση',t:'info',a:''},
 informed:{l:'Ενημερώθηκε',t:'warn',a:'Αναμονή 5 ημερών'},
 appointment:{l:'Κλεισμένο Ραντεβού',t:'info',a:''},
 no_show:{l:'Μη Προσέλευση',t:'bad',a:'Δεν προσήλθε'},
 suspended:{l:'Σε Αφαίρεση',t:'info',a:''},
 to_return:{l:'Προς Απόδοση',t:'bad',a:'Έληξε η αφαίρεση'},
 inv1_create:{l:'1η Πρόσκληση — δημιουργία',t:'warn',a:'Δημιουργία 1ης'},
 inv1_next:{l:'1η Πρόσκληση — αποστολή',t:'warn',a:'Αποστολή 1ης'},
 inv1_sent:{l:'Αναμονή 1ου Αποδεικτικού',t:'warn',a:'Καταχώρηση αποδεικτικού'},
 inv1_wait:{l:'Αναμονή 10ημ. (1ο Αποδ.)',t:'warn',a:''},
 inv2_create:{l:'2η Πρόσκληση — δημιουργία',t:'warn',a:'Δημιουργία 2ης'},
 inv2_next:{l:'2η Πρόσκληση — αποστολή',t:'warn',a:'Αποστολή 2ης'},
 inv2_sent:{l:'Αναμονή 2ου Αποδεικτικού',t:'warn',a:'Καταχώρηση αποδεικτικού'},
 inv2_wait:{l:'Αναμονή 10ημ. (2ο Αποδ.)',t:'warn',a:''},
 inv3_create:{l:'3η Πρόσκληση — δημιουργία',t:'warn',a:'Δημιουργία 3ης'},
 inv3_next:{l:'3η Πρόσκληση — αποστολή',t:'warn',a:'Αποστολή 3ης'},
 inv3_sent:{l:'Αναμονή 3ου Αποδεικτικού',t:'warn',a:'Καταχώρηση αποδεικτικού'},
 inv3_wait:{l:'Αναμονή 10ημ. (3ο Αποδ.)',t:'warn',a:''},
 transmittal:{l:'Προς διαβίβαση',t:'bad',a:'Δημιουργία διαβιβαστικού'},
 pol_rem:{l:'Αφαίρεση — εκκρεμεί POL',t:'bad',a:''},
 pol_ret:{l:'Απόδοση — εκκρεμεί POL',t:'bad',a:''},
 complaint:{l:'Προς Μήνυση',t:'bad',a:'Υποβολή μήνυσης'},
 closed:{l:'Ολοκληρωμένη',t:'ok',a:''}
};
const FOLDERS = { 'Τηλέφωνα':['Με ραντεβού','Χωρίς ραντεβού'], 'Προσκλήσεις':['1η πρόσκληση','2η πρόσκληση','3η πρόσκληση'], 'Αναμονή αποδεικτικού':['Αναμονή αποδεικτικού'], 'Εκκρεμότητες':['Αναζήτηση τηλεφώνου','Αποστολή πρόσκλησης','Διαβίβαση σε Υπηρεσία','Καταχώρηση POL'] };
const REMS = { license:'δίπλωμα', plates:'άδεια κυκλοφορίας και πινακίδες', both:'δίπλωμα, άδεια κυκλοφορίας και πινακίδες', foreign:'δίπλωμα εξωτερικού (χωρίς POL)' };
const BLANK_DATES = { phone:'',appt:'',susp:'',return:'',inv1Send:'',inv1Proof:'',inv2Send:'',inv2Proof:'',inv3Send:'',inv3Proof:'',inv1Create:'',inv2Create:'',inv3Create:'',inv1Res:'',inv2Res:'',inv3Res:'',returned:'',closed:'',closedKind:'',callRes:'',searchNone:'',searchFound:'',docRecv:'',complaint:'',polRem:'',polRet:'',oos:'',oosDest:'',oosReason:'' };
const FINAL = ['transmittal','complaint','closed'];
const phoneList = p => String(p || '').split(/[\/,;\n]+/).map(x => x.trim()).filter(x => x.replace(/\D/g, '').length >= 7);
const invDates = d => [1,2,3].flatMap(n => [d['inv'+n+'Create'], d['inv'+n+'Send'], d['inv'+n+'Proof']]).filter(Boolean);
const polNeeded = c => c.removalWhat !== 'foreign';
const badProof = d => [1,2,3].some(n => d['inv'+n+'Res'] === 'bad');
const lastAppt = c => { const a = c.appts || []; return a.length ? a[a.length-1] : null; };
const apptMissed = c => { const L = lastAppt(c); if (L) return L.res === 'missed' || (!!L.d && todayStr() > L.d); return !!c.dates.appt && todayStr() > c.dates.appt; };
const missedDate = c => { const L = lastAppt(c); return (L && (L.res === 'missed' || (!!L.d && todayStr() > L.d))) ? L.d : c.dates.appt; };
const liveAppt = c => { const L = lastAppt(c); return !!(L && L.d && L.res !== 'missed' && L.d >= todayStr()); };
const endState = c => c.endRoute === 'complaint' ? 'complaint' : c.endRoute === 'transmittal' ? 'transmittal' : (c.docType === 'Απόφαση' ? 'complaint' : 'transmittal');
const lastProof = c => [3,2,1].map(n => c.dates['inv'+n+'Proof']).filter(Boolean).sort().pop() || '';
const proofNo = c => [3,2,1].find(n => c.dates['inv'+n+'Proof']) || 0;
function naturalState(c) {
  const d = c.dates, pol = polNeeded(c);
  if (d.susp && !d.polRem && pol) return 'pol_rem';
  if (d.returned && !d.polRet && pol) return 'pol_ret';
  if (d.closed) return 'closed';
  if (d.returned || d.docRecv || d.oos || d.complaint || badProof(d)) return 'transmittal';
  if (d.susp) return d.return && isDue(d.return) ? 'to_return' : 'suspended';
  if (liveAppt(c)) return 'appointment';
  if (d.appt && !invDates(d).length && apptMissed(c)) return 'inv1_create';
  for (let n = 3; n >= 1; n--) {
    const cr = d['inv'+n+'Create'], se = d['inv'+n+'Send'], pr = d['inv'+n+'Proof'];
    if (!cr && !se && !pr) continue;
    if (pr) return !isDue(addDays(pr, 10)) ? `inv${n}_wait` : (n === 3 ? endState(c) : `inv${n+1}_create`);
    return se ? `inv${n}_sent` : `inv${n}_next`;
  }
  const r = d.callRes;
  if (r === 'noanswer' || r === 'refused') return 'inv1_create';
  if (r === 'informed') return d.phone && !isDue(addDays(d.phone, 5)) ? 'informed' : 'inv1_create';
  if (!phoneList(c.phone).length) return d.searchNone ? 'inv1_create' : 'search';
  return 'to_call';
}
function derive(c) { const nat = naturalState(c), p = c.statePin; if (p && ST[p.s]) { if (nat === p.base) { c.statePin = null; return nat; } return p.s; } return nat; }
const TR = {
 expired:{l:'Έληξε η προθεσμία του 3ου αποδεικτικού',a:'Άμεση επιστροφή στην υπηρεσία ανάθεσης'},
 badproof:{l:'Αρνητικό αποδεικτικό',a:'Επιστροφή στην υπηρεσία ανάθεσης'},
 oos:{l:'Εκτός αρμοδιότητας',a:'Διαβίβαση στην αρμόδια υπηρεσία'},
 received:{l:'Παρέλαβε το έγγραφο',a:'Διαβίβαση στην υπηρεσία ανάθεσης'},
 returned:{l:'Ολοκληρώθηκε η αφαίρεση και η απόδοση',a:'Διαβίβαση στην υπηρεσία ανάθεσης'},
 complaint:{l:'Η μήνυση υποβλήθηκε',a:'Διαβιβαστικό ενημέρωσης'}
};
const transReason = c => { const d = c.dates; return d.complaint ? 'complaint' : d.oos ? 'oos' : badProof(d) ? 'badproof' : d.returned ? 'returned' : d.docRecv ? 'received' : 'expired'; };
function stOf(c) {
  const b = ST[c.state] || { l:'Άγνωστη', t:'bad', a:'' };
  if (c.state === 'transmittal') { const r = TR[transReason(c)]; return { ...b, l:r.l, a:r.a }; }
  if (c.state === 'complaint') return { ...b, l:'Έληξε η προθεσμία του 3ου αποδεικτικού', a:'Υποβολή μήνυσης' };
  return b;
}
function suggestFolder(c) {
  const s = c.state;
  if (s === 'closed') return '';
  if (s === 'pol_rem' || s === 'pol_ret') return 'Εκκρεμότητες - Καταχώρηση POL';
  if (s === 'search') return 'Εκκρεμότητες - Αναζήτηση τηλεφώνου';
  if (['to_call','informed'].includes(s)) return 'Τηλέφωνα - Χωρίς ραντεβού';
  if (s === 'appointment') return 'Τηλέφωνα - Με ραντεβού';
  if (/^inv\d_(create|next)$/.test(s)) return 'Εκκρεμότητες - Αποστολή πρόσκλησης';
  if (/^inv\d_sent$/.test(s)) return 'Αναμονή αποδεικτικού';
  const m = /^inv(\d)_wait$/.exec(s); if (m) return 'Προσκλήσεις - ' + m[1] + 'η πρόσκληση';
  if (s === 'transmittal') return 'Εκκρεμότητες - Διαβίβαση σε Υπηρεσία';
  return '';
}
function reconcile(c) {
  const d = c.dates; let ch = false;
  if (d.susp && c.removalDays) { const r = addDays(d.susp, c.removalDays); if (r !== d.return) { d.return = r; ch = true; } }
  const st = derive(c); if (c.state !== st) { c.state = st; ch = true; }
  const mv = suggestFolder(c), nm = (mv && mv !== c.folder) ? mv : '';
  if (c.moveTo !== nm) { c.moveTo = nm; ch = true; }
  return ch;
}
function groupOf(c) {
  const s = c.state; if (s === 'closed') return null;
  if (s === 'appointment' && c.dates.appt === todayStr()) return 'appt';
  if (s === 'search' || s === 'to_call') return 'start';
  if (s === 'transmittal' || s === 'complaint') return 'close';
  if (s === 'to_return') return 'ret';
  if (s === 'pol_rem' || s === 'pol_ret') return 'pol';
  if (/^inv\d_(wait|create)$/.test(s) && lastProof(c)) return 'proof';
  if (/^inv\d_(create|next)$/.test(s)) return 'send';
  if (s === 'suspended') return 'susp';
  return 'wait';
}
const GRP = [
 ['appt','Ραντεβού σήμερα','info','δεσμευμένη ώρα'],
 ['start','Έναρξη υπόθεσης','go','ξεκινά τη ροή — παλαιότερα πρώτα'],
 ['close','Διαβιβαστικά / Μήνυση','bad','1 βήμα ως κλείσιμο'],
 ['ret','Προς απόδοση','bad','έληξε η αφαίρεση'],
 ['pol','POL σε εκκρεμότητα','bad','μπλοκάρουν τη ροή'],
 ['proof','Προσκλήσεις · αποδεικτικό','warn','ημέρες από παραλαβή, φθίνουσα'],
 ['send','Δημιουργία / αποστολή πρόσκλησης','warn','κατά παλαιότητα'],
 ['susp','Σε αφαίρεση','','λήξη πλησιάζει'],
 ['wait','Σε αναμονή','','10ήμερα που τρέχουν']];
const ACTIONABLE = ['appt','start','close','ret','pol','proof','send'];
function groupSort(k) {
  if (k === 'start') return (a, b) => ageOf(b.receivedDate) - ageOf(a.receivedDate);
  if (k === 'proof') return (a, b) => ageOf(lastProof(b)) - ageOf(lastProof(a)) || proofNo(b) - proofNo(a);
  if (k === 'send') return (a, b) => ageOf(b.receivedDate) - ageOf(a.receivedDate);
  if (k === 'susp') return (a, b) => (a.dates.return || '9999').localeCompare(b.dates.return || '9999');
  if (k === 'appt') return (a, b) => (a.dates.appt || '').localeCompare(b.dates.appt || '');
  return (a, b) => ageOf(b.receivedDate) - ageOf(a.receivedDate);
}
function toneOf(c, k) {
  if (k === 'close' || k === 'ret' || k === 'pol') return 'o';
  if (k === 'start') return ageOf(c.receivedDate) > 7 ? 'u' : 'g';
  if (k === 'proof' || k === 'send') return 'u';
  return '';
}
const invDone = c => {
  const m = /^inv(\d)_(create|next|sent|wait)$/.exec(c.state);
  const fs = m ? (m[2] === 'sent' || m[2] === 'wait' ? Number(m[1]) : Number(m[1]) - 1) : 0;
  const fd = [1,2,3].filter(n => c.dates['inv'+n+'Send']).length;
  return Math.min(3, Math.max(fs, fd));
};
function dueOf(c) {
  const d = c.dates, s = c.state, m = /^inv(\d)_/.exec(s), n = m ? Number(m[1]) : 0;
  if (s === 'informed') return addDays(d.phone, 5);
  if (s === 'search' || s === 'to_call') return c.receivedDate;
  if (s === 'appointment') return d.appt;
  if (s === 'pol_rem') return d.susp;
  if (s === 'pol_ret') return d.returned;
  if (s === 'suspended' || s === 'to_return') return d.return;
  if (/_wait$/.test(s)) return addDays(d['inv'+n+'Proof'], 10);
  if (/_create$/.test(s)) return n > 1 ? addDays(d['inv'+(n-1)+'Proof'], 10) : (apptMissed(c) && d.appt ? missedDate(c) : (d.callRes === 'informed' ? addDays(d.phone, 5) : (d.phone || d.searchNone || '')));
  if (/_next$/.test(s)) return d['inv'+n+'Create'];
  if (/_sent$/.test(s)) return d['inv'+n+'Send'];
  if (s === 'transmittal') { const bp = [1,2,3].map(k => d['inv'+k+'Res'] === 'bad' && d['inv'+k+'Proof']).find(Boolean); return d.oos || d.complaint || bp || d.returned || d.docRecv || addDays(d.inv3Proof, 10); }
  if (s === 'complaint') return addDays(d.inv3Proof, 10);
  return '';
}
function pendingLabel(c) {
  const s = c.state, m = /^inv(\d)_(create|next|sent|wait)$/.exec(s);
  if (m) return { create:'Εκκρεμεί δημιουργία '+m[1]+'ης πρόσκλησης', next:'Εκκρεμεί αποστολή '+m[1]+'ης πρόσκλησης', sent:'Αναμονή '+m[1]+'ου αποδεικτικού', wait:'Αναμονή 10 ημερών από το '+m[1]+'ο αποδεικτικό' }[m[2]];
  if (s === 'appointment') return c.removalDays > 0 ? 'Εκκρεμεί αφαίρεση' : 'Εκκρεμεί παραλαβή εγγράφου';
  if (s === 'transmittal') { const r = TR[transReason(c)]; return r.l + ' · ' + r.a; }
  return { search:'Εκκρεμεί αναζήτηση τηλεφώνου', to_call:'Εκκρεμεί κλήση', informed:'Αναμονή κλήσης από τον πολίτη', pol_rem:'Εκκρεμεί POL αφαίρεσης', pol_ret:'Εκκρεμεί POL απόδοσης', suspended:'Αναμονή λήξης αφαίρεσης', to_return:'Εκκρεμεί απόδοση', complaint:'Υποβολή μήνυσης', closed:'' }[s] || '';
}
function whenText(c) {
  const due = dueOf(c); if (!due) return '';
  const k = ageOf(due), s = c.state, sd = D.sd;
  if (/_sent$/.test(s)) return 'στάλθηκε ' + sd(due) + (k > 0 ? ' · πριν ' + k + ' ημ.' : '');
  if (/_next$/.test(s)) return 'δημιουργήθηκε ' + sd(due);
  if (s === 'appointment') return 'ραντεβού ' + sd(due) + (k === 0 ? ' · σήμερα' : k > 0 ? ' · πριν ' + k + ' ημ.' : ' · σε ' + (-k) + ' ημ.');
  if (s === 'suspended') return 'απόδοση ' + sd(due) + ' · σε ' + (-k) + ' ημ.';
  if (s === 'to_return') return 'έληξε ' + sd(due) + (k > 0 ? ' · πριν ' + k + ' ημ.' : '');
  if (/_wait$/.test(s)) return 'έως ' + sd(due) + (k < 0 ? ' · σε ' + (-k) + ' ημ.' : ' · σήμερα');
  return k > 0 ? 'από ' + sd(due) + ' (' + k + ' ημ.)' : 'από σήμερα';
}
function stepInfo(c) {
  const rem = c.removalDays > 0 || !!c.dates.susp;
  const S = rem ? ['Επικοινωνία','Πρόσκληση','Ραντεβού','Αφαίρεση','Απόδοση','Διαβίβαση'] : ['Επικοινωνία','Πρόσκληση','Ραντεβού','Διαβίβαση'];
  const M = { search:0,to_call:0,informed:0,pol_rem:3,pol_ret:4,appointment:2,suspended:3,to_return:4,transmittal:5,complaint:5 };
  let i = /^inv/.test(c.state) ? 1 : (M[c.state] === undefined ? 0 : M[c.state]);
  if (!rem && i > 3) i = 3;
  if (c.state === 'closed') i = S.length;
  return { S, i };
}
function inviteMissing(c) {
  const m = [];
  if (!String(c.protocol || '').trim()) m.push('Αριθμός πρωτοκόλλου');
  if (!String(c.name || '').trim()) m.push('Ονοματεπώνυμο');
  else if (!hasPatronymic(c.name)) m.push('Πατρώνυμο (… ΤΟΥ …)');
  if (!String(c.address || '').trim()) m.push('Διεύθυνση κατοικίας');
  if (!String(c.vArticle || '').trim()) m.push('Άρθρο παράβασης');
  if (!c.vDate) m.push('Ημερομηνία παράβασης');
  if (!String(c.vPlace || '').trim()) m.push('Τόπος παράβασης');
  if (!String(c.service || '').trim()) m.push('Υπηρεσία ανάθεσης');
  if (!String(c.plate || '').trim()) m.push('Πινακίδα οχήματος');
  return m;
}
function timeline(c) {
  const d = c.dates, rows = [], add = (dt, k, t, res, note) => { if (dt) rows.push({ d:dt, k, t, res, note }); };
  const rem = REMS[c.removalWhat] || REMS.license, sd = D.sd;
  add(c.receivedDate, 0, 'Παραλαβή εγγράφου');
  add(d.searchFound, 4, 'Αναζήτηση τηλεφώνου', 'βρέθηκε');
  add(d.searchNone, 4, 'Αναζήτηση τηλεφώνου', 'δεν βρέθηκε');
  const CR = { noanswer:'δεν απάντησε', informed:'απάντησε, δεν έκλεισε ραντεβού', booked:'έκλεισε ραντεβού', refused:'δεν απάντησε' };
  (c.calls || []).forEach((k, i, arr) => {
    const ap = (c.appts || []).find(x => x.s === 'call' && x.b === k.d);
    add(k.d || c.receivedDate, 5, arr.length > 1 ? (i+1)+'η κλήση' : 'Κλήση', CR[k.r] || '', [k.r === 'booked' && ap ? 'ραντεβού ' + sd(ap.d) : '', k.d ? '' : 'άγνωστη ημερομηνία'].filter(Boolean).join(', '));
  });
  (c.appts || []).forEach((a, i, arr) => {
    if (a.s === 'citizen') add(a.b, 6, 'Επικοινώνησε ο πολίτης', 'ραντεβού ' + sd(a.d));
    else if (a.s === 'change') add(a.b, 6, 'Αλλαγή ραντεβού', 'νέο ραντεβού ' + sd(a.d));
    const missed = a.res === 'missed' || (i === arr.length - 1 && todayStr() > a.d && !d.susp && !d.docRecv);
    add(a.d, 7, 'Ραντεβού', missed ? 'δεν προσήλθε' : '');
  });
  [1,2,3].forEach(n => {
    add(d['inv'+n+'Create'], 10, `Δημιουργία ${n}ης πρόσκλησης`);
    add(d['inv'+n+'Send'], 11, `Αποστολή ${n}ης πρόσκλησης`);
    add(d['inv'+n+'Proof'], 12, `Αποδεικτικό ${n}ης πρόσκλησης`, d['inv'+n+'Res'] === 'bad' ? 'δεν βρέθηκε' : d['inv'+n+'Res'] === 'ok' ? 'βρέθηκε' : '');
  });
  add(d.docRecv, 15, 'Παραλαβή εγγράφου από τον πολίτη');
  add(d.susp, 20, 'Αφαίρεση: ' + rem, '', c.removalDays ? c.removalDays + ' ημέρες, απόδοση ' + sd(d.return) : '');
  add(d.polRem, 21, 'Καταχώρηση POL (αφαίρεση)');
  add(d.returned, 22, 'Απόδοση: ' + rem);
  add(d.polRet, 23, 'Καταχώρηση POL (απόδοση)');
  add(d.oos, 14, 'Εκτός αρμοδιότητας', '', [d.oosDest, d.oosReason].filter(Boolean).join(' · '));
  add(d.complaint, 25, 'Υποβολή μήνυσης');
  add(d.closed, 30, d.closedKind === 'complaint' ? 'Διαβιβαστικό ενημέρωσης για τη μήνυση' : 'Διαβιβαστικό προς την Υπηρεσία');
  return rows.sort((a, b) => a.d.localeCompare(b.d) || a.k - b.k);
}
return { ST, FOLDERS, REMS, BLANK_DATES, FINAL, phoneList, lastAppt, apptMissed, missedDate, liveAppt, lastProof, proofNo,
  naturalState, derive, stOf, suggestFolder, reconcile, groupOf, GRP, ACTIONABLE, groupSort, toneOf,
  invDone, dueOf, pendingLabel, whenText, stepInfo, inviteMissing, hasPatronymic, timeline, transReason };
})();