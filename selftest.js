/* Αυτοέλεγχος ενοτήτων, δεδομένων, ημερομηνιών, parser, διεύθυνσης, πρόσκλησης, εκτύπωσης, UI. */
window.troxoSelfTest = (() => {
'use strict';
return function run() {
  const A = window.TROXO_APP, D = window.TROXO_DATES, FL = window.TROXO_FLOW,
        P = window.OcrParser, DX = window.TROXO_DOCX, T = window.TROXO, PR = window.TROXO_PRINT;
  const R = [];
  const ok = (n, c, d) => R.push({ name:n, pass:!!c, detail:d || '' });
  const eq = (n, a, b) => ok(n, a === b, 'αναμενόταν ' + JSON.stringify(b) + ', βρέθηκε ' + JSON.stringify(a));
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  ok('dates.js', !!D); ok('flow.js', !!FL); ok('app.js', !!A);
  ok('parser.js', !!P); ok('docx.js', !!DX);
  ok('Προσαρμογέας data.js', !!T, (window.TROXO_ERROR || 'OK'));
  if (!A || !D || !FL) return finish(R, $, esc);

  const { todayStr, plus, iso, easter, isHoliday, isNonWorking, addDays, autoPrefix, splitProtocol, yy2, protoYears, PROTO_PREFIXES } = D;
  const base = A.baseArticle, normPlate = A.normPlate;
  const Y = yy2(todayStr());

  ok('violations.js φορτώθηκε', (() => { try { return typeof data !== 'undefined' && Array.isArray(data); } catch (e) { return false; } })());
  ok('services.js φορτώθηκε', !!(window.TROXO_SERVICES && window.TROXO_SERVICES.list.length));
  ok('services-data.js φορτώθηκε', !!(window.TROXO_SERVICES_EXTRA && window.TROXO_SERVICES_EXTRA.list.length));
  eq('Κατάλογος παραβάσεων', A.CATALOG.length, 237);
  eq('Κατηγορίες', A.CATS.length, 12);
  eq('Υπηρεσίες μετά τη συγχώνευση', A.SERVICES.length, 129);
  eq('Νέες από συγχώνευση', (T && T.merged) || 0, 90);
  eq('Ενότητες νομών', A.SVC_INDEX.length, 52);
  ok('Έκδοση δεδομένων', !!(T && T.dataVersion && T.dataVersion !== '—'), T && T.dataVersion);
  ok('Χωρίς διπλότυπες υπηρεσίες', new Set(A.SERVICES.map(s => A.fold(s.name))).size === A.SERVICES.length);
  ok('Χωρίς κενά στα άκρα', A.SERVICES.every(s => s.name === s.name.trim() && s.nomos === s.nomos.trim()));
  ok('«Δεν αναγράφεται» → κενό', A.SERVICES.every(s => !/δεν\s+αναγραφεται/i.test(s.addr) && !/δεν\s+αναγραφεται/i.test(s.tk)));
  ok('URL χωρίς κενά', A.SVC_INDEX.every(x => x.url === x.url.trim()));
  eq('Καλαμαριά στη γενική', A.CITY_TITLE['ΚΑΛΑΜΑΡΙΑΣ'], 'Καλαμαριάς');
  eq('Θέρμης στη γενική', A.CITY_TITLE['ΘΕΡΜΗΣ'], 'Θέρμης');

  eq('Πάσχα 2024', iso(easter(2024)), '2024-05-05');
  eq('Πάσχα 2025', iso(easter(2025)), '2025-04-20');
  eq('Πάσχα 2026', iso(easter(2026)), '2026-04-12');
  ok('Καθαρά Δευτέρα 2026', isHoliday('2026-02-23'));
  ok('Μ. Παρασκευή 2026', isHoliday('2026-04-10'));
  ok('Αγ. Πνεύματος 2026', isHoliday('2026-06-01'));
  ok('28ης Οκτωβρίου', isHoliday('2026-10-28'));
  ok('Κυριακή αργία', isNonWorking('2026-11-29'));
  ok('Σάββατο αργία', isNonWorking('2026-11-28'));
  ok('Καθημερινή εργάσιμη', !isNonWorking('2026-11-27'));
  eq('Παρασκευή +1 → Δευτέρα', addDays('2026-11-27', 1), '2026-11-30');
  eq('10ήμερο από Δευτέρα', addDays('2026-11-16', 10), '2026-11-26');
  eq('Παραμονή Χριστουγέννων +1', addDays('2026-12-24', 1), '2026-12-28');
  eq('Λήξη αφαίρεσης 30 ημ.', addDays('2026-11-02', 30), '2026-12-02');

  eq('24§9αγ → 24', base('24§9αγ'), '24');
  eq('38§2ιστ → 38', base('38§2ιστ'), '38');
  eq('90§3-4 (Ε3-Β) → 90', base('90§3-4 (Ε3-Β)'), '90');
  eq('110§4β → 110', base('110§4β'), '110');
  eq('ν.3446 → κενό', base('ν.3446/2006 §1.2α'), '');
  eq('ΠΔ 237/86 → κενό', base('ΠΔ 237/86'), '');
  eq('ΚΥΑ → κενό', base('ΚΥΑ 43500/5691/2002'), '');
  eq('27Α ν.4784 → κενό', base('27Α ν.4784/2021'), '');
  eq('Συχνές: ταχύτητα', (A.FREQ_MAP['Υπερβολική ταχύτητα'] || {}).article, '24');
  eq('Συχνές: μέθη', (A.FREQ_MAP['Μέθη'] || {}).article, '46');
  eq('Συχνές: ΚΤΕΟ', (A.FREQ_MAP['ΚΤΕΟ'] || {}).article, '90');
  eq('Συχνές: στάθμευση', (A.FREQ_MAP['Στάθμευση'] || {}).article, '38');
  eq('Συχνές: διόδια → κενό', (A.FREQ_MAP['Διόδια'] || {}).article, '');
  ok('Μενού: χωρίς κάρτα συχών', !document.querySelector('#freqList') && !document.querySelector('#catCount'));
  ok('Dropdown: συχνές + Άλλο', document.querySelectorAll('#fViol option').length === A.VIOL.length + 2);

  eq('κράνος οδηγός → 79', (A.searchCatalog('κρανος οδηγος', '', 1)[0] || {}).id, 79);
  eq('ράμπα ΑμεΑ → 2', (A.searchCatalog('ραμπα αμεα', '', 1)[0] || {}).id, 2);
  eq('ΛΕΑ → 58', (A.searchCatalog('λεα', '', 1)[0] || {}).id, 58);
  eq('ζώνη οδηγός → 104', (A.searchCatalog('ζωνη οδηγος', '', 1)[0] || {}).id, 104);
  eq('βυτιοφόρο συνοδευτικά → 209', (A.searchCatalog('βυτιοφορο καυσιμα χωρις συνοδευτικα', '', 1)[0] || {}).id, 209);
  ok('Άρθρο χωρίς §: 249αγ', A.searchCatalog('249αγ', '', 1).length === 1);
  ok('Υποτροπή μόνο όταν ζητηθεί', (A.searchCatalog('λεα 3η υποτροπη', '', 1)[0] || {}).cat === 'υποτροπή');
  ok('Φίλτρο κατηγορίας', A.searchCatalog('', 'δίκυκλα', 60).every(v => v.cat === 'δίκυκλα'));
  ok('Ποινικά σημειωμένα', A.CATALOG.filter(v => v.criminal).length >= 15);
  ok('Κάθε κατηγορία μη κενή', A.CATS.every(c => A.CATALOG.some(v => v.cat === c)));

  const freq = A.frequentServices(5);
  ok('Συχνές υπηρεσίες: 1–5', freq.length >= 1 && freq.length <= 5, freq.length + '');
  ok('Πρώτη η Υποδιεύθυνση Τροχαίας Θεσσαλονίκης', /ΥΠΟΔΙΕΥΘΥΝΣΗ ΤΡΟΧΑΙΑΣ ΘΕΣΣΑΛΟΝΙΚΗΣ/.test(A.fold(freq[0].name)));
  ok('Χωρίς chips κατηγοριών στην υπηρεσία', !document.querySelector('#svcSug .chips'));
  ok('ΑΤ Θέρμης διατηρήθηκε', A.SERVICES.some(s => s.name === 'Αστυνομικό Τμήμα Θέρμης'));
  ok('ΑΤ Ωραιοκάστρου διατηρήθηκε', A.SERVICES.some(s => s.name === 'Αστυνομικό Τμήμα Ωραιοκάστρου'));
  ok('ΤΤ Κω προστέθηκε', A.SERVICES.some(s => s.name === 'Τμήμα Τροχαίας Κω'));
  ok('Αναζήτηση ΘΕΡ → Θέρμης', A.searchServices('ΘΕΡ', 8).rows.some(r => r.name === 'Τμήμα Τροχαίας Θέρμης'));
  ok('Έβρος → σύνδεσμος ενότητας', A.searchServices('ΕΒΡΟΥ', 8).links.length > 0);

  const mkc = o => A.migrate({ id:A.uid(), plate:'ΑΒΕ1234', name:'ΔΟΚΙΜΗ', receivedDate:'2026-11-01', docType:'Κλήση', removalDays:0, ...o });
  eq('Χωρίς τηλέφωνο → search', mkc({}).state, 'search');
  eq('Με τηλέφωνο → to_call', mkc({ phone:'6971234567' }).state, 'to_call');
  eq('Ραντεβού σήμερα', mkc({ phone:'6971234567', appts:[{ b:todayStr(), d:todayStr(), s:'call', res:'' }], dates:{ appt:todayStr() } }).state, 'appointment');
  eq('POL αφαίρεσης', mkc({ removalDays:30, dates:{ susp:plus(todayStr(), -2) } }).state, 'pol_rem');
  eq('Προς απόδοση', mkc({ removalDays:10, dates:{ susp:plus(todayStr(), -20), polRem:plus(todayStr(), -19) } }).state, 'to_return');
  eq('Ολοκληρωμένη', mkc({ dates:{ closed:todayStr() } }).state, 'closed');
  eq('1ο 10ήμερο', mkc({ dates:{ inv1Create:plus(todayStr(), -5), inv1Send:plus(todayStr(), -5), inv1Proof:plus(todayStr(), -2), inv1Res:'ok' } }).state, 'inv1_wait');
  const full = { inv1Create:'2026-08-01', inv1Send:'2026-08-01', inv1Proof:'2026-08-03', inv1Res:'ok', inv2Create:'2026-08-14', inv2Send:'2026-08-14', inv2Proof:'2026-08-17', inv2Res:'ok', inv3Create:'2026-08-28', inv3Send:'2026-08-28', inv3Proof:'2026-09-01', inv3Res:'ok' };
  eq('3ο 10ήμερο κλήση → διαβίβαση', mkc({ dates:{ ...full } }).state, 'transmittal');
  eq('3ο 10ήμερο απόφαση → μήνυση', mkc({ docType:'Απόφαση', dates:{ ...full } }).state, 'complaint');
  eq('Ξένο δίπλωμα χωρίς POL', mkc({ removalDays:30, removalWhat:'foreign', dates:{ susp:plus(todayStr(), -2) } }).state, 'suspended');

  eq('Ιεραρχία: ραντεβού πρώτο', FL.GRP[0][0], 'appt');
  eq('Ιεραρχία: έναρξη δεύτερο', FL.GRP[1][0], 'start');
  ok('Έναρξη πριν τα διαβιβαστικά', FL.GRP.findIndex(x => x[0] === 'start') < FL.GRP.findIndex(x => x[0] === 'close'));
  ok('Αποδεικτικό πριν την αποστολή', FL.GRP.findIndex(x => x[0] === 'proof') < FL.GRP.findIndex(x => x[0] === 'send'));
  ok('Έναρξη: παλαιότερα πρώτα', FL.groupSort('start')(mkc({ receivedDate:plus(todayStr(), -20) }), mkc({ receivedDate:plus(todayStr(), -1) })) < 0);
  const p1 = mkc({ dates:{ inv1Create:'2026-01-01', inv1Send:'2026-01-01', inv1Proof:plus(todayStr(), -16), inv1Res:'ok' } });
  const p2 = mkc({ dates:{ inv1Create:'2026-01-01', inv1Send:'2026-01-01', inv1Proof:plus(todayStr(), -3), inv1Res:'ok' } });
  ok('Αποδεικτικό: περισσότερες ημέρες πρώτα', FL.groupSort('proof')(p1, p2) < 0);

  eq('Λατινικά → ελληνικά', normPlate('abe-1234'), 'ΑΒΕ1234');
  eq('O → Ο', normPlate('abo-1234'), 'ΑΒΟ1234');
  ok('Έγκυρη μορφή', /^[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ]{3}[0-9]{4}$/.test(normPlate('ΙΚΑ2846')));
  ok('Απαγορευμένα γράμματα', !/^[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ]{3}[0-9]{4}$/.test(normPlate('ΓΔΘ1234')));

  eq('3 ψηφία → 2515/11', autoPrefix('451', Y), '2515/11-' + Y + '/');
  eq('2 ψηφία → 2517/4', autoPrefix('45', Y), '2517/4-' + Y + '/');
  eq('045 → 3 ψηφία', autoPrefix('045', Y), '2515/11-' + Y + '/');
  eq('04 → 2 ψηφία', autoPrefix('04', Y), '2517/4-' + Y + '/');
  eq('1 ψηφίο → καμία πρόταση', autoPrefix('7', Y), '');
  eq('4 ψηφία → καμία πρόταση', autoPrefix('1234', Y), '');
  eq('Αρχικά μηδενικά διατηρούνται', splitProtocol('2515/11-' + Y + '/045').num, '045');
  eq('Μόνο 2 προθέματα', PROTO_PREFIXES(Y).length, 2);
  eq('Μόνο τρέχον έτος', protoYears().length, 1);
  eq('Έτος από σημερινή ημερομηνία', protoYears()[0], Y);
  eq('Αποθηκευμένο πρωτόκολλο δεν αλλάζει', A.migrate({ id:'x', plate:'ΙΚΑ2846', name:'ΔΟΚΙΜΗ', protocol:'2515/11-26/451', receivedDate:'2026-12-30' }).protocol, '2515/11-26/451');

  if (P) {
    const F = s => P.toForm(P.parseDocument(s));
    const Art = s => F(s).vArticle || '';
    eq('«άρθρο 24»', Art('κατά παράβαση του άρθρο 24 του ΚΟΚ'), '24');
    eq('«άρθρ. 38»', Art('κατά παράβαση του άρθρ. 38 του ΚΟΚ'), '38');
    eq('«αρ. 16»', Art('παράβαση αρ. 16 του ΚΟΚ'), '16');
    eq('«αρ.16» χωρίς κενό', Art('παράβαση αρ.16 του ΚΟΚ'), '16');
    eq('«των άρθρων 24 και 38»', Art('των άρθρων 24 και 38 του ΚΟΚ'), '24');
    eq('«2459αγ του ΚΟΚ»', Art('κατά παράβαση 2459αγ του ΚΟΚ'), '24');
    eq('«249αγ του ΚΟΚ»', Art('κατά παράβαση 249αγ του ΚΟΚ'), '24');
    ok('Δεν αρπάζει τυχαίο 4ψήφιο', Art('αριθμ. πρωτ. 2459αγ κάποια άλλη αναφορά') === '');
    const Pl = s => F(s).vPlace || '';
    ok('Ολόκληρη ολογράφως οδός', Pl('στην 39+370 χ/θ της Παλαιάς Εθνικής Οδού Θεσσαλονίκης - Καβάλας διαπιστώθηκε').includes('Παλαιάς Εθνικής Οδού Θεσσαλονίκης - Καβάλας'));
    ok('Π.Ε.Ο. με τόνους', Pl('στην 39+370 χ/θ της Π.Ε.Ο. Λάρισας - Βόλου, διαπιστώθηκε').includes('Λάρισας - Βόλου'));
    ok('39ο χλμ.', /39ο χλμ\./.test(Pl('στο 39ο χλμ. της Ε.Ο. Θεσσαλονίκης - Σερρών διαπιστώθηκε')));
    ok('Ν.Ε.Ο.', Pl('στο 12+500 χ/θ της Ν.Ε.Ο. Αθηνών - Λαμίας διαπιστώθηκε').includes('Ν.Ε.Ο.'));
    ok('Π.Α.Θ.Ε. με τελική τελεία', Pl('στην 90+100 χ/θ της Π.Α.Θ.Ε. διαπιστώθηκε').includes('Π.Α.Θ.Ε.'));
    ok('Ε.Ο. στο τέλος με τελεία', /Ε\.Ο\.$/.test(Pl('στο 13ο χλμ. της Ε.Ο. διαπιστώθηκε')));
    ok('Αστική οδός', Pl('στην οδό Ταξιαρχών 1, Καλαμαριά').includes('Ταξιαρχών 1'));
    ok('Όχι ΑΜΕΣΑ → Α.Μ.', !Pl('ΤΜΗΜΑ ΚΑΛΑΜΑΡΙΑΣ προβείτε ΑΜΕΣΑ στην αφαίρεση 39+370 χ/θ').includes('Α.Μ.'));
    ok('OCR ×/θ → χ/θ', Pl('στην 39+370 ×/θ της Π.Ε.Ο. Λάρισας - Βόλου, διαπιστώθηκε').includes('χ/θ'));
    eq('OCR συς → στις', F('συς 28/09/2026 και ώρα 14:00').vDate, '2026-09-28');
    eq('«βεβαιώθηκε την»', F('η παράβαση βεβαιώθηκε την 28/09/2026 και ώρα 14:00').vDate, '2026-09-28');
    eq('«στις»', F('στις 28/09/2026 και ώρα 14:00').vDate, '2026-09-28');
    eq('Πρόστιμο', F('επιβάλλεται διοικητικό πρόστιμο 350 ευρώ').fine, '350');
    eq('Απόφαση', F('διοικητική απόφαση επιβολής προστίμου').docType, 'Απόφαση');
    eq('Ημέρες αριθμητικά', F('αφαίρεση της άδειας ικανότητας οδήγησης για 40 ημέρες').removalDays, 40);
    eq('Σύντομη μορφή ΤΤ', F('ΤΤ ΘΕΡΜΗΣ ΠΡΟΣ ΑΣΤΥΝΟΜΙΚΟ ΤΜΗΜΑ ΚΑΛΑΜΑΡΙΑΣ').service, 'Τμήμα Τροχαίας Θέρμης');
    eq('Σύντομη μορφή ΑΤ', F('ΑΤ ΩΡΑΙΟΚΑΣΤΡΟΥ ΠΡΟΣ ΑΣΤΥΝΟΜΙΚΟ ΤΜΗΜΑ ΚΑΛΑΜΑΡΙΑΣ').service, 'Αστυνομικό Τμήμα Ωραιοκάστρου');
    eq('Αποστολέας πάνω από το ΠΡΟΣ', F('ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΛΗΤΗΣ ΠΡΟΣ ΑΣΤΥΝΟΜΙΚΟ ΤΜΗΜΑ ΚΑΛΑΜΑΡΙΑΣ κοινοποίηση ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΒΟΛΟΥ').service, 'Τμήμα Τροχαίας Λητής');

    /* --- ΔΙΕΥΘΥΝΣΗ ΚΑΤΟΙΚΙΑΣ: οι 5 αιτίες απώλειας --- */
    const Ad = s => F(s).address || '';
    eq('Διεύθυνση: κλασική με «οδός»', Ad('με στοιχεία ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος του Νικολάου, κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22, περιφέρεια δικαιοδοσίας σας'), 'Φιλαδελφείας 22');
    eq('Διεύθυνση: τελεία «Αγ.»', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Κουφαλίων, οδός Αγ. Αθανασίου 33, περιφέρεια'), 'Αγ. Αθανασίου 33');
    eq('Διεύθυνση: τελεία «Λ.»', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Κομοτηνής, οδός Λ. Δημοκρατίας 3'), 'Λ. Δημοκρατίας 3');
    eq('Διεύθυνση: τελεία «Πλ.»', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Ρόδου, οδός Πλ. Ελευθερίας 1'), 'Πλ. Ελευθερίας 1');
    eq('Διεύθυνση: χωρίς λέξη-κλειδί', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος του Νικολάου, Φιλαδελφείας 22, Καλαμαριά'), 'Φιλαδελφείας 22');
    eq('Διεύθυνση: παρεμβολή «αριθ.»', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Καλαμαριάς, οδός Φιλαδελφείας αριθ. 22'), 'Φιλαδελφείας 22');
    eq('Διεύθυνση: παρεμβολή «αρ.»', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Καλαμαριάς, οδός Φιλαδελφείας αρ. 22'), 'Φιλαδελφείας 22');
    eq('Διεύθυνση: προσπέραση νομού', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Καλαμαριάς Θεσσαλονίκης, Ανδρούτσου 9'), 'Ανδρούτσου 9');
    eq('Διεύθυνση: χωρίς ιδιοκτήτη-άγκιστρο', Ad('κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22, περιφέρεια'), 'Φιλαδελφείας 22');
    eq('Διεύθυνση: αριθμός με γράμμα', Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, κάτοικος Σίνδου, οδός Πατριάρχου Γρηγορίου Ε΄ 1Β'), 'Πατριάρχου Γρηγορίου Ε΄ 1Β');
    const far = 'ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος του Νικολάου, ' + 'οδηγός του υπ αριθ. ΙΚΑ-2846 Ι.Χ.Ε. αυτοκινήτου, '.repeat(14) + 'κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22';
    eq('Διεύθυνση: μακρινό παράθυρο (>420)', Ad(far), 'Φιλαδελφείας 22');
    const passA = 'ιδιοκτήτη ΕΥΦΡΑΙΜΙΑΔΗΣ Ευάγγελος του Νικολάου, κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22, περιφέρεια';
    const passB = 'ιδιοκτήτη ΕΥΦΡΑΙΜΙΑΔΗΣ Ευάγγελος του Νικολάο, κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22, περιφέρεια';
    const two = P.parseDocument(passA + '\n\n' + passB);
    eq('Διεύθυνση: επιβιώνει όταν διαφωνούν τα ονόματα', P.toForm(two).address, 'Φιλαδελφείας 22');
    ok('Διεύθυνση: δεν αρπάζει ημερομηνία', !/\d{1,2}\/\d{1,2}/.test(Ad('ιδιοκτήτη ΠΑΠΑΔΟΠΟΥΛΟΣ Γεώργιος, στις 28/09/2026 και ώρα 14:00 διαπιστώθηκε')));

    const FIX = 'ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΒΟΛΟΥ ΠΡΟΣ ΑΣΤΥΝΟΜΙΚΟ ΤΜΗΜΑ ΚΑΛΑΜΑΡΙΑΣ την υπ\' αριθ. 625300252250 από 28/09/2026 πράξη βεβαίωσης, καθότι ο οδηγός του υπ\' αριθ. ΒΟΟ-5701 Ι.Χ.Ε. αυτοκινήτου με στοιχεία ιδιοκτήτη ΕΥΦΡΑΙΜΙΑΔΗΣ Ευάγγελος του Νικολάου, κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22, στις 28/09/2026 και ώρα 14:00 στην 39+370 χ/θ της Π.Ε.Ο. Λάρισας - Βόλου διαπιστώθηκε να κινείται με ταχύτητα 88 χ/ω αντί του ανώτατου επιτρεπόμενου ορίου των 50 χ/ω, κατά παράβαση του άρθρου 24ς9αγ. προβείτε ΑΜΕΣΑ στην αφαίρεση της άδειας ικανότητας οδήγησης για τριάντα (30) ημέρες. παρακαλούμε για την εφαρμογή των διατάξεων 169 Π.Κ. (απείθεια).';
    const f = F(FIX);
    eq('Πινακίδα', f.plate, 'ΒΟΟ5701');
    eq('Άρθρο βασικό', f.vArticle, '24');
    eq('Ημέρες ολογράφως', f.removalDays, 30);
    eq('Υπηρεσία ανάθεσης', f.service, 'Τμήμα Τροχαίας Βόλου');
    eq('Τόπος', f.vPlace, '39+370 χ/θ της Π.Ε.Ο. Λάρισας - Βόλου');
    eq('Διεύθυνση', f.address, 'Φιλαδελφείας 22');
    ok('Πατρώνυμο χωρίς τόνους', /ΤΟΥ ΝΙΚΟΛΑΟΥ/.test(f.name || ''), f.name);
    ok('Πατρώνυμο αναγνωρίζεται από το flow', FL.hasPatronymic(f.name));
    ok('169 → μήνυση', f.endRoute === 'complaint');
    ok('Δεν αγγίζει το πρωτόκολλό μας', f.protocol === undefined);
    const t2 = P.parseDocument(FIX + '\n\n' + FIX);
    eq('Ψηφοφορία περασμάτων', t2.passes, 2);
    eq('Ψηφοφορία: ίδια πινακίδα', P.toForm(t2).plate, 'ΒΟΟ5701');
    eq('Ψηφοφορία: ίδια διεύθυνση', P.toForm(t2).address, 'Φιλαδελφείας 22');
  }

  const fullC = { plate:'ΒΟΟ5701', name:'ΕΥΦΡΑΙΜΙΑΔΗΣ ΕΥΑΓΓΕΛΟΣ ΤΟΥ ΝΙΚΟΛΑΟΥ', protocol:'2515/11-26/451', address:'Φιλαδελφείας 22', service:'ΤΤ ΒΟΛΟΥ', vDate:'2026-09-28', vPlace:'39+370 χ/θ', vArticle:'24' };
  eq('Πλήρης → 0 ελλείψεις', FL.inviteMissing(fullC).length, 0);
  ok('Χωρίς πρωτόκολλο → επισημαίνεται', FL.inviteMissing({ ...fullC, protocol:'' }).length === 1);
  ok('Χωρίς πατρώνυμο → επισημαίνεται', FL.inviteMissing({ ...fullC, name:'ΕΥΦΡΑΙΜΙΑΔΗΣ ΕΥΑΓΓΕΛΟΣ' }).some(x => /Πατρώνυμο/.test(x)));
  ok('Πατρώνυμο με τόνο αναγνωρίζεται', FL.hasPatronymic('ΠΑΠΑΔΟΠΟΥΛΟΣ ΓΕΩΡΓΙΟΣ ΤΟΥ ΝΙΚΟΛΆΟΥ'));
  if (DX) {
    eq('Υπηρεσία τονισμένα', DX.docService('ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ ΘΕΡΜΗΣ'), 'Τμήμα Τροχαίας Θέρμης');
    eq('ΤΤ ΘΕΡΜΗΣ', DX.docService('ΤΤ ΘΕΡΜΗΣ'), 'Τμήμα Τροχαίας Θέρμης');
    eq('Τ.Τ. ΘΕΡΜΗΣ', DX.docService('Τ.Τ. ΘΕΡΜΗΣ'), 'Τμήμα Τροχαίας Θέρμης');
    const d1 = DX.build(fullC, 1, '2026-11-27'), d2 = DX.build(fullC, 2, '2026-11-27'), d3 = DX.build(fullC, 3, '2026-11-27');
    ok('ZIP υπογραφή', d1[0] === 0x50 && d1[1] === 0x4b && d1[2] === 3 && d1[3] === 4);
    ok('Μέγεθος', d1.length > 4000, d1.length + ' bytes');
    ok('1η ≠ 2η (ολόκληρο αρχείο)', DX.crc32(d1) !== DX.crc32(d2));
    ok('2η ≠ 3η (ολόκληρο αρχείο)', DX.crc32(d2) !== DX.crc32(d3));
    const n1 = DX.build({ ...fullC, protocol:'' }, 1, '2026-11-27'), n2 = DX.build({ ...fullC, protocol:'' }, 2, '2026-11-27');
    ok('Χωρίς πρωτόκολλο παράγεται έγγραφο', n1.length > 4000);
    ok('Χωρίς πρωτόκολλο: Α ≠ Β', DX.crc32(n1) !== DX.crc32(n2));
    eq('CRC32', DX.crc32(DX.u8s('123456789')), 0xCBF43926);
  }

  if (PR) {
    const demo = [
      { name:'ΝΙΚΟΛΑΟΥ ΔΗΜΗΤΡΙΟΣ ΤΟΥ ΧΡΗΣΤΟΥ', plate:'ΑΒΕ1234' },
      { name:'ΑΘΑΝΑΣΙΟΥ ΧΡΗΣΤΟΣ', plate:'ΙΚΑ2846' },
      { name:'ΒΑΣΙΛΕΙΟΥ ΕΛΕΝΗ', plate:'ΜΝΗ7315' },
      { name:'ΑΘΑΝΑΣΙΟΥ ΑΙΚΑΤΕΡΙΝΗ', plate:'ΡΥΧ6273' }
    ];
    const sorted = PR.collate(demo).map(c => PR.surname(c.name));
    eq('Εκτύπωση: αλφαβητική σειρά επωνύμων', sorted.join('|'), 'ΑΘΑΝΑΣΙΟΥ|ΑΘΑΝΑΣΙΟΥ|ΒΑΣΙΛΕΙΟΥ|ΝΙΚΟΛΑΟΥ');
    eq('Εκτύπωση: δευτερεύον κριτήριο όνομα', PR.collate(demo)[0].name, 'ΑΘΑΝΑΣΙΟΥ ΑΙΚΑΤΕΡΙΝΗ');
    eq('Επώνυμο αγνοεί πατρώνυμο', PR.surname('ΠΑΠΑΔΟΠΟΥΛΟΣ ΓΕΩΡΓΙΟΣ ΤΟΥ ΝΙΚΟΛΑΟΥ'), 'ΠΑΠΑΔΟΠΟΥΛΟΣ');
    const p61 = PR.plan(61);
    eq('Εκτύπωση: 61 → 3 φύλλα', p61.pages, 3);
    ok('Εκτύπωση: κάθε φύλλο γεμάτο', p61.sheets.every(s => (s.count + s.blanks) * s.rowH >= 160));
    ok('Εκτύπωση: χωρίς κενές γραμμές σε πλήθος δεδομένων', p61.sheets.every(s => s.blanks === 0));
    eq('Εκτύπωση: άθροισμα εγγραφών', p61.sheets.reduce((s, x) => s + x.count, 0), 61);
    const p5 = PR.plan(5);
    ok('Λίγες εγγραφές: συμπλήρωση φύλλου', (p5.sheets[0].count + p5.sheets[0].blanks) * p5.sheets[0].rowH >= 150);
    ok('Κενή λίστα: 1 φύλλο', PR.plan(0).pages === 1);
  }

  const c0 = A.cases.find(c => c.state !== 'closed');
  if (c0) {
    const pv = A.view, pi = A.openId;
    A.view = 'case'; A.openId = c0.id; A.render();
    ok('Κάρτα: χωρίς κουτί ελλείψεων', !$('#caseBody').innerHTML.includes('Λείπουν για την πρόσκληση'));
    A.view = pv; A.openId = pi; A.render();
    A.openForm(c0.id, true);
    eq('Υπενθυμίσεις ανά πεδίο', document.querySelectorAll('#caseForm .fhint').length, 8);
    const opts = [...document.querySelectorAll('#caseForm select[name=protocolPrefix] option')].filter(o => o.value);
    ok('Πρωτόκολλο: 2 προθέματα (+ αποθηκευμένο)', opts.length >= 2 && opts.length <= 3, opts.length + '');
    ok('Τρέχον έτος στα προθέματα', opts.some(o => o.value.includes('-' + Y + '/')));
    $('#dlgForm').close();
    A.openForm(null);
    ok('Νέα υπόθεση: καμία υπενθύμιση', [...document.querySelectorAll('#caseForm .fhint')].every(h => h.hidden));
    $('#dlgForm').close();
  }

  const rt = JSON.parse(JSON.stringify(A.cases)).map(A.migrate);
  eq('Round-trip πλήθος', rt.length, A.cases.length);
  ok('Round-trip ημέρες', rt.every((c, i) => c.removalDays === A.cases[i].removalDays));
  ok('Round-trip «Προς αφαίρεση»', rt.every((c, i) => c.removalWhat === A.cases[i].removalWhat));
  ok('Round-trip πρωτόκολλα', rt.every((c, i) => c.protocol === A.cases[i].protocol));
  ok('Round-trip διευθύνσεις', rt.every((c, i) => c.address === A.cases[i].address));

  return finish(R, $, esc);
};
function finish(R, $, esc) {
  const p = R.filter(r => r.pass).length;
  const sum = $('#diagSum'), out = $('#diagOut');
  if (sum) { sum.textContent = p + '/' + R.length + ' επιτυχημένα' + (p === R.length ? ' ✓' : ' — ΠΡΟΒΛΗΜΑ'); sum.style.color = p === R.length ? 'var(--green)' : 'var(--red)'; }
  if (out) out.innerHTML = R.map(r => `<div class="${r.pass ? 'ok' : 'fail'}">${r.pass ? '✓' : '✕'} ${esc(r.name)}${r.detail ? ' — ' + esc(r.detail) : ''}</div>`).join('');
  return p === R.length;
}
})();