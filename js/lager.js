// Hvad har vi, og hvad mangler vi? Fordeler det, der ligger i fryser og køleskab,
// på det, retterne skal bruge. Den samme mængde bliver aldrig talt med to gange.
// Bruges af madplanen ("mangler"), af "lavet" (hvad skal trækkes fra) og af indkøbslisten.
// Ren logik, testet i test/lager.test.js.

import { passer } from './navne.js';
import { afrund } from './data/enheder.js';

// Enheder, der kan regnes om til hinanden, har samme slags.
const SLAGS = {
  g: { slags: 'vaegt', faktor: 1 },
  kg: { slags: 'vaegt', faktor: 1000 },
  l: { slags: 'rum', faktor: 1 },
  stk: { slags: 'stk', faktor: 1 },
  portioner: { slags: 'portioner', faktor: 1 },
};

// Den enhed, en mængde lægges sammen i: gram for vægt, ellers enheden selv.
export function basisenhed(enhed) {
  return SLAGS[enhed]?.slags === 'vaegt' ? 'g' : enhed;
}

// Regner en mængde om til en anden enhed. Giver null, når det ikke kan lade sig gøre (fx stk. og gram).
export function omregn(maengde, fra, til) {
  const a = SLAGS[fra];
  const b = SLAGS[til];
  if (!a || !b || a.slags !== b.slags) return null;
  return afrund((maengde * a.faktor) / b.faktor);
}

// behov: det, retterne skal bruge, i den rækkefølge, det skal dækkes: [{ navn, maengde, enhed }]
// varer: det, der ligger hjemme, med det, der skal bruges først, øverst: [{ id, navn, maengde, enhed }]
//
// Svaret har én linje pr. behov:
//   brugt    hvad der tages hjemmefra: [{ vare, maengde }] (mængden i varens egen enhed)
//   mangler  hvad der ikke er dækket, i behovets enhed (0, når der er nok)
//   uklare   varer med samme navn, hvor mængden ikke kan sammenlignes (fx stk. og gram)
//
// sammeVare(ingrediens, varenavn) afgør, om to navne er samme vare. Indkøbslisten
// giver en udgave med, der kender brugerens egne rettelser.
export function fordel(behov, varer, sammeVare = passer) {
  const tilbage = new Map(varer.map((vare) => [vare.id, vare.maengde]));

  return behov.map((etBehov) => {
    let mangler = etBehov.maengde;
    const brugt = [];
    const uklare = [];

    for (const vare of varer) {
      if (!sammeVare(etBehov.navn, vare.navn)) continue;
      const kanTages = omregn(tilbage.get(vare.id), vare.enhed, etBehov.enhed);
      if (kanTages === null) {
        uklare.push(vare);
        continue;
      }
      if (mangler <= 0 || kanTages <= 0) continue;
      const tages = Math.min(mangler, kanTages);
      const iVarensEnhed = omregn(tages, etBehov.enhed, vare.enhed);
      mangler = afrund(mangler - tages);
      tilbage.set(vare.id, afrund(tilbage.get(vare.id) - iVarensEnhed));
      brugt.push({ vare, maengde: iVarensEnhed });
    }

    return { behov: etBehov, brugt, mangler, uklare };
  });
}

// Er behovet dækket af det, der ligger hjemme?
export function erDaekket(linje) {
  return linje.mangler <= 0;
}
