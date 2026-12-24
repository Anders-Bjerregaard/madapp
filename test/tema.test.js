// Temaet: valget, og at det mørke tema har alle farver.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEMAER, NOEGLE, BAGGRUND, afgoerTema, gyldigtTema } from '../js/tema.js';

const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const blok = (start) => {
  const fra = css.indexOf(start);
  assert.ok(fra >= 0, `${start} findes i app.css`);
  return css.slice(fra, css.indexOf('\n}', fra));
};
const variabler = (tekst) => Object.fromEntries([...tekst.matchAll(/(--[a-z-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const lys = variabler(blok(':root {'));
const moerk = variabler(blok(':root[data-tema="moerk"] {'));

test('tre valg: lyst, mørkt og automatisk', () => {
  assert.deepEqual(TEMAER.map((t) => t.id), ['lys', 'moerk', 'auto']);
});

test('et ukendt eller manglende valg giver det lyse tema', () => {
  assert.equal(gyldigtTema(null), 'lys');
  assert.equal(gyldigtTema('lilla'), 'lys');
  assert.equal(gyldigtTema('moerk'), 'moerk');
  assert.equal(gyldigtTema('auto'), 'auto');
});

test('automatisk følger telefonen, de to andre gør ikke', () => {
  assert.equal(afgoerTema('auto', true), 'moerk');
  assert.equal(afgoerTema('auto', false), 'lys');
  assert.equal(afgoerTema('lys', true), 'lys');
  assert.equal(afgoerTema('moerk', false), 'moerk');
});

test('det mørke tema sætter alle de farver, det lyse har', () => {
  const ikkeFarver = ['--radius', '--bredde'];
  const mangler = Object.keys(lys).filter((navn) => !ikkeFarver.includes(navn) && !(navn in moerk));
  assert.deepEqual(mangler, []);
  assert.deepEqual(Object.keys(moerk).filter((navn) => !(navn in lys)), [], 'ingen farver, som kun det mørke har');
  assert.match(blok(':root[data-tema="moerk"] {'), /color-scheme:\s*dark/);
});

test('baggrundsfarven i tema.js er den samme som i app.css', () => {
  assert.equal(lys['--bg'].toUpperCase(), BAGGRUND.lys);
  assert.equal(moerk['--bg'].toUpperCase(), BAGGRUND.moerk);
});

test('index.html sætter temaet, før siden tegnes, med samme nøgle og farve', () => {
  assert.ok(html.includes(`localStorage.getItem('${NOEGLE}')`));
  assert.ok(html.includes(BAGGRUND.moerk));
  assert.ok(html.indexOf(NOEGLE) < html.indexOf('css/app.css'), 'scriptet står før stilarket');
});
