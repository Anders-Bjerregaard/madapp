// Arket til at tilføje en ny vare eller rette en, der ligger i fryseren.

import { tilstand, nytId, gemVare, fjernVare, fryserFor } from './tilstand.js';
import { FRYSETYPER, STANDARDTYPE } from './data/frysetyper.js';
import { ENHEDER, enhedFra, visTal, laesTal, afrund } from './data/enheder.js';
import { gaetType, maanederForType, visMaaneder } from './frysetid.js';
import { iDag, plusMaaneder, visDato } from './dato.js';
import { h, aabnArk, toast, taeller } from './ui.js';

function nyVare(fryserId) {
  return {
    id: nytId(),
    navn: '',
    maengde: 1,
    enhed: 'stk',
    frosset: iDag(),
    type: STANDARDTYPE,
    maaneder: null,   // null = brug typens frysetid
    fryserId,
  };
}

// vare = null åbner arket til en ny vare.
export function aabnVareark(vare = null, { fryserId } = {}) {
  const ny = !vare;
  let udkast = ny ? nyVare(fryserId ?? tilstand.frysere[0].id) : { ...vare, fryserId: fryserFor(vare).id };
  let gaetTypen = ny;   // typen følger navnet, indtil jeg selv vælger en

  const typensMaaneder = () => maanederForType(udkast.type, tilstand.frysetider);
  const gaeldendeMaaneder = () => udkast.maaneder ?? typensMaaneder();

  // Navn
  const navn = h('input', {
    type: 'text', id: 'vare-navn', value: udkast.navn, autocomplete: 'off', autocapitalize: 'sentences',
    enterkeyhint: 'done', placeholder: 'Fx dyrekølle',
    oninput: () => {
      if (!gaetTypen) return;
      udkast.type = gaetType(navn.value);
      type.value = udkast.type;
      visFrysetid();
    },
  });

  // Mængde og enhed
  const maengde = h('input', {
    type: 'text', inputmode: 'decimal', id: 'vare-maengde', class: 'maengde-tal', value: visTal(udkast.maengde),
    autocomplete: 'off', enterkeyhint: 'done', onfocus: () => maengde.select(),
  });
  const skift = (retning) => {
    const nu = laesTal(maengde.value);
    const naeste = (Number.isNaN(nu) ? 0 : nu) + retning * enhedFra(udkast.enhed).trin;
    maengde.value = visTal(Math.max(0, afrund(naeste)));
  };
  const enheder = h('div', { class: 'valg', role: 'radiogroup', 'aria-label': 'Enhed' },
    ENHEDER.map((enhed) => h('label', null,
      h('input', { type: 'radio', name: 'enhed', value: enhed.id, checked: enhed.id === udkast.enhed, onchange: () => { udkast.enhed = enhed.id; } }),
      h('span', { class: 'chip' }, enhed.navn))));

  // Dato for nedfrysning
  const dato = h('input', {
    type: 'date', id: 'vare-dato', value: udkast.frosset, max: iDag(),
    onchange: () => { if (dato.value) { udkast.frosset = dato.value; visFrysetid(); } },
  });

  // Type
  const type = h('select', {
    id: 'vare-type',
    onchange: () => { gaetTypen = false; udkast.type = type.value; udkast.maaneder = null; visFrysetid(); },
  }, FRYSETYPER.map((t) => h('option', { value: t.id }, t.navn)));
  type.value = udkast.type;
  const typeHjaelp = h('p', { class: 'hjaelp' });

  // Frysetid for netop denne vare
  const frysetid = taeller({
    vaerdi: gaeldendeMaaneder(), min: 1, max: 60, vis: visMaaneder, navn: 'frysetid',
    vedAendring: (antal) => { udkast.maaneder = antal === typensMaaneder() ? null : antal; visFrysetid(); },
  });
  const frysetidHjaelp = h('p', { class: 'hjaelp' });
  const nulstil = h('button', {
    type: 'button', class: 'linkknap',
    onclick: () => { udkast.maaneder = null; visFrysetid(); },
  });

  function visFrysetid() {
    frysetid.saet(gaeldendeMaaneder());
    frysetidHjaelp.textContent = `Brug helst inden ${visDato(plusMaaneder(udkast.frosset, gaeldendeMaaneder()))}.`;
    nulstil.hidden = udkast.maaneder == null;
    nulstil.textContent = `Brug typens frysetid (${visMaaneder(typensMaaneder())})`;
    typeHjaelp.textContent = gaetTypen
      ? (navn.value.trim() ? 'Gættet ud fra navnet. Ret den, hvis den er forkert.' : 'Appen gætter typen, når du skriver navnet.')
      : '';
    typeHjaelp.hidden = !typeHjaelp.textContent;
  }

  // Fryser (vises kun, når der er mere end én)
  const flereFrysere = tilstand.frysere.length > 1;
  const fryser = h('select', { id: 'vare-fryser', onchange: () => { udkast.fryserId = fryser.value; } },
    tilstand.frysere.map((f) => h('option', { value: f.id }, f.navn)));
  fryser.value = udkast.fryserId;

  const fejl = h('p', { class: 'fejl', role: 'alert', hidden: true });
  const visFejl = (felt, tekst) => {
    fejl.textContent = tekst;
    fejl.hidden = false;
    felt.focus();
    return null;
  };

  // Læser felterne. Giver varen tilbage, eller null hvis noget mangler.
  function laes() {
    const navnet = navn.value.trim();
    if (!navnet) return visFejl(navn, 'Skriv et navn på varen.');
    const antal = laesTal(maengde.value);
    if (Number.isNaN(antal) || antal < 0 || (ny && antal === 0)) return visFejl(maengde, 'Skriv en mængde over 0.');
    if (!dato.value || dato.value > iDag()) return visFejl(dato, 'Vælg en dato, der ikke ligger i fremtiden.');
    fejl.hidden = true;
    return { ...udkast, navn: navnet, maengde: afrund(antal), frosset: dato.value };
  }

  async function gem({ fortsaet = false } = {}) {
    const faerdig = laes();
    if (!faerdig) return;

    // Sættes mængden til 0 på en vare, der ligger i fryseren, er den brugt op.
    if (!ny && faerdig.maengde === 0) {
      await fjernVare(vare.id);
      ark.luk();
      toast(`${vare.navn} er markeret som brugt`, { fortryd: () => gemVare(vare) });
      return;
    }

    if (!fortsaet) {
      await gemVare(faerdig);
      ark.luk();
      toast(ny ? `${faerdig.navn} er lagt i fryseren` : `${faerdig.navn} er rettet`,
        ny ? { fortryd: () => fjernVare(faerdig.id) } : { fortryd: () => gemVare(vare) });
      return;
    }

    // Klar til den næste vare med det samme: behold dato, enhed og fryser.
    udkast = { ...nyVare(udkast.fryserId), enhed: udkast.enhed, frosset: udkast.frosset };
    gaetTypen = true;
    navn.value = '';
    maengde.value = visTal(udkast.maengde);
    type.value = udkast.type;
    visFrysetid();
    navn.focus();
    await gemVare(faerdig);
    toast(`${faerdig.navn} er lagt i fryseren`, { fortryd: () => fjernVare(faerdig.id) });
  }

  async function slet() {
    await fjernVare(vare.id);
    ark.luk();
    toast(`${vare.navn} er slettet`, { fortryd: () => gemVare(vare) });
  }

  const formular = h('form', { class: 'formular', novalidate: true, onsubmit: (e) => { e.preventDefault(); gem(); } },
    h('div', { class: 'felt' }, h('label', { for: 'vare-navn' }, 'Navn'), navn),
    h('div', { class: 'felt' },
      h('label', { for: 'vare-maengde' }, 'Mængde'),
      h('div', { class: 'maengde' },
        h('button', { type: 'button', class: 'rund', 'aria-label': 'Mindre mængde', onclick: () => skift(-1) }, '−'),
        maengde,
        h('button', { type: 'button', class: 'rund', 'aria-label': 'Større mængde', onclick: () => skift(1) }, '+')),
      enheder),
    h('div', { class: 'felt' }, h('label', { for: 'vare-dato' }, 'Frosset ned'), dato),
    h('div', { class: 'felt' }, h('label', { for: 'vare-type' }, 'Type'), type, typeHjaelp),
    h('div', { class: 'felt' }, h('span', { class: 'etiket' }, 'Frysetid'), frysetid.el, frysetidHjaelp, nulstil),
    flereFrysere && h('div', { class: 'felt' }, h('label', { for: 'vare-fryser' }, 'Fryser'), fryser),
    fejl,
    h('div', { class: 'knapper' },
      h('button', { type: 'submit', class: 'knap' }, ny ? 'Læg i fryseren' : 'Gem'),
      ny && h('button', { type: 'button', class: 'knap sekundaer', onclick: () => gem({ fortsaet: true }) }, 'Gem og tilføj en til'),
      !ny && h('button', { type: 'button', class: 'knap stille', onclick: slet }, 'Slet vare')),
  );

  visFrysetid();
  const ark = aabnArk({
    titel: ny ? 'Ny vare' : 'Ret vare',
    indhold: formular,
    handling: { tekst: 'Gem', klik: () => gem() },
  });
  if (ny) navn.focus();
  return ark;
}
