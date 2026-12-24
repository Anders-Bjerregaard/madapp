// Tema: lyst eller mørkt udseende. Valget gælder kun denne enhed og gemmes i browseren,
// så det kan læses, før resten af appen er startet (se det lille script i index.html).

export const TEMAER = [
  { id: 'lys', navn: 'Lyst' },
  { id: 'moerk', navn: 'Mørkt' },
  { id: 'auto', navn: 'Automatisk' },
];
export const NOEGLE = 'madapp-tema';
// Farven bag appen. Skal passe med --bg i css/app.css.
export const BAGGRUND = { lys: '#F3EFE6', moerk: '#1E1915' };

export function gyldigtTema(valg) {
  return TEMAER.some((tema) => tema.id === valg) ? valg : 'lys';
}

// Hvilket udseende der skal vises: "lys" eller "moerk".
export function afgoerTema(valg, systemMoerkt) {
  if (valg === 'moerk' || (valg === 'auto' && systemMoerkt)) return 'moerk';
  return 'lys';
}

const system = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null);

export function valgtTema() {
  try { return gyldigtTema(localStorage.getItem(NOEGLE)); } catch { return 'lys'; }
}

export function brugTema(valg = valgtTema()) {
  const tema = afgoerTema(valg, Boolean(system()?.matches));
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAGGRUND[tema]);
  return tema;
}

export function saetTema(valg) {
  try { localStorage.setItem(NOEGLE, gyldigtTema(valg)); } catch { /* privat browsing: temaet gælder til appen lukkes */ }
  return brugTema(gyldigtTema(valg));
}

// Kaldes ved opstart. Med "Automatisk" skifter appen, når telefonen skifter.
export function startTema() {
  brugTema();
  system()?.addEventListener?.('change', () => brugTema());
}
