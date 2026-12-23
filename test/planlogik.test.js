// Madplanen holdt op mod det, der ligger hjemme.

import test from 'node:test';
import assert from 'node:assert/strict';
import { behovFra, daekningPrDag, opsummer } from '../js/planlogik.js';

const dag = (id, navn, ingredienser, lavet = false) => ({ id, navn, lavet, ingredienser: ingredienser.map(([n, m, e]) => ({ navn: n, maengde: m, enhed: e })) });
const PLAN = Object.fromEntries([
  dag('2026-12-23', 'Lasagne', [['hakket oksekød', 500, 'g'], ['lasagneplader', 250, 'g']]),
  dag('2026-12-25', 'Hakkebøf', [['hakket oksekød', 500, 'g'], ['løg', 4, 'stk']]),
  dag('2026-12-21', 'Pandekager', [['mælk', 0.5, 'l']], true),
  dag('2027-01-05', 'Tacos', [['hakket oksekød', 500, 'g']]),
].map((d) => [d.id, d]));
const VARER = [{ id: 'a', navn: 'Hakket oksekød', maengde: 800, enhed: 'g' }, { id: 'b', navn: 'Løg', maengde: 6, enhed: 'stk' }];

test('behovet tages i datoorden og kun inden for perioden', () => {
  const behov = behovFra(PLAN, '2026-12-21', '2026-12-27');
  assert.deepEqual(behov.map((b) => `${b.dato} ${b.navn}`), [
    '2026-12-23 hakket oksekød', '2026-12-23 lasagneplader', '2026-12-25 hakket oksekød', '2026-12-25 løg',
  ]);
});

test('retter, der er lavet, skal ikke bruge mere', () => {
  assert.equal(behovFra(PLAN, '2026-12-21', '2026-12-27').some((b) => b.ret === 'Pandekager'), false);
});

test('onsdagens ret får varerne før fredagens', () => {
  const prDag = daekningPrDag(PLAN, VARER, '2026-12-21', '2026-12-27');
  assert.deepEqual(opsummer(prDag.get('2026-12-23')), { iAlt: 2, mangler: ['lasagneplader'], uklare: [] });
  assert.deepEqual(opsummer(prDag.get('2026-12-25')), { iAlt: 2, mangler: ['hakket oksekød'], uklare: [] });
  assert.equal(prDag.get('2026-12-25')[0].mangler, 200, 'fredag mangler de 200 g, onsdag ikke efterlod');
});

test('ligger varen hjemme i en anden enhed, mangler den ikke, men mængden skal tjekkes', () => {
  const plan = { '2026-12-24': dag('2026-12-24', 'Dyresteg', [['dyrekølle', 1.2, 'kg'], ['fløde', 0.5, 'l']]) };
  const varer = [{ id: 'a', navn: 'Dyrekølle', maengde: 1, enhed: 'stk' }];
  const prDag = daekningPrDag(plan, varer, '2026-12-21', '2026-12-27');
  assert.deepEqual(opsummer(prDag.get('2026-12-24')), { iAlt: 2, mangler: ['fløde'], uklare: ['dyrekølle'] });
});

test('en dag uden ret har ingen linjer', () => {
  const prDag = daekningPrDag(PLAN, VARER, '2026-12-21', '2026-12-27');
  assert.equal(prDag.has('2026-12-24'), false);
  assert.deepEqual(opsummer(prDag.get('2026-12-24')), { iAlt: 0, mangler: [], uklare: [] });
});
