/* Parser εγγράφων (MakeACopy). Ψηφοφορία πολλαπλών περασμάτων, διορθώσεις OCR,
   ολόκληρη οδός στον τόπο, αποστολέας πάνω από το «ΠΡΟΣ». Δεν αγγίζει το πρωτόκολλό μας. */
window.OcrParser = (() => {
'use strict';
const T = window.TROXO, D = window.TROXO_DATES;
const CITY_TITLE = (T && T.cityTitle) || {};
const SERVICES = (T && T.services) || [];
const fold = s => String(s ?? '').toUpperCase()
  .replace(/[A-Z]/g, c => ({A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ'}[c] || c))
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* --- OCR: μόνο φωνήεντα/σύμβολα που ΔΕΝ αλλάζουν ελληνικά σύμφωνα --- */
function ocrFix(s) {
  return String(s || '')
    .replace(/×\s*\/\s*θ/gi, 'χ/θ')
    .replace(/χ\s*\/\s*[θ0Θ]/g, 'χ/θ')
    .replace(/Π\s*\.\s*Ε\s*\.\s*0/g, 'Π.Ε.0')
    .replace(/([ΠΝΕΑΘΜ])\s*\.\s*([ΕΑΟ])\s*\.\s*0/g, '$1.$2.0')
    .replace(/\b0\b(?=\s*(?:χλμ|χ\/θ))/g, 'ο')
    .replace(/(\d{1,2}):[ΑA](\d)/g, '$1:4$2')
    .replace(/(\d{1,2})[.·](\d{2})\s*(?=\D|$)/g, (m, a, b) => (+a <= 23 && +b <= 59) ? a + ':' + b : m)
    .replace(/\bσυς\b/gi, 'στις')
    .replace(/\bτηv\b/gi, 'την');
}
function prepare(text) {
  const orig = ocrFix(String(text || '').replace(/\[[^\]]*\]/g, ' ')).replace(/\s+/g, ' ').trim();
  let flat = '';
  for (const ch of orig) { const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); flat += b.length === ch.length ? b : ch; }
  return { orig, flat: flat.length === orig.length ? flat : orig };
}
const isoP = (d, m, y) => { d = +d; m = +m; y = +y; return (m >= 1 && m <= 12 && d >= 1 && d <= 31) ? y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0') : null; };
const MON = { ιανουαριου:1,φεβρουαριου:2,μαρτιου:3,απριλιου:4,μαιου:5,ιουνιου:6,ιουλιου:7,αυγουστου:8,σεπτεμβριου:9,οκτωβριου:10,νοεμβριου:11,δεκεμβριου:12 };

/* --- Πινακίδα --- */
const PL = 'ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ';
const L2G = {A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ'};
const D2L = {'0':'Ο','1':'Ι','2':'Ζ','8':'Β'}, L2D = {'Ο':'0','O':'0','Ι':'1','I':'1','L':'1','|':'1','Ζ':'2','Z':'2','Β':'8','B':'8','S':'5'};
const fxL = c => { c = c.toUpperCase(); c = L2G[c] || D2L[c] || c; return PL.includes(c) ? c : null; };
const fxD = c => /\d/.test(c) ? c : (L2D[c.toUpperCase()] || null);
function fixPlate(a, b) { const L = [...a].map(fxL), N = [...b].map(fxD); return (L.includes(null) || N.includes(null)) ? null : L.join('') + '-' + N.join(''); }
function cand(raw) { const s = String(raw || '').toUpperCase().replace(/[‐‑‒–—−]/g,'-').replace(/\s+/g,''); const m = s.match(/([Α-ΩA-Z0-9]{3})-?([Α-ΩA-Z0-9]{4})/); return m ? fixPlate(m[1], m[2]) : null; }
function findPlate(f) {
  for (const re of [/υπ\s*['’΄`]?\s*αριθ\.?\s*/ig, /αριθ\.?\s*κυκλοφοριας\s*/ig, /οδηγος\s+του\s+υπ\.?\s*αριθ\.?\s*/ig]) {
    let a; while ((a = re.exec(f))) {
      const tail = f.slice(a.index + a[0].length, a.index + a[0].length + 40);
      const m = tail.match(/^\s*([Α-ΩA-Z0-9]{3})\s*[-‐‑‒–—]?\s*([Α-ΩA-Z0-9]{4})(?![0-9Α-ΩA-Z])/i);
      if (m) { const p = cand(m[1] + '-' + m[2]); if (p) return p; }
    }
  }
  let m; const d = /(?<![A-Za-zΑ-Ωα-ω0-9])([Α-ΩA-Z]{3})\s*[-‐‑‒–—]\s*([0-9]{4})(?![0-9])/g;
  while ((m = d.exec(f))) { const p = cand(m[1] + '-' + m[2]); if (p) return p; }
  const p2 = /(?<![A-Za-zΑ-Ωα-ω0-9])([Α-ΩA-Z]{3})\s?([0-9]{4})(?![A-Za-zΑ-Ωα-ω0-9])/g;
  while ((m = p2.exec(f))) { const p = cand(m[1] + '-' + m[2]); if (p) return p; }
  return null;
}
/* --- Ημέρες --- */
const DW = { μια:1,δυο:2,τρεις:3,τρια:3,τεσσερις:4,τεσσερα:4,πεντε:5,εξι:6,επτα:7,εφτα:7,οκτω:8,οχτω:8,εννια:9,εννεα:9,δεκα:10,δεκαπεντε:15,δεκαεξι:16,δεκαεπτα:17,δεκαοκτω:18,δεκαεννια:19,εικοσι:20,τριαντα:30,σαραντα:40,πενηντα:50,εξηντα:60,εβδομηκοντα:70,εβδομηκοσι:70,ογδοντα:80,ογδοηκοσι:80,ενενηντα:90,εκατο:100,εκατον:100 };
const DR = Object.keys(DW).sort((a,b) => b.length - a.length).join('|'), GAP = '[\\s,;:.()]*';
function findDays(f, warn) {
  let m = f.match(new RegExp('(' + DR + ')' + GAP + '(?:\\([^)]{0,8}\\))?' + GAP + 'ημερ', 'i'));
  if (m) {
    const d = DW[m[1].toLowerCase()] || null, par = f.slice(m.index).match(/\((\d{1,3})\)/);
    if (d && par && +par[1] !== d) warn.push('Ημέρες: ολογράφως ' + d + ', παρένθεση ' + par[1] + '. Κρατήθηκαν ' + d + ' — επιβεβαίωσε.');
    return d;
  }
  m = f.match(/(\d{1,3})\s*(?:\)|\.)?\s*ημερ/i);
  if (m) { warn.push('Ημέρες: βρέθηκε μόνο αριθμητικά (' + m[1] + '). Επιβεβαίωσε από το έγγραφο.'); return +m[1]; }
  warn.push('Ημέρες αφαίρεσης: δεν βρέθηκαν.'); return null;
}
/* --- Τόπος: ολόκληρη η φράση μετά τη χιλιομετρική θέση, με τόνους --- */
const ABBR = [
  [/Π\s*\.\s*Ε\s*\.\s*Ο\s*\.?/g, 'Π.Ε.Ο.'],
  [/Ν\s*\.\s*Ε\s*\.\s*Ο\s*\.\s*Α\s*\.\s*Κ\s*\.?/g, 'Ν.Ε.Ο.Α.Κ.'],
  [/Ν\s*\.\s*Ε\s*\.\s*Ο\s*\.?/g, 'Ν.Ε.Ο.'],
  [/Π\s*\.\s*Α\s*\.\s*Θ\s*\.\s*Ε\s*\.?/g, 'Π.Α.Θ.Ε.'],
  [/(?<![Α-Ω])Ε\s*\.\s*Ο\s*\.?(?![Α-Ω])/g, 'Ε.Ο.'],
  [/(?<![Α-Ω])Α\s*\.\s*Μ\s*\.?(?![Α-Ω])/g, 'Α.Μ.'],
  [/(?<![Α-Ω])Θ\s*\.\s*Α\s*\.?(?![Α-Ω])/g, 'Θ.Α.']
];
const STOP = /\s*(?:,|;|\sκαι\s+ωρα|\sδιαπιστωθηκε|\sβεβαιωθηκε|\sκατα\s+παραβαση|\sπροβειτε|\sπαρακαλουμε|\sγια\s+χρονικο|\sκαθωτι|\sμε\s+στοιχεια|\sεντος|\sστο\s+σημειο|\sο\s+οδηγος|\sμε\s+ταχυτητα)/i;
function tidyRoad(s) {
  let out = String(s || '');
  ABBR.forEach(([re, rep]) => { out = out.replace(re, rep); });
  return out.replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
}
function findPlace(flat, orig, warn) {
  const plusM = flat.match(/(\d{1,3})\s*\+\s*(\d{1,3})/);
  const kmM = flat.match(/(\d{1,3})\s*(?:ο|η|°)?\s*χλμ/i);
  const anchor = plusM || kmM;
  if (anchor) {
    const after = anchor.index + anchor[0].length;
    const rawF = flat.slice(after, after + 240), rawO = orig.slice(after, after + 240);
    const st = STOP.exec(rawF);
    const len = (st && st.index > 0) ? st.index : rawF.length;
    let rf = rawF.slice(0, len), ro = rawO.slice(0, len);
    const lead = /^\s*(?:χ\s*[\/ήη|]?\s*θ|χλμ\.?|χ\/θ)\s*/i.exec(rf);
    if (lead) { rf = rf.slice(lead[0].length); ro = ro.slice(lead[0].length); }
    const lead2 = /^[\s.,]+/.exec(rf);
    if (lead2) { rf = rf.slice(lead2[0].length); ro = ro.slice(lead2[0].length); }
    rf = rf.trim(); ro = ro.trim();
    const km = plusM ? plusM[1] + '+' + plusM[2] + ' χ/θ' : kmM[1] + 'ο χλμ.';
    if (ro.length > 2) return km + ' ' + tidyRoad(ro);
    warn.push('Τόπος: βρέθηκε χιλιομετρική θέση χωρίς οδό — συμπλήρωσε.');
    return km;
  }
  const st = flat.match(/(?:στην|στη|επι\s+της|επι)\s+(?:οδ(?:ος|ου|ο)?|λεωφ(?:ορου|ορος)?)\s+([Α-Ωα-ωA-Za-z]{3,}(?:\s+[Α-Ωα-ωA-Za-z]{3,}){0,4}?)\s+(\d{1,3}[Α-Ωα-ω]?)(?![0-9])/i);
  if (st) {
    const p = flat.indexOf(st[1]);
    const street = p >= 0 ? orig.slice(p, p + st[1].length) : st[1];
    let out = street.trim() + ' ' + st[2];
    const tail = flat.slice(st.index + st[0].length, st.index + st[0].length + 40);
    const cm = tail.match(/[,\s]+([Α-Ωα-ω]{4,})/);
    if (cm) { const q = flat.indexOf(cm[1], st.index); out += ', ' + (q >= 0 ? orig.slice(q, q + cm[1].length) : cm[1]); }
    return out;
  }
  return null;
}
/* --- Άρθρο: μόνο βασικός αριθμός. ΟΧΙ αυθαίρετο 4ψήφιο fallback. --- */
function findArticle(f) {
  let m = f.match(/αρθρ(?:ου|ο|ων|ος)?\.?\s*(\d{1,3})(?![0-9])/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  m = f.match(/\bαρ\.\s*(\d{1,3})(?![0-9])/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  m = f.match(/(?<!\d)(\d{1,3})\s*[§ςσ]\s*\d/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  /* 24ς9αγ / 2489αγ: μόνο όταν ακολουθεί «του Κ.Ο.Κ.» ή «του Ν.» — όχι οπουδήποτε */
  m = f.match(/(?<!\d)(\d{2})[§ςσ5]?(\d{1,2})([α-ω]{1,3})(?![α-ω\d])\s*(?:του\s+)?(?:κ\.?\s*ο\.?\s*κ|ν\.?\s*\d{4})/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  return null;
}
/* --- Ημερομηνία: «βεβαιώθηκε την» υπερισχύει --- */
function findDate(f) {
  let m = f.match(/βεβαιωθ(?:ηκε|εισα|εν)\s*(?:την\s*)?(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/i);
  if (m) return { d: isoP(m[1], m[2], m[3]), guess: false };
  m = f.match(/στις\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/i);
  if (m) return { d: isoP(m[1], m[2], m[3]), guess: false };
  m = f.match(/την\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/i);
  if (m) return { d: isoP(m[1], m[2], m[3]), guess: false };
  m = f.match(new RegExp('(\\d{1,2})\\s+(' + Object.keys(MON).join('|') + ')\\s+(20\\d\\d)', 'i'));
  if (m) return { d: isoP(m[1], MON[m[2].toLowerCase()], m[3]), guess: false };
  m = f.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  return m ? { d: isoP(m[1], m[2], m[3]), guess: false } : null;
}
/* --- Υπηρεσία ανάθεσης: πάνω από το «ΠΡΟΣ». Μοναδική αντιστοίχιση στον κατάλογο. --- */
function normService(name) {
  const k = fold(name).replace(/[^Α-Ω0-9]/g, '');
  const hits = SERVICES.filter(s => fold(s.name).replace(/[^Α-Ω0-9]/g, '') === k);
  return hits.length === 1 ? hits[0].name : null;
}
function findService(flat, orig) {
  const pats = [
    { re:/ΥΠΟΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full:'Υποδιεύθυνση Τροχαίας' },
    { re:/ΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full:'Διεύθυνση Τροχαίας' },
    { re:/ΤΜΗΜΑ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full:'Τμήμα Τροχαίας' },
    { re:/Τ\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi, full:'Τμήμα Τροχαίας' },
    { re:/\bΤΤ\s+([Α-Ω]{3,})/gi, full:'Τμήμα Τροχαίας' },
    { re:/ΑΣΤΥΝΟΜΙΚΟ\s+ΤΜΗΜΑ\s+([Α-Ω]{3,})/gi, full:'Αστυνομικό Τμήμα' },
    { re:/Α\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi, full:'Αστυνομικό Τμήμα' },
    { re:/\bΑΤ\s+([Α-Ω]{3,})/gi, full:'Αστυνομικό Τμήμα' }
  ];
  const BAD = /^(ΚΑΛΑΜΑΡΙΑΣ|ΚΑΛΑΜΑΡΙΑ|ΑΜΕΣΑ|ΠΡΟΒΕΙΤΕ|ΣΤΗΝ|ΤΟΥ|ΤΗΣ|ΠΡΟΣ)$/;
  const prosIdx = flat.search(/\bΠΡΟΣ\b/);
  const found = [];
  for (const p of pats) {
    let m; while ((m = p.re.exec(flat))) {
      const c = m[1].toUpperCase();
      if (c.length < 3 || BAD.test(c) || !/[ΑΕΙΟΥΩ]/.test(c)) continue;
      const tail = CITY_TITLE[c] || (c.charAt(0) + c.slice(1).toLowerCase());
      const full = p.full + ' ' + tail;
      found.push({ full: normService(full) || full, before: prosIdx < 0 ? true : m.index < prosIdx, idx: m.index });
    }
  }
  if (!found.length) return null;
  const senders = found.filter(x => x.before);
  const pool = senders.length ? senders : found;
  pool.sort((a, b) => a.idx - b.idx);
  return pool[0].full;
}
/* --- Ονόματα / διεύθυνση --- */
const BLACKN = new Set(['ΙΔΙΟΚΤΗΤΗ','ΟΔΟΣ','ΟΔΟΥ','ΚΑΤΟΙΚΟΣ','ΚΑΤΟΙΚΙΑΣ','ΠΕΡΙΦΕΡΕΙΑ','ΔΙΚΑΙΟΔΟΣΙΑΣ','ΑΥΤΟΚΙΝΗΤΟΥ','ΙΧΕ','ΑΡΙΘ','ΠΡΑΞΗ','ΚΛΗΣΗ','ΟΔΗΓΟΣ','ΟΔΗΓΟΥ','ΔΗΛΩΣΗ','ΥΠΕΥΘΥΝΗ','ΠΡΟΣΚΛΗΣΗ','ΠΑΡΑΒΑΤΗ','ΠΑΡΑΒΑΤΗΣ','ΠΑΡΑΒΑΣΗΣ','ΠΑΡΑΒΑΣΗ','ΗΜΕΡΟΜΗΝΙΑ','ΤΑΧΥΤΗΤΑ','ΟΡΙΟΥ','ΤΜΗΜΑ','ΤΡΟΧΑΙΑΣ','ΑΣΤΥΝΟΜΙΚΟ','ΔΙΕΥΘΥΝΣΗ','ΑΡΧΗΓΕΙΟ','ΕΛΛΗΝΙΚΗ','ΔΗΜΟΚΡΑΤΙΑ','ΠΡΟΣ','ΘΕΜΑ','ΣΧΕΤ','ΑΝΤΙΤΥΠΑ','ΕΚΘΕΣΗ','ΑΦΑΙΡΕΣΗ','ΧΡΟΝΟ','ΔΙΑΣΤΗΜΑ','ΑΜΕΣΑ','ΠΡΟΒΕΙΤΕ','ΣΤΗΝ','ΣΤΟ','ΤΗΣ','ΤΟΥ','ΚΑΤΑ','ΑΠΟ']);
const nameOk = t => {
  const u = String(t).toUpperCase();
  if (u.length < 3 || u.length > 16 || !/^[Α-Ω]+$/.test(u) || BLACKN.has(u) || !/[ΑΕΙΟΥΩ]/.test(u)) return false;
  const L = [...u];
  return 1 - L.filter(c => /[ΑΕΙΟΥΩ]/.test(c)).length / L.length <= 0.85;
};
function findOwner(flat, orig) {
  const re = /(?:στοιχεια\s+)?[α-ω]{0,4}διοκ[α-ω]{0,12}/ig; let m;
  while ((m = re.exec(flat))) {
    const s = m.index + m[0].length, tail = flat.slice(s, s + 240), tailO = orig.slice(s, s + 240);
    const toks = tail.split(/[^Α-Ωα-ω]+/).filter(Boolean).map(x => x.toUpperCase());
    const parts = [];
    for (const t of toks) { if (/^(ΤΟΥ|ΤΗΣ)$/.test(t)) break; if (nameOk(t)) parts.push(t); else if (parts.length) break; }
    if (parts.length >= 2) {
      const up = tail.toUpperCase(), last = parts[Math.min(parts.length, 3) - 1], idx = up.indexOf(last);
      const rest = idx >= 0 ? up.slice(idx + last.length) : up, restO = idx >= 0 ? tailO.slice(idx + last.length) : tailO;
      const pat = rest.match(/(?:ΤΟΥ|ΤΗΣ)\s+([Α-Ω]{3,})/);
      let patron = null;
      if (pat) { const pi = rest.indexOf(pat[1]); patron = pi >= 0 ? restO.slice(pi, pi + pat[1].length) : pat[1]; }
      return { name: parts.slice(0, 3).join(' '), patronymic: patron, index: m.index };
    }
  }
  return null;
}
function findOwner2(flat) {
  const m = flat.match(/β\)\s*([^,]+?)(?:,\s*κατοικοι|,\s*κατοικ|$)/i);
  if (!m) return null;
  const parts = [];
  for (const t of m[1].split(/[^Α-Ωα-ω]+/).filter(Boolean).map(x => x.toUpperCase())) {
    if (/^(ΤΟΥ|ΤΗΣ)$/.test(t)) break;
    if (nameOk(t)) parts.push(t); else if (parts.length) break;
  }
  return parts.length >= 2 ? parts.slice(0, 3).join(' ') : null;
}
function findAddress(flat, orig, oi) {
  if (oi == null) return null;
  const tf = flat.slice(oi, oi + 420), to = orig.slice(oi, oi + 420);
  const tone = s => { const p = tf.indexOf(s); return p >= 0 ? to.slice(p, p + s.length) : s; };
  /* Αγνόηση νομού μετά την πόλη: «Καλαμαριάς Θεσσαλονίκης, Ανδρούτσου 9» */
  let m = tf.match(/κατοικ(?:ος|ου|ο|οι)?\s+([Α-Ωα-ω]{3,})(?:[\s,]+[Α-Ωα-ω]{4,})?[\s,]+(?:οδ(?:ος|ου|ο)?\s+)?([^,.\n]{3,50}?)\s+(\d+[Α-Ω]?(?:\s*[-–]\s*\d+)?)/i);
  if (m) return { city: m[1].toUpperCase(), street: tone(m[2].trim()), number: m[3] };
  m = tf.match(/οδ(?:ος|ου|ο)?\s+([^,.\n]{3,50}?)\s+(\d+[Α-Ω]?)/i);
  if (m) return { city: null, street: tone(m[1].trim()), number: m[2] };
  return null;
}
/* --- Ανά πέρασμα --- */
function parseOne(rawText) {
  const warn = [], info = [], { orig, flat } = prepare(rawText), f = {}; let m;
  f.plate = findPlate(flat);
  f.service = findService(flat, orig);
  if (/διοικητικη\s+αποφαση|αποφαση\s+επιβολης/i.test(flat)) f.docType = 'Απόφαση';
  else if (/παραλαβη\s+εγγραφου/i.test(flat)) f.docType = 'Παραλαβή εγγράφου';
  else if (/πραξη\s+βεβαιωσης|κληση/i.test(flat)) f.docType = 'Κλήση';
  m = flat.match(/αριθ\.?\s*(\d{8,14})\s+απο\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
  if (m) { f.actNumber = m[1]; f.actDate = isoP(m[2], m[3], m[4]); info.push('Αρ. πράξης ανάθεσης: ' + m[1]); }
  m = flat.match(/αριθμ\.?\s*πρωτ\.?\s*:?\s*([0-9Α-Ω\/.\-]{4,})/i);
  if (m) { f.senderProtocol = m[1]; info.push('Πρωτόκολλο αποστολέα: ' + m[1]); }
  const dt = findDate(flat);
  f.vDate = dt ? dt.d : null; f.vDateGuess = false;
  if (!f.vDate && f.actDate) { f.vDate = f.actDate; f.vDateGuess = true; }
  m = flat.match(/ωρα\s*(\d{1,2})[:.](\d{2})/i);
  if (m) { f.time = String(m[1]).padStart(2,'0') + ':' + m[2]; info.push('Ώρα: ' + f.time); }
  f.place = findPlace(flat, orig, warn);
  m = flat.match(/ταχυτητα\s+(\d{2,3})\s*\S{0,6}\s+αντι\s+(?:του\s+)?(?:ανωτατου\s+)?(?:επιτρεπομενου\s+)?(?:οριου\s+)?(?:των\s+)?(\d{2,3})/i);
  f.speed = m ? { measured:+m[1], limit:+m[2] } : null;
  if (f.speed) info.push('Ταχύτητα: ' + f.speed.measured + ' αντί ' + f.speed.limit + ' (υπέρβαση ' + (f.speed.measured - f.speed.limit) + ')');
  m = flat.match(/διαπιστωθηκε\s+(.+?)\s*,?\s*κατα\s+παραβαση/i);
  f.vText = m ? m[1] : null;
  const art = findArticle(flat);
  f.article = art ? art.base : (f.speed ? '24' : null);
  if (art) info.push('Πλήρης παραπομπή εγγράφου: ' + art.raw);
  m = flat.match(/(?:προστιμ\w*|ποιν\w*)\s*(?:\S+\s+){0,3}?(\d{2,6})(?:[.,]\d{2})?\s*(?:€|ευρω)/i);
  if (m) f.fine = m[1];
  m = flat.match(/Ν\.?\s*\d{4}\s*\/\s*[\d.\-]*\d{4}/i);
  if (m) info.push('Νόμος: ' + m[0].trim());
  const om = findOwner(flat, orig);
  const ai = om ? om.index : (flat.indexOf('κατοικ') >= 0 ? flat.indexOf('κατοικ') : 0);
  f.address = findAddress(flat, orig, ai);
  f.owner = om ? om.name + (om.patronymic ? ' ΤΟΥ ' + om.patronymic.toUpperCase() : '') : null;
  f.ownerNoPat = om ? om.name : null;
  f.hasPat = !!(om && om.patronymic);
  f.owner2 = findOwner2(flat);
  const veh = flat.match(/(Ι\.?\s?Χ\.?\s?Ε\.?|Ι\.?\s?Χ\.?\s?Φ\.?|Ε\.?\s?Δ\.?\s?Χ\.?|Φ\.?\s?Δ\.?\s?Χ\.?|ΕΠΗΟ|ΔΙΚΥΚΛ\w*|ΜΟΤΟΣΙΚΛ\w*|ΜΟΤΟΠΟΔΗΛΑΤ\w*|ΛΕΩΦΟΡΕΙ\w*|ΦΟΡΤΗΓ\w*)/i);
  if (veh) info.push('Όχημα: ' + veh[1].replace(/\s+/g, ''));
  const foreign = /αδεια\w*\s+(?:οδηγησης\s+)?εξωτερικου|αλλοδαπη\s+αδεια|διεθν\w*\s+αδεια/i.test(flat);
  const rem = /αφαιρεση\s+της\s+αδειας\s+ικανοτητας/i.test(flat) || /αφαιρεση\s+αδειας\s+οδηγησης/i.test(flat) || /αφαιρεση[^.]{0,60}αδειας/i.test(flat);
  f.removal = { required: rem, days: rem ? findDays(flat, warn) : null,
    circ: /αφαιρεση[^.]{0,200}?(πινακιδ|αδειας\s+κυκλοφοριας|στοιχει\w+\s+κυκλοφοριας)/i.test(flat), foreign };
  f.c169 = /169\s*π\.?\s*κ/i.test(flat) && (/απειθεια/i.test(flat) || /αρνηση\s+προσελευσης/i.test(flat));
  f.noPay = /δεν\s+ειναι\s+υποχρεωτικο[^)]{0,80}αποδοση/i.test(flat);
  return { f, warn, info };
}
/* --- Ψηφοφορία --- */
function splitPasses(text) {
  const parts = String(text || '').split(/\n\s*\n|\[[^\]]*\]/).map(x => x.trim()).filter(x => x.length > 40);
  return parts.length > 1 ? parts : [String(text || '')];
}
function vote(vals, min) {
  const c = new Map();
  vals.forEach((v, i) => {
    if (v === null || v === undefined || v === '') return;
    const k = typeof v === 'object' ? JSON.stringify(v) : String(v);
    const e = c.get(k) || { v, n:0, i }; e.n++; c.set(k, e);
  });
  let best = null;
  c.forEach(e => { if (!best || e.n > best.n || (e.n === best.n && e.i < best.i)) best = e; });
  if (!best || (min && best.n < min)) return null;
  return best.v;
}
function parseDocument(rawText) {
  const rs = splitPasses(rawText).map(parseOne);
  const F = rs.map(r => r.f), single = rs.length === 1, min = single ? 1 : 2;
  const pick = (fn, ok) => vote(F.map(fn).filter(v => v !== null && v !== undefined && (!ok || ok(v))), min);
  const f = {}, warn = [], info = [];
  f.plate = pick(x => x.plate);
  warn.push(f.plate ? 'Πινακίδα: ' + f.plate + ' — έλεγξε οπτικά από το έγγραφο.' : 'Πινακίδα: δεν βρέθηκε. Συμπλήρωσέ τη χειροκίνητα.');
  f.service = pick(x => x.service);
  if (!f.service) warn.push('Υπηρεσία ανάθεσης: δεν βρέθηκε.');
  f.docType = pick(x => x.docType);
  f.actNumber = pick(x => x.actNumber);
  f.senderProtocol = pick(x => x.senderProtocol);
  const real = vote(F.filter(x => x.vDate && !x.vDateGuess).map(x => x.vDate), min);
  f.vDate = real || pick(x => x.vDate);
  if (!real && f.vDate) warn.push('Ημερομηνία παράβασης: εικασία από την πράξη — έλεγξέ την.');
  f.time = pick(x => x.time);
  f.place = pick(x => x.place, p => p && p.length >= 4 && p.length <= 120);
  if (!f.place) warn.push('Τόπος: δεν βρέθηκε με βεβαιότητα.');
  f.speed = pick(x => x.speed);
  f.vText = pick(x => x.vText, t => t && t.length <= 160);
  f.article = pick(x => x.article);
  if (!f.article) warn.push('Άρθρο: δεν βρέθηκε.');
  f.fine = pick(x => x.fine);
  f.owner = pick(x => x.owner, n => n && n.split(/\s+ΤΟΥ\s+|\s+ΤΗΣ\s+/)[0].split(' ').every(nameOk));
  f.hasPat = F.some(x => x.owner && x.owner === f.owner && x.hasPat);
  if (f.owner) { warn.push('Ονοματεπώνυμο: ' + f.owner.split(/\s+ΤΟΥ\s+/)[0] + ' — επιβεβαίωσε γράμμα προς γράμμα.'); if (!f.hasPat) warn.push('Πατρώνυμο: δεν βρέθηκε — συμπλήρωσε «… ΤΟΥ …».'); }
  else warn.push('Ονοματεπώνυμο: δεν βρέθηκε.');
  f.owner2 = pick(x => x.owner2);
  const same = F.filter(x => x.owner === f.owner);
  f.address = (same.find(x => x.address && x.address.street) || same.find(x => x.address) || {}).address || null;
  const required = F.some(x => x.removal.required);
  const days = vote(F.map(x => x.removal.days), min);
  f.removal = { required, days: required ? days : null, circ: F.some(x => x.removal.circ), foreign: F.some(x => x.removal.foreign) };
  if (required && !days) warn.push('Ημέρες αφαίρεσης: δεν βρέθηκαν.');
  f.c169 = F.some(x => x.c169);
  f.noPay = F.some(x => x.noPay);
  rs.forEach(r => {
    r.warn.forEach(x => { if (/^Ημέρες:/.test(x) && !warn.includes(x)) warn.push(x); });
    r.info.forEach(x => { if (!info.includes(x)) info.push(x); });
  });
  if (rs.length > 1) info.push('Περάσματα OCR που ψηφοφορήθηκαν: ' + rs.length);
  return { fields: f, warnings: warn, info, passes: rs.length };
}
function kind(t, speed) {
  const s = String(t || '');
  if (speed || /ταχυτητ/i.test(s)) return 'Υπερβολική ταχύτητα';
  if (/κτεο|τεχνικο\s+ελεγχο/i.test(s)) return 'ΚΤΕΟ';
  if (/διοδι/i.test(s)) return 'Διόδια';
  if (/σταθμευ/i.test(s)) return 'Στάθμευση';
  if (/μεθ|αλκοολ|αιθυλικ/i.test(s)) return 'Μέθη';
  return '';
}
function toForm(res) {
  const f = res.fields, o = { notes: [], info: (res.info || []).slice() };
  if (f.plate) o.plate = f.plate.replace('-', '');
  if (f.owner) o.name = f.owner;
  if (f.owner2) o.notes.push('2ΟΣ ΙΔΙΟΚΤΗΤΗΣ: ' + f.owner2);
  if (f.service) o.service = f.service;
  if (f.address && f.address.street) o.address = f.address.street + (f.address.number ? ' ' + f.address.number : '');
  if (f.address && f.address.city && !/^ΚΑΛΑΜΑΡΙΑ/.test(f.address.city)) o.info.push('Πόλη κατοικίας: ' + (CITY_TITLE[f.address.city] || f.address.city));
  const k = kind(f.vText, f.speed); if (k) o.violationType = k;
  if (f.fine) o.fine = f.fine;
  if (f.docType) o.docType = f.docType;
  if (f.removal.required) {
    if (f.removal.days) o.removalDays = f.removal.days;
    o.removalWhat = f.removal.foreign ? 'foreign' : (f.removal.circ ? 'both' : 'license');
  }
  if (f.vDate) o.vDate = f.vDate;
  if (f.place) o.vPlace = f.place;
  if (f.article) o.vArticle = f.article;
  if (f.c169) { o.endRoute = 'complaint'; o.notes.push('ΜΗΝΥΣΗ 169 Π.Κ.'); }
  if (f.noPay) o.notes.push('ΑΠΟΔΟΣΗ ΧΩΡΙΣ ΠΛΗΡΩΜΗ');
  return o;
}
return { parseDocument, toForm, prepare, normService };
})();
