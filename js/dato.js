// Datoer gemmes som tekst på formen "2026-12-23": en lokal dato uden klokkeslæt.
// Den form kan sammenlignes direkte med < og >.

const MAANEDER = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'juni', 'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'];
const MS_PR_DAG = 24 * 60 * 60 * 1000;

function dele(dato) {
  const [aar, maaned, dag] = dato.split('-').map(Number);
  return { aar, maaned, dag };
}

function somTekst(aar, maaned, dag) {
  return `${aar}-${String(maaned).padStart(2, '0')}-${String(dag).padStart(2, '0')}`;
}

function somUtc(dato) {
  const { aar, maaned, dag } = dele(dato);
  return Date.UTC(aar, maaned - 1, dag);
}

function dageIMaaned(aar, maaned) {
  return new Date(Date.UTC(aar, maaned, 0)).getUTCDate();
}

export function iDag(nu = new Date()) {
  return somTekst(nu.getFullYear(), nu.getMonth() + 1, nu.getDate());
}

export function plusDage(dato, antal) {
  const t = new Date(somUtc(dato) + antal * MS_PR_DAG);
  return somTekst(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

// Lægger hele måneder til. Findes dagen ikke i den nye måned (31. jan. + 1 måned),
// bruges månedens sidste dag.
export function plusMaaneder(dato, antal) {
  const { aar, maaned, dag } = dele(dato);
  const indeks = aar * 12 + (maaned - 1) + antal;
  const nytAar = Math.floor(indeks / 12);
  const nyMaaned = (indeks % 12) + 1;
  return somTekst(nytAar, nyMaaned, Math.min(dag, dageIMaaned(nytAar, nyMaaned)));
}

export function dageMellem(fra, til) {
  return Math.round((somUtc(til) - somUtc(fra)) / MS_PR_DAG);
}

// Antal hele måneder, der er gået fra "fra" til "til". Aldrig under 0.
export function heleMaanederMellem(fra, til) {
  if (til <= fra) return 0;
  const a = dele(fra);
  const b = dele(til);
  let antal = (b.aar - a.aar) * 12 + (b.maaned - a.maaned);
  if (plusMaaneder(fra, antal) > til) antal -= 1;
  return Math.max(0, antal);
}

// "23. dec. 2026"
export function visDato(dato) {
  const { aar, maaned, dag } = dele(dato);
  return `${dag}. ${MAANEDER[maaned - 1]} ${aar}`;
}

// "23. dec."
export function visKortDato(dato) {
  const { maaned, dag } = dele(dato);
  return `${dag}. ${MAANEDER[maaned - 1]}`;
}

const UGEDAGE = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const MAANEDER_LANGE = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];

// Ugedagen som tal: 0 = mandag … 6 = søndag.
export function ugedagNr(dato) {
  return (new Date(somUtc(dato)).getUTCDay() + 6) % 7;
}

// Mandagen i den uge, datoen ligger i.
export function mandagFor(dato) {
  return plusDage(dato, -ugedagNr(dato));
}

// Ugenummer, som det står i kalenderen (uge 1 er ugen med årets første torsdag).
export function ugenummer(dato) {
  const torsdag = plusDage(mandagFor(dato), 3);
  return Math.floor(dageMellem(somTekst(dele(torsdag).aar, 1, 1), torsdag) / 7) + 1;
}

// "onsdag"
export function visUgedag(dato) {
  return UGEDAGE[new Date(somUtc(dato)).getUTCDay()];
}

// Dagen i måneden som tal: 23
export function dagIMaaned(dato) {
  return dele(dato).dag;
}

// "onsdag 23. december"
export function visLangDato(dato) {
  const { maaned, dag } = dele(dato);
  return `${UGEDAGE[new Date(somUtc(dato)).getUTCDay()]} ${dag}. ${MAANEDER_LANGE[maaned - 1]}`;
}
