// Idéerne til retter skal være lige til at sætte på madplanen.

import test from 'node:test';
import assert from 'node:assert/strict';
import { IDEER, GRUPPENAVNE, billedeFor, opskriftFor } from '../js/data/retter.js';
import { OPSKRIFTER } from '../js/data/opskrifter.js';
import { ENHEDER } from '../js/data/enheder.js';

test('hver idé har sit eget navn og id', () => {
  assert.ok(IDEER.length >= 80, `der er ${IDEER.length} idéer`);
  assert.equal(new Set(IDEER.map((ide) => ide.id)).size, IDEER.length);
  assert.equal(new Set(IDEER.map((ide) => ide.navn.toLowerCase())).size, IDEER.length);
});

test('alle ingredienser har navn, en mængde over nul og en enhed, appen kender', () => {
  const enheder = ENHEDER.map((enhed) => enhed.id);
  for (const ide of IDEER) {
    assert.ok(GRUPPENAVNE.includes(ide.gruppe), ide.navn);
    assert.ok(ide.ikon, ide.navn);
    for (const ingrediens of ide.ingredienser) {
      assert.ok(ingrediens.navn.trim().length > 1, `${ide.navn}: navn`);
      assert.equal(ingrediens.navn, ingrediens.navn.toLowerCase(), `${ide.navn}: ${ingrediens.navn} skrives med små bogstaver`);
      assert.ok(ingrediens.maengde > 0, `${ide.navn}: ${ingrediens.navn} mængde`);
      assert.ok(enheder.includes(ingrediens.enhed), `${ide.navn}: ${ingrediens.navn} enhed ${ingrediens.enhed}`);
    }
    const navne = ide.ingredienser.map((ingrediens) => ingrediens.navn);
    assert.equal(new Set(navne).size, navne.length, `${ide.navn}: samme ingrediens står to gange`);
  }
});

test('billedet til en ret: idéens eget, ellers gættet ud fra navnet', () => {
  assert.equal(billedeFor('Tacos'), '🌮');
  assert.equal(billedeFor('frikadeller med kartofler'), '🥔');
  assert.equal(billedeFor('Mormors kyllingeret'), '🍗');
  assert.equal(billedeFor('Andesteg med det hele'), '🦆');
  assert.equal(billedeFor('Sandwich'), '🍽️', '"and" inde i et andet ord er ikke en and');
  assert.equal(billedeFor('Noget helt andet'), '🍽️');
});

test('hver idé med ingredienser har en færdig opskrift', () => {
  for (const ide of IDEER) {
    if (ide.ingredienser.length === 0) {
      assert.equal(ide.noter, '', `${ide.navn} skal ikke have en opskrift`);
      continue;
    }
    const trin = ide.noter.split('\n');
    assert.ok(trin.length >= 3, `${ide.navn} mangler en opskrift`);
    trin.forEach((linje, nr) => assert.ok(linje.startsWith(`${nr + 1}. `) && linje.length > 8, `${ide.navn}: trin ${nr + 1} er skrevet forkert`));
  }
});

test('ingen opskrift hører til en ret, der ikke findes', () => {
  const navne = IDEER.map((ide) => ide.navn);
  for (const navn of Object.keys(OPSKRIFTER)) assert.ok(navne.includes(navn), `${navn} findes ikke blandt idéerne`);
});

test('opskriften nævner mindst én af rettens ingredienser', () => {
  // Fanger en opskrift, der er sat på den forkerte ret.
  const ordFra = (navn) => navn.split(' ').pop().slice(0, 5);
  for (const ide of IDEER.filter((enIde) => enIde.noter)) {
    const tekst = ide.noter.toLowerCase();
    const fundet = ide.ingredienser.filter((ingrediens) => tekst.includes(ordFra(ingrediens.navn))).length;
    assert.ok(fundet >= 1, `${ide.navn}: opskriften nævner ingen af ingredienserne`);
  }
});

test('opskriftFor finder appens opskrift ud fra navnet, uanset store og små bogstaver', () => {
  assert.ok(opskriftFor('lasagne').includes('lasagneplader'));
  assert.ok(opskriftFor(' Tacos ').includes('tacoskallerne'));
  assert.equal(opskriftFor('Mormors gryde'), '');
  assert.equal(opskriftFor('Rester'), '');
});
