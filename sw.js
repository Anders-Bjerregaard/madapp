// Service worker: gør, at appen kan åbnes uden net.
//
// Er der net, hentes den nyeste udgave af appens filer. Er der ikke net, eller
// svarer nettet ikke inden for et par sekunder, bruges den gemte udgave.
// Dine data berøres ikke af dette; de ligger i telefonens database.

const LAGER = 'madapp-filer-v13';
// Fotos af retterne ligger for sig, så de ikke skal hentes igen, hver gang appen opdateres.
const BILLEDLAGER = 'madapp-billeder-v1';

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
  'js/ombilleder.js',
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
  'js/data/retbilleder.js',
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

// Fotos af retterne (se js/data/retbilleder.js). Hentes, når appen installeres, så de også kan ses uden net.
const BILLEDER = [
  'billeder/retter/lasagne.jpg',
  'billeder/retter/spaghetti-med-koedsovs.jpg',
  'billeder/retter/frikadeller-med-kartofler.jpg',
  'billeder/retter/hakkeboef-med-bloede-loeg.jpg',
  'billeder/retter/boller-i-karry.jpg',
  'billeder/retter/millionboef-med-kartoffelmos.jpg',
  'billeder/retter/chili-con-carne.jpg',
  'billeder/retter/tacos.jpg',
  'billeder/retter/burgere.jpg',
  'billeder/retter/koedboller-i-tomatsovs.jpg',
  'billeder/retter/karbonader-med-aerter-og-guleroedder.jpg',
  'billeder/retter/krebinetter-med-stuvet-hvidkaal.jpg',
  'billeder/retter/forloren-hare.jpg',
  'billeder/retter/farsbroed.jpg',
  'billeder/retter/nachos-med-oksekoed.jpg',
  'billeder/retter/pitabroed-med-oksekoed.jpg',
  'billeder/retter/kylling-i-karry.jpg',
  'billeder/retter/ovnstegt-kylling-med-kartofler.jpg',
  'billeder/retter/kyllingelaar-i-ovn.jpg',
  'billeder/retter/wok-med-kylling.jpg',
  'billeder/retter/butter-chicken.jpg',
  'billeder/retter/kylling-i-fad-med-bacon.jpg',
  'billeder/retter/fajitas-med-kylling.jpg',
  'billeder/retter/pasta-med-kylling-og-pesto.jpg',
  'billeder/retter/kyllingesalat-med-bacon.jpg',
  'billeder/retter/tarteletter-med-hoens-i-asparges.jpg',
  'billeder/retter/hoensekoedssuppe.jpg',
  'billeder/retter/stegt-flaesk-med-persillesovs.jpg',
  'billeder/retter/flaeskesteg.jpg',
  'billeder/retter/koteletter-i-fad.jpg',
  'billeder/retter/moerbradgryde.jpg',
  'billeder/retter/moerbradboeffer-med-bloede-loeg.jpg',
  'billeder/retter/medisterpoelse-med-roedkaal.jpg',
  'billeder/retter/hamburgerryg-med-floedekartofler.jpg',
  'billeder/retter/skinkeschnitzler-med-aerter.jpg',
  'billeder/retter/nakkekoteletter-med-kartoffelsalat.jpg',
  'billeder/retter/pulled-pork-i-burgerboller.jpg',
  'billeder/retter/spareribs.jpg',
  'billeder/retter/braendende-kaerlighed.jpg',
  'billeder/retter/aebleflaesk.jpg',
  'billeder/retter/gullasch.jpg',
  'billeder/retter/boef-stroganoff.jpg',
  'billeder/retter/boef-med-bearnaise-og-pommes-frites.jpg',
  'billeder/retter/oksesteg-med-kartofler-og-boenner.jpg',
  'billeder/retter/skipperlabskovs.jpg',
  'billeder/retter/lammekoelle-med-kartofler.jpg',
  'billeder/retter/lammefrikadeller-med-tzatziki.jpg',
  'billeder/retter/vildtgryde.jpg',
  'billeder/retter/dyresteg-med-floedekartofler.jpg',
  'billeder/retter/dyreryg-med-waldorfsalat.jpg',
  'billeder/retter/vildtfrikadeller.jpg',
  'billeder/retter/vildsvinesteg.jpg',
  'billeder/retter/andesteg.jpg',
  'billeder/retter/andebryst-med-roedkaal.jpg',
  'billeder/retter/fasan-i-floedesovs.jpg',
  'billeder/retter/laks-med-kartofler-og-broccoli.jpg',
  'billeder/retter/pasta-med-laks-og-spinat.jpg',
  'billeder/retter/fiskefrikadeller.jpg',
  'billeder/retter/stegt-fisk-med-persillesovs.jpg',
  'billeder/retter/torsk-med-kartofler-og-guleroedder.jpg',
  'billeder/retter/fiskepinde-med-kartoffelmos.jpg',
  'billeder/retter/wok-med-rejer.jpg',
  'billeder/retter/pasta-med-tun.jpg',
  'billeder/retter/pasta-carbonara.jpg',
  'billeder/retter/pasta-med-skinke-og-aerter.jpg',
  'billeder/retter/pasta-med-tomatsovs.jpg',
  'billeder/retter/svamperisotto.jpg',
  'billeder/retter/stegte-ris-med-aeg-og-groent.jpg',
  'billeder/retter/aeggekage-med-bacon.jpg',
  'billeder/retter/taerte-med-skinke-og-porrer.jpg',
  'billeder/retter/pizza.jpg',
  'billeder/retter/tomatsuppe.jpg',
  'billeder/retter/kartoffel-porre-suppe.jpg',
  'billeder/retter/groentsagssuppe.jpg',
  'billeder/retter/blomkaalssuppe.jpg',
  'billeder/retter/graeskarsuppe.jpg',
  'billeder/retter/linsesuppe.jpg',
  'billeder/retter/nudelsuppe-med-kylling.jpg',
  'billeder/retter/groentsagslasagne.jpg',
  'billeder/retter/dhal-med-ris.jpg',
  'billeder/retter/falafel-i-pitabroed.jpg',
  'billeder/retter/bagte-kartofler-med-fyld.jpg',
  'billeder/retter/groentsagstaerte.jpg',
  'billeder/retter/wok-med-groent-og-nudler.jpg',
  'billeder/retter/hotdogs.jpg',
  'billeder/retter/poelsemix.jpg',
  'billeder/retter/svensk-poelseret.jpg',
  'billeder/retter/biksemad.jpg',
  'billeder/retter/toast-med-skinke-og-ost.jpg',
  'billeder/retter/rugbroedsmadder.jpg',
  'billeder/retter/pandekager.jpg',
  'billeder/retter/risengroed.jpg',
  'billeder/retter/risalamande.jpg',
  'billeder/retter/aebleskiver.jpg',
];

const VENT_PAA_NET_MS = 3000;

self.addEventListener('install', (begivenhed) => {
  begivenhed.waitUntil(
    caches.open(LAGER)
      .then((lager) => lager.addAll(FILER.map((fil) => new Request(fil, { cache: 'reload' }))))
      .then(() => hentBilleder())
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (begivenhed) => {
  begivenhed.waitUntil(
    caches.keys()
      .then((navne) => Promise.all(navne.filter((navn) => navn !== LAGER && navn !== BILLEDLAGER).map((navn) => caches.delete(navn))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (begivenhed) => {
  const anmodning = begivenhed.request;
  // Kun appens egne filer. Opslag andre steder (fx stregkoder) går direkte på nettet.
  if (anmodning.method !== 'GET' || new URL(anmodning.url).origin !== self.location.origin) return;
  begivenhed.respondWith(new URL(anmodning.url).pathname.includes('/billeder/') ? hentBillede(anmodning) : hent(anmodning));
});

// Henter de fotos, der ikke ligger på enheden endnu. Mangler et, er appen stadig installeret:
// det hentes, første gang det skal vises.
async function hentBilleder() {
  const lager = await caches.open(BILLEDLAGER);
  await Promise.all(BILLEDER.map(async (fil) => {
    try {
      if (await lager.match(fil)) return;
      const svar = await fetch(fil);
      if (svar.ok) await lager.put(fil, svar);
    } catch { /* intet net lige nu */ }
  }));
}

// Et foto ændrer sig ikke, så det gemte bruges straks.
async function hentBillede(anmodning) {
  const lager = await caches.open(BILLEDLAGER);
  const gemt = await lager.match(anmodning, { ignoreSearch: true });
  if (gemt) return gemt;
  const svar = await fetch(anmodning);
  if (svar.ok) lager.put(anmodning, svar.clone());
  return svar;
}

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
