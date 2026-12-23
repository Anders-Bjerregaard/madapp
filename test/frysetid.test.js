// Test af frysetid: datoer, "brug helst inden", skiftet mellem de tre farver og gæt af type.
// Køres med: npm test   (eller: node --test)

import test from 'node:test';
import assert from 'node:assert/strict';

import { plusMaaneder, plusDage, dageMellem, heleMaanederMellem, visDato, iDag } from '../js/dato.js';
import { frysestatus, gaetType, maanederFor, medStatus, boerBrugesSnart } from '../js/frysetid.js';
import { FRYSETYPER, GAETTEREGLER } from '../js/data/frysetyper.js';

const vare = (felter) => ({ navn: 'Vare', type: 'andet', maaneder: null, frosset: '2026-01-01', ...felter });
const niveau = (v, dag, tilpasset) => frysestatus(v, dag, tilpasset).niveau;

// --- Datoer ---

test('plusMaaneder lægger måneder til og skifter år', () => {
  assert.equal(plusMaaneder('2026-03-20', 9), '2026-12-20');
  assert.equal(plusMaaneder('2026-11-15', 3), '2027-02-15');
  assert.equal(plusMaaneder('2026-12-20', -1), '2026-11-20');
  assert.equal(plusMaaneder('2026-01-15', -1), '2025-12-15');
});

test('plusMaaneder bruger månedens sidste dag, når dagen ikke findes', () => {
  assert.equal(plusMaaneder('2026-01-31', 1), '2026-02-28');
  assert.equal(plusMaaneder('2028-01-31', 1), '2028-02-29');   // skudår
  assert.equal(plusMaaneder('2026-08-31', 1), '2026-09-30');
});

test('dage og hele måneder mellem to datoer', () => {
  assert.equal(plusDage('2026-12-25', 10), '2027-01-04');
  assert.equal(dageMellem('2026-03-01', '2026-03-31'), 30);
  assert.equal(dageMellem('2026-03-28', '2026-03-30'), 2);     // hen over skift til sommertid
  assert.equal(heleMaanederMellem('2026-03-20', '2026-12-10'), 8);
  assert.equal(heleMaanederMellem('2026-03-20', '2026-12-20'), 9);
  assert.equal(heleMaanederMellem('2026-01-31', '2026-02-28'), 1);
  assert.equal(heleMaanederMellem('2026-05-10', '2026-05-01'), 0);
});

test('datoer vises på dansk', () => {
  assert.equal(visDato('2026-12-23'), '23. dec. 2026');
  assert.equal(visDato('2027-05-01'), '1. maj 2027');
  assert.equal(iDag(new Date(2026, 11, 3, 23, 59)), '2026-12-03');
});

// --- Startværdier ---

test('startværdierne er dem fra tabellen', () => {
  const maaneder = Object.fromEntries(FRYSETYPER.map((t) => [t.id, t.maaneder]));
  assert.deepEqual(maaneder, {
    hjortevildt: 9, vildt: 6, hakket: 3, okse: 10, lam: 10, svin: 6, fjerkrae: 4, bacon: 1,
    magerfisk: 6, fedfisk: 3, broed: 6, groent: 6, frugt: 8, faerdigret: 3, andet: 3,
  });
});

test('alle regler for gæt peger på en type, der findes', () => {
  const kendte = new Set(FRYSETYPER.map((t) => t.id));
  for (const regel of GAETTEREGLER) {
    assert.ok(kendte.has(regel.type), `ukendt type: ${regel.type}`);
    for (const undtaget of regel.undtagen ?? []) assert.ok(kendte.has(undtaget), `ukendt type: ${undtaget}`);
  }
});

// --- "Brug helst inden" og tekst ---

test('dyrekølle: 8 af 9 måneder og "Brug snart"', () => {
  const status = frysestatus(vare({ navn: 'Dyrekølle', type: 'hjortevildt', frosset: '2026-03-20' }), '2026-12-10');
  assert.equal(status.maaneder, 9);
  assert.equal(status.brugInden, '2026-12-20');
  assert.equal(status.dageTilbage, 10);
  assert.equal(status.tidTekst, '8 af 9 måneder');
  assert.equal(status.niveau, 'snart');
  assert.equal(status.besked, 'Brug snart');
});

test('teksten viser, hvor længe varen har ligget', () => {
  const kylling = vare({ type: 'fjerkrae', frosset: '2026-06-01' });
  assert.equal(frysestatus(kylling, '2026-06-01').tidTekst, 'Frosset i dag · 4 måneder');
  assert.equal(frysestatus(kylling, '2026-06-02').tidTekst, '1 dag af 4 måneder');
  assert.equal(frysestatus(kylling, '2026-06-13').tidTekst, '12 dage af 4 måneder');
  assert.equal(frysestatus(kylling, '2026-07-01').tidTekst, '1 af 4 måneder');
  assert.equal(frysestatus(kylling, '2026-12-01').tidTekst, '6 af 4 måneder');
  assert.equal(frysestatus(vare({ type: 'bacon', frosset: '2026-06-01' }), '2026-07-05').tidTekst, '1 af 1 måned');
});

test('over tiden hedder "Kvaliteten kan være faldet", aldrig noget om fare', () => {
  const status = frysestatus(vare({ type: 'fjerkrae', frosset: '2026-01-01' }), '2026-12-01');
  assert.equal(status.niveau, 'over');
  assert.equal(status.besked, 'Kvaliteten kan være faldet');
  assert.ok(status.dageTilbage < 0);
});

// --- Skiftet mellem de tre farver ---

test('lang frysetid: gul, når der er under en måned tilbage', () => {
  const koelle = vare({ type: 'hjortevildt', frosset: '2026-03-20' });   // brug helst inden 20. dec.
  assert.equal(niveau(koelle, '2026-03-20'), 'god');
  assert.equal(niveau(koelle, '2026-11-20'), 'god');     // præcis en måned tilbage
  assert.equal(niveau(koelle, '2026-11-21'), 'snart');   // under en måned tilbage
  assert.equal(niveau(koelle, '2026-12-20'), 'snart');   // sidste dag
  assert.equal(niveau(koelle, '2026-12-21'), 'over');
});

test('kort frysetid (3 måneder eller mindre): gul, når der er under to uger tilbage', () => {
  const fars = vare({ type: 'hakket', frosset: '2026-03-01' });          // brug helst inden 1. juni
  assert.equal(niveau(fars, '2026-05-02'), 'god');       // en måned tilbage er stadig god tid
  assert.equal(niveau(fars, '2026-05-18'), 'god');       // præcis 14 dage tilbage
  assert.equal(niveau(fars, '2026-05-19'), 'snart');     // 13 dage tilbage
  assert.equal(niveau(fars, '2026-06-01'), 'snart');
  assert.equal(niveau(fars, '2026-06-02'), 'over');

  const bacon = vare({ type: 'bacon', frosset: '2026-12-01' });          // brug helst inden 1. jan.
  assert.equal(niveau(bacon, '2026-12-18'), 'god');
  assert.equal(niveau(bacon, '2026-12-19'), 'snart');
  assert.equal(niveau(bacon, '2027-01-02'), 'over');
});

test('grænsen mellem kort og lang frysetid ligger mellem 3 og 4 måneder', () => {
  // 20 dage tilbage: god tid ved 3 måneder (to-ugers-reglen), gul ved 4 måneder (måneds-reglen).
  assert.equal(niveau(vare({ maaneder: 3, frosset: '2026-03-01' }), '2026-05-12'), 'god');
  assert.equal(niveau(vare({ maaneder: 4, frosset: '2026-02-01' }), '2026-05-12'), 'snart');
});

// --- Rettelser af frysetid ---

test('frysetid kan rettes for typen og for den enkelte vare', () => {
  const koelle = vare({ type: 'hjortevildt' });
  assert.equal(maanederFor(koelle), 9);
  assert.equal(maanederFor(koelle, { hjortevildt: 12 }), 12);
  assert.equal(maanederFor({ ...koelle, maaneder: 6 }, { hjortevildt: 12 }), 6);   // varens egen vinder
  assert.equal(maanederFor(vare({ type: 'findes-ikke' })), 3);                     // ukendt type regnes som Andet

  const frosset = vare({ type: 'hjortevildt', frosset: '2026-03-20' });
  assert.equal(niveau(frosset, '2026-12-10'), 'snart');
  assert.equal(niveau(frosset, '2026-12-10', { hjortevildt: 12 }), 'god');
  assert.equal(frysestatus(frosset, '2026-12-10', { hjortevildt: 12 }).brugInden, '2027-03-20');
});

// --- Rækkefølge ---

test('varer tættest på eller over tiden står øverst', () => {
  const varer = [
    vare({ navn: 'Ærter', type: 'groent', frosset: '2026-11-01' }),
    vare({ navn: 'Bacon', type: 'bacon', frosset: '2026-10-01' }),          // over tiden
    vare({ navn: 'Dyrekølle', type: 'hjortevildt', frosset: '2026-03-20' }), // snart
  ];
  const sorteret = medStatus(varer, '2026-12-10');
  assert.deepEqual(sorteret.map((x) => x.vare.navn), ['Bacon', 'Dyrekølle', 'Ærter']);
  assert.equal(sorteret.filter((x) => boerBrugesSnart(x.status)).length, 2);
});

// --- Gæt af type ---

test('typen gættes ud fra navnet', () => {
  const forventet = {
    'Dyrekølle': 'hjortevildt',
    'Rådyrryg': 'hjortevildt',
    'Krondyr mørbrad': 'hjortevildt',
    'Hakket hjort': 'hakket',
    'Hakket oksekød': 'hakket',
    'Hjortegryde': 'faerdigret',
    'Vildsvinekølle': 'vildt',
    'Fasan': 'vildt',
    'Gråand': 'vildt',
    'Oksemørbrad': 'okse',
    'Lammekølle': 'lam',
    'Svinekoteletter': 'svin',
    'Flæskesteg': 'svin',
    'Kyllingebryst': 'fjerkrae',
    'And': 'fjerkrae',
    'Bacon i tern': 'bacon',
    'Medisterpølse': 'bacon',
    'Salami': 'bacon',
    'Torskefilet': 'magerfisk',
    'Røget laks': 'fedfisk',
    'Tunbøf': 'fedfisk',
    'Rugbrød': 'broed',
    'Hvidløgsbrød': 'broed',
    'Boller': 'broed',
    'Ærter': 'groent',
    'Hakket spinat': 'groent',
    'Peberfrugt': 'groent',
    'Hindbær': 'frugt',
    'Rabarber': 'frugt',
    'Kyllingesuppe': 'faerdigret',
    'Lasagne': 'faerdigret',
    'Rester fra søndag': 'faerdigret',
    'Kødsovs': 'faerdigret',
    'Mandler': 'andet',
    'Smør': 'andet',
    '': 'andet',
  };
  for (const [navn, type] of Object.entries(forventet)) {
    assert.equal(gaetType(navn), type, `"${navn}" burde være ${type}`);
  }
});
