// Sikrer, at alle appens filer er med på listen i sw.js. En fil, der mangler dér,
// virker fint med net, men får appen til at gå i stykker uden net.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const rod = new URL('..', import.meta.url);
const sw = readFileSync(new URL('sw.js', rod), 'utf8');

const rodSti = fileURLToPath(rod);

function filerI(mappe) {
  return readdirSync(join(rodSti, mappe), { recursive: true, withFileTypes: true })
    .filter((post) => post.isFile() && !post.name.startsWith('LICENSE'))   // licenstekster skal ikke bruges uden net
    .map((post) => relative(rodSti, join(post.parentPath, post.name)).replaceAll('\\', '/'));
}

test('alle appens filer er på listen i sw.js', () => {
  const filer = ['index.html', 'manifest.webmanifest', ...filerI('css'), ...filerI('js'), ...filerI('icons')];
  assert.ok(filer.length > 10, 'fandt ikke appens filer');
  for (const fil of filer) assert.ok(sw.includes(`'${fil}'`), `${fil} mangler på listen FILER i sw.js`);
});

test('listen i sw.js nævner ikke filer, der ikke findes', () => {
  const liste = sw.slice(sw.indexOf('const FILER = ['), sw.indexOf('];', sw.indexOf('const FILER = [')));
  const naevnt = [...liste.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((fil) => fil !== './');
  for (const fil of naevnt) assert.doesNotThrow(() => readFileSync(new URL(fil, rod)), `${fil} findes ikke`);
});

test('udgaven i sw.js passer til appens filer', async () => {
  const { fingeraftryk, udgaveI } = await import('../tools/udgave.mjs');
  assert.equal(udgaveI(sw), fingeraftryk(rodSti, sw),
    'En fil er ændret, uden at udgaven er skrevet på ny. Kør: node tools/udgave.mjs');
});
