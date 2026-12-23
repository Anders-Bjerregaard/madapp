// Forslag til retter ud fra det, der ligger hjemme.

import test from 'node:test';
import assert from 'node:assert/strict';
import { findForslag, udenForslag } from '../js/forslag.js';

const ret = (navn, ingredienser, ekstra = {}) => ({ navn, ingredienser: ingredienser.map((i) => ({ navn: i })), ...ekstra });
const god = (id, navn) => ({ vare: { id, navn }, status: { niveau: 'god' } });
const snart = (id, navn) => ({ vare: { id, navn }, status: { niveau: 'snart' } });

const RETTER = [
  ret('Lasagne', ['hakket oksekød', 'lasagneplader', 'mælk']),
  ret('Vildtgryde', ['vildtkød', 'champignon'], { soeg: ['dyrekølle', 'hjort'] }),
  ret('Pandekager', ['mel', 'mælk', 'æg']),
  ret('Laks med ris', ['laks', 'ris']),
];

test('retter med varer, der snart bør bruges, kommer først', () => {
  const varer = [snart('1', 'Dyrekølle'), god('2', 'Hakket oksekød'), god('3', 'Letmælk')];
  const forslag = findForslag(RETTER, varer);
  assert.deepEqual(forslag.map((f) => f.ret.navn), ['Vildtgryde', 'Lasagne', 'Pandekager']);
  assert.equal(forslag[0].grund, 'Bruger dyrekølle, som bør bruges snart');
  assert.equal(forslag[1].grund, 'Du har hakket oksekød og letmælk');
});

test('retter, der ikke bruger noget af det, der ligger hjemme, foreslås ikke', () => {
  const forslag = findForslag(RETTER, [god('1', 'Ærter')]);
  assert.deepEqual(forslag, []);
});

test('uden varer er der ingen forslag', () => {
  assert.deepEqual(findForslag(RETTER, []), []);
});

test('egne retter går forud for idéer, når de står lige', () => {
  const retter = [ret('Idé med laks', ['laks']), ret('Min laks', ['laks'], { egen: true })];
  const forslag = findForslag(retter, [god('1', 'Laks')]);
  assert.deepEqual(forslag.map((f) => f.ret.navn), ['Min laks', 'Idé med laks']);
});

test('der vises højst det antal, der bedes om', () => {
  const mange = Array.from({ length: 12 }, (_, nr) => ret(`Ret ${nr}`, ['mælk']));
  assert.equal(findForslag(mange, [god('1', 'Mælk')], 4).length, 4);
});

test('varer, der haster, men som ingen ret bruger, vises som inspiration', () => {
  const varer = [snart('1', 'Dyrekølle'), snart('2', 'Skinke'), god('3', 'Letmælk')];
  const forslag = findForslag(RETTER, varer);
  assert.deepEqual(udenForslag(varer, forslag).map((v) => v.navn), ['Skinke']);
});
