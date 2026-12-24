// Lille lokal server til at prøve appen på computeren: node tools/server.mjs
// Den kan kun nås fra denne computer (127.0.0.1).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const rod = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT ?? 8080);

const typer = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

// Genvejen på skrivebordet starter serveren med --stop-efter-min=15. Så lukker den
// sig selv, når ingen har hentet noget i 15 minutter. Appen virker videre uden den,
// fordi den har sine filer gemt, og dine data ligger i browseren.
const stopEfterMin = Number(process.argv.find((a) => a.startsWith('--stop-efter-min='))?.split('=')[1] ?? 0);
let sidsteAnmodning = Date.now();
if (stopEfterMin > 0) {
  setInterval(() => {
    if (Date.now() - sidsteAnmodning > stopEfterMin * 60_000) process.exit(0);
  }, Math.min(30_000, stopEfterMin * 30_000));
}

async function besvar(anmodning, svar) {
  sidsteAnmodning = Date.now();
  let sti = decodeURIComponent(new URL(anmodning.url, 'http://localhost').pathname);
  if (sti.endsWith('/')) sti += 'index.html';
  const fil = resolve(join(rod, sti));
  if (!fil.startsWith(rod + sep)) {
    svar.writeHead(403).end();
    return;
  }
  try {
    const indhold = await readFile(fil);
    svar.writeHead(200, {
      'Content-Type': typer[extname(fil)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    svar.end(indhold);
  } catch {
    svar.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    svar.end('Ikke fundet');
  }
}

createServer(besvar).listen(port, '127.0.0.1', () => {
  console.log(`Madapp kører på http://localhost:${port}  (stop med Ctrl+C)`);
});

// Windows prøver ofte IPv6 først, når man skriver "localhost". Uden denne lytter
// tager hvert opslag et par sekunder ekstra. Findes IPv6 ikke, gør det ikke noget.
createServer(besvar).listen(port, '::1').on('error', () => {});
