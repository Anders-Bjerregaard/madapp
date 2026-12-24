// Service worker: gør, at appen kan åbnes uden net.
//
// Er der net, hentes den nyeste udgave af appens filer. Er der ikke net, eller
// svarer nettet ikke inden for et par sekunder, bruges den gemte udgave.
// Dine data berøres ikke af dette; de ligger i telefonens database.

const LAGER = 'madapp-filer-v11';

// Alle filer, appen består af. Kommer der en ny fil til, skal den med her
// (testen i test/sw.test.js siger til, hvis en fil mangler).
const FILER = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/app.js',
  'js/dato.js',
  'js/db.js',
  'js/frysetid.js',
  'js/hjem.js',
  'js/holdbarhed.js',
  'js/forslag.js',
  'js/billede.js',
  'js/egneretter.js',
  'js/indkoeb.js',
  'js/indkoebslogik.js',
  'js/indstillinger.js',
  'js/lager.js',
  'js/madplan.js',
  'js/navne.js',
  'js/personer.js',
  'js/planlogik.js',
  'js/retark.js',
  'js/rute.js',
  'js/scan.js',
  'js/stregkode.js',
  'js/swipe.js',
  'js/synk.js',
  'js/tema.js',
  'js/synklogik.js',
  'js/tilfoej.js',
  'js/tilstand.js',
  'js/ui.js',
  'js/vareark.js',
  'js/vejledning.js',
  'js/varer.js',
  'js/data/enheder.js',
  'js/data/firebase.js',
  'js/data/frysetyper.js',
  'js/data/ikoner.js',
  'js/data/koeleskab.js',
  'js/data/opskrifter.js',
  'js/data/retter.js',
  'js/vendor/barcode/ponyfill.js',
  'js/vendor/barcode/zxing-exported.js',
  'js/vendor/barcode/zxing_reader.wasm',
  'js/vendor/firebase/firebase-app.js',
  'js/vendor/firebase/firebase-firestore.js',
  'icons/ikon-180.png',
  'icons/ikon-192.png',
  'icons/ikon-512.png',
];

const VENT_PAA_NET_MS = 3000;

self.addEventListener('install', (begivenhed) => {
  begivenhed.waitUntil(
    caches.open(LAGER)
      .then((lager) => lager.addAll(FILER.map((fil) => new Request(fil, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (begivenhed) => {
  begivenhed.waitUntil(
    caches.keys()
      .then((navne) => Promise.all(navne.filter((navn) => navn !== LAGER).map((navn) => caches.delete(navn))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (begivenhed) => {
  const anmodning = begivenhed.request;
  // Kun appens egne filer. Opslag andre steder (fx stregkoder) går direkte på nettet.
  if (anmodning.method !== 'GET' || new URL(anmodning.url).origin !== self.location.origin) return;
  begivenhed.respondWith(hent(anmodning));
});

async function hent(anmodning) {
  const lager = await caches.open(LAGER);
  const gemt = await lager.match(anmodning, { ignoreSearch: true });

  const fraNet = fetch(anmodning, { cache: 'no-cache' }).then((svar) => {
    if (svar.ok) lager.put(anmodning, svar.clone());
    return svar;
  });
  if (!gemt) return fraNet;

  const frist = new Promise((resolve) => setTimeout(resolve, VENT_PAA_NET_MS));
  const svar = await Promise.race([fraNet, frist]).catch(() => null);
  return svar ?? gemt;
}
