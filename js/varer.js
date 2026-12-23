// Fanen Varer: alt, der ligger i fryser og køleskab, med søgning og "brug snart"-besked.

import { tilstand, lyt, stedFor, slagsFor, stedTekst } from './tilstand.js';
import { medStatus, boerBrugesSnart, ikonFor } from './holdbarhed.js';
import { typeFra } from './frysetid.js';
import { visMaengde } from './data/enheder.js';
import { iDag } from './dato.js';
import { h, ikon, husPladser, glidPaaPlads, forsvind } from './ui.js';
import { goerSwipebar } from './swipe.js';
import { aabnVareark } from './vareark.js';
import { skrivVare, scanVare, markerBrugt, flytTilKoeleskab } from './tilfoej.js';

let soegning = '';
let kunSnart = false;      // vis kun varer, der bør bruges snart
let valgtSted = null;      // null = alle steder
let dele;

export function opret(beholder) {
  const soeg = h('input', {
    type: 'search', class: 'soeg', placeholder: 'Søg i varerne', 'aria-label': 'Søg i varerne',
    autocomplete: 'off', enterkeyhint: 'search',
    oninput: () => { soegning = soeg.value; opdater(); },
  });
  dele = {
    soeg,
    steder: h('div', { class: 'chips', role: 'group', 'aria-label': 'Vælg sted' }),
    besked: h('div', { class: 'beskedplads' }),
    liste: h('ul', { class: 'vareliste' }),
    tom: h('div', { class: 'tom' }),
  };
  beholder.append(
    dele.steder, dele.soeg, dele.besked, dele.liste, dele.tom,
    h('div', { class: 'bundknap' },
      h('button', { type: 'button', class: 'knap sekundaer scanknap', onclick: () => scanVare(valgtSted) }, ikon('scan', 24), 'Scan'),
      h('button', { type: 'button', class: 'knap', onclick: () => skrivVare(valgtSted) }, '+ Tilføj vare')),
  );
  lyt(opdater);
  opdater();
}

// Kaldes, når fanen vælges. valg kan pege på et sted eller på "brug snart".
export function vis(valg) {
  if (valg) {
    valgtSted = valg.stedId ?? null;
    kunSnart = Boolean(valg.kunSnart);
    soegning = '';
    dele.soeg.value = '';
  }
  // Lad varerne tone ind én efter én, når fanen åbnes.
  dele.liste.classList.add('frisk');
  setTimeout(() => dele.liste.classList.remove('frisk'), 700);
  opdater();
}

export function opdater() {
  if (!dele) return;
  if (valgtSted && !tilstand.steder.some((s) => s.id === valgtSted)) valgtSted = null;
  const flereSteder = tilstand.steder.length > 1;

  let varer = medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider);
  if (valgtSted) varer = varer.filter(({ vare }) => stedFor(vare).id === valgtSted);
  const haster = varer.filter(({ status }) => boerBrugesSnart(status));
  if (haster.length === 0) kunSnart = false;

  dele.soeg.hidden = tilstand.varer.length === 0;
  tegnSteder(flereSteder);
  tegnBesked(haster.length);

  const iAlt = varer.length;
  if (kunSnart) varer = haster;
  const soegt = soegning.trim().toLowerCase();
  if (soegt) {
    varer = varer.filter(({ vare }) =>
      vare.navn.toLowerCase().includes(soegt) || typeFra(vare.type).navn.toLowerCase().includes(soegt));
  }

  const foer = husPladser(dele.liste);
  dele.liste.replaceChildren(...varer.map((v, nr) => tegnVare(v, nr, flereSteder && !valgtSted)));
  glidPaaPlads(dele.liste, foer);
  tegnTom(iAlt, varer.length, soegt);
  tilstand.nyeste = null;
}

function tegnSteder(flereSteder) {
  dele.steder.hidden = !flereSteder;
  if (!flereSteder) return;
  const chip = (id, navn) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(valgtSted === id),
    onclick: () => { valgtSted = id; opdater(); },
  }, navn);
  dele.steder.replaceChildren(chip(null, 'Alle'), ...tilstand.steder.map((s) => chip(s.id, s.navn)));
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

// Bjælken, der viser, hvor meget af tiden der er gået.
export function tegnBjaelke(status) {
  if (status.andel == null) return null;
  const fyld = h('span', { class: 'bjaelke-fyld' });
  fyld.style.width = `${Math.max(4, Math.round(status.andel * 100))}%`;
  return h('span', { class: 'bjaelke', 'aria-hidden': 'true' }, fyld);
}

function tegnVare({ vare, status }, nr, visSted) {
  const iFryser = slagsFor(vare) === 'fryser';
  const koeleskab = tilstand.steder.find((s) => s.slags === 'koeleskab');
  const kanToesOp = iFryser && Boolean(koeleskab);
  const detalje = [visMaengde(vare.maengde, vare.enhed), visSted && stedFor(vare).navn].filter(Boolean).join(' · ');

  const indhold = h('div', { class: 'vare-indhold' },
    h('button', { type: 'button', class: 'vare-hoved', onclick: () => aabnVareark(vare) },
      h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, ikonFor(vare)),
      h('span', { class: 'vare-tekst' },
        h('span', { class: 'vare-navn' }, vare.navn),
        h('span', { class: 'vare-detalje' }, detalje),
        tegnBjaelke(status),
        h('span', { class: 'vare-tid' },
          h('span', null, status.tidTekst),
          status.besked && h('span', { class: 'maerke' }, status.besked)))),
    h('button', {
      type: 'button', class: 'brugt', 'aria-label': `Markér ${vare.navn} som brugt`,
      onclick: async () => { await forsvind(raekke); markerBrugt(vare); },
    }, ikon('flueben', 24)));

  const raekke = h('li', { class: `vare ${status.niveau}${vare.id === tilstand.nyeste ? ' ny' : ''}`, 'data-id': vare.id },
    h('span', { class: 'swipe-bag venstre', 'aria-hidden': 'true' }, kanToesOp ? `Til ${stedTekst(koeleskab)}` : ''),
    h('span', { class: 'swipe-bag hoejre', 'aria-hidden': 'true' }, 'Brugt'),
    indhold);
  raekke.style.setProperty('--nr', String(Math.min(nr, 12)));
  // Efter et swipe glider rækken helt ud, og så udføres handlingen.
  goerSwipebar(raekke, indhold, {
    venstre: async () => { await forsvind(indhold, -raekke.offsetWidth); markerBrugt(vare); },
    hoejre: kanToesOp ? async () => { await forsvind(indhold, raekke.offsetWidth); flytTilKoeleskab(vare); } : null,
  });
  return raekke;
}

function tegnTom(iAlt, vist, soegt) {
  dele.tom.hidden = vist > 0;
  if (vist > 0) return;
  if (iAlt === 0) {
    const sted = tilstand.steder.find((s) => s.id === valgtSted);
    const overskrift = sted ? `Der ligger ikke noget i ${stedTekst(sted)}` : 'Her er tomt endnu';
    dele.tom.replaceChildren(
      h('div', { class: 'tom-ikon' }, ikon(sted?.slags === 'koeleskab' ? 'koeleskab' : 'snefnug', 56)),
      h('h2', null, overskrift),
      h('p', null, 'Scan en stregkode, eller tryk på Tilføj vare for at skrive ind, hvad du har liggende.'));
  } else {
    dele.tom.replaceChildren(h('p', null, `Ingen varer passer på “${soegt}”.`));
  }
}
