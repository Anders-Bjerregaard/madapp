// Fanen Indkøb: det, ugens madplan mangler, plus de varer, du selv sætter på:
// skrevet i feltet, valgt blandt dagligvarerne eller trykket på som favorit.
// Selve beregningen ligger i indkoebslogik.js.

import {
  tilstand, lyt, nytId, slagsFor, stedFor, stedTekst, gemVare, fjernVare,
  gemIndkoeb, fjernIndkoeb, saetRettelse, fjernRettelse, saetGuide,
} from './tilstand.js';
import { medStatus } from './holdbarhed.js';
import { ugensVarer, lavListe, efterSpiste } from './indkoebslogik.js';
import { gaetType } from './frysetid.js';
import { visMaengde } from './data/enheder.js';
import { sammeNavn } from './navne.js';
import { iDag, plusDage, mandagFor, ugenummer } from './dato.js';
import { h, ikon, aabnArk, toast, husPladser, glidPaaPlads, enAdGangen } from './ui.js';
import { gaaTil } from './rute.js';
import { aabnVarevalg, paaListen, skiftPaaListen, stjerneknap } from './varevalg.js';
import { favoritvarer, erMad } from './varekatalog.js';

const stort = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
let dele;
let ugeNr = 0;   // 0 = denne uge, 1 = næste uge

export function opret(beholder) {
  const felt = h('input', {
    type: 'text', id: 'indkoeb-ny', placeholder: 'Tilføj vare, fx kaffe', 'aria-label': 'Tilføj vare',
    autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done',
  });
  dele = {
    uger: h('div', { class: 'chips' }),
    ny: h('form', {
      class: 'indkoeb-ny',
      onsubmit: async (e) => {
        e.preventDefault();
        const navn = felt.value.trim();
        if (!navn) { felt.focus(); return; }
        felt.value = '';
        await gemIndkoeb({ id: nytId(), slags: 'egen', navn, koebt: false, oprettet: Date.now() });
      },
    }, felt, h('button', { type: 'submit', class: 'knap lille' }, 'Tilføj')),
    alle: h('button', { type: 'button', class: 'knap sekundaer alle-varer', onclick: () => aabnVarevalg() },
      ikon('soeg', 22), 'Vælg mellem alle varer'),
    favoritter: h('section', { class: 'blok favoritblok' }),
    skal: h('section', { class: 'blok' }),
    koebt: h('section', { class: 'blok' }),
    hjemme: h('section', { class: 'blok' }),
  };
  beholder.append(dele.uger, dele.ny, dele.alle, dele.favoritter, dele.skal, dele.koebt, dele.hjemme);
  lyt(opdater);
  opdater();
}

function periode() {
  const mandag = plusDage(mandagFor(iDag()), ugeNr * 7);
  return { mandag, fra: ugeNr === 0 ? iDag() : mandag, til: plusDage(mandag, 6) };
}

function beregn() {
  const { fra, til } = periode();
  const varer = medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider).map(({ vare }) => vare);
  const uge = ugensVarer({ plan: tilstand.plan, varer, iDag: iDag(), fra, til, rettelser: tilstand.rettelser });
  return lavListe({ uge, poster: efterSpiste(tilstand.indkoeb, tilstand.plan, mandagFor(iDag()), iDag()), til });
}

// Kaldes, når fanen vælges.
export function vis() {
  if (!tilstand.guide.indkoebSet && Object.keys(tilstand.plan).length > 0) saetGuide({ indkoebSet: true });
}

export function opdater() {
  if (!dele) return;
  const { mandag } = periode();
  const chip = (nr, navn) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(ugeNr === nr), onclick: () => { ugeNr = nr; opdater(); },
  }, navn);
  dele.uger.replaceChildren(chip(0, 'Denne uge'), chip(1, `Næste uge (uge ${ugenummer(plusDage(mandagFor(iDag()), 7))})`));

  const liste = beregn();
  tegnFavoritter();
  tegnSkal(liste, mandag);
  tegnKoebt(liste.koebt);
  tegnHjemme(liste.hjemme);
}

// --- Favoritvarer ---

// De varer, du tit køber, som knapper: ét tryk sætter varen på listen, ét til tager den af.
function tegnFavoritter() {
  const favoritter = favoritvarer(tilstand.favoritter);
  if (favoritter.length === 0) {
    dele.favoritter.replaceChildren(
      h('h2', { class: 'blok-titel' }, 'Favoritvarer'),
      h('p', { class: 'hjaelp' }, 'Tryk på stjernen ved de varer, du tit køber. Så står de her og kan sættes på listen med ét tryk.'));
    return;
  }
  dele.favoritter.replaceChildren(
    h('div', { class: 'blok-top' },
      h('h2', { class: 'blok-titel' }, 'Favoritvarer'),
      h('button', { type: 'button', class: 'linkknap', onclick: () => aabnVarevalg({ afdeling: 'favoritter' }) }, 'Ret favoritter')),
    h('div', { class: 'favoritter' }, favoritter.map(({ navn }) => {
      const paa = Boolean(paaListen(navn));
      return h('button', {
        type: 'button', class: 'chip favorit', 'aria-pressed': String(paa),
        'aria-label': paa ? `${navn} står på listen. Tryk for at tage den af` : `Sæt ${navn} på listen`,
        onclick: () => skiftPaaListen(navn),
      }, paa ? ikon('flueben', 18) : ikon('plus', 18), navn);
    })));
}

// --- Skal købes ---

function tegnSkal(liste, mandag) {
  const antal = liste.skalKoebes.length + liste.egne.length;
  if (antal === 0) {
    const harPlan = Object.keys(tilstand.plan).some((dato) => dato >= periode().fra && dato <= periode().til);
    dele.skal.replaceChildren(h('div', { class: 'tom' },
      h('div', { class: 'tom-ikon' }, ikon('kurv', 56)),
      h('h2', null, liste.koebt.length > 0 ? 'Alt er købt' : 'Der er ikke noget at købe'),
      h('p', null, harPlan
        ? 'Du har det, madplanen skal bruge. Du kan stadig sætte varer på selv.'
        : 'Sæt retter på madplanen, så kommer det, der mangler, på listen. Du kan også sætte varer på selv.'),
      !harPlan && h('button', { type: 'button', class: 'knap sekundaer lille', onclick: () => gaaTil('madplan', { dato: mandag < iDag() ? iDag() : mandag }) }, 'Gå til Madplan')));
    return;
  }

  const ul = dele.skal.querySelector('.indkoebsliste') ?? h('ul', { class: 'kort indkoebsliste' });
  const foer = husPladser(ul);
  ul.replaceChildren(
    ...liste.skalKoebes.map((vare) => planRaekke(vare)),
    ...liste.egne.map((post) => egenRaekke(post)));
  dele.skal.replaceChildren(
    h('h2', { class: 'blok-titel' }, `Skal købes (${antal})`),
    ul);
  glidPaaPlads(ul, foer);
}

function kryds(navn, sat, vedTryk) {
  return h('button', {
    type: 'button', class: `kryds${sat ? ' sat' : ''}`, 'aria-pressed': String(sat),
    'aria-label': sat ? `${navn} er købt. Tryk for at fortryde` : `Markér ${navn} som købt`, onclick: vedTryk,
  }, sat ? ikon('flueben', 20) : null);
}

// Teksten under en vare fra madplanen: mængde, retter og hvad der ligger hjemme.
function planNote(vare) {
  const dele2 = [`Til ${vare.retter.join(', ')}`];
  if (vare.hjemme.length > 0) dele2.push('resten har du hjemme');
  for (const uklar of vare.uklare) {
    dele2.push(`du har ${visMaengde(uklar.maengde, uklar.enhed)} ${uklar.navn} i ${stedTekst(stedFor(uklar))}, tjek mængden`);
  }
  return dele2.join(' · ');
}

function planRaekke(vare) {
  const navn = stort(vare.navn);
  return h('li', { class: 'indkoeb-raekke', 'data-id': vare.noegle },
    kryds(navn, false, () => enAdGangen(`kryds:${vare.noegle}`, () => gemIndkoeb({
      id: nytId(), slags: 'koebt', noegle: vare.noegle, navn: vare.navn, maengde: vare.maengde, enhed: vare.enhed,
      koebt: true, koebtTid: Date.now(), til: periode().til,
    }))),
    h('button', { type: 'button', class: 'ind-tekst', onclick: () => aabnParring(vare) },
      h('span', { class: 'vare-navn' }, navn, ' ', h('span', { class: 'ind-maengde' }, visMaengde(vare.maengde, vare.enhed))),
      h('span', { class: 'vare-detalje' }, planNote(vare))));
}

function egenRaekke(post) {
  return h('li', { class: 'indkoeb-raekke', 'data-id': post.id },
    kryds(post.navn, false, () => enAdGangen(`kryds:${post.id}`, () => gemIndkoeb({ ...post, koebt: true, koebtTid: Date.now() }))),
    h('span', { class: 'ind-tekst' }, h('span', { class: 'vare-navn' }, post.navn)),
    stjerneknap(post.navn),
    h('button', {
      type: 'button', class: 'fjern-ret', 'aria-label': `Fjern ${post.navn} fra listen`,
      onclick: async () => {
        const fjernet = await fjernIndkoeb(post.id);
        if (fjernet) toast(`${post.navn} er fjernet fra listen`, { fortryd: () => gemIndkoeb(fjernet) });
      },
    }, '×'));
}

// --- Købt ---

function tegnKoebt(koebt) {
  if (koebt.length === 0) {
    dele.koebt.replaceChildren();
    return;
  }
  const fryser = tilstand.steder.some((s) => s.slags === 'fryser');
  const koeleskab = tilstand.steder.some((s) => s.slags === 'koeleskab');

  const raekker = koebt.map((post) => {
    const navn = stort(post.navn);
    // Fortryd afkrydsningen: en egen vare bliver åben igen; en vare fra madplanen regnes ud på ny.
    const fortryd = () => (post.slags === 'egen' ? gemIndkoeb({ ...post, koebt: false, koebtTid: null }) : fjernIndkoeb(post.id));
    return h('li', { class: 'indkoeb-raekke koebt' },
      kryds(navn, true, fortryd),
      h('span', { class: 'ind-tekst' },
        h('span', { class: 'vare-navn' }, navn, ' ', post.maengde != null && h('span', { class: 'ind-maengde' }, visMaengde(post.maengde, post.enhed)))),
      fryser && erMad(post.navn) && h('button', { type: 'button', class: 'plads', 'aria-label': `Læg ${navn} i fryseren`, onclick: () => laegPaaPlads(post, 'fryser') }, ikon('snefnug', 22)),
      koeleskab && erMad(post.navn) && h('button', { type: 'button', class: 'plads koel', 'aria-label': `Læg ${navn} i køleskabet`, onclick: () => laegPaaPlads(post, 'koeleskab') }, ikon('koeleskab', 22)));
  });

  dele.koebt.replaceChildren(
    h('div', { class: 'blok-top' },
      h('h2', { class: 'blok-titel' }, `Købt (${koebt.length})`),
      h('button', { type: 'button', class: 'linkknap', onclick: rydKoebte }, 'Ryd købte')),
    h('ul', { class: 'kort indkoebsliste' }, raekker),
    h('p', { class: 'hjaelp inspiration' }, koebt.some((post) => erMad(post.navn))
      ? 'Tryk på snefnugget eller køleskabet for at lægge en vare på plads. Købte varer forsvinder selv, når ugen er slut.'
      : 'Købte varer forsvinder selv efter et par dage.'));
}

// Rydder de købte varer af skærmen. Egne varer fjernes helt. Afkrydsninger fra madplanen
// skjules kun, så varen ikke kommer på listen igen, før retten er lavet eller ugen er slut.
async function rydKoebte() {
  const koebte = beregn().koebt;
  for (const post of koebte) {
    if (post.slags === 'egen') await fjernIndkoeb(post.id);
    else await gemIndkoeb({ ...post, skjult: true });
  }
  toast(koebte.length === 1 ? '1 købt vare er ryddet' : `${koebte.length} købte varer er ryddet`, {
    fortryd: async () => { for (const post of koebte) await gemIndkoeb(post); },
  });
}

// Lægger en købt vare i fryseren eller køleskabet med ét tryk.
function laegPaaPlads(post, slags) {
  return enAdGangen(`plads:${post.id}`, async () => {
    const sted = tilstand.steder.find((s) => s.id === tilstand.sidstSted && s.slags === slags)
      ?? tilstand.steder.find((s) => s.slags === slags);
    if (!sted) return;
    const navn = stort(post.navn);
    const vare = await gemVare({
      id: nytId(), navn, maengde: post.maengde ?? 1, enhed: post.enhed ?? 'stk',
      frosset: iDag(), type: gaetType(navn), maaneder: null, holdbar: null, stedId: sted.id,
    });
    const fjernet = await fjernIndkoeb(post.id);
    toast(`${navn} er lagt i ${stedTekst(sted)}`, {
      fortryd: async () => { await fjernVare(vare.id); if (fjernet) await gemIndkoeb(fjernet); },
    });
  });
}

// --- Det har du hjemme ---

function tegnHjemme(hjemme) {
  if (hjemme.length === 0) {
    dele.hjemme.replaceChildren();
    return;
  }
  const raekker = hjemme.map((vare) => {
    const hvad = vare.hjemme
      .map(({ vare: v, maengde }) => `${visMaengde(maengde, v.enhed)} fra ${v.navn} i ${stedTekst(stedFor(v))}`)
      .join(' og ');
    return h('li', null, h('button', { type: 'button', class: 'ret-raekke', onclick: () => aabnParring(vare) },
      h('span', { class: 'hjemme-ikon', 'aria-hidden': 'true' }, ikon('flueben', 20)),
      h('span', { class: 'vare-tekst' },
        h('span', { class: 'vare-navn' }, stort(vare.navn)),
        h('span', { class: 'vare-detalje' }, hvad))));
  });
  dele.hjemme.replaceChildren(
    h('h2', { class: 'blok-titel' }, 'Det har du hjemme'),
    h('ul', { class: 'kort retliste' }, raekker),
    h('p', { class: 'hjaelp inspiration' }, 'Har appen parret forkert? Tryk på varen for at rette det.'));
}

// --- Ret, hvad der er samme vare ---

function aabnParring(vare) {
  const navn = stort(vare.navn);
  const paaLager = medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider).map(({ vare: v }) => v);
  const parret = [...vare.hjemme.map((post) => post.vare), ...vare.uklare];
  const rettelser = tilstand.rettelser.filter((r) => sammeNavn(r.ingrediens, vare.navn));

  const ret = async (varenavn, ens, besked) => {
    const rettelse = { ingrediens: vare.navn, vare: varenavn, ens };
    await saetRettelse(rettelse);
    ark.luk();
    toast(besked, { fortryd: () => fjernRettelse(rettelse) });
  };

  const andre = paaLager.filter((v) => !parret.some((p) => p.id === v.id));
  const valg = h('select', { 'aria-label': 'Vare hjemme' },
    h('option', { value: '' }, 'Vælg en vare'),
    [...new Set(andre.map((v) => v.navn))].map((varenavn) => h('option', { value: varenavn }, varenavn)));

  const ark = aabnArk({
    titel: navn,
    indhold: [
      h('p', { class: 'ark-tekst' }, `Skal bruges: ${visMaengde(vare.behov, vare.enhed)} til ${vare.retter.join(', ')}.`),

      parret.length > 0 && h('section', { class: 'retafsnit' },
        h('h3', null, 'Appen regner med, at du har'),
        h('ul', { class: 'kort retliste' }, parret.map((v) => h('li', { class: 'parring' },
          h('span', { class: 'vare-tekst' },
            h('span', { class: 'vare-navn' }, v.navn),
            h('span', { class: 'vare-detalje' }, `${visMaengde(v.maengde, v.enhed)} i ${stedTekst(stedFor(v))}`)),
          h('button', {
            type: 'button', class: 'knap sekundaer lille',
            onclick: () => ret(v.navn, false, `${v.navn} tælles ikke længere som ${vare.navn}`),
          }, 'Ikke samme vare'))))),

      andre.length > 0 && h('section', { class: 'retafsnit' },
        h('h3', null, 'Har du den hjemme under et andet navn?'),
        h('div', { class: 'stedraekke' },
          valg,
          h('button', {
            type: 'button', class: 'knap sekundaer lille',
            onclick: () => { if (valg.value) ret(valg.value, true, `${valg.value} tælles nu som ${vare.navn}`); else valg.focus(); },
          }, 'Samme vare'))),

      rettelser.length > 0 && h('section', { class: 'retafsnit' },
        h('h3', null, 'Dine rettelser'),
        h('ul', { class: 'kort retliste' }, rettelser.map((r) => h('li', { class: 'parring' },
          h('span', { class: 'vare-tekst' }, h('span', null, r.ens ? `${r.vare} er ${vare.navn}` : `${r.vare} er ikke ${vare.navn}`)),
          h('button', {
            type: 'button', class: 'linkknap',
            onclick: async () => { await fjernRettelse(r); ark.luk(); toast('Rettelsen er fjernet'); },
          }, 'Fjern'))))),
    ].filter(Boolean),
  });
}
