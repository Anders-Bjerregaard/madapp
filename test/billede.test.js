// Billeder af retter gøres mindre, før de gemmes. Her afprøves målene.

import test from 'node:test';
import assert from 'node:assert/strict';
import { tilpasMaal, STOERSTE_TEKST } from '../js/billede.js';

test('et stort liggende billede fra kameraet bliver 1000 på den lange led', () => {
  assert.deepEqual(tilpasMaal(4032, 3024, 1000), { bredde: 1000, hoejde: 750 });
});

test('et stående billede beholder sin form', () => {
  assert.deepEqual(tilpasMaal(3024, 4032, 1000), { bredde: 750, hoejde: 1000 });
});

test('et lille billede gøres ikke større', () => {
  assert.deepEqual(tilpasMaal(640, 480, 1000), { bredde: 640, hoejde: 480 });
});

test('et meget aflangt billede bliver aldrig 0 punkter højt', () => {
  assert.deepEqual(tilpasMaal(10000, 3, 1000), { bredde: 1000, hoejde: 1 });
});

test('det gemte billede holder sig langt under grænsen for én delt post (1 MB)', () => {
  assert.ok(STOERSTE_TEKST <= 500_000);
});
