// Antal personer: retternes mængder regnes om, når en ret skal række til flere eller færre.

import { afrund } from './data/enheder.js';

export const STANDARD_PERSONER = 4;   // appens retter og opskrifter er skrevet til 4
export const FLEST_PERSONER = 20;

// Runder en omregnet mængde af til noget, man kan købe og måle.
export function afrundMaengde(maengde, enhed) {
  if (enhed === 'g') {
    const trin = maengde < 100 ? 5 : 25;
    return Math.max(5, Math.round(maengde / trin) * trin);
  }
  if (enhed === 'kg' || enhed === 'l') return Math.max(0.05, afrund(Math.round(maengde * 20) / 20));
  // Styk og portioner: halve, når der er få, ellers hele.
  const trin = maengde < 3 ? 0.5 : 1;
  return Math.max(0.5, Math.round(maengde / trin) * trin);
}

// En mængde, der passer til "fra" personer, regnet om til "til" personer.
export function omregnMaengde(maengde, enhed, fra, til) {
  if (fra === til) return maengde;   // samme antal: mængden røres ikke
  return afrund(afrundMaengde((maengde * til) / fra, enhed));
}

export function omregn(ingredienser, fra, til) {
  return ingredienser.map((ingrediens) => ({
    ...ingrediens, maengde: omregnMaengde(ingrediens.maengde, ingrediens.enhed, fra, til),
  }));
}

export const visPersoner = (antal) => (antal === 1 ? '1 person' : `${antal} personer`);
