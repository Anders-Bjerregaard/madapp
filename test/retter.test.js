// Idéerne til retter skal være lige til at sætte på madplanen.

import test from 'node:test';
import assert from 'node:assert/strict';
import { IDEER, GRUPPENAVNE, LANDENAVNE, RETTER_I_LANDE, billedeFor, opskriftFor } from '../js/data/retter.js';
import { OPSKRIFTER } from '../js/data/opskrifter.js';
import { ENHEDER } from '../js/data/enheder.js';

test('hver idé har sit eget navn og id', () => {
  assert.ok(IDEER.length >= 160, `der er ${IDEER.length} idéer`);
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

// --- Fotos af retterne ---

import { readdirSync, readFileSync as laesFil } from 'node:fs';
import { RETBILLEDER, MAPPE } from '../js/data/retbilleder.js';
import { fotoFor } from '../js/data/retter.js';

const billedmappe = new URL(`../${MAPPE}`, import.meta.url);
const billedfiler = readdirSync(billedmappe).filter((fil) => fil.endsWith('.jpg'));

test('hver ret med ingredienser har et foto', () => {
  const uden = IDEER.filter((ide) => ide.ingredienser.length > 0 && !ide.foto).map((ide) => ide.navn);
  assert.deepEqual(uden, []);
});

test('fotoene hører til retter, der findes, og filerne ligger i mappen', () => {
  const navne = IDEER.map((ide) => ide.navn);
  for (const [ret, billede] of Object.entries(RETBILLEDER)) {
    assert.ok(navne.includes(ret), `${ret} er ikke en af appens retter`);
    assert.ok(billedfiler.includes(billede.fil), `${billede.fil} mangler i ${MAPPE}`);
    assert.match(billede.fil, /^[a-z0-9-]+\.jpg$/, 'filnavnet er uden æ, ø, å og mellemrum');
  }
  assert.deepEqual(billedfiler.filter((fil) => !Object.values(RETBILLEDER).some((b) => b.fil === fil)), [], 'ingen filer, der ikke bruges');
});

test('hvert foto har fotograf, fri licens og link til originalen', () => {
  for (const [ret, billede] of Object.entries(RETBILLEDER)) {
    assert.ok(billede.fotograf.length > 0, `${ret}: fotograf`);
    assert.match(billede.licens, /^(CC0|Public domain|PD|CC BY(-SA)? \d)/i, `${ret}: licens ${billede.licens}`);
    assert.match(billede.kilde, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, `${ret}: kilde`);
  }
});

test('et foto vises kun for en ret, der hedder præcis som appens', () => {
  assert.equal(fotoFor('Lasagne'), `${MAPPE}lasagne.jpg`);
  assert.equal(fotoFor(' lasagne '), `${MAPPE}lasagne.jpg`);
  assert.equal(fotoFor('Mors lasagne'), '', 'en anden ret skal ikke have lasagnens billede');
  assert.equal(fotoFor('Rester'), '');
  assert.equal(fotoFor(''), '');
});

test('fotoene er små nok til telefonen og står på listen i sw.js', () => {
  const sw = laesFil(new URL('../sw.js', import.meta.url), 'utf8');
  const liste = sw.slice(sw.indexOf('const BILLEDER = ['), sw.indexOf('];', sw.indexOf('const BILLEDER = [')));
  for (const fil of billedfiler) {
    assert.ok(liste.includes(`'${MAPPE}${fil}'`), `${fil} mangler på listen BILLEDER i sw.js`);
    assert.ok(laesFil(new URL(fil, billedmappe)).length < 90_000, `${fil} er for stor`);
  }
  assert.equal([...liste.matchAll(/'([^']+)'/g)].length, billedfiler.length, 'listen nævner ikke filer, der ikke findes');
});

// --- Landegrupper ---

test('hver ret hører til ét land, appen kender', () => {
  for (const ide of IDEER) {
    if (ide.ingredienser.length === 0) assert.equal(ide.land, '', `${ide.navn} hører ikke til noget land`);
    else assert.ok(LANDENAVNE.includes(ide.land), `${ide.navn}: ${ide.land}`);
  }
});

test('landelisten nævner kun retter, der findes, og hver ret kun én gang', () => {
  const navne = IDEER.map((ide) => ide.navn);
  for (const navn of RETTER_I_LANDE) assert.ok(navne.includes(navn), `${navn} findes ikke blandt idéerne`);
  assert.equal(new Set(RETTER_I_LANDE).size, RETTER_I_LANDE.length);
});

test('landene står med dansk først, og hvert land har retter nok til at være en gruppe', () => {
  assert.equal(LANDENAVNE[0], 'Dansk');
  for (const land of ['Italiensk', 'Asiatisk', 'Indisk', 'Mexicansk', 'Tyrkisk og mellemøstlig', 'Græsk', 'Amerikansk', 'Fransk']) {
    assert.ok(LANDENAVNE.includes(land), land);
  }
  for (const land of LANDENAVNE) {
    const antal = IDEER.filter((ide) => ide.land === land).length;
    assert.ok(antal >= 3, `${land} har kun ${antal} retter`);
  }
  assert.equal(IDEER.find((ide) => ide.navn === 'Frikadeller med kartofler').land, 'Dansk');
  assert.equal(IDEER.find((ide) => ide.navn === 'Sushi').land, 'Asiatisk');
  assert.equal(IDEER.find((ide) => ide.navn === 'Dürüm med kebab').land, 'Tyrkisk og mellemøstlig');
});
