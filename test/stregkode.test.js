// Test af stregkodeopslag: læsning af svar fra Open Food Facts, mængder, og hvad der sker uden net.

import test from 'node:test';
import assert from 'node:assert/strict';

import { laesMaengde, laesProdukt, slaaOp } from '../js/stregkode.js';

test('mængder fra pakken læses og omregnes til appens enheder', () => {
  assert.deepEqual(laesMaengde('500 g'), { maengde: 500, enhed: 'g' });
  assert.deepEqual(laesMaengde('400 g e'), { maengde: 400, enhed: 'g' });
  assert.deepEqual(laesMaengde('1,5 kg'), { maengde: 1.5, enhed: 'kg' });
  assert.deepEqual(laesMaengde('1 L'), { maengde: 1, enhed: 'l' });
  assert.deepEqual(laesMaengde('330ml'), { maengde: 0.33, enhed: 'l' });
  assert.deepEqual(laesMaengde('70 cl'), { maengde: 0.7, enhed: 'l' });
  assert.deepEqual(laesMaengde('2.5 dl'), { maengde: 0.25, enhed: 'l' });
  assert.equal(laesMaengde('6 stk'), null);
  assert.equal(laesMaengde(''), null);
  assert.equal(laesMaengde(undefined), null);
});

test('svar fra Open Food Facts bliver til navn og mængde', () => {
  const svar = {
    status: 1,
    product: { product_name: 'Nutella', brands: 'Ferrero', quantity: '400 g e', product_quantity: 400, product_quantity_unit: 'g' },
  };
  assert.deepEqual(laesProdukt(svar), { navn: 'Nutella', maengde: 400, enhed: 'g' });
});

test('det danske navn foretrækkes, og navnet får stort begyndelsesbogstav', () => {
  const svar = { status: 1, product: { product_name: 'Peas', product_name_da: 'fine ærter', quantity: '' } };
  assert.deepEqual(laesProdukt(svar), { navn: 'Fine ærter' });
});

test('ukendt vare eller vare uden navn giver intet forslag', () => {
  assert.equal(laesProdukt({ status: 0, status_verbose: 'product not found' }), null);
  assert.equal(laesProdukt({ status: 1, product: { product_name: '  ' } }), null);
  assert.equal(laesProdukt(null), null);
});

test('en vare, appen husker, slås ikke op på nettet', async () => {
  let kald = 0;
  const hent = async () => { kald += 1; throw new Error('må ikke kaldes'); };
  const svar = await slaaOp('5701234567890', { '5701234567890': { navn: 'Hjemmelavet leverpostej', enhed: 'stk', maengde: 1 } }, hent);
  assert.deepEqual(svar, { kilde: 'husket', navn: 'Hjemmelavet leverpostej', enhed: 'stk', maengde: 1 });
  assert.equal(kald, 0);
});

test('opslag på nettet: fundet, ikke fundet og uden net', async () => {
  const fundet = async (adresse) => {
    assert.ok(adresse.includes('/product/3017620422003?fields='));
    return { json: async () => ({ status: 1, product: { product_name: 'Nutella', quantity: '400 g' } }) };
  };
  assert.deepEqual(await slaaOp('3017620422003', {}, fundet), { kilde: 'net', navn: 'Nutella', maengde: 400, enhed: 'g' });

  const ikkeFundet = async () => ({ json: async () => ({ status: 0 }) });
  assert.deepEqual(await slaaOp('1234567890123', {}, ikkeFundet), { kilde: 'ukendt' });

  const udenNet = async () => { throw new TypeError('Failed to fetch'); };
  assert.deepEqual(await slaaOp('1234567890123', {}, udenNet), { kilde: 'offline' });
});
