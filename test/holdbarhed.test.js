// Test af køleskabets datoer, den fælles status for fryser og køleskab, rækkefølgen og ikonerne.

import test from 'node:test';
import assert from 'node:assert/strict';

import { koelestatus, vareStatus, medStatus, boerBrugesSnart, ikonFor } from '../js/holdbarhed.js';
import { visKortDato, visLangDato } from '../js/dato.js';

const koel = (felter) => ({ navn: 'Vare', type: 'andet', frosset: '2026-12-20', holdbar: null, ...felter });

test('køleskab uden dato viser kun, hvor længe varen har ligget', () => {
  const i = koelestatus(koel({}), '2026-12-20');
  assert.equal(i.tidTekst, 'Lagt i køleskabet i dag');
  assert.equal(i.niveau, 'god');
  assert.equal(i.dageTilbage, null);
  assert.equal(i.andel, null);
  assert.equal(koelestatus(koel({}), '2026-12-21').tidTekst, '1 dag i køleskabet');
  assert.equal(koelestatus(koel({}), '2026-12-25').tidTekst, '5 dage i køleskabet');
  // Uden dato advares der aldrig, heller ikke efter lang tid.
  assert.equal(koelestatus(koel({}), '2027-03-01').niveau, 'god');
});

test('køleskab med dato: skiftet mellem de tre farver', () => {
  const maelk = koel({ holdbar: '2026-12-27' });
  assert.equal(koelestatus(maelk, '2026-12-24').niveau, 'god');     // 3 dage tilbage
  assert.equal(koelestatus(maelk, '2026-12-25').niveau, 'snart');   // 2 dage tilbage
  assert.equal(koelestatus(maelk, '2026-12-27').niveau, 'snart');   // sidste dag
  assert.equal(koelestatus(maelk, '2026-12-28').niveau, 'over');
});

test('køleskab med dato: tekster', () => {
  const maelk = koel({ holdbar: '2026-12-27' });
  assert.equal(koelestatus(maelk, '2026-12-22').tidTekst, 'Holdbar 5 dage endnu');
  assert.equal(koelestatus(maelk, '2026-12-26').tidTekst, 'Holdbar til i morgen');
  assert.equal(koelestatus(maelk, '2026-12-27').tidTekst, 'Holdbar til i dag');
  assert.equal(koelestatus(maelk, '2026-12-26').besked, 'Brug snart');
  const over = koelestatus(maelk, '2026-12-30');
  assert.equal(over.tidTekst, 'Holdbar til 27. dec.');
  assert.equal(over.besked, 'Over datoen');
  assert.equal(over.dageTilbage, -3);
});

test('bjælken viser, hvor meget af tiden der er gået', () => {
  const maelk = koel({ frosset: '2026-12-20', holdbar: '2026-12-30' });
  assert.equal(koelestatus(maelk, '2026-12-25').andel, 0.5);
  assert.equal(koelestatus(maelk, '2027-01-15').andel, 1);
  const koelle = { navn: 'Dyrekølle', type: 'hjortevildt', maaneder: null, frosset: '2026-01-01' };
  const halvvejs = vareStatus(koelle, 'fryser', '2026-05-17');
  assert.ok(halvvejs.andel > 0.49 && halvvejs.andel < 0.51);
  assert.equal(vareStatus(koelle, 'fryser', '2027-06-01').andel, 1);
});

test('stedet afgør, om der regnes med frysetid eller dato fra pakken', () => {
  const vare = { navn: 'Hakket oksekød', type: 'hakket', maaneder: null, frosset: '2026-09-01', holdbar: null };
  assert.equal(vareStatus(vare, 'fryser', '2026-12-10').niveau, 'over');
  assert.equal(vareStatus(vare, 'fryser', '2026-12-10').besked, 'Kvaliteten kan være faldet');
  assert.equal(vareStatus(vare, 'koeleskab', '2026-12-10').niveau, 'god');
});

test('rækkefølge på tværs af fryser og køleskab: det, der haster mest, står øverst', () => {
  const varer = [
    { id: 'a', navn: 'Ærter', type: 'groent', maaneder: null, frosset: '2026-12-01', sted: 'fryser' },
    { id: 'b', navn: 'Mælk', type: 'andet', frosset: '2026-12-20', holdbar: '2026-12-24', sted: 'koeleskab' },
    { id: 'c', navn: 'Bacon', type: 'bacon', maaneder: null, frosset: '2026-10-01', sted: 'fryser' },
    { id: 'd', navn: 'Rester', type: 'faerdigret', frosset: '2026-12-21', holdbar: null, sted: 'koeleskab' },
  ];
  const sorteret = medStatus(varer, (v) => v.sted, '2026-12-23');
  assert.deepEqual(sorteret.map((x) => x.vare.navn), ['Bacon', 'Mælk', 'Rester', 'Ærter']);
  assert.deepEqual(sorteret.filter((x) => boerBrugesSnart(x.status)).map((x) => x.vare.navn), ['Bacon', 'Mælk']);
});

test('ikonet gættes ud fra navnet, ellers bruges typens', () => {
  const ikon = (navn, type = 'andet') => ikonFor({ navn, type });
  assert.equal(ikon('Letmælk'), '🥛');
  assert.equal(ikon('Danbo ost'), '🧀');
  assert.equal(ikon('Toastbrød'), '🍞');          // ender på "ost", men er brød
  assert.equal(ikon('Æg'), '🥚');
  assert.equal(ikon('Dyrekølle', 'hjortevildt'), '🦌');
  assert.equal(ikon('Kyllingesuppe', 'faerdigret'), '🍲');
  assert.equal(ikon('Ris'), '🍽️');               // ender på "is", men er ikke is
  assert.equal(ikon('Vaniljeis'), '🍦');
  assert.equal(ikon('Svinekam', 'svin'), '🐖');   // "vin" indgår, men det er ikke vin
  assert.equal(ikon('Noget ukendt', 'lam'), '🐑');
});

test('korte og lange datoer på dansk', () => {
  assert.equal(visKortDato('2026-12-27'), '27. dec.');
  assert.equal(visLangDato('2026-12-23'), 'onsdag 23. december');
  assert.equal(visLangDato('2027-01-01'), 'fredag 1. januar');
});
