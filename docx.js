/* Πρόσκληση Word (.docx) — καθαρή JS zip, χωρίς εξωτερικές βιβλιοθήκες.
   Δεν μπλοκάρει ποτέ. Το γράμμα Α/Β/Γ μπαίνει ΠΑΝΤΑ, και χωρίς πρωτόκολλο. */
window.TROXO_DOCX = (() => {
'use strict';
const T = window.TROXO, D = window.TROXO_DATES;
const CITY_TITLE = (T && T.cityTitle) || {};
const SERVICES = (T && T.services) || [];
const fold = s => String(s ?? '').toUpperCase()
  .replace(/[A-Z]/g, c => ({A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ'}[c] || c))
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const CRCT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const u8s = s => new TextEncoder().encode(s);
const xe = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function zipStore(files) {
  const w16 = v => [v & 255, (v >>> 8) & 255], w32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const parts = [], cd = []; let off = 0;
  files.forEach(([name, data]) => {
    const nm = u8s(name), crc = crc32(data), sz = data.length;
    const lh = Uint8Array.from([0x50,0x4b,3,4, ...w16(20), ...w16(0x0800), ...w16(0), ...w16(0), ...w16(0x5D74), ...w32(crc), ...w32(sz), ...w32(sz), ...w16(nm.length), ...w16(0)]);
    parts.push(lh, nm, data);
    cd.push(Uint8Array.from([0x50,0x4b,1,2, ...w16(20), ...w16(20), ...w16(0x0800), ...w16(0), ...w16(0), ...w16(0x5D74), ...w32(crc), ...w32(sz), ...w32(sz), ...w16(nm.length), ...w16(0), ...w16(0), ...w16(0), ...w16(0), ...w32(0), ...w32(off)]), nm);
    off += lh.length + nm.length + sz;
  });
  const cdLen = cd.reduce((s, a) => s + a.length, 0);
  const end = Uint8Array.from([0x50,0x4b,5,6, ...w16(0), ...w16(0), ...w16(files.length), ...w16(files.length), ...w32(cdLen), ...w32(off), ...w16(0)]);
  const all = [...parts, ...cd, end], out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
  let p = 0; all.forEach(a => { out.set(a, p); p += a.length; });
  return out;
}
const FN_M = {ΓΕΩΡΓΙΟΣ:'Γεώργιο',ΙΩΑΝΝΗΣ:'Ιωάννη',ΔΗΜΗΤΡΙΟΣ:'Δημήτριο',ΚΩΝΣΤΑΝΤΙΝΟΣ:'Κωνσταντίνο',ΝΙΚΟΛΑΟΣ:'Νικόλαο',ΧΡΗΣΤΟΣ:'Χρήστο',ΠΑΝΑΓΙΩΤΗΣ:'Παναγιώτη',ΑΝΔΡΕΑΣ:'Ανδρέα',ΕΥΑΓΓΕΛΟΣ:'Ευάγγελο',ΣΤΥΛΙΑΝΟΣ:'Στυλιανό',ΑΘΑΝΑΣΙΟΣ:'Αθανάσιο',ΑΛΕΞΑΝΔΡΟΣ:'Αλέξανδρο',ΘΕΟΔΩΡΟΣ:'Θεόδωρο',ΒΑΣΙΛΕΙΟΣ:'Βασίλειο',ΑΝΑΣΤΑΣΙΟΣ:'Αναστάσιο',ΜΙΧΑΗΛ:'Μιχαήλ',ΠΕΤΡΟΣ:'Πέτρο',ΠΑΥΛΟΣ:'Παύλο',ΣΩΤΗΡΗΣ:'Σωτήρη',ΛΑΜΠΡΟΣ:'Λάμπρο',ΜΑΡΙΟΣ:'Μάριο',ΣΠΥΡΙΔΩΝ:'Σπυρίδωνα',ΧΑΡΑΛΑΜΠΟΣ:'Χαράλαμπο',ΑΠΟΣΤΟΛΟΣ:'Απόστολο',ΓΡΗΓΟΡΗΣ:'Γρηγόρη',ΘΩΜΑΣ:'Θωμά',ΛΕΩΝΙΔΑΣ:'Λεωνίδα',ΣΤΑΥΡΟΣ:'Σταύρο',ΑΓΓΕΛΟΣ:'Άγγελο',ΕΛΕΥΘΕΡΙΟΣ:'Ελευθέριο',ΣΩΚΡΑΤΗΣ:'Σωκράτη',ΚΩΣΤΑΣ:'Κώστα',ΓΙΑΝΝΗΣ:'Γιάννη',ΝΙΚΟΣ:'Νίκο',ΔΗΜΗΤΡΗΣ:'Δημήτρη',ΜΑΝΩΛΗΣ:'Μανώλη',ΦΙΛΑΡΕΤΟΣ:'Φιλάρετο'};
const FN_F = {ΜΑΡΙΑ:'Μαρία',ΕΛΕΝΗ:'Ελένη',ΑΙΚΑΤΕΡΙΝΗ:'Αικατερίνη',ΕΥΑΓΓΕΛΙΑ:'Ευαγγελία',ΔΗΜΗΤΡΑ:'Δήμητρα',ΑΝΑΣΤΑΣΙΑ:'Αναστασία',ΓΕΩΡΓΙΑ:'Γεωργία',ΧΡΙΣΤΙΝΑ:'Χριστίνα',ΣΟΦΙΑ:'Σοφία',ΠΑΡΑΣΚΕΥΗ:'Παρασκευή',ΣΩΤΗΡΙΑ:'Σωτηρία',ΒΑΣΙΛΙΚΗ:'Βασιλική',ΙΩΑΝΝΑ:'Ιωάννα',ΑΝΝΑ:'Άννα',ΕΙΡΗΝΗ:'Ειρήνη',ΦΩΤΕΙΝΗ:'Φωτεινή',ΝΙΚΗ:'Νίκη',ΔΕΣΠΟΙΝΑ:'Δέσποινα',ΜΑΡΙΝΑ:'Μαρίνα'};
const PAT = {ΝΙΚΟΛΑΟΥ:'Νικολάου',ΓΕΩΡΓΙΟΥ:'Γεωργίου',ΙΩΑΝΝΟΥ:'Ιωάννου',ΔΗΜΗΤΡΙΟΥ:'Δημητρίου',ΚΩΝΣΤΑΝΤΙΝΟΥ:'Κωνσταντίνου',ΧΡΗΣΤΟΥ:'Χρήστου',ΠΑΝΑΓΙΩΤΟΥ:'Παναγιώτου',ΑΝΔΡΕΑ:'Ανδρέα',ΕΥΑΓΓΕΛΟΥ:'Ευαγγέλου',ΑΘΑΝΑΣΙΟΥ:'Αθανασίου',ΑΛΕΞΑΝΔΡΟΥ:'Αλέξανδρου',ΘΕΟΔΩΡΟΥ:'Θεοδώρου',ΒΑΣΙΛΕΙΟΥ:'Βασιλείου',ΑΝΑΣΤΑΣΙΟΥ:'Αναστασίου',ΜΙΧΑΗΛ:'Μιχαήλ',ΠΕΤΡΟΥ:'Πέτρου',ΠΑΥΛΟΥ:'Παύλου',ΣΩΤΗΡΙΟΥ:'Σωτηρίου',ΛΑΜΠΡΟΥ:'Λάμπρου',ΑΠΟΣΤΟΛΟΥ:'Αποστόλου',ΓΡΗΓΟΡΙΟΥ:'Γρηγορίου',ΘΩΜΑ:'Θωμά',ΛΕΩΝΙΔΑ:'Λεωνίδα',ΣΤΑΥΡΟΥ:'Σταύρου',ΑΓΓΕΛΟΥ:'Άγγελου',ΣΩΚΡΑΤΗ:'Σωκράτη',ΚΩΣΤΑ:'Κώστα',ΓΙΑΝΝΗ:'Γιάννη',ΝΙΚΟΥ:'Νίκου',ΔΗΜΗΤΡΗ:'Δημήτρη',ΜΑΝΩΛΗ:'Μανώλη',ΦΙΛΑΡΕΤΟΥ:'Φιλάρετου'};
const tcase = w => { const l = w.toLowerCase(); return l.charAt(0).toUpperCase() + l.slice(1); };
const accWord = w => /ΕΥΣ$/.test(fold(w)) ? w.slice(0, -3) + 'ΕΑ' : /(Ο|Ό|Η|Ή|Α|Ά|Ε|Έ|Υ|Ύ)Σ$/.test(w) ? w.slice(0, -1) : w;
const titleWords = s => String(s || '').trim().split(/\s+/).filter(Boolean)
  .map(w => CITY_TITLE[fold(w)] || PAT[fold(w)] || (/^(ΚΑΙ|ΤΗΣ|ΤΟΥ|ΤΗΝ)$/.test(fold(w)) ? fold(w).toLowerCase() : tcase(w))).join(' ');
function docName(full) {
  let father = '';
  const fm = /^(.*?)\s+(?:ΤΟΥ|ΤΗΣ|του|της)\s+(.+)$/.exec(String(full || '').trim());
  if (fm) { full = fm[1]; father = titleWords(fm[2]); }
  const t = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (!t.length) return null;
  const first = t.slice(1).join(' '), fk = fold(first);
  const fem = !!FN_F[fk] || (!FN_M[fk] && !!first && !/[ΣΝΛΡ]$/.test(fk));
  const sur = fold(fem ? t[0] : accWord(t[0].toUpperCase()));
  const fn = first ? (FN_F[fk] || FN_M[fk] || first.split(/\s+/).map(x => tcase(fem ? x : accWord(x.toUpperCase()))).join(' ')) : '';
  return { fem, text: sur + (fn ? ' ' + fn : ''), father };
}
function docService(s) {
  const k = fold(s).replace(/[^Α-Ω0-9]/g, '');
  const hit = SERVICES.find(x => fold(x.name).replace(/[^Α-Ω0-9]/g, '') === k);
  if (hit) return hit.name;
  const u = fold(s).replace(/\s+/g, ' ').trim(); if (!u) return '';
  if (/^(ΥΔΝΣΗ|ΥΠΟΔ)/.test(u)) return 'Υδ/νση Τροχαίας Θες/νικης';
  let m;
  if ((m = /^(?:Τ\s*\.?\s*Τ\s*\.?|ΤΤ|ΤΜΗΜΑ\s+ΤΡΟΧΑΙΑΣ)\s+(.+)$/.exec(u))) return 'Τμήμα Τροχαίας ' + titleWords(m[1]);
  if ((m = /^(?:Α\s*\.?\s*Τ\s*\.?|ΑΤ|ΑΣΤΥΝΟΜΙΚΟ\s+ΤΜΗΜΑ)\s+(.+)$/.exec(u))) return 'Αστυνομικό Τμήμα ' + titleWords(m[1]);
  if ((m = /^ΥΠΟΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+(.+)$/.exec(u))) return 'Υποδιεύθυνση Τροχαίας ' + titleWords(m[1]);
  if ((m = /^ΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+(.+)$/.exec(u))) return 'Διεύθυνση Τροχαίας ' + titleWords(m[1]);
  return titleWords(s);
}
function splitAddr(a) {
  a = String(a || '').trim(); if (!a) return { street:'', num:'' };
  const fix = s => (s === s.toUpperCase() ? titleWords(s) : s);
  const m = /^(.*?)[\s,]+(\d+[Α-Ωα-ωA-Za-z]?(?:\s*[-–]\s*\d+)?)$/.exec(a);
  return m ? { street: fix(m[1]), num: m[2] } : { street: fix(a), num: '' };
}
let LOGO = null;
function logoBytes() {
  if (LOGO) return LOGO;
  const cv = document.createElement('canvas'); cv.width = 218; cv.height = 192;
  const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 218, 192); x.translate(109, 96);
  x.strokeStyle = '#123A9E'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 78, 0, 7); x.stroke();
  x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 66, 0, 7); x.stroke();
  x.fillStyle = '#123A9E'; x.beginPath();
  for (let i = 0; i < 16; i++) { const r = i % 2 ? 26 : 58, a = Math.PI * i / 8 - Math.PI / 2; x.lineTo(r * Math.cos(a), r * Math.sin(a)); }
  x.closePath(); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill();
  x.fillStyle = '#123A9E'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ΕΛ.ΑΣ.', 0, 1);
  LOGO = Uint8Array.from(atob(cv.toDataURL('image/png').split(',')[1]), ch => ch.charCodeAt(0));
  return LOGO;
}
function build(c, n, when) {
  const d = String(when || D.todayStr()), mm = d.slice(5, 7), yyyy = d.slice(0, 4);
  const LET = ['', 'Α', 'Β', 'Γ'][n] || '';
  const proto = String(c.protocol || '').trim(), nm = docName(c.name), svc = docService(c.service), ad = splitAddr(c.address);
  const street = ad.street || '________________________', num = ad.num || '____';
  const nameTxt = nm ? nm.text + ' του ' + (nm.father || '____________') : '______________________________ του ____________';
  const R = (t, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.sp ? `<w:spacing w:val="${o.sp}"/>` : ''}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''}${o.u ? '<w:u w:val="single"/>' : ''}${o.sup ? '<w:vertAlign w:val="superscript"/>' : ''}</w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
  const TAB = '<w:r><w:tab/></w:r>';
  const P = (runs, o = {}) => `<w:p><w:pPr>${o.tabs ? `<w:tabs>${o.tabs}</w:tabs>` : ''}<w:spacing w:before="${o.before || 0}" w:after="${o.after || 0}" w:line="${o.line || 276}" w:lineRule="auto"/>${o.ind ? `<w:ind ${o.ind}/>` : ''}${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}</w:pPr>${runs}</w:p>`;
  const TBL = (cols, cells) => `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid><w:tr>${cells.map((x, i) => `<w:tc><w:tcPr><w:tcW w:w="${cols[i]}" w:type="dxa"/></w:tcPr>${x}</w:tc>`).join('')}</w:tr></w:tbl>`;
  const IMG = '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="560000" cy="493000"/><wp:docPr id="1" name="Logo"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="560000" cy="493000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  const pr = o => (proto ? R(proto, o) : R('______________', o)) + (LET ? R(LET, { ...o, sup: true }) : '');
  const vdm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(c.vDate || '');
  const art = c.vArticle ? R(c.vArticle, {}) : R('____', {});
  const dt = vdm ? R(vdm[3] + '/' + vdm[2] + '/' + vdm[1], { b: true }) : R('____/____/________', { b: true });
  const st = c.vPlace ? R(c.vPlace, { b: true, i: true }) : R('________________________', { b: true, i: true });
  const sv = R(svc || '____________________', { b: true });
  const left = [
    P(IMG, { jc:'center', after:60 }),
    P(R('ΕΛΛΗΝΙΚΗ', { sz:21, sp:60 }) + TAB + R('ΔΗΜΟΚΡΑΤΙΑ', { sz:21, sp:60 }), { tabs:'<w:tab w:val="right" w:pos="4440"/>', line:250 }),
    P(R('ΕΛΛΗΝΙΚΗ', { sz:21, sp:60 }) + TAB + R('ΑΣΤΥΝΟΜΙΑ', { sz:21, sp:60 }), { tabs:'<w:tab w:val="right" w:pos="4440"/>', line:250 }),
    P(R('ΔΙΕΥΘΥΝΣΗ ΑΣΤΥΝ.   ΘΕΣ/ΝΙΚΗΣ', { sz:21, sp:30 }), { line:250 }),
    P(R('Α. Τ. ΚΑΛΑΜΑΡΙΑΣ', { b:true, u:true, sz:22, sp:20 }), { jc:'center', line:250, before:20 }),
    P(R('ΤΑΧ. Δ/ΝΣΗ : Ταξιαρχών 1', { sz:17 }), { ind:'w:left="100"', line:240 }),
    P(R('ΤΚ. 55132 Τηλ. 2310-029465,', { sz:18 }), { ind:'w:left="100"', line:240 }),
    P(R('Αρμόδιος: Αρχ/κας ΣΙΑΚΟΣ Φιλάρετος', { sz:21 }), { ind:'w:left="100"', line:250 }),
    P(R('Αριθ. Πρωτ : ', { b:true, u:true, sz:21 }) + pr({ b:true, u:true, sz:21 }), { ind:'w:left="100"', line:250 })
  ].join('');
  const right = [
    P(R('ΚΑΛΑΜΑΡΙΑ', { sz:23 }) + R('        / ' + mm + ' /' + yyyy, { sz:23 }), { jc:'right', before:40 }),
    P(R('ΠΡΟΣΚΛΗΣΗ', { b:true, u:true, sz:40, sp:20 }), { jc:'center', before:1250 })
  ].join('');
  const gender = nm && nm.fem ? 'Την κα' : 'Τον κ.', gen2 = nm && nm.fem ? 'στην' : 'στον';
  const body = P(
    R('Παρακαλούμε όπως εντός τριών (3) ημερών και κατά τις ώρες ') + R('09:00 έως 13:00', { i:true, u:true }) +
    R(' Προσέλθετε στο Α.Τ. ΚΑΛΑΜΑΡΙΑΣ οδό Ταξιαρχών 1, φέροντας την παρούσα και αποτανθείτε στον ') + R('Αρχ/κα ΣΙΑΚΟ Φιλάρετο', { sz:20 }) +
    R(' που ανέλαβε τη διεκπεραίωση της υποθέσεως σας, που αφορά παράβαση του άρθρου ') + art + R(' του Κ.Ο.Κ. που βεβαιώθηκε την ') + dt +
    R(' στην οδό ') + st + R(' από ') + sv +
    R('. Κατά την προσέλευση σας να φέρετε την αστυνομική σας ταυτότητα, τις άδειες οδηγήσεως και κυκλοφορίας καθώς και ΑΦΜ. Στοιχεία οχήματος ') + R(c.plate || '________', { b:true }),
    { ind:'w:firstLine="400"', line:300, jc:'both', before:40 });
  const noteL = [
    P(R('ΣΗΜΕΙΩΣΗ:', { b:true, u:true, sz:22 }), { ind:'w:left="400"', before:360 }),
    P(R('Η εξυπηρέτηση γίνεται ', { sz:21 }) + R('αποκλειστικά', { b:true, u:true, sz:21 }), { ind:'w:left="400"', line:260 }),
    P(R('κατόπιν ραντεβού', { b:true, u:true, sz:21 }) + R(' στο τηλ. 2310029465', { sz:21 }), { ind:'w:left="400"', line:260 })
  ].join('');
  const noteR = [P(R('Τ Ο', { sz:23, sp:80 }), { jc:'center', before:700 }), P(R('ΓΡ. ΠΑΡΑΒΑΣΕΩΝ', { sz:23 }), { jc:'center' })].join('');
  const recv = P(
    R('Στην Καλαμαριά την ____ του μήνα ______________ του έτους 202_ και ώρα ____:____ ο υπογεγραμμένος ________________________________ του Α.Τ. ΚΑΛΑΜΑΡΙΑΣ επέδωσε την υπ\'αριθμ. ') +
    pr({ b:true, u:true }) + R(' από ____/' + mm + '/' + yyyy + ' πρόσκληση του Α.Τ. ΚΑΛΑΜΑΡΙΑΣ ' + gen2 + ' ') + R(nameTxt, { b:true }) +
    R(' κάτοικο Καλαμαριάς οδό ') + R(street, { b:true }) + R(' αριθμ. ') + R(num, { b:true }) +
    R(' με την οποία καλείται να προσέλθει στο κατάστημα του Α.Τ. ΚΑΛΑΜΑΡΙΑΣ εντός τριών (3) ημερών και να αποτανθεί στον ') + R('Αρχ/κα ΣΙΑΚΟ Φιλάρετο', { sz:20 }) +
    R(' για υπόθεση που αφορά παράβαση του άρθρου ') + art + R(' του Κ.Ο.Κ. που βεβαιώθηκε την ') + dt +
    R(' στην οδό ') + st + R(' από ') + sv +
    R(' και μη ευρών αυτ__ επέδωσα την πρόσκληση στ____________________ ') + R('(Έγινε θυροκόλληση στη πόρτα της οικίας του).', { b:true, u:true }),
    { line:300, jc:'both', before:60 });
  const sig = t => P(R('Ο', { sz:22 }), { jc:'center', before:200, line:250 }) + P(R(t, { sz:22 }), { jc:'center', line:250 });
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>` +
    TBL([4600, 5606], [left, right]) +
    P(R('ΠΡΟΣ', { b:true, u:true, sz:24, sp:40 }), { jc:'center', before:300, after:160 }) +
    P(R(gender + ' ', {}) + R(nameTxt, { b:true }), { ind:'w:left="850"', before:60 }) +
    P(R('Οδός ') + R(street, { b:true }) + R(' αριθμ. ') + R(num, { b:true }), { ind:'w:left="850"', after:80 }) +
    body + TBL([6400, 3806], [noteL, noteR]) +
    P(R('ΑΠΟΔΕΙΚΤΙΚΟ', { b:true, u:true, sz:28, sp:20 }), { jc:'center', before:1500, after:60 }) + recv +
    P(R('Για βεβαίωση συντάχθηκε το παρόν και υπογράφεται ως ακολούθως.'), { ind:'w:left="400"', before:240, after:120 }) +
    TBL([3400, 3400, 3406], [sig('ΠΑΡΑΛΑΒΩΝ'), sig('ΜΑΡΤΥΡΑΣ'), sig('ΕΠΙΔΟΥΣ')]) + P(R('', { sz:2 })) +
    `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="680" w:right="850" w:bottom="560" w:left="850" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="el-GR" w:eastAsia="el-GR" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
  const rl = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const dr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.png"/></Relationships>`;
  return zipStore([['[Content_Types].xml', u8s(ct)], ['_rels/.rels', u8s(rl)], ['word/document.xml', u8s(doc)], ['word/styles.xml', u8s(styles)], ['word/_rels/document.xml.rels', u8s(dr)], ['word/media/logo.png', logoBytes()]]);
}
async function send(c, n, when) {
  const bytes = build(c, n, when || D.todayStr());
  const fname = 'PROSKLISI_' + n + '_' + String(c.plate || 'draft').replace(/[^Α-ΩA-Z0-9]/gi, '') + '.docx';
  const blob = new Blob([bytes], { type: MIME });
  const file = typeof File === 'function' ? new File([blob], fname, { type: MIME }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Πρόσκληση ' + n + 'ης ' + (c.plate || '') }); return true; }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = fname; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  return true;
}
return { build, send, docName, docService, splitAddr, crc32, u8s };
})();