// Skriver appens udgave i sw.js: node tools/udgave.mjs
//
// Udgaven er et fingeraftryk af alle de filer, appen gemmer på telefonen. Ændres en fil,
// ændres udgaven, og så henter telefonerne den nye udgave. Skal køres, før en ændring
// lægges ud; testen i test/sw.test.js siger til, hvis det er glemt.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEKST = /\.(html|css|js|mjs|json|webmanifest|txt|svg)$/;

// Navnene på listerne FILER og BILLEDER i sw.js.
function filerI(sw) {
  const liste = (navn) => {
    const fra = sw.indexOf(`const ${navn} = [`);
    if (fra === -1) return [];
    return [...sw.slice(fra, sw.indexOf('];', fra)).matchAll(/'([^']+)'/g)].map((fund) => fund[1]);
  };
  return [...liste('FILER'), ...liste('BILLEDER')].filter((fil) => fil !== './');
}

// Fingeraftrykket af filerne. Linjeskift regnes ens, uanset om filen er gemt på Windows.
export function fingeraftryk(rod, sw) {
  const hash = createHash('sha256');
  for (const fil of filerI(sw)) {
    let indhold = readFileSync(join(rod, fil));
    if (TEKST.test(fil)) indhold = Buffer.from(indhold.toString('utf8').replaceAll('\r\n', '\n'));
    hash.update(fil).update('\0').update(indhold).update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

export function udgaveI(sw) {
  return sw.match(/const UDGAVE = '([^']*)';/)?.[1];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rod = resolve(fileURLToPath(new URL('..', import.meta.url)));
  const sti = join(rod, 'sw.js');
  const sw = readFileSync(sti, 'utf8');
  const ny = fingeraftryk(rod, sw);
  if (udgaveI(sw) === ny) {
    console.log(`Udgaven er uændret: ${ny}`);
  } else {
    writeFileSync(sti, sw.replace(/const UDGAVE = '[^']*';/, `const UDGAVE = '${ny}';`));
    console.log(`Ny udgave: ${ny}`);
  }
}
