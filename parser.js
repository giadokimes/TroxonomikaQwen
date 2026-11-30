/* Parser εγγράφων (MakeACopy). Ψηφοφορία περασμάτων, διορθώσεις OCR,
   ολόκληρη οδός στον τόπο, αποστολέας πάνω από το «ΠΡΟΣ».
   Διεύθυνση: ανεξάρτητη ψηφοφορία, δομική αναγνώριση, δυναμικό παράθυρο.
   Δεν αγγίζει ποτέ το δικό μας πρωτόκολλο. */
window.OcrParser = (() => {
'use strict';
const T = window.TROXO;
const CITY_TITLE = (T && T.cityTitle) || {};
const SERVICES = (T && T.services) || [];
const fold = s => String(s ?? '').toUpperCase()
  .replace(/[A-Z]/g, c => ({A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ'}[c] || c))
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* Το \b της JS είναι ASCII-only — δεν δουλεύει με ελληνικά. Ρητά lookarounds. */
const NB = '(?<![Α-Ωα-ωA-Za-z0-9])';
const NA = '(?![Α-Ωα-ωA-Za-z0-9])';

function ocrFix(s) {
  return String(s || '')
    .replace(/×\s*\/\s*θ/gi, 'χ/θ')
    .replace(/χ\s*\/\s*[0Θ]/g, 'χ/θ')
    .replace(/([ΠΝΕΑΘΜ])\s*\.\s*([ΕΑΟ])\s*\.\s*0/g, '$1.$2.0')
    .replace(/(?<!\d)0(?=\s*(?:χλμ|χ\/θ))/g, 'ο')
    .replace(/(\d{1,2}):[ΑA](\d)/g, '$1:4$2')
    .replace(new RegExp(NB + 'συς' + NA, 'gi'), 'στις')
    .replace(new RegExp(NB + 'τηv' + NA, 'gi'), 'την');
}
function prepare(text) {
  const orig = ocrFix(String(text || '').replace(/\[[^\]]*\]/g, ' ')).replace(/\s+/g, ' ').trim();
  let flat = '';
  for (const ch of orig) { const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); flat += b.length === ch.length ? b : ch; }
  return { orig, flat: flat.length === orig.length ? flat : orig };
}
const isoP = (d, m, y) => { d = +d; m = +m; y = +y; return (m >= 1 && m <= 12 && d >= 1 && d <= 31) ? y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0') : null; };
const MON = { ιανουαριου:1,φεβρουαριου:2,μαρτιου:3,απριλιου:4,μαιου:5,ιουνιου:6,ιουλιου:7,αυγουστου:8,σεπτεμβριου:9,οκτωβριου:10,νοεμβριου:11,δεκεμβριου:12 };

/* ---------- Πινακίδα ---------- */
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
  let m; const d = new RegExp(NB + '([Α-ΩA-Z]{3})\\s*[-‐‑‒–—]\\s*([0-9]{4})(?![0-9])', 'g');
  while ((m = d.exec(f))) { const p = cand(m[1] + '-' + m[2]); if (p) return p; }
  const p2 = new RegExp(NB + '([Α-ΩA-Z]{3})\\s?([0-9]{4})' + NA, 'g');
  while ((m = p2.exec(f))) { const p = cand(m[1] + '-' + m[2]); if (p) return p; }
  return null;
}

/* ---------- Ημέρες ---------- */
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

/* ---------- Τόπος ---------- */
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
  let out = String(s || '').replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
  ABBR.forEach(([re, rep]) => { out = out.replace(re, rep); });
  return out.trim();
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

/* ---------- Άρθρο ---------- */
function findArticle(f) {
  let m = f.match(/αρθρ(?:ου|ο|ων|ος)?\.?\s*(\d{1,3})(?![0-9])/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  m = f.match(new RegExp(NB + 'αρ\\.\\s*(\\d{1,3})(?![0-9])', 'i'));
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  m = f.match(/(?<!\d)(\d{1,3})\s*[§ςσ]\s*\d/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  m = f.match(/(?<!\d)(\d{2})[§ςσ5]?(\d{1,2})([α-ω]{1,3})(?![α-ω\d])\s*(?:του\s+)?(?:κ\.?\s*ο\.?\s*κ|ν\.?\s*\d{4})/i);
  if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };
  return null;
}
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

/* ---------- Υπηρεσία ανάθεσης ---------- */
function normService(name) {
  const k = fold(name).replace(/[^Α-Ω0-9]/g, '');
  const hits = SERVICES.filter(s => fold(s.name).replace(/[^Α-Ω0-9]/g, '') === k);
  return hits.length === 1 ? hits[0].name : null;
}
function findService(flat) {
  const pats = [
    { re:/ΥΠΟΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full:'Υποδιεύθυνση Τροχαίας' },
    { re:/ΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full:'Διεύθυνση Τροχαίας' },
    { re:/ΤΜΗΜΑ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full:'Τμήμα Τροχαίας' },
    { re:/Τ\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi, full:'Τμήμα Τροχαίας' },
    { re:new RegExp(NB + 'ΤΤ\\s+([Α-Ω]{3,})', 'gi'), full:'Τμήμα Τροχαίας' },
    { re:/ΑΣΤΥΝΟΜΙΚΟ\s+ΤΜΗΜΑ\s+([Α-Ω]{3,})/gi, full:'Αστυνομικό Τμήμα' },
    { re:/Α\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi, full:'Αστυνομικό Τμήμα' },
    { re:new RegExp(NB + 'ΑΤ\\s+([Α-Ω]{3,})', 'gi'), full:'Αστυνομικό Τμήμα' }
  ];
  const BAD = /^(ΚΑΛΑΜΑΡΙΑΣ|ΚΑΛΑΜΑΡΙΑ|ΑΜΕΣΑ|ΠΡΟΒΕΙΤΕ|ΣΤΗΝ|ΤΟΥ|ΤΗΣ|ΠΡΟΣ)$/;
  const prosIdx = flat.search(new RegExp(NB + 'ΠΡΟΣ' + NA));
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

/* ---------- Ονόματα ---------- */
const BLACKN = new Set(['ΙΔΙΟΚΤΗΤΗ','ΟΔΟΣ','ΟΔΟΥ','ΚΑΤΟΙΚΟΣ','ΚΑΤΟΙΚΙΑΣ','ΠΕΡΙΦΕΡΕΙΑ','ΔΙΚΑΙΟΔΟΣΙΑΣ','ΑΥΤΟΚΙΝΗΤΟΥ','ΙΧΕ','ΑΡΙΘ','ΠΡΑΞΗ','ΚΛΗΣΗ','ΟΔΗΓΟΣ','ΟΔΗΓΟΥ','ΔΗΛΩΣΗ','ΥΠΕΥΘΥΝΗ','ΠΡΟΣΚΛΗΣΗ','ΠΑΡΑΒΑΤΗ','ΠΑΡΑΒΑΤΗΣ','ΠΑΡΑΒΑΣΗΣ','ΠΑΡΑΒΑΣΗ','ΗΜΕΡΟΜΗΝΙΑ','ΤΑΧΥΤΗΤΑ','ΟΡΙΟΥ','ΤΜΗΜΑ','ΤΡΟΧΑΙΑΣ','ΑΣΤΥΝΟΜΙΚΟ','ΔΙΕΥΘΥΝΣΗ','ΑΡΧΗΓΕΙΟ','ΕΛΛΗΝΙΚΗ','ΔΗΜΟΚΡΑΤΙΑ','ΠΡΟΣ','ΘΕΜΑ','ΣΧΕΤ','ΑΝΤΙΤΥΠΑ','ΕΚΘΕΣΗ','ΑΦΑΙΡΕΣΗ','ΧΡΟΝΟ','ΔΙΑΣΤΗΜΑ','ΑΜΕΣΑ','ΠΡΟΒΕΙΤΕ','ΣΤΗΝ','ΣΤΟ','ΤΗΣ','ΤΟΥ','ΚΑΤΑ','ΑΠΟ']);
const nameOk = t => {
  const u = String(t).toUpperCase();
  if (u.length < 3 || u.length > 16 || !/^[Α-Ω]+$/.test(u) || BLACKN.has(u) || !/[ΑΕΙΟΥΩ]/.test(u)) return false;
  const L = [...u];
  return 1 - L.filter(c => /[ΑΕΙΟΥΩ]/.test(c)).length / L.length <= 0.85;
};
function findOwner(flat) {
  const re = /(?:στοιχεια\s+)?[α-ω]{0,4}διοκ[α-ω]{0,12}/ig; let m;
  while ((m = re.exec(flat))) {
    const s = m.index + m[0].length;
    const up = flat.slice(s, s + 260).toUpperCase();
    const toks = up.split(/[^Α-Ω]+/).filter(Boolean);
    const parts = [];
    for (const t of toks) { if (t === 'ΤΟΥ' || t === 'ΤΗΣ') break; if (nameOk(t)) parts.push(t); else if (parts.length) break; }
    if (parts.length < 2) continue;
    const name = parts.slice(0, 3).join(' ');
    const last = parts[Math.min(parts.length, 3) - 1];
    const li = up.indexOf(last);
    const rest = li >= 0 ? up.slice(li + last.length) : up;
    const pm = /(?:^|[^Α-Ω])(ΤΟΥ|ΤΗΣ)\s+([Α-Ω]{3,})/.exec(rest);
    return { name, patronymic: pm ? pm[2] : null, index: m.index };
  }
  return null;
}
function findOwner2(flat) {
  const m = flat.match(/β\)\s*([^,]+?)(?:,\s*κατοικοι|,\s*κατοικ|$)/i);
  if (!m) return null;
  const parts = [];
  for (const t of m[1].toUpperCase().split(/[^Α-Ω]+/).filter(Boolean)) {
    if (t === 'ΤΟΥ' || t === 'ΤΗΣ') break;
    if (nameOk(t)) parts.push(t); else if (parts.length) break;
  }
  return parts.length >= 2 ? parts.slice(0, 3).join(' ') : null;
}

/* ---------- ΔΙΕΥΘΥΝΣΗ ΚΑΤΟΙΚΙΑΣ ----------
   ① Δεν εξαρτάται από το ονοματεπώνυμο (ψηφοφορείται ανεξάρτητα).
   ② Επιτρέπει τελείες συντομογραφιών: Αγ. Αθανασίου, Λ. Δημοκρατίας, Πλ. Ελευθερίας.
   ③ Δουλεύει και χωρίς λέξη-κλειδί, με δομή «όνομα + αριθμός» μετά από κόμμα.
   ④ Ανέχεται παρεμβολή «αριθ.» / «αρ.».
   ⑤ Δυναμικό παράθυρο 420 → 900 → 1600 χαρακτήρες. */
const STOK = "[Α-Ωα-ωA-Za-z][Α-Ωα-ωA-Za-z.\\-']*";
const STREET = '(' + STOK + '(?:\\s+' + STOK + '){0,5})';
const HOUSE = '(\\d{1,4}[Α-Ωα-ω]?(?:\\s*[-–]\\s*\\d{1,3})?)';
const ARN = "(?:\\s*(?:αριθ(?:μος|μο|μ)?\\.?|αρ\\.?)\\s*|\\s+)";
const CITYW = '([Α-Ωα-ω]{4,})';
const NOT_KEY = '(?!(?:οδ(?:ος|ου|ο)|αριθ|περιφερεια|δικαιοδοσιας)(?![α-ω]))';
const RE_CITY = new RegExp('κατοικ(?:ος|ου|ο|οι|ων)?\\s+' + CITYW +
  '(?:[\\s,]+' + NOT_KEY + CITYW + ')?' +
  '[\\s,]+(?:οδ(?:ος|ου|ο)?\\.?\\s*)?' + STREET + ARN + HOUSE, 'i');
const RE_ODOS = new RegExp('(?:οδος|οδου|οδο|οδ\\.)\\s*' + STREET + ARN + HOUSE, 'i');
const RE_BARE = new RegExp(STREET + ARN + HOUSE, 'gi');
const BAD_STREET = new Set(['ΟΔΟΣ','ΟΔΟΥ','ΟΔΟ','ΚΑΤΟΙΚΟΣ','ΚΑΤΟΙΚΙΑΣ','ΚΑΤΟΙΚΟΙ','ΠΕΡΙΦΕΡΕΙΑ','ΔΙΚΑΙΟΔΟΣΙΑΣ',
  'ΤΟΥ','ΤΗΣ','ΤΟΝ','ΤΗΝ','ΚΑΙ','ΑΡΙΘ','ΑΡΙΘΜ','ΑΡΙΘΜΟΣ','ΣΤΗΝ','ΣΤΙΣ','ΣΤΟ','ΣΤΟΝ','ΠΡΟΣ','ΑΠΟ','ΜΕ','ΓΙΑ','ΕΠΙ','ΠΟΥ',
  'ΣΑΣ','ΜΑΣ','ΙΧΕ','ΑΥΤΟΚΙΝΗΤΟΥ','ΟΧΗΜΑΤΟΣ','ΩΡΑ','ΕΤΟΥΣ','ΗΜΕΡΕΣ','ΗΜΕΡΩΝ','ΑΦΑΙΡΕΣΗ','ΑΔΕΙΑΣ','ΟΔΗΓΗΣΗΣ',
  'ΠΡΟΒΕΙΤΕ','ΑΜΕΣΑ','ΝΟΜΟΣ','ΑΡΘΡΟ','ΑΡΘΡΟΥ','ΠΡΑΞΗ','ΠΡΩΤ','ΔΙΟΙΚΗΤΙΚΟ','ΠΡΟΣΤΙΜΟ','ΕΥΡΩ','ΧΛΜ','Θ','ΑΠ']);
const cleanStreet = s => String(s || '').replace(/\s+(?:αριθ(?:μος|μο|μ)?\.?|αρ\.?)\s*$/i, '').replace(/\s+/g, ' ').trim();
function streetOk(s) {
  const raw = cleanStreet(s);
  if (raw.length < 3 || raw.length > 60) return false;
  const toks = raw.split(' ').map(t => t.replace(/[.\-'']/g, '').toUpperCase());
  if (toks.some(t => BAD_STREET.has(t))) return false;
  if (!toks.some(t => t.length >= 4 && /[ΑΕΙΟΥΩ]/.test(t))) return false;
  return true;
}
function houseOk(n) {
  const s = String(n || '').trim();
  const mm = /^(\d+)/.exec(s); if (!mm) return false;
  const d = +mm[1];
  if (!(d >= 1 && d <= 9999)) return false;
  if (/^\d{4}$/.test(s) && d >= 1900 && d <= 2100) return false;   /* όχι έτη */
  return true;
}
function tryAddr(tf, to) {
  const tone = s => { const p = tf.indexOf(s); return p >= 0 ? to.slice(p, p + s.length) : s; };
  const mk = (city, st, nu) => ({ city: city ? city.toUpperCase() : null, street: tone(cleanStreet(st)), number: String(nu).replace(/\s+/g, '') });
  let m = tf.match(RE_CITY);
  if (m && streetOk(m[3]) && houseOk(m[4])) return mk(m[1], m[3], m[4]);
  m = tf.match(RE_ODOS);
  if (m && streetOk(m[1]) && houseOk(m[2])) return mk(null, m[1], m[2]);
  /* Χωρίς λέξη-κλειδί: μόνο αμέσως μετά από κόμμα — αποφεύγει ημερομηνίες/άρθρα. */
  const re = new RegExp(RE_BARE.source, 'gi');
  let g;
  while ((g = re.exec(tf))) {
    const before = tf.slice(0, g.index);
    if (/[,;]\s*$/.test(before) && streetOk(g[1]) && houseOk(g[2])) return mk(null, g[1], g[2]);
    if (re.lastIndex === g.index) re.lastIndex++;
  }
  return null;
}
function findAddress(flat, orig, oi) {
  if (oi == null) return null;
  for (const span of [420, 900, 1600]) {
    const tf = flat.slice(oi, oi + span), to = orig.slice(oi, oi + span);
    const r = tryAddr(tf, to);
    if (r) return r;
    if (oi + span >= flat.length) break;
  }
  return null;
}

/* ---------- Ανά πέρασμα ---------- */
function parseOne(rawText) {
  const warn = [], info = [], { orig, flat } = prepare(rawText), f = {}; let m;
  f.plate = findPlate(flat);
  f.service = findService(flat);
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
  const om = findOwner(flat);
  /* Η διεύθυνση ΔΕΝ κλειδώνει στο όνομα — δικό της άγκιστρο. */
  const ki = flat.indexOf('κατοικ');
  const ai = om ? om.index : (ki >= 0 ? ki : 0);
  f.address = findAddress(flat, orig, ai);
  if (!f.address && om && ki >= 0 && ki !== ai) f.address = findAddress(flat, orig, ki);
  f.owner = om ? om.name + (om.patronymic ? ' ΤΟΥ ' + om.patronymic : '') : null;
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

/* ---------- Ψηφοφορία ---------- */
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
  const F = rs.map(r => r.f), min = rs.length === 1 ? 1 : 2;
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
  f.place = pick(x => x.place, p => p && p.length >= 4 && p.length <= 140);
  if (!f.place) warn.push('Τόπος: δεν βρέθηκε με βεβαιότητα.');
  f.speed = pick(x => x.speed);
  f.vText = pick(x => x.vText, t => t && t.length <= 160);
  f.article = pick(x => x.article);
  if (!f.article) warn.push('Άρθρο: δεν βρέθηκε.');
  f.fine = pick(x => x.fine);
  f.owner = pick(x => x.owner, n => n && n.split(/\s+ΤΟΥ\s+|\s+ΤΗΣ\s+/)[0].split(' ').every(nameOk));
  f.hasPat = F.some(x => x.owner && x.owner === f.owner && x.hasPat);
  if (f.owner) {
    warn.push('Ονοματεπώνυμο: ' + f.owner.split(/\s+ΤΟΥ\s+/)[0] + ' — επιβεβαίωσε γράμμα προς γράμμα.');
    if (!f.hasPat) warn.push('Πατρώνυμο: δεν βρέθηκε — συμπλήρωσε «… ΤΟΥ …».');
  } else warn.push('Ονοματεπώνυμο: δεν βρέθηκε.');
  f.owner2 = pick(x => x.owner2);
  /* ① Ανεξάρτητη ψηφοφορία διεύθυνσης — δεν χάνεται αν διαφωνούν τα ονόματα. */
  f.address = vote(F.map(x => x.address), min)
    || (F.find(x => x.address && x.address.street) || {}).address || null;
  if (!f.address) warn.push('Διεύθυνση κατοικίας: δεν βρέθηκε — συμπλήρωσε.');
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
return { parseDocument, toForm, prepare, normService, tidyRoad };
})();