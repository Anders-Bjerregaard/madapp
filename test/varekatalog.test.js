// Dagligvarerne til indkøbslisten og reglerne for favoritvarer.

import test from 'node:test';
import assert from 'node:assert/strict';
import { AFDELINGER, DAGLIGVARER } from '../js/data/dagligvarer.js';
import { kendtVare, erMad, passerSoegning, favoritvarer, visteVarer, medFavorit, EGNE } from '../js/varekatalog.js';

test('kataloget har mange varer, også andet end mad', () => {
  assert.ok(DAGLIGVARER.length >= 400, `kun ${DAGLIGVARER.length} varer`);
  const andet = DAGLIGVARER.filter((vare) => !vare.mad);
  assert.ok(andet.length >= 90, `kun ${andet.length} varer, der ikke er mad`);
  for (const navn of ['Toiletpapir', 'Opvasketabs', 'Tandpasta', 'Bleer', 'Kattemad', 'Batterier', 'Vaskepulver', 'Shampoo']) {
    assert.equal(kendtVare(navn)?.mad, false, navn);
  }
  for (const navn of ['Mælk', 'Rugbrød', 'Æg', 'Kaffe', 'Hakket oksekød', 'Bananer', 'Smør', 'Havregryn']) {
    assert.equal(kendtVare(navn)?.mad, true, navn);
  }
});

test('hver vare står kun ét sted og er skrevet pænt', () => {
  const set = new Set();
  for (const { navn } of DAGLIGVARER) {
    const lille = navn.toLowerCase();
    assert.ok(!set.has(lille), `${navn} står to gange`);
    set.add(lille);
    assert.equal(navn, navn.trim());
    assert.match(navn, /^[A-ZÆØÅ]/, `${navn} skal begynde med stort`);
    assert.ok(navn.length <= 26, `${navn} er for langt til en knap`);
  }
  for (const afdeling of AFDELINGER) assert.ok(afdeling.varer.length >= 5, `${afdeling.navn} har for få varer`);
});

test('en vare kendes uanset store og små bogstaver', () => {
  assert.equal(kendtVare('  toiletPAPIR ')?.afdeling, 'Papir og køkken');
  assert.equal(kendtVare('Noget helt andet'), null);
});

test('kun det, kataloget kender som andet end mad, holdes ude af fryser og køleskab', () => {
  assert.equal(erMad('Toiletpapir'), false);
  assert.equal(erMad('Laks'), true);
  assert.equal(erMad('Mormors hemmelige ret'), true);   // ukendt: kan være mad
});

test('søgning finder varer på begyndelsen af et ord', () => {
  assert.ok(passerSoegning('Hakkede tomater', 'to'));
  assert.ok(passerSoegning('Tomater', 'TOM'));
  assert.ok(!passerSoegning('Kartofler', 'to'));
  assert.ok(passerSoegning('Salt til opvaskemaskine', 'opvask salt'));
  assert.ok(!passerSoegning('Salt', 'opvask salt'));

  const fundet = visteVarer({ soegning: 'toilet' }).flatMap((gruppe) => gruppe.varer);
  assert.deepEqual(fundet, ['Toiletrens', 'Toiletpapir']);
});

test('uden søgning vises alle afdelinger, eller kun den valgte', () => {
  const alle = visteVarer({});
  assert.deepEqual(alle.map((gruppe) => gruppe.afdeling), AFDELINGER.map((afdeling) => afdeling.navn));
  assert.equal(alle.flatMap((gruppe) => gruppe.varer).length, DAGLIGVARER.length);

  const baby = visteVarer({ afdeling: 'Baby' });
  assert.equal(baby.length, 1);
  assert.ok(baby[0].varer.includes('Bleer'));
});

test('favoritter vises for sig, med egne varer til sidst', () => {
  const favoritter = ['Kaffe', 'Min egen te', 'Mælk', 'Toiletpapir'];
  const vist = visteVarer({ afdeling: 'favoritter', favoritter });
  assert.deepEqual(vist, [
    { afdeling: 'Mejeri og æg', varer: ['Mælk'] },
    { afdeling: 'Kolonial', varer: ['Kaffe'] },
    { afdeling: 'Papir og køkken', varer: ['Toiletpapir'] },
    { afdeling: EGNE, varer: ['Min egen te'] },
  ]);
  assert.deepEqual(visteVarer({ afdeling: 'favoritter', favoritter: [] }), []);
  // En egen favorit kan også findes ved søgning.
  assert.deepEqual(visteVarer({ soegning: 'egen te', favoritter }), [{ afdeling: EGNE, varer: ['Min egen te'] }]);
});

test('favoritvarer står i butikkens rækkefølge', () => {
  assert.deepEqual(
    favoritvarer(['Toiletpapir', 'Havemøbelolie', 'Mælk', 'Æbler', 'Pose til pant']).map((vare) => vare.navn),
    ['Æbler', 'Mælk', 'Toiletpapir', 'Havemøbelolie', 'Pose til pant']);
  assert.equal(favoritvarer(['Mælk'])[0].afdeling, 'Mejeri og æg');
  assert.equal(favoritvarer(['Pose til pant'])[0].afdeling, null);
});

test('en vare kan gøres til favorit og tages af igen', () => {
  let favoritter = medFavorit([], 'mælk', true);
  assert.deepEqual(favoritter, ['Mælk']);                     // katalogets stavemåde
  favoritter = medFavorit(favoritter, 'MÆLK', true);
  assert.deepEqual(favoritter, ['Mælk']);                     // ikke to gange
  favoritter = medFavorit(favoritter, ' Pose til pant ', true);
  assert.deepEqual(favoritter, ['Mælk', 'Pose til pant']);
  assert.deepEqual(medFavorit(favoritter, 'mælk', false), ['Pose til pant']);
  assert.deepEqual(medFavorit(favoritter, 'Findes ikke', false), favoritter);
});
