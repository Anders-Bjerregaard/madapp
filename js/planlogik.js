// Madplanen holdt op mod det, der ligger hjemme: hvad har vi til hver dag, og hvad mangler?
// Dagene dækkes i rækkefølge, så onsdagens ret får varerne før fredagens.
// Ren logik, testet i test/planlogik.test.js. Indkøbslisten bygger på det samme.

import { fordel } from './lager.js';

// Det, de planlagte retter skal bruge fra og med "fra" til og med "til".
// Retter, der er lavet, skal ikke bruge mere.
// plan: { '2026-12-23': { id: '2026-12-23', navn, ingredienser: [{ navn, maengde, enhed }], lavet } }
export function behovFra(plan, fra, til) {
  return Object.values(plan)
    .filter((dag) => dag.id >= fra && dag.id <= til && !dag.lavet)
    .sort((a, b) => a.id.localeCompare(b.id))
    .flatMap((dag) => dag.ingredienser.map((ingrediens) => ({ ...ingrediens, dato: dag.id, ret: dag.navn })));
}

// For hver dag: linjerne fra fordel() for dagens ingredienser.
// varer: det, der ligger hjemme, med det, der skal bruges først, øverst.
export function daekningPrDag(plan, varer, fra, til, sammeVare) {
  const prDag = new Map();
  for (const linje of fordel(behovFra(plan, fra, til), varer, sammeVare)) {
    if (!prDag.has(linje.behov.dato)) prDag.set(linje.behov.dato, []);
    prDag.get(linje.behov.dato).push(linje);
  }
  return prDag;
}

// Kort status for en dag:
//   iAlt     antal ingredienser
//   mangler  dem, der ikke er nok af hjemme
//   uklare   dem, der ligger hjemme, men hvor mængden ikke kan sammenlignes (fx stk. og gram)
export function opsummer(linjer = []) {
  const ikkeDaekket = linjer.filter((linje) => linje.mangler > 0);
  return {
    iAlt: linjer.length,
    mangler: ikkeDaekket.filter((linje) => linje.uklare.length === 0).map((linje) => linje.behov.navn),
    uklare: ikkeDaekket.filter((linje) => linje.uklare.length > 0).map((linje) => linje.behov.navn),
  };
}
