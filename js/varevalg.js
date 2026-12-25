// Arket "Vælg varer": dagligvarerne i afdelinger, med søgning og en stjerne til favoritter.
// Et tryk på en vare sætter den på indkøbslisten; et tryk mere tager den af igen.
// Opslag og regler ligger i varekatalog.js.

import { tilstand, nytId, gemIndkoeb, fjernIndkoeb, saetFavorit } from './tilstand.js';
import { AFDELINGER } from './data/dagligvarer.js';
import { visteVarer, kendtVare, EGNE } from './varekatalog.js';
import { sammeNavn } from './navne.js';
import { h, ikon, aabnArk, enAdGangen } from './ui.js';

const stort = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);

// Den åbne (ikke købte) post på listen med det navn, hvis der er en.
export function paaListen(navn) {
  return tilstand.indkoeb.find((post) => post.slags === 'egen' && !post.koebt && sammeNavn(post.navn, navn));
}

// Sætter varen på listen, eller tager den af, hvis den står der. Svarer true, når den nu står der.
export function skiftPaaListen(navn) {
  return enAdGangen(`liste:${navn.toLowerCase()}`, async () => {
    const post = paaListen(navn);
    if (post) {
      await fjernIndkoeb(post.id);
      return false;
    }
    await gemIndkoeb({ id: nytId(), slags: 'egen', navn, koebt: false, oprettet: Date.now() });
    return true;
  });
}

export function erFavorit(navn) {
  return tilstand.favoritter.some((favorit) => sammeNavn(favorit, navn));
}

// Stjernen ved en vare. Fyldt = favorit.
export function stjerneknap(navn) {
  const knap = h('button', { type: 'button', class: 'stjerne', onclick: async () => { await saetFavorit(navn, !erFavorit(navn)); vis(); } }, ikon('stjerne', 24));
  function vis() {
    const er = erFavorit(navn);
    knap.setAttribute('aria-pressed', String(er));
    knap.setAttribute('aria-label', er ? `${navn} er favorit. Tryk for at fjerne stjernen` : `Gør ${navn} til favorit`);
  }
  vis();
  return knap;
}

function vareRaekke(navn, note) {
  const felt = h('span', { class: 'kryds' });
  const knap = h('button', {
    type: 'button', class: 'vare-valg-knap',
    onclick: async () => { await skiftPaaListen(navn); vis(); },
  }, felt, h('span', { class: 'vare-tekst' }, h('span', { class: 'vare-navn' }, navn), note && h('span', { class: 'vare-detalje' }, note)));
  function vis() {
    const paa = Boolean(paaListen(navn));
    knap.setAttribute('aria-pressed', String(paa));
    knap.setAttribute('aria-label', paa ? `${navn} står på listen. Tryk for at tage den af` : `Sæt ${navn} på listen`);
    felt.classList.toggle('sat', paa);
    felt.replaceChildren(...(paa ? [ikon('flueben', 20)] : []));
  }
  vis();
  return h('li', { class: 'vare-valg' }, knap, stjerneknap(navn));
}

// afdeling: den afdeling, arket åbner på ('favoritter' viser kun favoritterne; null viser alt).
export function aabnVarevalg({ afdeling = null } = {}) {
  let valgt = afdeling;
  let soegning = '';

  const felt = h('input', {
    type: 'text', id: 'vare-soeg', placeholder: 'Søg, fx kaffe eller toiletpapir', 'aria-label': 'Søg efter en vare',
    autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'search',
    oninput: () => { soegning = felt.value; tegn(); },
  });
  const chips = h('div', { class: 'chips afdelinger', role: 'group', 'aria-label': 'Afdeling' });
  const liste = h('div', { class: 'varevalg' });

  const chip = (vaerdi, tekst, tegnet) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(valgt === vaerdi),
    onclick: () => { valgt = vaerdi; tegn(); krop().scrollTop = 0; },
  }, tegnet, tekst);
  const krop = () => ark.dialog.querySelector('.ark-krop');

  function tegn() {
    const soeger = soegning.trim() !== '';
    const rul = chips.scrollLeft;
    chips.hidden = soeger;
    chips.replaceChildren(
      chip(null, 'Alle'),
      chip('favoritter', 'Favoritter', ikon('stjerne', 18)),
      ...AFDELINGER.map(({ navn }) => chip(navn, navn)));
    chips.scrollLeft = rul;

    const grupper = visteVarer({ soegning, afdeling: soeger ? null : valgt, favoritter: tilstand.favoritter });
    const dele = [];

    if (!soeger && valgt === 'favoritter' && grupper.length === 0) {
      dele.push(h('p', { class: 'hjaelp tom-favorit' }, 'Du har ingen favoritter endnu. Tryk på stjernen ved de varer, du tit køber. Så kan de sættes på indkøbslisten med ét tryk.'));
    }

    const medOverskrift = grupper.length > 1 || soeger || valgt === 'favoritter';
    for (const gruppe of grupper) {
      dele.push(h('section', { class: 'retafsnit' },
        (medOverskrift || gruppe.afdeling === EGNE) && h('h3', null, gruppe.afdeling),
        h('ul', { class: 'kort varevalg-liste' }, gruppe.varer.map((navn) => vareRaekke(navn)))));
    }

    // Findes varen ikke, kan den skrives på alligevel. Den står efter det, søgningen fandt.
    const skrevet = stort(soegning.trim().replace(/\s+/g, ' '));
    const findes = grupper.some((gruppe) => gruppe.varer.some((navn) => sammeNavn(navn, skrevet)));
    if (soeger && !findes && !kendtVare(skrevet)) {
      dele.push(h('ul', { class: 'kort varevalg-liste egen-vare' }, vareRaekke(skrevet, 'Din egen vare')));
    }
    liste.replaceChildren(...dele);
  }

  const ark = aabnArk({
    titel: 'Vælg varer',
    klasse: 'hoej',
    indhold: [h('div', { class: 'retsoeg' }, felt), chips, liste],
  });
  tegn();
  return ark;
}
