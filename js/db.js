// Lokal database (IndexedDB) på denne enhed. Hvert lager indeholder poster med et "id".
// Deler enheden data med en husstand, sørger synk.js for at sende ændringerne videre.
//
// To felter på en post bruges kun af delingen:
//   usendt:  ændringen er ikke sendt til de andre enheder endnu
//   slettet: posten er fjernet her, men de andre enheder har ikke fået det at vide endnu

const DB_NAVN = 'madapp';
const DB_VERSION = 1;

export const LAGRE = ['varer', 'frysere', 'retter', 'plan', 'indkoeb', 'stregkoder', 'indstillinger'];

let forbindelse;

function aabn() {
  forbindelse ??= new Promise((resolve, reject) => {
    const anmodning = indexedDB.open(DB_NAVN, DB_VERSION);
    anmodning.onupgradeneeded = () => {
      const db = anmodning.result;
      for (const lager of LAGRE) {
        if (!db.objectStoreNames.contains(lager)) db.createObjectStore(lager, { keyPath: 'id' });
      }
    };
    anmodning.onsuccess = () => {
      const db = anmodning.result;
      // Telefonen kan lukke forbindelsen, mens appen ligger i baggrunden. Så åbnes en ny næste gang.
      db.onclose = () => { forbindelse = undefined; };
      db.onversionchange = () => { db.close(); forbindelse = undefined; };
      resolve(db);
    };
    anmodning.onerror = () => { forbindelse = undefined; reject(anmodning.error); };
  });
  return forbindelse;
}

// Åbner en transaktion. Er forbindelsen død, åbnes en ny, og der prøves én gang til.
async function transaktionI(lagre, maade = 'readonly') {
  const db = await aabn();
  try {
    return db.transaction(lagre, maade);
  } catch (fejl) {
    forbindelse = undefined;
    return (await aabn()).transaction(lagre, maade);
  }
}

// Kan noget ikke gemmes, får appen besked, så den kan sige det til brugeren.
let fejlLytter = () => {};
export function vedGemmefejl(lytter) {
  fejlLytter = lytter;
}
async function medBesked(loefte) {
  try {
    return await loefte;
  } catch (fejl) {
    fejlLytter(fejl);
    throw fejl;
  }
}

function svar(anmodning) {
  return new Promise((resolve, reject) => {
    anmodning.onsuccess = () => resolve(anmodning.result);
    anmodning.onerror = () => reject(anmodning.error);
  });
}

function afsluttet(transaktion) {
  return new Promise((resolve, reject) => {
    transaktion.oncomplete = () => resolve();
    transaktion.onerror = () => reject(transaktion.error);
    transaktion.onabort = () => reject(transaktion.error ?? new Error('Ændringen blev afbrudt.'));
  });
}

export async function alle(lager) {
  return svar((await transaktionI(lager)).objectStore(lager).getAll());
}

export function gem(lager, post) {
  return medBesked((async () => {
    const transaktion = await transaktionI(lager, 'readwrite');
    transaktion.objectStore(lager).put(post);
    return afsluttet(transaktion);
  })());
}

export async function hent(lager, id) {
  return svar((await transaktionI(lager)).objectStore(lager).get(id));
}

// Læser en post og retter den i ét hug, så to ændringer ikke kan køre hen over hinanden.
// "funktion" får den gemte post (eller undefined) og svarer med den nye post,
// null for at fjerne posten, eller undefined for at lade den være.
export function ret(lager, id, funktion) {
  return medBesked(retPost(lager, id, funktion));
}

async function retPost(lager, id, funktion) {
  const transaktion = await transaktionI(lager, 'readwrite');
  return new Promise((resolve, reject) => {
    const lageret = transaktion.objectStore(lager);
    const laest = lageret.get(id);
    let ny;
    let fejlet;
    laest.onsuccess = () => {
      try {
        ny = funktion(laest.result);
        if (ny === null) lageret.delete(id);
        else if (ny !== undefined) lageret.put(ny);
      } catch (fejl) {
        fejlet = fejl;
        transaktion.abort();
      }
    };
    transaktion.oncomplete = () => resolve(ny);
    transaktion.onerror = () => reject(fejlet ?? transaktion.error);
    transaktion.onabort = () => reject(fejlet ?? transaktion.error ?? new Error('Ændringen blev afbrudt.'));
  });
}

export function slet(lager, id) {
  return medBesked((async () => {
    const transaktion = await transaktionI(lager, 'readwrite');
    transaktion.objectStore(lager).delete(id);
    return afsluttet(transaktion);
  })());
}

// Alle data som ét objekt, der kan gemmes i en fil.
export async function eksporter() {
  const data = {};
  for (const lager of LAGRE) {
    data[lager] = (await alle(lager))
      .filter((post) => !post.slettet)
      .map(({ usendt, ...post }) => post);
  }
  return { app: DB_NAVN, version: DB_VERSION, eksporteret: new Date().toISOString(), data };
}

// Tjekker en sikkerhedskopi, før noget slettes. Kaster en fejl med en forklaring.
export function tjekKopi(kopi) {
  if (!kopi || kopi.app !== DB_NAVN || typeof kopi.data !== 'object' || kopi.data === null) {
    throw new Error('Filen er ikke en sikkerhedskopi fra denne app.');
  }
  const tekst = (vaerdi) => typeof vaerdi === 'string' && vaerdi.trim() !== '';
  const tal = (vaerdi) => typeof vaerdi === 'number' && Number.isFinite(vaerdi);
  const ingredienser = (liste) => Array.isArray(liste)
    && liste.every((i) => i && typeof i === 'object' && typeof i.navn === 'string' && tal(i.maengde));
  // Det, appen ikke kan undvære i hver slags post. En kopi, der mangler det, ville låse appen.
  const KRAV = {
    varer: (p) => tekst(p.navn) && tal(p.maengde),
    frysere: (p) => tekst(p.navn),
    retter: (p) => tekst(p.navn) && ingredienser(p.ingredienser),
    plan: (p) => tekst(p.navn) && ingredienser(p.ingredienser),
    indkoeb: (p) => tekst(p.navn),
  };
  for (const lager of LAGRE) {
    const poster = kopi.data[lager] ?? [];
    const gyldig = Array.isArray(poster)
      && poster.every((p) => p && typeof p === 'object' && p.id != null && (KRAV[lager]?.(p) ?? true));
    if (!gyldig) throw new Error('Sikkerhedskopien er beskadiget og kan ikke indlæses.');
  }
}

// Erstatter alle data med indholdet af en sikkerhedskopi. Enten lykkes det hele, eller intet ændres.
export async function importer(kopi) {
  tjekKopi(kopi);
  const transaktion = await transaktionI(LAGRE, 'readwrite');
  const faerdig = afsluttet(transaktion);
  try {
    for (const lager of LAGRE) {
      const lageret = transaktion.objectStore(lager);
      lageret.clear();
      for (const post of kopi.data[lager] ?? []) lageret.put(post);
    }
  } catch (fejl) {
    transaktion.abort();
    await faerdig.catch(() => {});
    throw fejl;
  }
  return faerdig;
}
