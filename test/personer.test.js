// Omregning af en rets mængder til et andet antal personer.

import test from 'node:test';
import assert from 'node:assert/strict';
import { omregn, omregnMaengde, afrundMaengde, visPersoner } from '../js/personer.js';

const lasagne = [
  { navn: 'hakket oksekød', maengde: 500, enhed: 'g' },
  { navn: 'løg', maengde: 1, enhed: 'stk' },
  { navn: 'hakkede tomater', maengde: 2, enhed: 'stk' },
  { navn: 'mælk', maengde: 0.5, enhed: 'l' },
  { navn: 'revet ost', maengde: 150, enhed: 'g' },
];
const maengder = (liste) => liste.map((i) => i.maengde);

test('samme antal personer: mængderne røres ikke', () => {
  assert.deepEqual(omregn(lasagne, 4, 4), lasagne);
  assert.equal(omregnMaengde(333, 'g', 4, 4), 333, 'heller ikke skæve tal, man selv har skrevet');
});

test('fra 4 til 2 personer: det halve', () => {
  assert.deepEqual(maengder(omregn(lasagne, 4, 2)), [250, 0.5, 1, 0.25, 75]);
});

test('fra 4 til 6 personer: halvanden gang så meget', () => {
  assert.deepEqual(maengder(omregn(lasagne, 4, 6)), [750, 1.5, 3, 0.75, 225]);
});

test('fra 4 til 8 personer: det dobbelte', () => {
  assert.deepEqual(maengder(omregn(lasagne, 4, 8)), [1000, 2, 4, 1, 300]);
});

test('skæve resultater rundes af til noget, man kan købe', () => {
  assert.equal(omregnMaengde(500, 'g', 4, 3), 375);
  assert.equal(omregnMaengde(500, 'g', 4, 5), 625);
  assert.equal(omregnMaengde(100, 'g', 4, 3), 75);
  assert.equal(omregnMaengde(1.5, 'kg', 4, 5), 1.9, 'kilo i trin på 50 gram');
  assert.equal(omregnMaengde(0.25, 'l', 4, 6), 0.4);
  assert.equal(omregnMaengde(12, 'stk', 4, 5), 15);
  assert.equal(omregnMaengde(8, 'stk', 4, 3), 6);
  assert.equal(omregnMaengde(1, 'stk', 4, 5), 1.5, 'få styk i halve');
  assert.equal(omregnMaengde(1, 'stk', 4, 3), 1);
});

test('en mængde bliver aldrig nul', () => {
  assert.equal(omregnMaengde(1, 'stk', 8, 1), 0.5);
  assert.equal(omregnMaengde(10, 'g', 8, 1), 5);
  assert.equal(omregnMaengde(0.1, 'l', 8, 1), 0.05);
  assert.ok(afrundMaengde(0.01, 'portioner') > 0);
});

test('frem og tilbage giver det samme for almindelige mængder', () => {
  // (Ved skæve antal kan afrundingen flytte lidt; derfor husker arket den oprindelige mængde.)
  for (const til of [2, 6, 8]) {
    const frem = omregn(lasagne.filter((i) => i.enhed === 'g'), 4, til);
    assert.deepEqual(maengder(omregn(frem, til, 4)), [500, 150], `4 → ${til} → 4`);
  }
});

test('teksten for antal personer', () => {
  assert.equal(visPersoner(1), '1 person');
  assert.equal(visPersoner(4), '4 personer');
});
