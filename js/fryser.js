// Fanen Fryser: liste over varer med frysetid, søgning og "brug snart"-besked.

import { tilstand, lyt, gemVare, fjernVare, fryserFor } from './tilstand.js';
import { medStatus, boerBrugesSnart, typeFra } from './frysetid.js';
import { visMaengde } from './data/enheder.js';
import { iDag } from './dato.js';
import { h, toast, ikon } from './ui.js';
import { aabnVareark } from './vareark.js';

let soegning = '';
let kunSnart = false;      // vis kun varer, der bør bruges snart
let valgtFryser = null;    // null = alle frysere
let dele;

export function opret(beholder) {
  const soeg = h('input', {
    type: 'search', class: 'soeg', placeholder: 'Søg i fryseren', 'aria-label': 'Søg i fryseren',
    autocomplete: 'off', enterkeyhint: 'search',
    oninput: () => { soegning = soeg.value; opdater(); },
  });
  dele = {
    soeg,
    frysere: h('div', { class: 'chips', role: 'group', 'aria-label': 'Vælg fryser' }),
    besked: h('div', { class: 'beskedplads' }),
    liste: h('ul', { class: 'vareliste' }),
    tom: h('div', { class: 'tom' }),
  };
  beholder.append(
    dele.soeg, dele.frysere, dele.besked, dele.liste, dele.tom,
    h('div', { class: 'bundknap' },
      h('button', { type: 'button', class: 'knap', onclick: () => aabnVareark(null, { fryserId: valgtFryser }) }, '+ Tilføj vare')),
  );
  lyt(opdater);
  opdater();
}

export function opdater() {
  if (!dele) return;
  if (valgtFryser && !tilstand.frysere.some((f) => f.id === valgtFryser)) valgtFryser = null;
  const flereFrysere = tilstand.frysere.length > 1;

  let varer = medStatus(tilstand.varer, iDag(), tilstand.frysetider);
  if (valgtFryser) varer = varer.filter(({ vare }) => fryserFor(vare).id === valgtFryser);
  const haster = varer.filter(({ status }) => boerBrugesSnart(status));
  if (haster.length === 0) kunSnart = false;

  dele.soeg.hidden = tilstand.varer.length === 0;
  tegnFrysere(flereFrysere);
  tegnBesked(haster.length);

  const iAlt = varer.length;
  if (kunSnart) varer = haster;
  const soegt = soegning.trim().toLowerCase();
  if (soegt) {
    varer = varer.filter(({ vare }) =>
      vare.navn.toLowerCase().includes(soegt) || typeFra(vare.type).navn.toLowerCase().includes(soegt));
  }

  dele.liste.replaceChildren(...varer.map((v) => tegnVare(v, flereFrysere)));
  tegnTom(iAlt, varer.length, soegt);
}

function tegnFrysere(flereFrysere) {
  dele.frysere.hidden = !flereFrysere;
  if (!flereFrysere) return;
  const chip = (id, navn) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(valgtFryser === id),
    onclick: () => { valgtFryser = id; opdater(); },
  }, navn);
  dele.frysere.replaceChildren(chip(null, 'Alle'), ...tilstand.frysere.map((f) => chip(f.id, f.navn)));
}

function tegnBesked(antal) {
  if (antal === 0) {
    dele.besked.replaceChildren();
    return;
  }
  const tekst = antal === 1 ? '1 vare bør bruges snart' : `${antal} varer bør bruges snart`;
  dele.besked.replaceChildren(h('button', {
    type: 'button', class: 'besked', 'aria-pressed': String(kunSnart),
    onclick: () => { kunSnart = !kunSnart; opdater(); },
  }, h('span', null, tekst), h('span', { class: 'besked-valg' }, kunSnart ? 'Vis alle' : 'Vis dem')));
}

function tegnVare({ vare, status }, flereFrysere) {
  const detalje = [visMaengde(vare.maengde, vare.enhed), flereFrysere && fryserFor(vare).navn].filter(Boolean).join(' · ');
  return h('li', { class: `vare ${status.niveau}` },
    h('button', { type: 'button', class: 'vare-hoved', onclick: () => aabnVareark(vare) },
      h('span', { class: 'vare-navn' }, vare.navn),
      h('span', { class: 'vare-detalje' }, detalje),
      h('span', { class: 'vare-tid' },
        h('span', null, status.tidTekst),
        status.besked && h('span', { class: 'maerke' }, status.besked))),
    h('button', { type: 'button', class: 'brugt', 'aria-label': `Markér ${vare.navn} som brugt`, onclick: () => brugt(vare) }, 'Brugt'));
}

function tegnTom(iAlt, vist, soegt) {
  dele.tom.hidden = vist > 0;
  if (vist > 0) return;
  if (iAlt === 0) {
    const overskrift = tilstand.varer.length === 0 ? 'Fryseren er tom' : 'Der ligger ikke noget i denne fryser';
    dele.tom.replaceChildren(
      h('div', { class: 'tom-ikon' }, ikon('snefnug')),
      h('h2', null, overskrift),
      h('p', null, 'Tryk på Tilføj vare for at skrive ind, hvad du har liggende.'));
  } else {
    dele.tom.replaceChildren(h('p', null, `Ingen varer passer på “${soegt}”.`));
  }
}

async function brugt(vare) {
  await fjernVare(vare.id);
  toast(`${vare.navn} er markeret som brugt`, { fortryd: () => gemVare(vare) });
}
