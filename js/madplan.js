// Fanen Madplan: en uge ad gangen, mandag til søndag, med én ret pr. dag.

import { tilstand, lyt, slagsFor } from './tilstand.js';
import { medStatus } from './holdbarhed.js';
import { daekningPrDag, opsummer } from './planlogik.js';
import { medRettelser } from './indkoebslogik.js';
import { skalIngenIngredienser } from './data/retter.js';
import { iDag, plusDage, mandagFor, ugenummer, visUgedag, visKortDato, dagIMaaned } from './dato.js';
import { h, ikon, forsvind } from './ui.js';
import { goerSwipebar } from './swipe.js';
import { aabnRetvalg, aabnRetark, markerLavet, fjernFraDag, forslagNu, retRaekke, retIkon, vaelgDag } from './retark.js';
import { aabnEgneRetter, aabnEgenRet } from './egneretter.js';

let dele;
let mandag = mandagFor(iDag());   // den uge, der vises
let denneUgeSidst = mandag;        // "denne uge", sidst skærmen blev tegnet

export function opret(beholder) {
  dele = {
    uge: h('div', { class: 'ugevalg' }),
    dage: h('ul', { class: 'dagliste' }),
    forslag: h('section', { class: 'blok forslagsblok' }),
    egne: h('section', { class: 'blok egneblok' }),
  };
  beholder.append(dele.uge, dele.dage, dele.forslag, dele.egne);
  lyt(opdater);
  opdater();
}

// Kaldes, når fanen vælges. gaaTil('madplan', { dato }) viser ugen med den dato.
export function vis(valg) {
  mandag = mandagFor(valg?.dato ?? iDag());
  opdater();
}

const ugensDage = () => Array.from({ length: 7 }, (_, nr) => plusDage(mandag, nr));

export function opdater() {
  if (!dele) return;
  // Er det blevet en ny uge, mens appen lå åben på "denne uge", så følg med.
  const denneUge = mandagFor(iDag());
  if (denneUge !== denneUgeSidst) {
    if (mandag === denneUgeSidst) mandag = denneUge;
    denneUgeSidst = denneUge;
  }
  const dage = ugensDage();
  tegnUge(dage);

  // Hvad har vi til hver ret? Regnes fra i dag og frem, så tidligere dage får varerne først.
  const varer = medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider).map(({ vare }) => vare);
  const daekning = daekningPrDag(tilstand.plan, varer, iDag(), dage[6], medRettelser(tilstand.rettelser));
  dele.dage.replaceChildren(...dage.map((dato) => tegnDag(dato, daekning.get(dato))));
  tegnForslag(dage);
  tegnEgne();
}

function tegnUge(dage) {
  const denneUge = mandagFor(iDag());
  const skift = (uger) => { mandag = plusDage(mandag, uger * 7); opdater(); };
  dele.uge.replaceChildren(
    h('button', { type: 'button', class: 'rund lille', 'aria-label': 'Ugen før', onclick: () => skift(-1) }, '‹'),
    h('div', { class: 'ugetekst' },
      h('span', { class: 'ugenavn' }, mandag === denneUge ? `Denne uge · uge ${ugenummer(mandag)}` : `Uge ${ugenummer(mandag)}`),
      h('span', { class: 'hjaelp' }, `${visKortDato(dage[0])} – ${visKortDato(dage[6])}`),
      mandag !== denneUge && h('button', { type: 'button', class: 'linkknap', onclick: () => { mandag = denneUge; opdater(); } }, 'Gå til denne uge')),
    h('button', { type: 'button', class: 'rund lille', 'aria-label': 'Ugen efter', onclick: () => skift(1) }, '›'));
}

function tegnDag(dato, linjer) {
  const dag = tilstand.plan[dato];
  const naar = dato === iDag() ? ' idag' : (dato < iDag() ? ' foer' : '');
  const datoFelt = h('span', { class: 'dag-dato', 'aria-hidden': 'true' },
    h('span', { class: 'dag-navn' }, visUgedag(dato).slice(0, 3)),
    h('span', { class: 'dag-tal' }, String(dagIMaaned(dato))));
  const hvornaar = `${visUgedag(dato)} ${visKortDato(dato)}`;

  if (!dag) {
    return h('li', { class: `dag tom-dag${naar}`, 'data-id': dato },
      h('button', { type: 'button', class: 'dag-hoved', 'aria-label': `Vælg ret til ${hvornaar}`, onclick: () => aabnRetvalg(dato) },
        datoFelt,
        h('span', { class: 'dag-vaelg' }, ikon('plus', 20), 'Vælg ret')));
  }

  const indhold = h('div', { class: 'vare-indhold' },
    h('button', { type: 'button', class: 'dag-hoved', 'aria-label': `${hvornaar}: ${dag.navn}`, onclick: () => aabnRetark(dato) },
      datoFelt,
      retIkon(dag.navn),
      h('span', { class: 'vare-tekst' },
        h('span', { class: 'vare-navn' }, dag.navn),
        tegnStatus(dato, dag, linjer))),
    !dag.lavet && h('button', {
      type: 'button', class: 'brugt', 'aria-label': `Markér ${dag.navn} som lavet`, onclick: () => markerLavet(dato),
    }, ikon('flueben', 24)));

  const raekke = h('li', { class: `vare dag${naar}${dag.lavet ? ' lavet' : ''}`, 'data-id': dato },
    h('span', { class: 'swipe-bag venstre', 'aria-hidden': 'true' }, ''),
    h('span', { class: 'swipe-bag hoejre', 'aria-hidden': 'true' }, 'Fjern'),
    indhold);
  goerSwipebar(raekke, indhold, {
    venstre: async () => { await forsvind(indhold, -raekke.offsetWidth); fjernFraDag(dato); },
    hoejre: null,
  });
  return raekke;
}

// Linjen under rettens navn: lavet, hvad der mangler, eller at alt er hjemme.
function tegnStatus(dato, dag, linjer) {
  if (dag.lavet) return h('span', { class: 'dag-status' }, h('span', { class: 'maerke lavet' }, 'Lavet'));
  if (dag.ingredienser.length === 0) {
    return skalIngenIngredienser(dag.navn) ? null : h('span', { class: 'dag-status' }, 'Ingen ingredienser skrevet ind');
  }
  if (dato < iDag()) return h('span', { class: 'dag-status' }, 'Ikke markeret som lavet');
  const { iAlt, mangler, uklare } = opsummer(linjer);
  if (mangler.length === 0 && uklare.length === 0) return h('span', { class: 'dag-status har-alt' }, 'Du har det hele');
  // Varer, der ligger hjemme i en anden enhed (fx 1 stk. mod 1,2 kg), kan appen ikke regne på.
  const tjek = uklare.length > 0 ? `Tjek mængden af ${uklare.slice(0, 2).join(' og ')}` : '';
  if (mangler.length === 0) return h('span', { class: 'dag-status' }, tjek);
  const navne = mangler.slice(0, 3).join(', ') + (mangler.length > 3 ? ' …' : '');
  const hjemme = iAlt - mangler.length;
  const tekst = hjemme > 0 ? `Mangler ${navne}` : `Skal købes: ${navne}`;
  return h('span', { class: 'dag-status' }, tjek ? `${tekst}. ${tjek}` : tekst);
}

// --- Dine retter: dem, du selv har skrevet ind (se js/egneretter.js) ---

function tegnEgne() {
  const antal = tilstand.retter.length;
  const raekke = (billede, navn, detalje, vedTryk, klasse = '') => h('li', null,
    h('button', { type: 'button', class: `ret-raekke ${klasse}`.trim(), onclick: vedTryk },
      h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, billede),
      h('span', { class: 'vare-tekst' }, h('span', { class: 'vare-navn' }, navn), h('span', { class: 'vare-detalje' }, detalje))));
  dele.egne.replaceChildren(
    h('h2', { class: 'blok-titel' }, 'Dine retter'),
    h('ul', { class: 'kort retliste' },
      raekke(ikon('plus', 24), 'Ny ret', 'Skriv en ret, du selv laver på din måde', () => aabnEgenRet(null, { hentDage: ugensDage }), 'ny-egen'),
      raekke('📖', 'Se og ret dine retter', antal === 0 ? 'Ingen endnu' : (antal === 1 ? '1 ret' : `${antal} retter`), () => aabnEgneRetter(ugensDage), 'se-egne')));
}

// --- Forslag (en adskilt del; se js/forslag.js) ---

function tegnForslag(dage) {
  const paaPlanen = dage.map((dato) => tilstand.plan[dato]?.navn).filter(Boolean);
  const { forslag, inspiration } = forslagNu(3, paaPlanen);
  if (forslag.length === 0 && inspiration.length === 0) {
    dele.forslag.replaceChildren();
    return;
  }
  dele.forslag.replaceChildren(...[
    h('h2', { class: 'blok-titel' }, 'Forslag ud fra det, du har'),
    forslag.length > 0 && h('ul', { class: 'kort retliste' },
      forslag.map((f) => h('li', null, retRaekke(f.ret, f.grund, () => vaelgDag(f.ret, dage))))),
    inspiration.length > 0 && h('p', { class: 'hjaelp inspiration' },
      `Bør ${forslag.length > 0 ? 'også ' : ''}bruges snart: ${inspiration.map((vare) => vare.navn).slice(0, 5).join(', ')}.`),
  ].filter(Boolean));
}
