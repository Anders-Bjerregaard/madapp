// Deling mellem enheder: telefonen, iPad'en i køkkenet og andre i husstanden ser det samme.
//
// Sådan virker det:
// - Appen gemmer altid først i sin egen database (db.js), så den virker uden net.
// - Er enheden med i en husstand, får hver ændring mærket "usendt" og sendes til skyen
//   (Google Firebase). Lykkes det ikke nu, sendes den, næste gang der er net.
// - Appen lytter efter andres ændringer og skriver dem ind i sin egen database.
// - Er samme vare rettet to steder, vinder den seneste rettelse (se synklogik.js).
// - En husstand er en kode på 12 tegn. Der er intet login: den, der har koden, er med.
//
// Uden Firebase-oplysninger i data/firebase.js er delingen slået helt fra.

import * as db from './db.js';
import { FIREBASE } from './data/firebase.js';
import { nyKode, rensKode, postId, vaelg, erEkko, tilSky, fraSky } from './synklogik.js';

// Det, husstanden er fælles om. Resten (fx hvilket sted du sidst brugte) bliver på enheden.
export const DELTE_LAGRE = ['varer', 'frysere', 'stregkoder', 'retter', 'plan', 'indkoeb'];
export const DELTE_INDSTILLINGER = ['frysetider', 'rettelser', 'personer', 'favoritter'];

const OVERLAP_MS = 10 * 60 * 1000;   // ved opstart hentes de seneste minutter igen, for en sikkerheds skyld
const FRIST_MS = 12000;              // så længe ventes der på nettet, når en husstand oprettes eller findes

export const deling = {
  mulig: Boolean(FIREBASE),   // er delingen sat op i denne udgave af appen?
  kode: null,                 // husstandens kode, når enheden er med i en
  forbundet: false,           // er der kontakt til skyen lige nu?
  fejl: null,                 // en forklaring, hvis delingen er gået i stå
};

const lyttere = new Set();
let vedNyeData = () => {};
let sdk;                 // løfte om Firebase-biblioteket; hentes først, når det skal bruges
let ild = null;          // { fs, base }, når biblioteket er klar
let stopLyt = null;
let set = 0;             // skyens tidsstempel på den seneste ændring, enheden har fået
let koe = Promise.resolve();
const undervejs = new Set();

// Giver besked, når delingens tilstand ændrer sig. Svarer med en funktion, der stopper beskederne.
export function lytDeling(funktion) {
  lyttere.add(funktion);
  return () => lyttere.delete(funktion);
}

function meld() {
  for (const funktion of lyttere) funktion();
}

export function erDelt(lager, id) {
  return DELTE_LAGRE.includes(lager) || (lager === 'indstillinger' && DELTE_INDSTILLINGER.includes(id));
}

function hentSdk() {
  sdk ??= Promise.all([
    import('./vendor/firebase/firebase-app.js'),
    import('./vendor/firebase/firebase-firestore.js'),
  ]).then(([{ initializeApp }, fs]) => {
    const base = fs.initializeFirestore(initializeApp(FIREBASE.konfig), { ignoreUndefinedProperties: true });
    // Kun ved afprøvning: en lokal testserver i stedet for den rigtige sky.
    if (FIREBASE.emulator) fs.connectFirestoreEmulator(base, FIREBASE.emulator.vaert, FIREBASE.emulator.port);
    return { fs, base };
  });
  sdk.catch(() => { sdk = undefined; });   // prøv igen næste gang
  return sdk;
}

async function klar() {
  try {
    ild = await hentSdk();
    return ild;
  } catch (fejl) {
    console.error('Deling:', fejl);
    throw new Error('Delingen kunne ikke starte. Tjek, at der er net, og prøv igen.');
  }
}

function medFrist(loefte) {
  return Promise.race([
    loefte,
    new Promise((_, afvis) => setTimeout(() => afvis(new Error('frist')), FRIST_MS)),
  ]);
}

// Kaldes én gang, når appen åbner. "nyeData" kaldes, når andre enheder har ændret noget.
export async function start(nyeData) {
  vedNyeData = nyeData;
  if (!deling.mulig) return;
  addEventListener('online', () => sendUsendte());
  const [husstand, sidst] = await Promise.all([db.hent('indstillinger', 'husstand'), db.hent('indstillinger', 'synkSet')]);
  if (!husstand?.vaerdi) return;
  deling.kode = husstand.vaerdi;
  set = sidst?.vaerdi ?? 0;
  meld();
  await forbind();
}

async function forbind() {
  const kode = deling.kode;
  try {
    await klar();
  } catch (fejl) {
    deling.fejl = fejl.message;
    meld();
    return;
  }
  if (kode !== deling.kode) return;
  const { fs, base } = ild;
  stopLyt?.();
  const fra = fs.Timestamp.fromMillis(Math.max(0, set - OVERLAP_MS));
  const nyere = fs.query(fs.collection(base, 'husstande', kode, 'poster'), fs.where('synk', '>', fra), fs.orderBy('synk'));
  stopLyt = fs.onSnapshot(nyere, { includeMetadataChanges: true },
    (svar) => {
      koe = koe.then(() => modtag(svar, kode)).catch((fejl) => console.error('Deling:', fejl));
    },
    (fejl) => {
      console.error('Deling:', fejl);
      deling.forbundet = false;
      deling.fejl = 'Delingen er gået i stå. Luk appen helt og åbn den igen.';
      meld();
    });
  sendUsendte();
}

// Skriver andres ændringer ind i enhedens egen database.
async function modtag(svar, kode) {
  if (kode !== deling.kode) return;
  let nyt = false;
  let skalSende = false;
  let nyeste = set;

  for (const aendring of svar.docChanges({ includeMetadataChanges: true })) {
    // Egne ændringer, der er på vej til skyen, står allerede i databasen.
    if (aendring.type === 'removed' || aendring.doc.metadata.hasPendingWrites) continue;
    const sky = aendring.doc.data();
    if (!erDelt(sky.lager, sky.id)) continue;
    nyeste = Math.max(nyeste, sky.synk?.toMillis?.() ?? 0);

    await db.ret(sky.lager, sky.id, (lokal) => {
      if (vaelg(lokal, sky) === 'lokal') {
        // Udgaven her er nyere. Sørg for, at den bliver sendt.
        if (lokal.usendt) return undefined;
        skalSende = true;
        return { ...lokal, usendt: true };
      }
      // Skærmen skal kun tegnes om, når noget faktisk er ændret.
      const ekko = erEkko(lokal, sky) && sky.aendret > 0;
      const ukendtOgSlettet = !lokal && sky.slettet;
      if (!ekko && !ukendtOgSlettet) nyt = true;
      return fraSky(sky);
    });
  }

  if (nyeste > set) {
    set = nyeste;
    await db.gem('indstillinger', { id: 'synkSet', vaerdi: set });
  }
  const forbundet = !svar.metadata.fromCache;
  if (forbundet !== deling.forbundet || deling.fejl) {
    deling.forbundet = forbundet;
    deling.fejl = null;
    meld();
  }
  if (nyt) await vedNyeData();
  if (skalSende) sendUsendte();
}

// Sender en ændring til skyen. Posten skal allerede være gemt lokalt med "usendt".
export function sendPost(lager, post) {
  if (!deling.kode || !ild || !post.usendt || !erDelt(lager, post.id)) return;
  const kode = deling.kode;
  const noegle = `${postId(lager, post.id)}@${post.aendret ?? 0}`;
  if (undervejs.has(noegle)) return;
  undervejs.add(noegle);

  const { fs, base } = ild;
  fs.setDoc(fs.doc(base, 'husstande', kode, 'poster', postId(lager, post.id)), { ...tilSky(lager, post), synk: fs.serverTimestamp() })
    .then(() => 'sendt', (fejl) => {
      // Skyen afviser en ændring, når den selv har en nyere udgave. Den nyere kommer ad den anden vej.
      if (fejl.code === 'permission-denied') return 'afvist';
      console.warn('Deling: ændringen blev ikke sendt.', fejl);
      return 'fejl';
    })
    .then(async (udfald) => {
      undervejs.delete(noegle);
      if (udfald === 'fejl' || kode !== deling.kode) return;
      // Fjern mærket "usendt", medmindre posten er rettet igen i mellemtiden.
      await db.ret(lager, post.id, (nu) => {
        if (!nu?.usendt || (nu.aendret ?? 0) !== (post.aendret ?? 0)) return undefined;
        if (nu.slettet) return null;
        const { usendt, ...sendt } = nu;
        return sendt;
      });
      meld();
    })
    .catch((fejl) => console.error('Deling:', fejl));
}

async function usendte() {
  const fundet = [];
  for (const lager of [...DELTE_LAGRE, 'indstillinger']) {
    for (const post of await db.alle(lager)) {
      if (post.usendt && erDelt(lager, post.id)) fundet.push([lager, post]);
    }
  }
  return fundet;
}

async function sendUsendte() {
  if (!deling.kode || !ild) return;
  for (const [lager, post] of await usendte()) sendPost(lager, post);
}

// Antal ændringer, der venter på at blive sendt.
export async function antalUsendte() {
  return deling.kode ? (await usendte()).length : 0;
}

// --- Start, tilslut og stop deling ---

// Opretter en ny husstand med det, der ligger på denne enhed. Svarer med koden.
export async function opretHusstand() {
  const { fs, base } = await klar();
  const kode = nyKode();
  try {
    await medFrist(fs.setDoc(fs.doc(base, 'husstande', kode), { oprettet: fs.serverTimestamp() }));
  } catch (fejl) {
    console.error('Deling:', fejl);
    throw new Error('Delingen kunne ikke startes. Tjek, at der er net, og prøv igen.');
  }
  await tilslutLokalt(kode);
  return kode;
}

// Slutter enheden til en husstand, der findes i forvejen. Varerne på enheden kommer med.
export async function tilslutHusstand(tekst) {
  const kode = rensKode(tekst);
  if (!kode) throw new Error('Koden er på 12 bogstaver og tal. Tjek, at den er skrevet rigtigt.');
  const { fs, base } = await klar();
  let husstand;
  try {
    husstand = await medFrist(fs.getDocFromServer(fs.doc(base, 'husstande', kode)));
  } catch (fejl) {
    console.error('Deling:', fejl);
    throw new Error('Der er ikke forbindelse til nettet lige nu. Prøv igen om lidt.');
  }
  if (!husstand.exists()) throw new Error('Der findes ingen deling med den kode. Tjek koden på den anden enhed.');
  await tilslutLokalt(kode);
}

async function tilslutLokalt(kode) {
  // Alt på enheden skal sendes. Findes en post i forvejen i husstanden, gælder den nyeste.
  for (const lager of DELTE_LAGRE) {
    for (const post of await db.alle(lager)) await db.gem(lager, { ...post, usendt: true });
  }
  for (const id of DELTE_INDSTILLINGER) {
    await db.ret('indstillinger', id, (post) => (post ? { ...post, usendt: true } : undefined));
  }
  set = 0;
  await db.gem('indstillinger', { id: 'synkSet', vaerdi: 0 });
  await db.gem('indstillinger', { id: 'husstand', vaerdi: kode });
  deling.kode = kode;
  deling.forbundet = false;
  deling.fejl = null;
  meld();
  await forbind();
}

// Stopper delingen på denne enhed. Varerne bliver liggende her; de andre enheder mærker intet.
export async function forladHusstand() {
  stopLyt?.();
  stopLyt = null;
  deling.kode = null;
  deling.forbundet = false;
  deling.fejl = null;
  set = 0;
  await db.slet('indstillinger', 'husstand');
  await db.slet('indstillinger', 'synkSet');
  for (const lager of [...DELTE_LAGRE, 'indstillinger']) {
    for (const post of await db.alle(lager)) {
      if (post.slettet) await db.slet(lager, post.id);
      else if (post.usendt) {
        const { usendt, ...rest } = post;
        await db.gem(lager, rest);
      }
    }
  }
  meld();
  await vedNyeData();
}
