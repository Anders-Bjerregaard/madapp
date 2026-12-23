// Uger og ugedage til madplanen.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ugedagNr, mandagFor, ugenummer, visUgedag, dagIMaaned } from '../js/dato.js';

test('ugen begynder mandag', () => {
  assert.equal(ugedagNr('2026-12-21'), 0, 'mandag');
  assert.equal(ugedagNr('2026-12-23'), 2, 'onsdag');
  assert.equal(ugedagNr('2026-12-27'), 6, 'søndag');
  assert.equal(visUgedag('2026-12-23'), 'onsdag');
  assert.equal(dagIMaaned('2026-12-23'), 23);
});

test('mandagen i ugen findes, også hen over et månedsskifte', () => {
  assert.equal(mandagFor('2026-12-23'), '2026-12-21');
  assert.equal(mandagFor('2026-12-21'), '2026-12-21');
  assert.equal(mandagFor('2026-12-27'), '2026-12-21');
  assert.equal(mandagFor('2027-01-01'), '2026-12-28');
});

test('ugenumre følger kalenderen, også ved årsskiftet', () => {
  assert.equal(ugenummer('2026-12-23'), 52);
  assert.equal(ugenummer('2026-12-28'), 53, '2026 har 53 uger');
  assert.equal(ugenummer('2027-01-03'), 53, 'søndag i uge 53');
  assert.equal(ugenummer('2027-01-04'), 1);
  assert.equal(ugenummer('2024-12-30'), 1, 'mandag i uge 1 i 2025');
  assert.equal(ugenummer('2026-01-01'), 1);
  assert.equal(ugenummer('2025-12-28'), 52);
});
