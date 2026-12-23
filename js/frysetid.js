// Beregning af frysetid: type ud fra navn, "brug helst inden" og de tre farver.
// Ren logik uden skærm og database, så den kan testes automatisk.

import { FRYSETYPER, GAETTEREGLER, STANDARDTYPE, KORT_FRYSETID, SNART_DAGE_KORT } from './data/frysetyper.js';
import { plusMaaneder, plusDage, dageMellem, heleMaanederMellem } from './dato.js';

// Teksterne taler om kvalitet, ikke om fare: maden er sikker, når den har ligget
// konstant på -18 grader eller koldere.
const BESKEDER = { god: '', snart: 'Brug snart', over: 'Kvaliteten kan være faldet' };

export function typeFra(id) {
  return FRYSETYPER.find((t) => t.id === id) ?? FRYSETYPER.find((t) => t.id === STANDARDTYPE);
}

export function visMaaneder(antal) {
  return `${antal} ${antal === 1 ? 'måned' : 'måneder'}`;
}

function passer(regel, tekst, ord) {
  return (
    (regel.del ?? []).some((d) => tekst.includes(d)) ||
    (regel.helt ?? []).some((h) => ord.includes(h)) ||
    (regel.start ?? []).some((s) => ord.some((o) => o.startsWith(s))) ||
    (regel.slut ?? []).some((s) => ord.some((o) => o.endsWith(s)))
  );
}

function opdel(navn) {
  const tekst = String(navn).toLowerCase();
  return { tekst, ord: tekst.split(/[^a-zæøåäöüéèô0-9]+/).filter(Boolean) };
}

// Passer en regel (del, helt, start, slut) på et navn? Bruges også til ikoner.
export function navnPasser(regel, navn) {
  const { tekst, ord } = opdel(navn);
  return passer(regel, tekst, ord);
}

// Gætter varens type ud fra navnet. Brugeren kan altid rette gættet.
export function gaetType(navn) {
  const { tekst, ord } = opdel(navn);
  for (const regel of GAETTEREGLER) {
    if (!passer(regel, tekst, ord)) continue;
    const undtaget = (regel.undtagen ?? []).some((type) =>
      GAETTEREGLER.some((anden) => anden.type === type && passer(anden, tekst, ord)));
    if (!undtaget) return regel.type;
  }
  return STANDARDTYPE;
}

// Frysetiden for en type: brugerens egen rettelse, ellers startværdien.
export function maanederForType(typeId, tilpasset = {}) {
  return tilpasset[typeId] ?? typeFra(typeId).maaneder;
}

// Frysetiden for en vare: varens egen rettelse går forud for typens.
export function maanederFor(vare, tilpasset = {}) {
  return vare.maaneder ?? maanederForType(vare.type, tilpasset);
}

function liggetidTekst(liggetDage, liggetMaaneder, maaneder) {
  if (liggetDage <= 0) return `Frosset i dag · ${visMaaneder(maaneder)}`;
  if (liggetMaaneder < 1) return `${liggetDage} ${liggetDage === 1 ? 'dag' : 'dage'} af ${visMaaneder(maaneder)}`;
  return `${liggetMaaneder} af ${visMaaneder(maaneder)}`;
}

// Status for én vare på en given dag.
//   niveau: 'god'   = god tid (rolig farve)
//           'snart' = under en måned tilbage; ved korte frysetider under to uger (gul)
//           'over'  = over tiden (dæmpet rød)
export function frysestatus(vare, iDag, tilpasset = {}) {
  const maaneder = maanederFor(vare, tilpasset);
  const brugInden = plusMaaneder(vare.frosset, maaneder);
  const snartFra = maaneder <= KORT_FRYSETID
    ? plusDage(brugInden, -SNART_DAGE_KORT)
    : plusMaaneder(brugInden, -1);

  let niveau = 'god';
  if (iDag > brugInden) niveau = 'over';
  else if (iDag > snartFra) niveau = 'snart';

  const liggetDage = Math.max(0, dageMellem(vare.frosset, iDag));
  const liggetMaaneder = heleMaanederMellem(vare.frosset, iDag);

  return {
    maaneder,
    brugInden,
    niveau,
    dageTilbage: dageMellem(iDag, brugInden),
    liggetDage,
    liggetMaaneder,
    tidTekst: liggetidTekst(liggetDage, liggetMaaneder, maaneder),
    besked: BESKEDER[niveau],
  };
}

// Varer med status, sorteret så dem, der er tættest på eller over tiden, står øverst.
export function medStatus(varer, iDag, tilpasset = {}) {
  return varer
    .map((vare) => ({ vare, status: frysestatus(vare, iDag, tilpasset) }))
    .sort((a, b) => a.status.dageTilbage - b.status.dageTilbage || a.vare.navn.localeCompare(b.vare.navn, 'da'));
}

export function boerBrugesSnart(status) {
  return status.niveau !== 'god';
}
