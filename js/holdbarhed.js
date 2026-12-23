// Status for en vare, uanset om den ligger i fryser eller køleskab.
// Ren logik uden skærm og database, så den kan testes automatisk.
//
// Alle statusser har samme form:
//   niveau       'god' | 'snart' | 'over'
//   tidTekst     fx "8 af 9 måneder" eller "Holdbar 3 dage endnu"
//   besked       '' | "Brug snart" | "Kvaliteten kan være faldet" | "Over datoen"
//   dageTilbage  antal dage til datoen (negativt, når den er overskredet); null uden dato
//   andel        0-1: hvor meget af tiden der er gået (til den lille bjælke); null uden dato

import { frysestatus, typeFra, navnPasser } from './frysetid.js';
import { dageMellem, visKortDato } from './dato.js';
import { SNART_DAGE_KOEL, SORTERING_UDEN_DATO } from './data/koeleskab.js';
import { VAREIKONER } from './data/ikoner.js';

const dage = (antal) => `${antal} ${antal === 1 ? 'dag' : 'dage'}`;

// Køleskab: bruger datoen "holdbar" fra pakken, hvis den er skrevet ind.
// vare.frosset er her den dato, varen blev lagt i køleskabet.
export function koelestatus(vare, iDag) {
  const liggetDage = Math.max(0, dageMellem(vare.frosset, iDag));

  if (!vare.holdbar) {
    return {
      niveau: 'god',
      tidTekst: liggetDage === 0 ? 'Lagt i køleskabet i dag' : `${dage(liggetDage)} i køleskabet`,
      besked: '',
      dageTilbage: null,
      liggetDage,
      andel: null,
    };
  }

  const dageTilbage = dageMellem(iDag, vare.holdbar);
  let niveau = 'god';
  if (dageTilbage < 0) niveau = 'over';
  else if (dageTilbage <= SNART_DAGE_KOEL) niveau = 'snart';

  let tidTekst;
  if (dageTilbage < 0) tidTekst = `Holdbar til ${visKortDato(vare.holdbar)}`;
  else if (dageTilbage === 0) tidTekst = 'Holdbar til i dag';
  else if (dageTilbage === 1) tidTekst = 'Holdbar til i morgen';
  else tidTekst = `Holdbar ${dage(dageTilbage)} endnu`;

  const iAlt = dageMellem(vare.frosset, vare.holdbar);
  return {
    niveau,
    tidTekst,
    besked: { god: '', snart: 'Brug snart', over: 'Over datoen' }[niveau],
    dageTilbage,
    liggetDage,
    andel: iAlt > 0 ? Math.min(1, liggetDage / iAlt) : 1,
  };
}

// slags: 'fryser' eller 'koeleskab' (stedet, varen ligger på).
export function vareStatus(vare, slags, iDag, frysetider = {}) {
  if (slags === 'koeleskab') return koelestatus(vare, iDag);
  const status = frysestatus(vare, iDag, frysetider);
  const iAlt = dageMellem(vare.frosset, status.brugInden);
  return { ...status, andel: iAlt > 0 ? Math.min(1, status.liggetDage / iAlt) : 1 };
}

export function boerBrugesSnart(status) {
  return status.niveau !== 'god';
}

// Tal til rækkefølgen: lavest står øverst.
function hast(status) {
  return status.dageTilbage ?? SORTERING_UDEN_DATO - status.liggetDage;
}

// Varer med status, sorteret så dem, der er tættest på eller over tiden, står øverst.
// slagsFor(vare) giver 'fryser' eller 'koeleskab'.
export function medStatus(varer, slagsFor, iDag, frysetider = {}) {
  return varer
    .map((vare) => ({ vare, status: vareStatus(vare, slagsFor(vare), iDag, frysetider) }))
    .sort((a, b) => hast(a.status) - hast(b.status) || a.vare.navn.localeCompare(b.vare.navn, 'da'));
}

// Det lille billede ved varen: gættet ud fra navnet, ellers typens.
export function ikonFor(vare) {
  const regel = VAREIKONER.find((r) => navnPasser(r, vare.navn));
  return regel ? regel.ikon : typeFra(vare.type).ikon;
}
