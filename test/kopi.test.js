// Tjekket af en sikkerhedskopi, før den får lov at erstatte appens data.

import test from 'node:test';
import assert from 'node:assert/strict';
import { tjekKopi } from '../js/db.js';

const god = () => ({
  app: 'madapp', version: 1, eksporteret: '2026-12-25T10:00:00.000Z',
  data: {
    varer: [{ id: 'v', navn: 'Laks', maengde: 2, enhed: 'stk', frosset: '2026-12-01' }],
    frysere: [{ id: 'fryser', navn: 'Fryser', slags: 'fryser' }],
    retter: [{ id: 'r', navn: 'Min gryde', ingredienser: [{ navn: 'løg', maengde: 1, enhed: 'stk' }] }],
    plan: [{ id: '2026-12-25', navn: 'Rester', ingredienser: [] }],
    indkoeb: [{ id: 'i', slags: 'egen', navn: 'Kaffe' }],
    stregkoder: [{ id: '5701234567890', navn: 'Mælk' }],
    indstillinger: [{ id: 'favoritter', vaerdi: ['Kaffe'] }],
  },
});

test('en almindelig kopi godkendes, også en ældre uden alle lagre', () => {
  assert.doesNotThrow(() => tjekKopi(god()));
  const gammel = god();
  delete gammel.data.retter;
  delete gammel.data.plan;
  delete gammel.data.indkoeb;
  delete gammel.eksporteret;
  assert.doesNotThrow(() => tjekKopi(gammel));
});

test('en fil fra noget andet afvises', () => {
  assert.throws(() => tjekKopi(null), /ikke en sikkerhedskopi/);
  assert.throws(() => tjekKopi({ app: 'andet', data: {} }), /ikke en sikkerhedskopi/);
  assert.throws(() => tjekKopi({ app: 'madapp' }), /ikke en sikkerhedskopi/);
});

test('en kopi, der ville låse appen, afvises, før noget slettes', () => {
  const med = (aendring) => { const kopi = god(); aendring(kopi.data); return kopi; };
  const beskadiget = /beskadiget/;
  assert.throws(() => tjekKopi(med((d) => { d.varer = 'ikke en liste'; })), beskadiget);
  assert.throws(() => tjekKopi(med((d) => { d.varer = [{ navn: 'uden id', maengde: 1 }]; })), beskadiget);
  assert.throws(() => tjekKopi(med((d) => { delete d.varer[0].navn; })), beskadiget, 'vare uden navn');
  assert.throws(() => tjekKopi(med((d) => { d.varer[0].maengde = 'to'; })), beskadiget, 'mængde, der ikke er et tal');
  assert.throws(() => tjekKopi(med((d) => { delete d.retter[0].navn; })), beskadiget, 'ret uden navn');
  assert.throws(() => tjekKopi(med((d) => { delete d.retter[0].ingredienser; })), beskadiget, 'ret uden ingredienser');
  assert.throws(() => tjekKopi(med((d) => { d.plan[0].ingredienser = [{ navn: 'løg' }]; })), beskadiget, 'ingrediens uden mængde');
  assert.throws(() => tjekKopi(med((d) => { d.frysere[0].navn = ''; })), beskadiget, 'sted uden navn');
  assert.throws(() => tjekKopi(med((d) => { d.indkoeb = [null]; })), beskadiget);
});
