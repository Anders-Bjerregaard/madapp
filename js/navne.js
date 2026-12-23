// Sammenligning af varenavne: er "hakket kød" i en opskrift det samme som
// "Hakket oksekød 8-12%" i fryseren? Navne behøver ikke være skrevet helt ens.
// Bruges af madplanen, forslagene og indkøbslisten. Ren logik, testet i test/navne.test.js.

// Ord, der ikke siger noget om, hvilken vare det er.
const FYLDORD = new Set([
  'med', 'og', 'i', 'af', 'til', 'på', 'ca', 'frisk', 'friske', 'frossen', 'frosne', 'frossent',
  'økologisk', 'økologiske', 'øko', 'hel', 'hele', 'stor', 'store', 'lille', 'små', 'dansk', 'danske',
]);

// Ord, der ligner hinanden i stavning, men ikke er samme vare.
const FORSKELLIGE = [
  ['ost', 'toast'], ['ris', 'gris'], ['løg', 'hvidløg'], ['løg', 'purløg'], ['løg', 'forårsløg'],
  ['mælk', 'kokosmælk'], ['mælk', 'kærnemælk'], ['smør', 'peanutsmør'],
  ['kød', 'krabbekød'], ['bønner', 'kaffebønner'],
];

// Udskæringer: "kyllingebryst" er kylling, og "laksefilet" er laks.
const UDSKAERINGER = new Set([
  'bryst', 'filet', 'inderfilet', 'lår', 'overlår', 'underlår', 'vinger', 'kød', 'fars', 'kølle', 'ryg',
  'steg', 'bov', 'mørbrad', 'tern', 'strimler', 'schnitzel', 'kotelet', 'koteletter', 'culotte', 'medaljoner', 'hakkekød',
]);

// Ental og flertal, der ikke følger den almindelige regel.
const SAMME_ORD = { kartoffel: 'kartofl', gulerod: 'gulerødd', gulerødder: 'gulerødd', æg: 'æg', bønne: 'bønn', agurk: 'agurk' };

// Navnet delt i ord med små bogstaver, uden tal, tegn og fyldord.
export function ord(navn) {
  return String(navn ?? '')
    .toLowerCase()
    .replace(/[0-9%.,;:()\/\-–+&]+/g, ' ')
    .split(/\s+/)
    .filter((etOrd) => etOrd && !FYLDORD.has(etOrd));
}

// Fjerner den almindelige flertalsendelse: "tomater" og "tomat" bliver ens.
function stamme(etOrd) {
  if (SAMME_ORD[etOrd]) return SAMME_ORD[etOrd];
  for (const endelse of ['er', 'e', 'r']) {
    if (etOrd.endsWith(endelse) && etOrd.length - endelse.length >= 3) return etOrd.slice(0, -endelse.length);
  }
  return etOrd;
}

function sammeOrd(a, b) {
  const sa = stamme(a);
  const sb = stamme(b);
  if (sa === sb) return true;
  const [kort, lang] = sa.length <= sb.length ? [sa, sb] : [sb, sa];
  if (kort.length < 3) return false;
  const erForskellige = FORSKELLIGE.some(([x, y]) =>
    (stamme(x) === kort && stamme(y) === lang) || (stamme(y) === kort && stamme(x) === lang));
  if (erForskellige) return false;
  // Sammensatte ord: "oksekød" er kød, "rødløg" er løg, "letmælk" er mælk.
  if (lang.endsWith(kort)) return true;
  // Udskæringer: "kyllingebryst" er kylling.
  if (lang.startsWith(kort)) {
    const rest = lang.slice(kort.length).replace(/^[es]/, '');
    return [...UDSKAERINGER].some((u) => stamme(u) === rest);
  }
  return false;
}

// Er de to navne den samme vare? Alle ord i det korteste navn skal kunne findes i det længste.
export function passer(a, b) {
  const ordA = ord(a);
  const ordB = ord(b);
  if (ordA.length === 0 || ordB.length === 0) return false;
  const [faa, mange] = ordA.length <= ordB.length ? [ordA, ordB] : [ordB, ordA];
  return faa.every((etOrd) => mange.some((andet) => sammeOrd(etOrd, andet)));
}

// To navne skrevet på samme måde, når der ses bort fra store bogstaver og mellemrum.
export function sammeNavn(a, b) {
  const rens = (navn) => String(navn ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  return rens(a) === rens(b);
}
