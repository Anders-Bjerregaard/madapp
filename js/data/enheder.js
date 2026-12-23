// Enheder for mængder. "trin" er, hvor meget plus- og minusknappen ændrer.

export const ENHEDER = [
  { id: 'stk', navn: 'stk.', trin: 1 },
  { id: 'g', navn: 'g', trin: 100 },
  { id: 'kg', navn: 'kg', trin: 0.5 },
  { id: 'l', navn: 'l', trin: 0.5 },
  { id: 'portioner', navn: 'portioner', ental: 'portion', trin: 1 },
];

export function enhedFra(id) {
  return ENHEDER.find((e) => e.id === id) ?? ENHEDER[0];
}

const talformat = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 3, useGrouping: false });

// 1.5 -> "1,5"
export function visTal(tal) {
  return talformat.format(tal);
}

// "1,5" eller "1.5" -> 1.5. Giver NaN, hvis teksten ikke er et tal.
export function laesTal(tekst) {
  const renset = String(tekst).trim().replace(',', '.');
  if (renset === '') return NaN;
  const tal = Number(renset);
  return Number.isFinite(tal) ? tal : NaN;
}

// Undgår 0.30000000000000004 efter plus og minus.
export function afrund(tal) {
  return Math.round(tal * 1000) / 1000;
}

// "1,2 kg", "3 stk.", "1 portion"
export function visMaengde(maengde, enhedId) {
  const enhed = enhedFra(enhedId);
  const navn = maengde === 1 && enhed.ental ? enhed.ental : enhed.navn;
  return `${visTal(maengde)} ${navn}`;
}
