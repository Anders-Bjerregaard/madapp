// Regler for deling mellem enheder: koder, og hvilken udgave der vinder.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KODE_TEGN, nyKode, rensKode, visKode, postId, nytStempel, vaelg, erEkko, tilSky, fraSky,
} from '../js/synklogik.js';

test('en ny kode er 12 tegn uden tegn, der kan forveksles', () => {
  for (let i = 0; i < 200; i += 1) {
    const kode = nyKode();
    assert.equal(kode.length, 12);
    assert.match(kode, /^[A-HJ-NP-Z2-9]{12}$/);
  }
  assert.equal(KODE_TEGN.length, 32);
  assert.notEqual(nyKode(), nyKode());
});

test('koden kan skrives med små bogstaver, mellemrum og bindestreger', () => {
  assert.equal(rensKode('abcd-efgh-jkmn'), 'ABCDEFGHJKMN');
  assert.equal(rensKode(' ABCD EFGH JKMN '), 'ABCDEFGHJKMN');
  assert.equal(rensKode(visKode('ABCDEFGHJKMN')), 'ABCDEFGHJKMN');
});

test('en forkert kode afvises', () => {
  assert.equal(rensKode('ABCD-EFGH'), null, 'for kort');
  assert.equal(rensKode('ABCD-EFGH-JKMN-PQRS'), null, 'for lang');
  assert.equal(rensKode('ABCD-EFGH-JK0N'), null, 'nul findes ikke i koder');
  assert.equal(rensKode('ABCD-EFGH-JKIN'), null, 'I findes ikke i koder');
  assert.equal(rensKode(''), null);
  assert.equal(rensKode(null), null);
});

test('koden vises i grupper på fire', () => {
  assert.equal(visKode('ABCDEFGHJKMN'), 'ABCD-EFGH-JKMN');
});

test('en post får navn efter lager og id', () => {
  assert.equal(postId('varer', 'abc-123'), 'varer~abc-123');
  assert.equal(postId('stregkoder', 5701234567890), 'stregkoder~5701234567890');
  assert.throws(() => postId('varer', 'a/b'));
});

test('en ændring er altid nyere end den udgave, der rettes i', () => {
  assert.equal(nytStempel(null, 1000), 1000);
  assert.equal(nytStempel({ aendret: 500 }, 1000), 1000);
  assert.equal(nytStempel({ aendret: 5000 }, 1000), 5001, 'uret går bagud: tæl én op i stedet');
  assert.equal(nytStempel({}, 1000), 1000);
});

test('den sidst rettede udgave vinder', () => {
  assert.equal(vaelg(null, { aendret: 10 }), 'sky', 'findes ikke her endnu');
  assert.equal(vaelg({ aendret: 10 }, { aendret: 20 }), 'sky');
  assert.equal(vaelg({ aendret: 20 }, { aendret: 10 }), 'lokal');
  assert.equal(vaelg({ aendret: 10 }, { aendret: 10 }), 'sky', 'står de lige, vinder skyens');
  assert.equal(vaelg({ navn: 'Fryser' }, { aendret: 0 }), 'sky', 'poster fra før delingen tæller som ældst');
});

test('en vare, der er rettet uden net, taber til en nyere rettelse et andet sted', () => {
  const rettetUdenNet = { id: 'a', navn: 'Ærter', maengde: 400, aendret: 1000, usendt: true };
  const rettetSenere = { id: 'a', aendret: 2000, slettet: false, data: { navn: 'Ærter', maengde: 200 } };
  assert.equal(vaelg(rettetUdenNet, rettetSenere), 'sky');
});

test('en vare, der er brugt ét sted, forsvinder også, hvis den er rettet tidligere et andet sted', () => {
  const rettet = { id: 'a', navn: 'Ærter', aendret: 1000 };
  const brugt = { id: 'a', aendret: 2000, slettet: true, data: {} };
  assert.equal(vaelg(rettet, brugt), 'sky');
  assert.equal(fraSky(brugt), null);
});

test('ekko af egen ændring genkendes', () => {
  assert.equal(erEkko({ aendret: 10 }, { aendret: 10, slettet: false }), true);
  assert.equal(erEkko({ aendret: 10, slettet: true }, { aendret: 10, slettet: true }), true);
  assert.equal(erEkko({ aendret: 10 }, { aendret: 11, slettet: false }), false);
  assert.equal(erEkko({ aendret: 10 }, { aendret: 10, slettet: true }), false);
  assert.equal(erEkko(null, { aendret: 10 }), false);
});

test('en post kan pakkes til skyen og ud igen uden at ændre sig', () => {
  const vare = { id: 'a', navn: 'Dyrekølle', maengde: 1.2, enhed: 'kg', frosset: '2026-04-01', maaneder: null, aendret: 123, usendt: true };
  const sky = tilSky('varer', vare);
  assert.deepEqual(sky, {
    lager: 'varer', id: 'a', aendret: 123, slettet: false,
    data: { navn: 'Dyrekølle', maengde: 1.2, enhed: 'kg', frosset: '2026-04-01', maaneder: null },
  });
  const { usendt, ...udenSeddel } = vare;
  assert.deepEqual(fraSky(sky), udenSeddel);
});

test('en slettet post sendes som en markering, ikke som et hul', () => {
  const sky = tilSky('varer', { id: 'a', slettet: true, aendret: 50, usendt: true });
  assert.deepEqual(sky, { lager: 'varer', id: 'a', aendret: 50, slettet: true, data: {} });
});
