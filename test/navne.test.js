// Navne behøver ikke være skrevet helt ens for at være samme vare.

import test from 'node:test';
import assert from 'node:assert/strict';
import { passer, sammeNavn, ord } from '../js/navne.js';

const ens = (a, b) => assert.equal(passer(a, b), true, `"${a}" og "${b}" burde være samme vare`);
const forskellige = (a, b) => assert.equal(passer(a, b), false, `"${a}" og "${b}" burde ikke være samme vare`);

test('store og små bogstaver er ligegyldige', () => {
  ens('hakket oksekød', 'Hakket Oksekød');
  ens('DYREKØLLE', 'dyrekølle');
});

test('tal, procenter og fyldord ses der bort fra', () => {
  ens('hakket oksekød', 'Hakket oksekød 8-12%');
  ens('kylling', 'Hel kylling');
  ens('ærter', 'Frosne ærter');
  assert.deepEqual(ord('Økologisk letmælk 1,5%'), ['letmælk']);
});

test('sammensatte ord: oksekød er kød, rødløg er løg, letmælk er mælk', () => {
  ens('hakket kød', 'Hakket oksekød');
  ens('løg', 'Rødløg');
  ens('mælk', 'Letmælk');
  ens('ris', 'Grødris');
  ens('fløde', 'Piskefløde');
});

test('udskæringer: kyllingebryst er kylling', () => {
  ens('kylling', 'Kyllingebryst');
  ens('laks', 'Laksefilet');
  ens('kylling', 'Kyllingeoverlår');
});

test('ental og flertal', () => {
  ens('tomater', 'tomat');
  ens('kartofler', 'kartoffel');
  ens('gulerødder', 'gulerod');
  ens('pølser', 'pølse');
});

test('ord, der bare ligner hinanden, er ikke samme vare', () => {
  forskellige('ost', 'Toast');
  forskellige('ris', 'Gris');
  forskellige('løg', 'Hvidløg');
  forskellige('mælk', 'Kokosmælk');
  forskellige('pasta', 'Pastasauce');
  forskellige('æg', 'Æggenudler');
  forskellige('tomater', 'Tomatsauce');
  forskellige('is', 'Ris');
});

test('forskellige slags kød holdes adskilt', () => {
  forskellige('hakket svinekød', 'Hakket oksekød');
  forskellige('kylling', 'Kalkun');
  forskellige('laks', 'Torsk');
});

test('tomme navne passer ikke på noget', () => {
  forskellige('', 'Mælk');
  forskellige('mælk', '   ');
});

test('samme navn: kun stavemåden med store bogstaver og mellemrum må afvige', () => {
  assert.equal(sammeNavn(' Lasagne ', 'lasagne'), true);
  assert.equal(sammeNavn('Boller  i karry', 'boller i karry'), true);
  assert.equal(sammeNavn('Lasagne', 'Grøntsagslasagne'), false);
});
