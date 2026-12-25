// Service worker: gør, at appen kan åbnes uden net, og at den åbner hurtigt.
//
// Appens filer hentes én gang, alle sammen, og bruges derefter fra telefonen. Appen venter
// altså aldrig på nettet for at åbne, og den kan ikke ende med halvt nye og halvt gamle filer.
// Kommer der en ny udgave, hentes den i baggrunden som et samlet sæt og tages i brug bagefter
// (se js/app.js). Dine data berøres ikke af dette; de ligger i telefonens database.

// Udgaven er et fingeraftryk af appens filer. Det skrives af "node tools/udgave.mjs", og
// testen i test/sw.test.js siger til, hvis en fil er ændret, uden at udgaven er skrevet på ny.
const UDGAVE = '6cf6d8fbe86a';
const LAGER = `madapp-filer-${UDGAVE}`;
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
  'js/installer.js',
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
  'js/varekatalog.js',
  'js/varevalg.js',
  'js/data/enheder.js',
  'js/data/firebase.js',
  'js/data/frysetyper.js',
  'js/data/ikoner.js',
  'js/data/dagligvarer.js',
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
  'billeder/retter/gule-aerter.jpg',
  'billeder/retter/engelsk-boef.jpg',
  'billeder/retter/stjerneskud.jpg',
  'billeder/retter/fiskesuppe.jpg',
  'billeder/retter/brunkaal-med-flaesk.jpg',
  'billeder/retter/benloese-fugle.jpg',
  'billeder/retter/kaaldolmere.jpg',
  'billeder/retter/flaeskestegssandwich.jpg',
  'billeder/retter/pariserboef.jpg',
  'billeder/retter/stegt-lever-med-bloede-loeg.jpg',
  'billeder/retter/koldskaal-med-kammerjunkere.jpg',
  'billeder/retter/arme-riddere.jpg',
  'billeder/retter/omelet-med-skinke-og-ost.jpg',
  'billeder/retter/minestrone.jpg',
  'billeder/retter/gnocchi-med-tomatsovs.jpg',
  'billeder/retter/ravioli-med-spinat-og-ricotta.jpg',
  'billeder/retter/penne-arrabbiata.jpg',
  'billeder/retter/sushi.jpg',
  'billeder/retter/foraarsruller-med-ris.jpg',
  'billeder/retter/pad-thai.jpg',
  'billeder/retter/thai-roed-karry-med-kylling.jpg',
  'billeder/retter/kylling-i-sursoed-sovs.jpg',
  'billeder/retter/ramen.jpg',
  'billeder/retter/pho.jpg',
  'billeder/retter/dumplings-med-svinekoed.jpg',
  'billeder/retter/laks-teriyaki-med-ris.jpg',
  'billeder/retter/kyllingespyd-med-peanutsauce.jpg',
  'billeder/retter/bibimbap.jpg',
  'billeder/retter/thai-kokossuppe-med-kylling.jpg',
  'billeder/retter/kylling-med-cashewnoedder.jpg',
  'billeder/retter/sommerruller-med-rejer.jpg',
  'billeder/retter/poke-bowl-med-laks.jpg',
  'billeder/retter/chicken-tikka-masala.jpg',
  'billeder/retter/tandoori-kylling.jpg',
  'billeder/retter/palak-paneer.jpg',
  'billeder/retter/biryani-med-kylling.jpg',
  'billeder/retter/chana-masala.jpg',
  'billeder/retter/lammekarry.jpg',
  'billeder/retter/burritos.jpg',
  'billeder/retter/quesadillas-med-kylling.jpg',
  'billeder/retter/enchiladas.jpg',
  'billeder/retter/d-r-m-med-kebab.jpg',
  'billeder/retter/shawarma-med-kylling.jpg',
  'billeder/retter/k-fte-med-bulgur.jpg',
  'billeder/retter/lahmacun.jpg',
  'billeder/retter/shakshuka.jpg',
  'billeder/retter/hummus-med-broed-og-groent.jpg',
  'billeder/retter/bulgursalat-med-feta.jpg',
  'billeder/retter/grillspyd-med-lam.jpg',
  'billeder/retter/fyldte-peberfrugter.jpg',
  'billeder/retter/b-rek-med-spinat-og-feta.jpg',
  'billeder/retter/marokkansk-kylling-med-couscous.jpg',
  'billeder/retter/moussaka.jpg',
  'billeder/retter/gyros-i-pitabroed.jpg',
  'billeder/retter/souvlaki-med-tzatziki.jpg',
  'billeder/retter/graesk-salat.jpg',
  'billeder/retter/mac-and-cheese.jpg',
  'billeder/retter/chicken-wings.jpg',
  'billeder/retter/club-sandwich.jpg',
  'billeder/retter/kyllingenuggets-med-pommes-frites.jpg',
  'billeder/retter/amerikanske-pandekager.jpg',
  'billeder/retter/coq-au-vin.jpg',
  'billeder/retter/boeuf-bourguignon.jpg',
  'billeder/retter/ratatouille.jpg',
  'billeder/retter/fransk-loegsuppe.jpg',
  'billeder/retter/muslinger-i-hvidvin.jpg',
  'billeder/retter/paella.jpg',
  'billeder/retter/spansk-omelet-med-kartofler.jpg',
  'billeder/retter/tapas.jpg',
  'billeder/retter/wienerschnitzel.jpg',
  'billeder/retter/fish-and-chips.jpg',
  'billeder/retter/svenske-koedboller-med-kartoffelmos.jpg',
  'billeder/retter/cottage-pie.jpg',
  'billeder/retter/currywurst.jpg',
];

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

// Appens egne filer: den gemte udgave bruges altid. Kun en fil, der ikke er gemt (det bør
// ikke ske), hentes på nettet; er der ikke net, vises forsiden i stedet for en fejlside.
async function hent(anmodning) {
  const lager = await caches.open(LAGER);
  const gemt = await lager.match(anmodning, { ignoreSearch: true });
  if (gemt) return gemt;
  try {
    return await fetch(anmodning);
  } catch (fejl) {
    const forside = anmodning.mode === 'navigate' ? await lager.match('./') : null;
    if (forside) return forside;
    throw fejl;
  }
}
