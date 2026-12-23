// Fordelingen af det, der ligger hjemme, på det, retterne skal bruge.
// Det er den beregning, indkøbslisten bygger på.

import test from 'node:test';
import assert from 'node:assert/strict';
import { fordel, omregn } from '../js/lager.js';

const mangler = (linjer) => linjer.filter((l) => l.mangler > 0).map((l) => `${l.behov.navn}: ${l.mangler} ${l.behov.enhed}`);

test('lasagne: hakket kød er i fryseren, så kun pasta og tomater mangler', () => {
  const lasagne = [
    { navn: 'hakket kød', maengde: 500, enhed: 'g' },
    { navn: 'pasta', maengde: 250, enhed: 'g' },
    { navn: 'tomater', maengde: 2, enhed: 'stk' },
  ];
  const fryser = [{ id: 'a', navn: 'Hakket oksekød', maengde: 500, enhed: 'g' }];
  assert.deepEqual(mangler(fordel(lasagne, fryser)), ['pasta: 250 g', 'tomater: 2 stk']);
});

test('er der for lidt i fryseren, mangler resten', () => {
  const [linje] = fordel(
    [{ navn: 'hakket oksekød', maengde: 500, enhed: 'g' }],
    [{ id: 'a', navn: 'Hakket oksekød', maengde: 300, enhed: 'g' }],
  );
  assert.equal(linje.mangler, 200);
  assert.deepEqual(linje.brugt.map((b) => b.maengde), [300]);
});

test('to retter med samme vare: mængden i fryseren tælles kun én gang', () => {
  const behov = [
    { navn: 'hakket oksekød', maengde: 500, enhed: 'g', ret: 'Lasagne' },
    { navn: 'hakket oksekød', maengde: 500, enhed: 'g', ret: 'Hakkebøf' },
  ];
  const linjer = fordel(behov, [{ id: 'a', navn: 'Hakket oksekød', maengde: 800, enhed: 'g' }]);
  assert.equal(linjer[0].mangler, 0, 'den første ret er dækket');
  assert.equal(linjer[1].mangler, 200, 'den anden får kun det, der er tilbage');
  assert.deepEqual(linjer.map((l) => l.brugt[0].maengde), [500, 300]);
});

test('kg og gram regnes om', () => {
  assert.equal(omregn(1.2, 'kg', 'g'), 1200);
  assert.equal(omregn(500, 'g', 'kg'), 0.5);
  const [linje] = fordel(
    [{ navn: 'hakket oksekød', maengde: 500, enhed: 'g' }],
    [{ id: 'a', navn: 'Hakket oksekød', maengde: 1.2, enhed: 'kg' }],
  );
  assert.equal(linje.mangler, 0);
  assert.equal(linje.brugt[0].maengde, 0.5, 'der tages et halvt kilo af varen');
});

test('stk. og gram kan ikke sammenlignes: varen mangler, men nævnes', () => {
  assert.equal(omregn(1, 'stk', 'g'), null);
  const dyrekoelle = { id: 'a', navn: 'Dyrekølle', maengde: 1, enhed: 'stk' };
  const [linje] = fordel([{ navn: 'dyrekølle', maengde: 1200, enhed: 'g' }], [dyrekoelle]);
  assert.equal(linje.mangler, 1200);
  assert.deepEqual(linje.brugt, []);
  assert.deepEqual(linje.uklare, [dyrekoelle]);
});

test('er der flere af samme vare, bruges den øverste (den, der haster mest) først', () => {
  const gammel = { id: 'gammel', navn: 'Hakket oksekød', maengde: 400, enhed: 'g' };
  const ny = { id: 'ny', navn: 'Hakket oksekød', maengde: 400, enhed: 'g' };
  const [linje] = fordel([{ navn: 'hakket oksekød', maengde: 500, enhed: 'g' }], [gammel, ny]);
  assert.deepEqual(linje.brugt.map((b) => [b.vare.id, b.maengde]), [['gammel', 400], ['ny', 100]]);
  assert.equal(linje.mangler, 0);
});

test('en vare, der ikke findes hjemme, mangler helt', () => {
  const [linje] = fordel([{ navn: 'lasagneplader', maengde: 250, enhed: 'g' }], [{ id: 'a', navn: 'Ærter', maengde: 500, enhed: 'g' }]);
  assert.equal(linje.mangler, 250);
  assert.deepEqual(linje.uklare, []);
});

test('fordelingen ændrer ikke på varerne selv', () => {
  const vare = { id: 'a', navn: 'Mælk', maengde: 1, enhed: 'l' };
  fordel([{ navn: 'mælk', maengde: 0.5, enhed: 'l' }], [vare]);
  assert.equal(vare.maengde, 1);
});
