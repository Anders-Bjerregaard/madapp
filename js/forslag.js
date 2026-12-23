// Forslag til retter ud fra det, der ligger i fryser og køleskab.
// Varer, der snart bør bruges, tæller mest.
//
// Forslagene er en adskilt del. De kan slås fra i Indstillinger, og de kan fjernes helt:
// slet denne fil, og lad forslagNu() i js/retark.js svare med tomme lister.
// Ren logik, testet i test/forslag.test.js.

import { passer } from './navne.js';

const POINT_HASTER = 10;   // en vare, der snart bør bruges
const POINT_HAR = 1;       // en vare, der bare ligger hjemme

function opremsning(navne) {
  if (navne.length <= 1) return navne.join('');
  return `${navne.slice(0, -1).join(', ')} og ${navne[navne.length - 1]}`;
}

// retter: [{ navn, ingredienser: [{ navn }], soeg?: [ord], egen?: true }]
// varer:  [{ vare, status }] som fra medStatus (dem, der haster mest, står øverst)
// Svar:   de bedste retter først: [{ ret, haster: [vare], har: [vare], grund }]
export function findForslag(retter, varer, hoejst = 5) {
  const fundet = [];
  for (const ret of retter) {
    const noegleord = [...ret.ingredienser.map((ingrediens) => ingrediens.navn), ...(ret.soeg ?? [])];
    const hjemme = varer.filter(({ vare }) => noegleord.some((navn) => passer(navn, vare.navn)));
    if (hjemme.length === 0) continue;
    const haster = hjemme.filter(({ status }) => status.niveau !== 'god').map(({ vare }) => vare);
    const har = hjemme.filter(({ status }) => status.niveau === 'god').map(({ vare }) => vare);
    const point = haster.length * POINT_HASTER + har.length * POINT_HAR + (ret.egen ? 0.5 : 0);
    fundet.push({ ret, haster, har, point, grund: grundFor(haster, har) });
  }
  return fundet
    .sort((a, b) => b.point - a.point || a.ret.navn.localeCompare(b.ret.navn, 'da'))
    .slice(0, hoejst)
    .map(({ point, ...forslag }) => forslag);
}

function grundFor(haster, har) {
  const navne = (liste) => opremsning([...new Set(liste.map((vare) => vare.navn.toLowerCase()))].slice(0, 3));
  if (haster.length > 0) return `Bruger ${navne(haster)}, som bør bruges snart`;
  return `Du har ${navne(har)}`;
}

// Varer, der snart bør bruges, men som ingen af forslagene bruger. Vises som inspiration.
export function udenForslag(varer, forslag) {
  const brugt = new Set(forslag.flatMap((f) => f.haster.map((vare) => vare.id)));
  return varer
    .filter(({ vare, status }) => status.niveau !== 'god' && !brugt.has(vare.id))
    .map(({ vare }) => vare);
}
