// Indkøbslisten: madplanen minus det, der ligger hjemme.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ugensVarer, lavListe, medRettelser, noegleFor, foraeldede, brugteAfkrydsninger } from '../js/indkoebslogik.js';

const dag = (id, navn, ingredienser, lavet = false) => ({ id, navn, lavet, ingredienser: ingredienser.map(([n, m, e]) => ({ navn: n, maengde: m, enhed: e })) });
const planAf = (...dage) => Object.fromEntries(dage.map((d) => [d.id, d]));
const UGE = { iDag: '2026-12-21', fra: '2026-12-21', til: '2026-12-27' };
const liste = (plan, varer, poster = [], rettelser = []) => lavListe({ uge: ugensVarer({ plan, varer, rettelser, ...UGE }), poster, til: UGE.til });
const koebtPasta = (ekstra = {}) => ({ id: '3', slags: 'koebt', noegle: noegleFor('pasta', 'g'), navn: 'pasta', maengde: 250, enhed: 'g', koebt: true, koebtTid: 10, til: UGE.til, ...ekstra });
const kort = (l) => l.skalKoebes.map((v) => `${v.navn}: ${v.maengde} ${v.enhed}`);

const LASAGNE = dag('2026-12-23', 'Lasagne', [['hakket kød', 500, 'g'], ['pasta', 250, 'g'], ['tomater', 2, 'stk']]);
const OKSEKOED = (maengde, enhed = 'g') => ({ id: 'okse', navn: 'Hakket oksekød', maengde, enhed });

test('lasagne: hakket kød er i fryseren, så kun pasta og tomater kommer på listen', () => {
  const l = liste(planAf(LASAGNE), [OKSEKOED(500)]);
  assert.deepEqual(kort(l), ['pasta: 250 g', 'tomater: 2 stk']);
  assert.deepEqual(l.hjemme.map((v) => v.navn), ['hakket kød'], 'og listen fortæller, hvad der tages hjemmefra');
});

test('er der for lidt i fryseren, kommer resten på listen', () => {
  const l = liste(planAf(LASAGNE), [OKSEKOED(300)]);
  assert.deepEqual(kort(l), ['hakket kød: 200 g', 'pasta: 250 g', 'tomater: 2 stk']);
});

test('to retter med samme vare: én linje, og fryserens mængde tælles kun én gang', () => {
  const plan = planAf(
    dag('2026-12-23', 'Lasagne', [['hakket oksekød', 500, 'g']]),
    dag('2026-12-25', 'Hakkebøf', [['Hakket oksekød', 500, 'g']]),
  );
  const l = liste(plan, [OKSEKOED(800)]);
  assert.deepEqual(kort(l), ['hakket oksekød: 200 g']);
  assert.deepEqual(l.skalKoebes[0].retter, ['Lasagne', 'Hakkebøf']);
  assert.equal(l.skalKoebes[0].behov, 1000);
});

test('kg i fryseren og gram i opskriften regnes sammen', () => {
  const l = liste(planAf(dag('2026-12-23', 'Lasagne', [['hakket oksekød', 500, 'g']])), [OKSEKOED(0.4, 'kg')]);
  assert.deepEqual(kort(l), ['hakket oksekød: 100 g']);
});

test('stk. og gram kan ikke sammenlignes: varen kommer på listen med besked om, at der ligger noget hjemme', () => {
  const dyrekoelle = { id: 'd', navn: 'Dyrekølle', maengde: 1, enhed: 'stk' };
  const l = liste(planAf(dag('2026-12-23', 'Dyresteg', [['dyrekølle', 1.2, 'kg']])), [dyrekoelle]);
  assert.deepEqual(kort(l), ['dyrekølle: 1.2 kg']);
  assert.deepEqual(l.skalKoebes[0].uklare, [dyrekoelle]);
});

test('retter, der er lavet, og dage før i dag kommer ikke på listen', () => {
  const plan = planAf(dag('2026-12-22', 'Pandekager', [['mel', 250, 'g']], true), dag('2026-12-20', 'Pizza', [['pizzadej', 2, 'stk']]), LASAGNE);
  const l = lavListe({ uge: ugensVarer({ plan, varer: [OKSEKOED(500)], iDag: '2026-12-22', fra: '2026-12-21', til: '2026-12-27' }), poster: [], til: '2026-12-27' });
  assert.deepEqual(kort(l), ['pasta: 250 g', 'tomater: 2 stk']);
});

test('næste uges liste regner med, at denne uges retter får varerne først', () => {
  const plan = planAf(
    dag('2026-12-23', 'Lasagne', [['hakket oksekød', 500, 'g']]),
    dag('2026-12-29', 'Tacos', [['hakket oksekød', 500, 'g']]),
  );
  const uge = ugensVarer({ plan, varer: [OKSEKOED(600)], iDag: '2026-12-21', fra: '2026-12-28', til: '2027-01-03' });
  assert.deepEqual(kort(lavListe({ uge, poster: [], til: '2027-01-03' })), ['hakket oksekød: 400 g'], 'kun 100 g er tilbage til tacos');
});

test('egne varer og afkrydsninger overlever, at madplanen ændres', () => {
  const poster = [
    { id: '1', slags: 'egen', navn: 'Kaffe', koebt: false, oprettet: 1 },
    { id: '2', slags: 'egen', navn: 'Opvaskemiddel', koebt: true, koebtTid: 20 },
    koebtPasta(),
  ];
  const foer = liste(planAf(LASAGNE), [OKSEKOED(500)], poster);
  assert.deepEqual(kort(foer), ['tomater: 2 stk'], 'pasta er krydset af');
  assert.deepEqual(foer.egne.map((p) => p.navn), ['Kaffe']);
  assert.deepEqual(foer.koebt.map((p) => p.navn), ['Opvaskemiddel', 'pasta']);

  // Lasagnen tages af planen, og en anden ret sættes på.
  const efter = liste(planAf(dag('2026-12-24', 'Pandekager', [['mel', 250, 'g']])), [OKSEKOED(500)], poster);
  assert.deepEqual(kort(efter), ['mel: 250 g']);
  assert.deepEqual(efter.egne.map((p) => p.navn), ['Kaffe'], 'egne varer er der stadig');
  assert.deepEqual(efter.koebt.map((p) => p.navn), ['Opvaskemiddel', 'pasta'], 'afkrydsninger er der stadig');
});

test('skal der bruges mere end det, der er krydset af, kommer forskellen på listen igen', () => {
  const plan = planAf(LASAGNE, dag('2026-12-25', 'Pastasalat', [['Pasta', 0.3, 'kg']]));
  assert.deepEqual(kort(liste(plan, [OKSEKOED(500)], [koebtPasta()])), ['pasta: 300 g', 'tomater: 2 stk']);
});

test('"Ryd købte" skjuler afkrydsningen, men varen kommer ikke på listen igen', () => {
  const l = liste(planAf(LASAGNE), [OKSEKOED(500)], [koebtPasta({ skjult: true })]);
  assert.deepEqual(kort(l), ['tomater: 2 stk']);
  assert.deepEqual(l.koebt, []);
});

test('en afkrydsning gælder kun den uge, den blev sat i', () => {
  const plan = planAf(dag('2026-12-29', 'Pastasalat', [['pasta', 250, 'g']]));
  const uge = ugensVarer({ plan, varer: [], iDag: '2026-12-21', fra: '2026-12-28', til: '2027-01-03' });
  const l = lavListe({ uge, poster: [koebtPasta()], til: '2027-01-03' });
  assert.deepEqual(kort(l), ['pasta: 250 g'], 'pasta købt til denne uge dækker ikke næste uges ret');
  assert.deepEqual(l.koebt, []);
});

test('når retten er lavet, er det, der blev købt til den, brugt', () => {
  const brugt = brugteAfkrydsninger([koebtPasta(), koebtPasta({ id: '4', maengde: 500 })], LASAGNE);
  assert.deepEqual(brugt.map((b) => [b.post.id, b.maengde]), [['3', 0]], 'de 250 g er brugt; den anden pose er urørt');

  const stor = brugteAfkrydsninger([koebtPasta({ maengde: 1, enhed: 'kg' })], LASAGNE);
  assert.deepEqual(stor.map((b) => [b.post.id, b.maengde]), [['3', 0.75]], 'af 1 kg er der 750 g tilbage');

  assert.deepEqual(brugteAfkrydsninger([koebtPasta({ til: '2026-12-20' })], LASAGNE), [], 'en afkrydsning fra en tidligere uge røres ikke');
});

test('rettelse: "ikke samme vare" sender varen på listen', () => {
  const plan = planAf(dag('2026-12-23', 'Suppe', [['løg', 2, 'stk']]));
  const varer = [{ id: 'r', navn: 'Rødløg', maengde: 4, enhed: 'stk' }];
  assert.deepEqual(kort(liste(plan, varer)), [], 'appen tror, rødløg er løg');
  assert.deepEqual(kort(liste(plan, varer, [], [{ ingrediens: 'løg', vare: 'Rødløg', ens: false }])), ['løg: 2 stk']);
});

test('rettelse: "samme vare" tager varen af listen, selv om navnene er forskellige', () => {
  const plan = planAf(dag('2026-12-23', 'Bolognese', [['fars', 500, 'g']]));
  const varer = [OKSEKOED(500)];
  assert.deepEqual(kort(liste(plan, varer)), ['fars: 500 g']);
  assert.deepEqual(kort(liste(plan, varer, [], [{ ingrediens: 'Fars', vare: 'hakket oksekød', ens: true }])), []);
  assert.equal(medRettelser([])('fars', 'Hakket oksekød'), false);
});

test('afkrydsninger fra en uge, der er slut, og gamle købte egne varer kan ryddes væk', () => {
  const dagMs = 24 * 60 * 60 * 1000;
  const nu = 100 * dagMs;
  const poster = [
    { id: 'denne-uge', slags: 'koebt', koebt: true, til: '2026-12-27' },
    { id: 'sidste-uge', slags: 'koebt', koebt: true, til: '2026-12-20' },
    { id: 'egen-ny', slags: 'egen', koebt: true, koebtTid: nu - dagMs },
    { id: 'egen-gammel', slags: 'egen', koebt: true, koebtTid: nu - 4 * dagMs },
    { id: 'egen-ikke-koebt', slags: 'egen', koebt: false, oprettet: nu - 30 * dagMs },
  ];
  assert.deepEqual(foraeldede(poster, nu, '2026-12-23').map((p) => p.id), ['sidste-uge', 'egen-gammel']);
  assert.deepEqual(foraeldede(poster, nu, '2026-12-27').map((p) => p.id), ['sidste-uge', 'egen-gammel'], 'søndag gælder ugens afkrydsninger stadig');
});
