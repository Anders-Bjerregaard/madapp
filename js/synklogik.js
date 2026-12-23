// Reglerne for deling mellem enheder. Ingen net og ingen database her,
// så reglerne kan afprøves for sig (test/synk.test.js).

// Tegn i en husstandskode. Bogstaver og tal, der let forveksles (I, O, 0, 1), er udeladt.
export const KODE_TEGN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const KODE_LAENGDE = 12;

// En ny kode. 12 tegn med 32 muligheder hver kan ikke gættes.
export function nyKode(tilfaeldige = globalThis.crypto.getRandomValues(new Uint8Array(KODE_LAENGDE))) {
  return Array.from(tilfaeldige, (tal) => KODE_TEGN[tal % KODE_TEGN.length]).join('');
}

// Koden, som brugeren har skrevet den: små bogstaver, mellemrum og bindestreger er i orden.
// Giver null, hvis det ikke kan være en kode.
export function rensKode(tekst) {
  const kode = String(tekst ?? '').toUpperCase().replace(/[\s\-–.]/g, '');
  if (kode.length !== KODE_LAENGDE) return null;
  return [...kode].every((tegn) => KODE_TEGN.includes(tegn)) ? kode : null;
}

// Koden, som den vises: ABCD-EFGH-JKLM.
export function visKode(kode) {
  return kode.match(/.{1,4}/g).join('-');
}

// Navnet på en post i skyen: lageret og postens id.
export function postId(lager, id) {
  const tekst = String(id);
  if (tekst.includes('/')) throw new Error('Et id må ikke indeholde en skråstreg.');
  return `${lager}~${tekst}`;
}

// Tidsstemplet på en ændring. Altid nyere end den udgave, der rettes i,
// også hvis enhedens ur går forkert.
export function nytStempel(gammel, nu = Date.now()) {
  return Math.max(nu, (gammel?.aendret ?? 0) + 1);
}

// Hvilken udgave gælder, når skyen sender en post, der også findes her?
// Den, der sidst blev rettet, vinder. Står de lige, vinder skyens.
//   'sky'   = brug skyens udgave
//   'lokal' = behold den lokale; den er nyere og skal sendes
export function vaelg(lokal, sky) {
  if (!lokal) return 'sky';
  return (sky.aendret ?? 0) >= (lokal.aendret ?? 0) ? 'sky' : 'lokal';
}

// Er skyens udgave bare et ekko af den, der ligger her i forvejen?
export function erEkko(lokal, sky) {
  return Boolean(lokal)
    && (lokal.aendret ?? 0) === (sky.aendret ?? 0)
    && Boolean(lokal.slettet) === Boolean(sky.slettet);
}

// En lokal post, pakket til skyen. "usendt" er kun en lokal huskeseddel og kommer ikke med.
export function tilSky(lager, post) {
  const { id, aendret, slettet, usendt, ...data } = post;
  return { lager, id: String(id), aendret: aendret ?? 0, slettet: Boolean(slettet), data };
}

// En post fra skyen, pakket ud til den lokale database. Slettede poster giver null.
export function fraSky(sky) {
  if (sky.slettet) return null;
  return { ...sky.data, id: sky.id, aendret: sky.aendret ?? 0 };
}
