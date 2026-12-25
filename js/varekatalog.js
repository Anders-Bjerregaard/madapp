// Opslag i dagligvarerne og reglerne for favoritvarer.
// Ren logik, testet i test/varekatalog.test.js.

import { AFDELINGER, DAGLIGVARER } from './data/dagligvarer.js';
import { sammeNavn } from './navne.js';

const rens = (tekst) => String(tekst ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const KENDTE = new Map(DAGLIGVARER.map((vare) => [rens(vare.navn), vare]));

// Varen i kataloget med det navn (store og små bogstaver er ligegyldige), ellers null.
export function kendtVare(navn) {
  return KENDTE.get(rens(navn)) ?? null;
}

// Skal varen kunne lægges i fryser eller køleskab? Det skal alt, undtagen det,
// kataloget kender som noget andet end mad (toiletpapir, opvaskemiddel …).
export function erMad(navn) {
  return kendtVare(navn)?.mad ?? true;
}

// Passer søgningen på navnet? Hvert ord i søgningen skal stå først i et af navnets ord,
// så "to" finder "Tomater" og "Hakkede tomater", men ikke "Kartofler".
export function passerSoegning(navn, soegning) {
  const ordene = rens(navn).split(/[\s-]+/);
  return rens(soegning).split(/[\s-]+/).filter(Boolean)
    .every((soegt) => ordene.some((etOrd) => etOrd.startsWith(soegt)));
}

// Favoritterne som varer, i den rækkefølge man møder dem i butikken.
// Egne favoritter, som kataloget ikke kender, kommer til sidst i den rækkefølge, de blev valgt.
export function favoritvarer(favoritter) {
  const plads = (navn) => {
    const kendt = kendtVare(navn);
    return kendt ? DAGLIGVARER.indexOf(kendt) : DAGLIGVARER.length;
  };
  return favoritter
    .map((navn, nr) => ({ navn, nr, plads: plads(navn), afdeling: kendtVare(navn)?.afdeling ?? null }))
    .sort((a, b) => a.plads - b.plads || a.nr - b.nr)
    .map(({ navn, afdeling }) => ({ navn, afdeling }));
}

// Det, der skal vises, når man vælger varer.
//   soegning:  det, der er skrevet i søgefeltet ('' = ingen søgning)
//   afdeling:  navnet på en afdeling, 'favoritter' eller null for alle
//   favoritter: navnene på favoritvarerne
// Svar: [{ afdeling, varer: [navn] }] med kun de afdelinger, der har noget at vise.
// Egne favoritter står i afdelingen "Dine egne varer".
export const EGNE = 'Dine egne varer';

export function visteVarer({ soegning = '', afdeling = null, favoritter = [] }) {
  const erFavorit = (navn) => favoritter.some((favorit) => sammeNavn(favorit, navn));
  const egne = favoritter.filter((navn) => !kendtVare(navn));
  const grupper = [...AFDELINGER.map(({ navn, varer }) => ({ afdeling: navn, varer })), { afdeling: EGNE, varer: egne }];

  return grupper
    .filter((gruppe) => afdeling == null || afdeling === 'favoritter' || gruppe.afdeling === afdeling)
    .map((gruppe) => ({
      afdeling: gruppe.afdeling,
      varer: gruppe.varer.filter((navn) =>
        (afdeling !== 'favoritter' || erFavorit(navn)) && (!soegning.trim() || passerSoegning(navn, soegning))),
    }))
    .filter((gruppe) => gruppe.varer.length > 0);
}

// Favoritlisten med varen sat til eller taget fra. Varen står der højst én gang.
export function medFavorit(favoritter, navn, til) {
  const uden = favoritter.filter((favorit) => !sammeNavn(favorit, navn));
  return til ? [...uden, kendtVare(navn)?.navn ?? String(navn).trim()] : uden;
}
