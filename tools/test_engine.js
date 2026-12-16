// test delle funzioni pure di Big Money.
// Uso: python3 tools/extract_engine.py app/src/main/assets/index.html tools/engine.js
//      node tools/test_engine.js
const assert = require('assert');
const e = require('./engine.js');
let passati = 0;
function t(nome, fn) {
  try { fn(); passati++; console.log('ok   ' + nome); }
  catch (err) { console.error('FAIL ' + nome + ': ' + err.message); process.exitCode = 1; }
}
function statoSeed() { return e.migrate(JSON.parse(JSON.stringify(e.SEED))); }
// stato minimo ma completo: migrate() si aspetta months già presente
function statoVuoto() { return e.migrate({ months: Array.from({ length: 12 }, () => []), spese: [] }); }
// stato con una sola attività a gennaio: i mesi devono essere 12, altrimenti migrate() li butta e riparte dal seed
function statoCon(c) { const m = Array.from({ length: 12 }, () => []); m[0] = [c]; return e.migrate({ months: m, spese: [] }); }

t('conto a mano: 100 ore a 30 euro, rivalsa in fattura, bollo al committente', () => {
  // 100 ore x 30 euro = 3.000 di compenso. Reddito: 3.000 x 0,78 = 2.340.
  // Contributo soggettivo: 2.340 x 0,16 = 374,40. Imposta: (2.340 - 374,40) x 0,15 = 294,84.
  // A tuo carico: 374,40 + 294,84 = 669,24. Netto: 3.000 - 669,24 = 2.330,76.
  // In fattura: 3.000 + 4% di rivalsa (120) + 2 euro di bollo = 3.122.
  const s = statoCon({ name: 'Tizio', rate: '30', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '100' } });
  const y = e.yearCalc(s);
  assert.strictEqual(Math.round(y.compenso * 100), 300000);
  assert.strictEqual(Math.round(y.enpapi * 100), 37440);
  assert.strictEqual(Math.round(y.sostitutiva * 100), 29484);
  assert.strictEqual(Math.round(y.totTasse * 100), 66924);
  assert.strictEqual(Math.round(y.netto * 100), 233076);
  assert.strictEqual(Math.round(y.fatturato * 100), 312200);
});

t('migrate: crea il contenitore fatture', () => {
  const s = statoVuoto();
  assert.deepStrictEqual(s.fatture, {});
  assert.strictEqual(s.calcV, 6);
});

t('migrate: ogni attivita nasce col bollo attivo e senza email', () => {
  const s = statoCon({ name: 'Tizio', rate: '10', hours: { 3: '5' } });
  assert.strictEqual(s.months[0][0].bolloSi, 'SI');
  assert.strictEqual(s.months[0][0].email, '');
});

t('migrate: non cancella scelte gia fatte', () => {
  const s = statoCon({ name: 'Tizio', bolloSi: 'NO', email: 'a@b.it' });
  assert.strictEqual(s.months[0][0].bolloSi, 'NO');
  assert.strictEqual(s.months[0][0].email, 'a@b.it');
});

// dalla v13 i giorni si contano dalla data di emissione, non più dall'ultimo giorno del mese
t('scadenza: 30 giorni dalla data di emissione', () => {
  assert.strictEqual(e.scadenza('2026-09-15', 30), '2026-10-15');
});

t('scadenza: 45 giorni scavalcano l anno', () => {
  assert.strictEqual(e.scadenza('2026-12-03', 45), '2027-01-17');
});

t('scadenza: senza giorni non c e data', () => {
  assert.strictEqual(e.scadenza('2026-09-15', null), null);
  assert.strictEqual(e.scadenza('2026-09-15', ''), null);
  assert.strictEqual(e.scadenza('2026-09-15', 'boh'), null);
});

t('righeFatture: un attivita con ore diventa una riga implicita', () => {
  const cl = [{ name: 'Tizio', rate: '10', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '5' } }];
  const r = e.righeFatture(cl, []);
  assert.strictEqual(r.length, 1);
  assert.deepStrictEqual(r[0].att, ['Tizio']);
  assert.strictEqual(r[0].stato, 'da');
  assert.strictEqual(r[0].implicita, true);
});

t('righeFatture: un attivita senza ore non genera niente', () => {
  const cl = [{ name: 'Tizio', rate: '10', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: {} }];
  assert.strictEqual(e.righeFatture(cl, []).length, 0);
});

t('righeFatture: due attivita accoppiate fanno una riga sola', () => {
  const cl = [
    { name: 'Inf', rate: '10', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '5' } },
    { name: 'Inf spot', rate: '10', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 4: '5' } }
  ];
  const f = [{ id: 'f1', att: ['Inf', 'Inf spot'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }];
  const r = e.righeFatture(cl, f);
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].stato, 'em');
  assert.strictEqual(r[0].implicita, false);
});

t('fatturaCalc: una marca sola su due attivita accoppiate', () => {
  const P = statoVuoto().params;
  const cl = [
    { name: 'Inf', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '5' } },
    { name: 'Inf spot', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 4: '5' } }
  ];
  const r = e.fatturaCalc(['Inf', 'Inf spot'], cl, P);
  assert.strictEqual(r.bollo, 2);            // non 4
  assert.strictEqual(Math.round(r.lordo), 500);
});

t('fatturaCalc: committente che non applica il bollo', () => {
  const P = statoVuoto().params;
  const cl = [{ name: 'Tizio', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'NO', hours: { 3: '5' } }];
  assert.strictEqual(e.fatturaCalc(['Tizio'], cl, P).bollo, 0);
});

t('fatturaCalc: sotto soglia niente bollo', () => {
  const P = statoVuoto().params;
  const cl = [{ name: 'Tizio', rate: '10', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '5' } }];
  assert.strictEqual(e.fatturaCalc(['Tizio'], cl, P).bollo, 0);
});

t('fatturaCalc: bollo a carico mio esce dal netto e non dalla fattura', () => {
  const P = statoVuoto().params;
  const cl = [{ name: 'Tizio', rate: '50', mode: 'h', flag: 'SI', bolloA: 'MIO', bolloSi: 'SI', hours: { 3: '5' } }];
  const r = e.fatturaCalc(['Tizio'], cl, P);
  assert.strictEqual(r.bollo, 0);
  assert.strictEqual(r.bolloACarico, 2);
});

// il bollo esce dalla singola attività ma non dal mese: accoppiate una marca, separate due
t('monthCalc: il bollo del mese viene dalle fatture, non dalle attivita', () => {
  const P = statoVuoto().params;
  const cl = [
    { name: 'Inf', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '5' } },
    { name: 'Inf spot', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 4: '5' } }
  ];
  const sciolte = e.monthCalc(cl, P, []);
  const insieme = e.monthCalc(cl, P, [{ id: 'f1', att: ['Inf', 'Inf spot'], stato: 'em' }]);
  assert.strictEqual(Math.round(sciolte.fatturatoLordo * 100) - Math.round(insieme.fatturatoLordo * 100), 200);
  assert.strictEqual(Math.round(insieme.fatturatoLordo * 100), 52000 + 200);   // 500 + 20 rivalsa + 2 bollo
  assert.strictEqual(Math.round(insieme.compenso * 100), 50000);
});

// ---- conto per cassa ----
// stato con una sola fattura in un mese: le fatture dell'anno attivo stanno in state.fatture[mese]
function statoConFattura(mese, fattura, cl) {
  const s = statoVuoto();
  s.params.anno = 2026;
  s.months[mese] = cl;
  s.fatture[String(mese)] = [fattura];
  return s;
}
const attivita = [{ name: 'Tizio', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '10' } }];
// la fattura vale 500 di compenso, 20 di rivalsa e 2 di bollo: 522 incassati davvero

t('cassaCalc: la fattura incassata nell anno fa reddito', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' }, attivita);
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(Math.round(c.incassato), 500);
  assert.ok(c.totTasse > 0);
});

t('cassaCalc: la fattura emessa e non incassata non fa reddito', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }, attivita);
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(c.incassato, 0);
  assert.strictEqual(Math.round(c.daIncassare), 522);   // l'atteso è il totale fattura, bollo e rivalsa compresi
});

t('cassaCalc: incassata a gennaio fa reddito dell anno dopo', () => {
  const s = statoConFattura(11, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-12-31', giorni: 30, dataInc: '2027-01-30' }, attivita);
  assert.strictEqual(e.cassaCalc(s, 2026).incassato, 0);
  assert.strictEqual(Math.round(e.cassaCalc(s, 2027).incassato), 500);
});

t('cassaCalc: senza termine resta nell atteso e non scade mai', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: null, dataInc: null }, attivita);
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(Math.round(c.daIncassare), 522);
  assert.strictEqual(c.scaduto, 0);
});

t('cassaCalc: la fattura scaduta pesa anche sullo scaduto', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }, attivita);
  assert.strictEqual(e.cassaCalc(s, 2026, '2026-10-15').scaduto, 0);
  const c = e.cassaCalc(s, 2026, '2026-11-15');
  assert.strictEqual(Math.round(c.scaduto), 522);
  assert.strictEqual(c.nScadute, 1);
});

t('cassaCalc: pesca anche dalle fatture archiviate', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' }, attivita);
  const archiviato = { months: Array.from({ length: 12 }, () => []), ign: {}, fatture: {} };
  archiviato.months[10] = attivita;
  archiviato.fatture['10'] = [{ id: 'f0', att: ['Tizio'], stato: 'inc', dataEm: '2025-11-30', giorni: 60, dataInc: '2026-01-30' }];
  s.archivio = { 2025: archiviato };
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).incassato), 1000);   // 500 dell'anno attivo + 500 dall'archivio
});

t('cassaCalc: le ore senza fattura finiscono nel da emettere', () => {
  const s = statoVuoto();
  s.params.anno = 2026;
  s.months[8] = attivita;                                  // ore segnate, nessuna fattura salvata
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(Math.round(c.daEmettere), 522);       // importo di fattura: 500 + 20 rivalsa + 2 bollo
  assert.strictEqual(c.nDaEmettere, 1);
  assert.strictEqual(c.daIncassare, 0);
  assert.strictEqual(c.incassato, 0);
});

t('cassaCalc: appena la fattura esiste il da emettere si svuota', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }, attivita);
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(c.daEmettere, 0);
  assert.strictEqual(c.nDaEmettere, 0);
  assert.strictEqual(Math.round(c.daIncassare), 522);
});

t('cassaCalc: il da emettere segue l anno di lavoro, non quello di cassa', () => {
  const s = statoVuoto();
  s.params.anno = 2026;
  s.months[8] = attivita;
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).daEmettere), 522);
  assert.strictEqual(e.cassaCalc(s, 2027).daEmettere, 0);   // il 2027 non esiste ancora: niente ore, niente da emettere
});

t('cassaCalc: il da emettere pesca anche da un anno archiviato', () => {
  const s = statoVuoto();
  s.params.anno = 2026;
  const archiviato = { months: Array.from({ length: 12 }, () => []), ign: {}, fatture: {} };
  archiviato.months[10] = attivita;
  s.archivio = { 2025: archiviato };
  assert.strictEqual(Math.round(e.cassaCalc(s, 2025).daEmettere), 522);
  assert.strictEqual(e.cassaCalc(s, 2026).daEmettere, 0);
});

// una fattura incassata senza data buona non cadeva in nessun ramo e spariva da ogni totale
t('cassaCalc: incassata senza data di incasso vale come emessa e non sparisce', () => {
  ['', null, undefined, '2026-13-40', '30/10/2026', 'boh'].forEach(d => {
    const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: d }, attivita);
    const c = e.cassaCalc(s, 2026);
    assert.strictEqual(c.incassato, 0, 'dataInc ' + d);
    assert.strictEqual(Math.round(c.daIncassare), 522, 'dataInc ' + d);
    assert.strictEqual(c.nDaIncassare, 1, 'dataInc ' + d);
    assert.strictEqual(c.daEmettere, 0, 'dataInc ' + d);      // la fattura esiste: non è da emettere
  });
});

t('cassaCalc: l incassata rotta scade come un\'emessa', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '' }, attivita);
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026, '2026-11-15').scaduto), 522);
});

// un JSON importato con le fatture rotte mandava in crash yearCalc e lasciava l'app a schermo bianco per sempre
t('migrate: ripulisce le fatture rotte invece di far esplodere i conti', () => {
  const m = Array.from({ length: 12 }, () => []);
  m[8] = [{ name: 'Tizio', rate: '50', mode: 'h', hours: { 3: '10' } }];
  const rotto = {
    months: m, spese: [], fatture: {
      '8': [
        { id: 'f1', att: 'Tizio', stato: 'inc', dataEm: '2026-09-30', giorni: '30', dataInc: '2026-10-30' },
        { id: 'f2', att: ['Caio', 'Caio', '', null, 42], stato: 'boh', dataEm: '30/09/2026', giorni: 'x', dataInc: '2026-13-40' },
        { id: 'f3', att: [], stato: 'em' },
        'non sono nemmeno un oggetto'
      ],
      'boh': [{ id: 'f4', att: ['Tizio'], stato: 'em' }],
      '99': [{ id: 'f5', att: ['Tizio'], stato: 'em' }]
    }
  };
  assert.throws(() => e.yearCalc(JSON.parse(JSON.stringify(rotto))));   // senza migrate si rompe davvero
  const s = e.migrate(rotto);
  const f = s.fatture['8'];
  assert.strictEqual(f.length, 2);                                       // le due senza attività buone sono sparite
  assert.deepStrictEqual(f[0].att, ['Tizio']);                           // att stringa → array
  assert.strictEqual(f[0].giorni, 30);                                   // giorni intero
  assert.deepStrictEqual(f[1].att, ['Caio']);                            // niente doppioni, vuoti o non stringhe
  assert.strictEqual(f[1].stato, 'em');                                  // stato fuori da da/em/inc
  assert.strictEqual(f[1].dataEm, null);                                 // data non ISO
  assert.strictEqual(f[1].dataInc, null);                                // data ISO ma inesistente
  assert.strictEqual(f[1].giorni, null);
  assert.ok(!('boh' in s.fatture) && !('99' in s.fatture));              // mesi che non esistono
  assert.doesNotThrow(() => e.yearCalc(s));
  assert.doesNotThrow(() => e.cassaCalc(s, 2026));
});

t('migrate: ripulisce anche le fatture degli anni archiviati', () => {
  const m = Array.from({ length: 12 }, () => []);
  const s = e.migrate({ months: m, spese: [], archivio: { 2025: { months: m, fatture: { '3': [{ id: 'x', att: 'Tizio', stato: 'em' }] } } } });
  assert.deepStrictEqual(s.archivio[2025].fatture['3'][0].att, ['Tizio']);
});

// una riga salvata (unite, oppure tornate indietro da emessa) NON è più implicita: deve contare lo stesso
t('daEmettereAnno: una riga salvata come da emettere conta nel da emettere', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'da', dataEm: null, giorni: null, dataInc: null }, attivita);
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(Math.round(c.daEmettere), 522);
  assert.strictEqual(c.nDaEmettere, 1);
});

// il Riepilogo e la scheda Fatture devono dire la stessa cosa: l'anno è la somma dei dodici mesi
t('daEmettereAnno: il totale dell anno è la somma dei dodici mesi', () => {
  const s = statoVuoto();
  s.params.anno = 2026;
  const caio = { name: 'Caio', rate: '30', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 5: '4' } };
  s.months[2] = attivita;                                    // Marzo: ore sciolte, nessuna fattura
  s.months[8] = [attivita[0], caio];
  s.fatture['8'] = [{ id: 'f1', att: ['Tizio', 'Caio'], stato: 'da', dataEm: null, giorni: null, dataInc: null }];
  const perMese = s.months.reduce((tot, cl, i) => tot + e.righeFatture(cl, s.fatture[String(i)])
    .filter(r => r.stato === 'da')
    .reduce((x, r) => x + e.fatturaCalc(r.att, cl, s.params).totFattura, 0), 0);
  const c = e.cassaCalc(s, 2026);
  assert.ok(perMese > 0);
  assert.strictEqual(Math.round(c.daEmettere * 100), Math.round(perMese * 100));
  assert.strictEqual(c.nDaEmettere, 2);                      // Marzo sciolta + Settembre unita
});

// il riquadro è intestato all'anno attivo: l'atteso deve seguirlo come già fa il da emettere
function conArchivio2025() {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }, attivita);
  const archiviato = { months: Array.from({ length: 12 }, () => []), ign: {}, fatture: {} };
  archiviato.months[10] = attivita;
  archiviato.fatture['10'] = [{ id: 'f0', att: ['Tizio'], stato: 'em', dataEm: '2025-11-30', giorni: 30, dataInc: null }];
  s.archivio = { 2025: archiviato };
  return s;
}

t('cassaCalc: l atteso è dell anno attivo, non di tutti gli anni insieme', () => {
  const s = conArchivio2025();
  const c26 = e.cassaCalc(s, 2026, '2027-03-01');
  assert.strictEqual(Math.round(c26.daIncassare), 522);      // solo la fattura emessa nel 2026
  assert.strictEqual(c26.nDaIncassare, 1);
  assert.strictEqual(Math.round(c26.scaduto), 522);
  assert.strictEqual(c26.nScadute, 1);
  const c25 = e.cassaCalc(s, 2025, '2027-03-01');
  assert.strictEqual(Math.round(c25.daIncassare), 522);      // solo quella del 2025
  assert.strictEqual(c25.nDaIncassare, 1);
  assert.strictEqual(c25.nScadute, 1);
});

t('cassaCalc: anche lordoAtteso e tasseAttese sono dell anno', () => {
  const s = conArchivio2025();
  const c26 = e.cassaCalc(s, 2026), c25 = e.cassaCalc(s, 2025), c27 = e.cassaCalc(s, 2027);
  assert.strictEqual(Math.round(c26.lordoAtteso), 500);
  assert.strictEqual(Math.round(c25.lordoAtteso), 500);
  assert.strictEqual(c27.lordoAtteso, 0);
  assert.strictEqual(c27.tasseAttese, 0);
  assert.ok(c26.tasseAttese > 0 && c25.tasseAttese > 0);
});

// l'integrativo non addebitato (flag NO) è la fetta più grossa del fatturato: senza, la stima sbaglia di circa il 15%
t('cassaCalc: la stima sull atteso conta anche l integrativo a tuo carico', () => {
  const senzaRivalsa = [{ name: 'Tizio', rate: '50', mode: 'h', flag: 'NO', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '10' } }];
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }, senzaRivalsa);
  const c = e.cassaCalc(s, 2026), P = s.params;
  const soloImposte = 500 * P.coeff * (P.aliqEnpapi + (1 - P.aliqEnpapi) * P.aliqSost);
  assert.strictEqual(Math.round(c.lordoAtteso), 500);
  assert.strictEqual(Math.round(c.tasseAttese * 100), Math.round((soloImposte + 500 * P.aliqRivalsa) * 100));
  assert.ok(c.tasseAttese > soloImposte * 1.15);
});

t('cassaCalc: con la rivalsa addebitata al cliente la stima non si muove', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null }, attivita);
  const c = e.cassaCalc(s, 2026), P = s.params;
  assert.strictEqual(Math.round(c.tasseAttese * 100),
    Math.round(500 * P.coeff * (P.aliqEnpapi + (1 - P.aliqEnpapi) * P.aliqSost) * 100));
});

t('cassaCalc: senza data di emissione l atteso resta nell anno in cui è salvata', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: null, giorni: null, dataInc: null }, attivita);
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).daIncassare), 522);
  assert.strictEqual(e.cassaCalc(s, 2027).daIncassare, 0);
});

t('cassaCalc: il conguaglio ai minimi sta dentro totTasse, a differenza di yearCalc', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' }, attivita);
  s.params.minEnpapiSogg = 1000;
  const c = e.cassaCalc(s, 2026);
  assert.ok(c.conguaglio > 0);
  assert.strictEqual(Math.round(c.totTasseConConguaglio * 100), Math.round(c.totTasse * 100));
  assert.strictEqual(Math.round(c.netto * 100), Math.round((c.incassato - c.totTasse) * 100));
  // in yearCalc invece totTasse è al netto del conguaglio: il totale vero è totConGuaglio
  const y = e.yearCalc(s);
  assert.strictEqual(Math.round(y.totConGuaglio * 100), Math.round((y.totTasse + y.conguaglio) * 100));
});

t('cassaCalc: sul solo incassato ricalca la pipeline dell anno', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' }, attivita);
  const c = e.cassaCalc(s, 2026);
  const P = s.params;
  const redditoLordo = 500 * P.coeff, enpapi = redditoLordo * P.aliqEnpapi;
  const sost = (redditoLordo - enpapi) * P.aliqSost;
  assert.strictEqual(Math.round(c.redditoLordo * 100), Math.round(redditoLordo * 100));
  assert.strictEqual(Math.round(c.enpapi * 100), Math.round(enpapi * 100));
  assert.strictEqual(Math.round(c.sostitutiva * 100), Math.round(sost * 100));
  assert.strictEqual(Math.round(c.totTasse * 100), Math.round((enpapi + sost) * 100));   // rivalsa e bollo li paga il cliente
  assert.strictEqual(Math.round(c.netto * 100), Math.round((500 - enpapi - sost) * 100));
});

/* ---------- importi congelati: una fattura emessa è immutabile ---------- */
const IMP522 = { lordo: 500, rivalsa: 20, integrativo: 20, integACarico: 0, bollo: 2, bolloACarico: 0, totFattura: 522 };
// le stesse attività, ma con le ore raddoppiate dopo l'emissione
function oreRaddoppiate() { return [Object.assign({}, attivita[0], { hours: { 3: '20' } })]; }

t('congelaImporti: prende i sette importi dal calcolo della fattura', () => {
  const P = statoVuoto().params;
  const imp = e.congelaImporti(e.fatturaCalc(['Tizio'], attivita, P));
  assert.deepStrictEqual(imp, IMP522);
});

t('fattura emessa: correggere un turno non muove l importo già fatturato', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30', imp: IMP522 }, attivita);
  s.months[8] = oreRaddoppiate();                            // il turno corretto vale il doppio
  const c = e.cassaCalc(s, 2026);
  assert.strictEqual(Math.round(c.incassato), 500);          // non 1000
  assert.strictEqual(Math.round(c.rivalsaBolli), 22);
});

t('fattura emessa: rinominare o cancellare l attività non azzera l importo', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30', imp: IMP522 }, attivita);
  s.months[8] = [];                                          // attività cancellata
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).incassato), 500);
  const s2 = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: null, dataInc: null, imp: IMP522 }, attivita);
  s2.months[8] = [Object.assign({}, attivita[0], { name: 'Tizio srl' })];   // rinominata
  assert.strictEqual(Math.round(e.cassaCalc(s2, 2026).daIncassare), 522);
});

t('fattura senza importi congelati: si continua a calcolare dalle ore (dati vecchi)', () => {
  const s = statoConFattura(8, { id: 'f1', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' }, attivita);
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).incassato), 500);
  s.months[8] = oreRaddoppiate();
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).incassato), 1000);
});

t('importiFattura: la riga ancora da emettere si calcola sempre al volo', () => {
  const P = statoVuoto().params;
  const k = e.importiFattura({ att: ['Tizio'], stato: 'da', imp: IMP522 }, oreRaddoppiate(), P);
  assert.strictEqual(k.congelata, false);
  assert.strictEqual(Math.round(k.totFattura), 1042);        // 1000 + 40 rivalsa + 2 bollo
});

t('importiFattura: importi congelati rotti non vengono creduti', () => {
  const P = statoVuoto().params;
  const rotta = { att: ['Tizio'], stato: 'em', imp: { lordo: 500, rivalsa: 20 } };   // mancano gli altri campi
  const k = e.importiFattura(rotta, attivita, P);
  assert.strictEqual(k.congelata, false);
  assert.strictEqual(Math.round(k.totFattura), 522);
});

t('scostamentoFattura: dice di quanto la fattura si è staccata dalle ore di adesso', () => {
  const P = statoVuoto().params;
  const f = { att: ['Tizio'], stato: 'em', imp: IMP522 };
  assert.strictEqual(e.scostamentoFattura(f, attivita, P), 0);
  assert.strictEqual(Math.round(e.scostamentoFattura(f, oreRaddoppiate(), P)), 520);
  assert.strictEqual(e.scostamentoFattura({ att: ['Tizio'], stato: 'da' }, oreRaddoppiate(), P), 0);
});

t('unione di due congelate: gli importi si sommano ma la marca resta una sola', () => {
  const a = { id: 'a', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', giorni: 30, dataInc: null, imp: IMP522 };
  const b = { id: 'b', att: ['Caio'], stato: 'em', dataEm: '2026-09-30', giorni: null, dataInc: null, imp: IMP522 };
  const f = e.fondiFatture(a, b, 'n1');
  assert.strictEqual(f.imp.lordo, 1000);
  assert.strictEqual(f.imp.rivalsa, 40);
  assert.strictEqual(f.imp.bollo, 2);                        // non 4
  assert.strictEqual(f.imp.totFattura, 1042);
  // se una delle due non è congelata non si inventa niente: si torna al calcolo dalle ore
  assert.strictEqual(e.fondiFatture(a, Object.assign({}, b, { imp: null }), 'n2').imp, null);
  assert.strictEqual(e.fondiFatture({ id: 'c', att: ['A'], stato: 'da', imp: IMP522 }, { id: 'd', att: ['B'], stato: 'da', imp: IMP522 }, 'n3').imp, null);
});

t('migrate: tiene gli importi congelati buoni e butta quelli rotti', () => {
  const m = Array.from({ length: 12 }, () => []);
  m[8] = [{ name: 'Tizio', rate: '50', mode: 'h', hours: { 3: '10' } }];
  const s = e.migrate({
    months: m, spese: [], fatture: {
      '8': [{ id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', imp: IMP522 },
      { id: 'f2', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', imp: { lordo: 'boh', totFattura: 522 } }]
    }
  });
  assert.deepStrictEqual(s.fatture['8'][0].imp, IMP522);
  assert.strictEqual(s.fatture['8'][1].imp, null);
});

t('righeFatture: la riga salvata si porta dietro gli importi congelati', () => {
  const cl = [{ name: 'Tizio', rate: '50', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 3: '10' } }];
  const r = e.righeFatture(cl, [{ id: 'f1', att: ['Tizio'], stato: 'em', dataEm: '2026-09-30', imp: IMP522 }]);
  assert.deepStrictEqual(r[0].imp, IMP522);
  assert.strictEqual(e.righeFatture(cl, [])[0].imp, null);   // la riga implicita non ha niente da congelare
});

/* ---------- unire due fatture ---------- */
const fInc = { id: 'a', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' };
const fEm = { id: 'b', att: ['Caio'], stato: 'em', dataEm: '2026-09-30', giorni: null, dataInc: null };
const fDa = { id: 'c', att: ['Sempronio'], stato: 'da', dataEm: null, giorni: null, dataInc: null };

t('unione: solo fra righe nello stesso stato', () => {
  assert.strictEqual(e.unibile(fInc, fEm), false);          // mille euro mai incassati nell imponibile per cassa
  assert.strictEqual(e.unibile(fEm, fDa), false);
  assert.strictEqual(e.unibile(fInc, fDa), false);
  assert.strictEqual(e.unibile(fEm, Object.assign({}, fEm, { id: 'z' })), true);
  assert.strictEqual(e.fondiFatture(fInc, fEm, 'n1'), null);
  assert.strictEqual(e.fondiFatture(fDa, fInc, 'n1'), null);
});

t('unione: due incassate restano incassate e tengono la data di incasso', () => {
  const f = e.fondiFatture(fInc, { id: 'd', att: ['Caio'], stato: 'inc', dataEm: '2026-09-30', giorni: null, dataInc: '2026-11-05' }, 'n1');
  assert.deepStrictEqual(f.att, ['Tizio', 'Caio']);
  assert.strictEqual(f.stato, 'inc');
  assert.strictEqual(f.dataInc, '2026-10-30');
  assert.strictEqual(f.giorni, 30);
});

t('unione: se lo stato non è incassata la data di incasso non resta appiccicata', () => {
  const sporca = { id: 'x', att: ['A'], stato: 'em', dataEm: '2026-09-30', giorni: null, dataInc: '2026-10-30' };
  const f = e.fondiFatture(sporca, { id: 'y', att: ['B'], stato: 'em', dataEm: '2026-09-30', giorni: 45, dataInc: null }, 'n1');
  assert.strictEqual(f.stato, 'em');
  assert.strictEqual(f.dataInc, null);
  assert.strictEqual(f.giorni, 45);                          // il termine lo porta chi ce l ha
  const g = e.fondiFatture(fDa, { id: 'w', att: ['B'], stato: 'da', dataEm: null, giorni: null, dataInc: '2026-10-30' }, 'n2');
  assert.strictEqual(g.stato, 'da');
  assert.strictEqual(g.dataInc, null);
});

t('unione: unendo due incassate il per cassa non guadagna né perde niente', () => {
  const due = [{ id: 'a', att: ['Tizio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' },
  { id: 'b', att: ['Caio'], stato: 'inc', dataEm: '2026-09-30', giorni: 30, dataInc: '2026-10-30' }];
  const caio = { name: 'Caio', rate: '30', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 5: '4' } };
  const s = statoVuoto(); s.params.anno = 2026; s.months[8] = [attivita[0], caio]; s.fatture['8'] = due;
  const prima = e.cassaCalc(s, 2026).incassato;
  s.fatture['8'] = [e.fondiFatture(due[0], due[1], 'n1')];
  assert.strictEqual(Math.round(e.cassaCalc(s, 2026).incassato * 100), Math.round(prima * 100));
});

/* ---------- testo della mail di sollecito e di promemoria ---------- */
const mailBase = { mese: 8, anno: 2026, att: ['Alfa'], importo: '522,00 €', dataEm: '2026-09-30', scad: '2026-10-30' };

t('mailSollecito: in ritardo è un sollecito e dice di quanto', () => {
  const m = e.mailSollecito(Object.assign({}, mailBase, { ritardo: 12 }));
  assert.strictEqual(m.oggetto, 'Sollecito di pagamento fattura Settembre 2026');
  assert.ok(m.corpo.includes('la fattura di Settembre 2026 relativa a Alfa, di 522,00 €, emessa il 30/09/2026'));
  assert.ok(m.corpo.includes('scaduta il 30/10/2026, 12 giorni fa.'));
  assert.ok(m.corpo.includes('riscontro sui tempi di pagamento'));
  assert.ok(m.corpo.endsWith('Grazie'));
});

t('mailSollecito: un giorno solo resta al singolare', () => {
  assert.ok(e.mailSollecito(Object.assign({}, mailBase, { ritardo: 1 })).corpo.includes('un giorno fa.'));
});

t('mailSollecito: prima della scadenza è un promemoria cortese', () => {
  const m = e.mailSollecito(Object.assign({}, mailBase, { ritardo: -9 }));
  assert.strictEqual(m.oggetto, 'Promemoria fattura Settembre 2026');
  assert.ok(m.corpo.includes('in scadenza il 30/10/2026.'));
  assert.ok(m.corpo.includes('nessuna urgenza'));
  assert.ok(!m.corpo.includes('scaduta'));
});

t('mailSollecito: senza scadenza concordata resta un promemoria', () => {
  const m = e.mailSollecito(Object.assign({}, mailBase, { scad: null, ritardo: 0 }));
  assert.strictEqual(m.oggetto, 'Promemoria fattura Settembre 2026');
  assert.ok(m.corpo.includes('senza una scadenza concordata.'));
});

t('mailSollecito: due attività accoppiate finiscono nella stessa frase', () => {
  const m = e.mailSollecito(Object.assign({}, mailBase, { att: ['Inf', 'Inf spot'], ritardo: 3 }));
  assert.ok(m.corpo.includes('relativa a Inf e Inf spot,'));
});


/* ---------- v13: scadenza secca e giorno utile ---------- */

t('scadenza: si conta dalla data di emissione, non da fine mese', () => {
  assert.strictEqual(e.scadenza('2026-10-05', 30), '2026-11-04');
  assert.strictEqual(e.scadenza('2026-10-05', 5), '2026-10-10');
});

t('scadenza: sulle fatture vecchie (data a fine mese) il risultato non cambia', () => {
  assert.strictEqual(e.scadenza('2026-09-30', 30), '2026-10-30');
  assert.strictEqual(e.scadenza('2026-02-28', 45), '2026-04-14');
});

t('scadenza: niente giorni, niente scadenza', () => {
  assert.strictEqual(e.scadenza('2026-10-05', null), null);
  assert.strictEqual(e.scadenza('2026-10-05', ''), null);
  assert.strictEqual(e.scadenza(null, 30), null);
});

t('scadenza: una data inventata non produce una scadenza', () => {
  assert.strictEqual(e.scadenza('2026-13-40', 30), null);
  assert.strictEqual(e.scadenza('05/10/2026', 30), null);
});

t('scadenza: zero giorni vuol dire lo stesso giorno', () => {
  assert.strictEqual(e.scadenza('2026-10-05', 0), '2026-10-05');
});

t('scadenzaUtile: sabato slitta a lunedì', () => {
  assert.strictEqual(e.scadenza('2026-10-05', 5), '2026-10-10');
  assert.strictEqual(e.scadenzaUtile('2026-10-05', 5), '2026-10-12');
});

t('scadenzaUtile: domenica slitta a lunedì', () => {
  assert.strictEqual(e.scadenza('2026-10-06', 5), '2026-10-11');
  assert.strictEqual(e.scadenzaUtile('2026-10-06', 5), '2026-10-12');
});

t('scadenzaUtile: un giorno feriale resta dov è', () => {
  assert.strictEqual(e.scadenzaUtile('2026-10-05', 30), '2026-11-04');
});

t('scadenzaUtile: senza scadenza resta senza', () => {
  assert.strictEqual(e.scadenzaUtile('2026-10-05', null), null);
  assert.strictEqual(e.scadenzaUtile(null, 30), null);
});

t('inRitardo: di domenica una fattura scaduta il sabato non è ancora in ritardo', () => {
  const r = { stato: 'em', dataEm: '2026-10-05', giorni: 5 };
  assert.strictEqual(e.inRitardo(r, '2026-10-11'), false);
  assert.strictEqual(e.inRitardo(r, '2026-10-12'), false);
  assert.strictEqual(e.inRitardo(r, '2026-10-13'), true);
});

t('inRitardo: vale solo per le emesse', () => {
  const base = { dataEm: '2026-10-05', giorni: 5 };
  assert.strictEqual(e.inRitardo(Object.assign({ stato: 'inc' }, base), '2026-10-20'), false);
  assert.strictEqual(e.inRitardo(Object.assign({ stato: 'da' }, base), '2026-10-20'), false);
});

t('giorniRitardo: conta dal giorno utile, non dal sabato', () => {
  const r = { stato: 'em', dataEm: '2026-10-05', giorni: 5 };
  assert.strictEqual(e.giorniRitardo(r, '2026-10-15'), 3);
});


/* ---------- v13: i termini di pagamento sono del committente ---------- */

t('migrate: una scelta gia fatta non viene sovrascritta dal preset', () => {
  const s = statoCon({ name: 'Alfa', rate: '10', hours: { 3: '5' }, giorniPag: 7 });
  assert.strictEqual(s.months[0][0].giorniPag, 7);
});

t('migrate: un committente sconosciuto nasce senza termine', () => {
  const s = statoCon({ name: 'Tizio', rate: '10', hours: { 3: '5' } });
  assert.strictEqual(s.months[0][0].giorniPag, null);
});

t('migrate: un termine scritto male diventa nessun termine', () => {
  const s = statoCon({ name: 'Tizio', giorniPag: 'domani' });
  assert.strictEqual(s.months[0][0].giorniPag, null);
});

t('giorniCommittente: la fattura prende i giorni del primo committente', () => {
  const clients = [{ name: 'Inf', giorniPag: 5 }, { name: 'Alfa', giorniPag: 30 }];
  assert.strictEqual(e.giorniCommittente(['Inf', 'Alfa'], clients), 5);
  assert.strictEqual(e.giorniCommittente(['Alfa'], clients), 30);
});

t('giorniCommittente: senza committente o senza termine resta null', () => {
  assert.strictEqual(e.giorniCommittente(['Ignoto'], [{ name: 'Inf', giorniPag: 5 }]), null);
  assert.strictEqual(e.giorniCommittente([], []), null);
  assert.strictEqual(e.giorniCommittente(['T'], [{ name: 'T', giorniPag: null }]), null);
});


/* ---------- v13: avvisi dei pagamenti attesi ---------- */

// uno stato con una fattura a gennaio, per provare gli avvisi (nome diverso da statoConFattura, che ha un'altra firma)
function statoAvvisi(f) {
  const m = Array.from({ length: 12 }, () => []);
  m[0] = [{ name: 'Alfa', rate: '100', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 5: 10 } }];
  return e.migrate({ months: m, spese: [], fatture: { '0': [Object.assign({ id: 'f1', att: ['Alfa'] }, f)] } });
}

t('avvisiPagamento: la fattura attesa da oggi compare', () => {
  const s = statoAvvisi({ stato: 'em', dataEm: '2026-01-30', giorni: 5 });   // scade mercoledì 4 febbraio
  assert.strictEqual(e.avvisiPagamento(s, '2026-02-03').length, 0);
  const av = e.avvisiPagamento(s, '2026-02-04');
  assert.strictEqual(av.length, 1);
  assert.strictEqual(av[0].ritardo, 0);
  assert.strictEqual(av[0].mese, 0);
  assert.deepStrictEqual(av[0].att, ['Alfa']);
});

t('avvisiPagamento: quella incassata sparisce dagli avvisi', () => {
  const s = statoAvvisi({ stato: 'inc', dataEm: '2026-01-30', giorni: 5, dataInc: '2026-02-04' });
  assert.strictEqual(e.avvisiPagamento(s, '2026-02-20').length, 0);
});

t('avvisiPagamento: senza termine non si aspetta niente', () => {
  const s = statoAvvisi({ stato: 'em', dataEm: '2026-01-30', giorni: null });
  assert.strictEqual(e.avvisiPagamento(s, '2026-12-31').length, 0);
});

t('avvisiPagamento: la piu vecchia sta in cima', () => {
  const m = Array.from({ length: 12 }, () => []);
  m[0] = [{ name: 'A', rate: '100', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 5: 10 } }];
  m[1] = [{ name: 'B', rate: '100', mode: 'h', flag: 'SI', bolloA: 'CLI', bolloSi: 'SI', hours: { 5: 10 } }];
  const s = e.migrate({ months: m, spese: [], fatture: {
    '0': [{ id: 'a', att: ['A'], stato: 'em', dataEm: '2026-01-30', giorni: 5 }],
    '1': [{ id: 'b', att: ['B'], stato: 'em', dataEm: '2026-02-02', giorni: 5 }] } });
  const av = e.avvisiPagamento(s, '2026-03-01');
  assert.strictEqual(av.length, 2);
  assert.strictEqual(av[0].att[0], 'A');
  assert.ok(av[0].ritardo > av[1].ritardo);
});

t('avvisiPagamento: il sabato non fa scattare l avviso, il lunedi si', () => {
  const s = statoAvvisi({ stato: 'em', dataEm: '2026-10-05', giorni: 5 });   // scadenza sabato 10
  assert.strictEqual(e.avvisiPagamento(s, '2026-10-10').length, 0);
  assert.strictEqual(e.avvisiPagamento(s, '2026-10-12').length, 1);
});

t('testoAvviso: il giorno stesso è un promemoria, dopo è un ritardo', () => {
  const o = { mese: 7, anno: 2026, att: ['Alfa'], importo: 1260, ritardo: 0 };
  const fmt = n => n.toFixed(2) + ' €';
  assert.strictEqual(e.testoAvviso(o, fmt), 'Da oggi Alfa dovrebbe liquidarti la fattura di Agosto 2026, 1260.00 €');
  assert.strictEqual(e.testoAvviso(Object.assign({}, o, { ritardo: 6 }), fmt),
    'Alfa è in ritardo di 6 giorni sulla fattura di Agosto 2026, 1260.00 €');
  assert.strictEqual(e.testoAvviso(Object.assign({}, o, { ritardo: 1 }), fmt),
    'Alfa è in ritardo di 1 giorno sulla fattura di Agosto 2026, 1260.00 €');
});

t('testoAvviso: due attivita accoppiate stanno nella stessa frase', () => {
  const o = { mese: 0, anno: 2026, att: ['Inf', 'Inf Spot'], importo: 100, ritardo: 0 };
  assert.ok(e.testoAvviso(o, n => n + ' €').includes('Da oggi Inf e Inf Spot dovrebbe'));
});


/* ---------- v13: cancellare un'attivita non porta via fatture di nascosto ---------- */

t('fattureCoinvolte: conta solo le fatture non piu da emettere', () => {
  const clients = [{ name: 'A', rate: '100', mode: 'h', flag: 'NO', bolloA: 'CLI', bolloSi: 'NO', hours: { 5: 10 } }];
  const P = statoVuoto().params;
  const mese = [
    { id: '1', att: ['A'], stato: 'em', imp: null },
    { id: '2', att: ['A'], stato: 'da', imp: null },
    { id: '3', att: ['B'], stato: 'inc', imp: null },
  ];
  const c = e.fattureCoinvolte(mese, 'A', clients, P);
  assert.strictEqual(c.n, 1);
  assert.strictEqual(Math.round(c.tot), 1000);
});

t('fattureCoinvolte: senza fatture del mese non conta niente', () => {
  const c = e.fattureCoinvolte(null, 'A', [], statoVuoto().params);
  assert.strictEqual(c.n, 0);
  assert.strictEqual(c.tot, 0);
});

t('fattureCoinvolte: un attivita accoppiata conta la fattura intera', () => {
  const clients = [
    { name: 'A', rate: '100', mode: 'h', flag: 'NO', bolloA: 'CLI', bolloSi: 'NO', hours: { 5: 10 } },
    { name: 'B', rate: '100', mode: 'h', flag: 'NO', bolloA: 'CLI', bolloSi: 'NO', hours: { 6: 10 } }
  ];
  const c = e.fattureCoinvolte([{ id: '1', att: ['A', 'B'], stato: 'inc', imp: null }], 'B', clients, statoVuoto().params);
  assert.strictEqual(c.n, 1);
  assert.strictEqual(Math.round(c.tot), 2000);
});


/* ---------- v14: la media mensile dell'incassato ---------- */

t('mesiPerMedia: dell anno in corso contano i mesi gia cominciati', () => {
  assert.strictEqual(e.mesiPerMedia(2026, '2026-09-22'), 9);
  assert.strictEqual(e.mesiPerMedia(2026, '2026-01-05'), 1);
  assert.strictEqual(e.mesiPerMedia(2026, '2026-12-31'), 12);
});

t('mesiPerMedia: gli anni chiusi si dividono per dodici', () => {
  assert.strictEqual(e.mesiPerMedia(2025, '2026-09-22'), 12);
});

t('mesiPerMedia: un anno non ancora cominciato non divide per zero', () => {
  assert.strictEqual(e.mesiPerMedia(2027, '2026-09-22'), 12);
});

console.log('\n' + passati + ' test passati');
