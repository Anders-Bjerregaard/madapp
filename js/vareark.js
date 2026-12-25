// Arket til at tilføje en ny vare eller rette en, der ligger i fryser eller køleskab.

import {
  tilstand, nytId, gemVare, fjernVare, stedFor, stedTekst, foreslaaetSted, huskStregkode, gemIndkoeb, fjernIndkoeb,
} from './tilstand.js';
import { lagtPaaPlads, medRettelser } from './indkoebslogik.js';
import { FRYSETYPER, STANDARDTYPE } from './data/frysetyper.js';
import { HOLDBAR_GENVEJE } from './data/koeleskab.js';
import { ENHEDER, enhedFra, visTal, laesTal, afrund } from './data/enheder.js';
import { gaetType, maanederForType, visMaaneder } from './frysetid.js';
import { iDag, plusDage, plusMaaneder, visDato } from './dato.js';
import { h, aabnArk, toast, taeller } from './ui.js';

const SCANHJAELP = {
  net: 'Fundet ud fra stregkoden. Ret navnet, hvis det er forkert.',
  husket: 'Du har scannet den før.',
  ukendt: 'Varen blev ikke fundet. Skriv navnet, så husker appen det til næste gang.',
  offline: 'Der er ikke net lige nu. Skriv navnet, så husker appen det til næste gang.',
};

// En ny vare, der lige er købt og krydset af på indkøbslisten, er nu lagt på plads: afkrydsningen
// skal ikke tælle længere. Svarer med en funktion, der sætter afkrydsningerne tilbage (til Fortryd).
async function erLagtPaaPlads(vare) {
  const rettet = lagtPaaPlads(tilstand.indkoeb, vare, iDag(), medRettelser(tilstand.rettelser));
  for (const { post, maengde } of rettet) {
    if (maengde <= 0) await fjernIndkoeb(post.id);
    else await gemIndkoeb({ ...post, maengde });
  }
  return async () => { for (const { post } of rettet) await gemIndkoeb(post); };
}

function nyVare(stedId) {
  return {
    id: nytId(),
    navn: '',
    maengde: 1,
    enhed: 'stk',
    frosset: iDag(),   // datoen, varen blev lagt i fryseren eller køleskabet
    type: STANDARDTYPE,
    maaneder: null,    // fryser: null = brug typens frysetid
    holdbar: null,     // køleskab: datoen fra pakken, hvis den er skrevet ind
    stedId,
  };
}

// vare = null åbner arket til en ny vare.
//   stedId:        stedet, der foreslås
//   forslag:       svar fra et stregkodeopslag ({ kilde, navn, maengde, enhed, type })
//   stregkode:     koden, der blev scannet
//   vedScanNaeste: funktion, der åbner scanneren igen (giver knappen "Gem og scan næste")
export function aabnVareark(vare = null, { stedId, forslag, stregkode, vedScanNaeste } = {}) {
  const ny = !vare;
  let udkast = ny ? nyVare(foreslaaetSted(stedId).id) : { ...vare, stedId: stedFor(vare).id };
  let gaetTypen = ny;   // typen følger navnet, indtil jeg selv vælger en

  if (ny && forslag?.navn) {
    udkast.navn = forslag.navn;
    udkast.type = forslag.type ?? gaetType(forslag.navn);
    if (forslag.maengde) { udkast.maengde = forslag.maengde; udkast.enhed = forslag.enhed ?? udkast.enhed; }
  }
  if (ny && stregkode) udkast.stregkode = stregkode;

  const sted = () => tilstand.steder.find((s) => s.id === udkast.stedId) ?? tilstand.steder[0];
  const iKoeleskab = () => sted().slags === 'koeleskab';
  const typensMaaneder = () => maanederForType(udkast.type, tilstand.frysetider);
  const gaeldendeMaaneder = () => udkast.maaneder ?? typensMaaneder();

  // Sted
  const steder = h('div', { class: 'valg', role: 'radiogroup', 'aria-label': 'Hvor ligger varen' },
    tilstand.steder.map((s) => h('label', null,
      h('input', {
        type: 'radio', name: 'sted', value: s.id, checked: s.id === udkast.stedId,
        onchange: () => skiftSted(s.id),
      }),
      h('span', { class: 'chip' }, s.navn))));

  function skiftSted(id) {
    const foer = sted().slags;
    udkast.stedId = id;
    if (sted().slags !== foer) {
      // Flyttes varen mellem fryser og køleskab, begynder tiden forfra i dag.
      udkast.frosset = iDag();
      udkast.maaneder = null;
      udkast.holdbar = null;
      dato.value = udkast.frosset;
      holdbar.value = '';
    }
    visFelter();
  }

  // Navn
  const navn = h('input', {
    type: 'text', id: 'vare-navn', value: udkast.navn, autocomplete: 'off', autocapitalize: 'sentences',
    enterkeyhint: 'done', placeholder: 'Fx dyrekølle',
    oninput: () => {
      if (!gaetTypen) return;
      udkast.type = gaetType(navn.value);
      type.value = udkast.type;
      visFelter();
    },
  });
  const navnHjaelp = h('p', { class: 'hjaelp' }, SCANHJAELP[forslag?.kilde] ?? '');
  navnHjaelp.hidden = !navnHjaelp.textContent;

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

  // Dato: frosset ned / lagt i køleskabet
  const datoEtiket = h('label', { for: 'vare-dato' });
  const dato = h('input', {
    type: 'date', id: 'vare-dato', value: udkast.frosset, max: iDag(),
    oninput: () => { if (dato.value) { udkast.frosset = dato.value; visFelter(); } },
  });
  const datoFelt = h('div', { class: 'felt' }, datoEtiket, dato);

  // Fryser: type og frysetid
  const type = h('select', {
    id: 'vare-type',
    onchange: () => { gaetTypen = false; udkast.type = type.value; udkast.maaneder = null; visFelter(); },
  }, FRYSETYPER.map((t) => h('option', { value: t.id }, `${t.ikon}  ${t.navn}`)));
  type.value = udkast.type;
  const typeHjaelp = h('p', { class: 'hjaelp' });
  const typeFelt = h('div', { class: 'felt' }, h('label', { for: 'vare-type' }, 'Type'), type, typeHjaelp);

  const frysetid = taeller({
    vaerdi: gaeldendeMaaneder(), min: 1, max: 60, vis: visMaaneder, navn: 'frysetid',
    vedAendring: (antal) => { udkast.maaneder = antal === typensMaaneder() ? null : antal; visFelter(); },
  });
  const frysetidHjaelp = h('p', { class: 'hjaelp' });
  const nulstil = h('button', { type: 'button', class: 'linkknap', onclick: () => { udkast.maaneder = null; visFelter(); } });
  const frysetidFelt = h('div', { class: 'felt' }, h('span', { class: 'etiket' }, 'Frysetid'), frysetid.el, frysetidHjaelp, nulstil);

  // Køleskab: holdbar til
  const holdbar = h('input', {
    type: 'date', id: 'vare-holdbar', value: udkast.holdbar ?? '',
    oninput: () => { udkast.holdbar = holdbar.value || null; },
  });
  const saetHoldbar = (nyDato) => { udkast.holdbar = nyDato; holdbar.value = nyDato ?? ''; };
  const holdbarFelt = h('div', { class: 'felt' },
    h('label', { for: 'vare-holdbar' }, 'Holdbar til'),
    holdbar,
    h('div', { class: 'valg' },
      HOLDBAR_GENVEJE.map((g) => h('button', { type: 'button', class: 'chip', onclick: () => saetHoldbar(plusDage(iDag(), g.dage)) }, g.navn)),
      h('button', { type: 'button', class: 'chip', onclick: () => saetHoldbar(null) }, 'Ingen dato')),
    h('p', { class: 'hjaelp' }, 'Datoen fra pakken. Du kan springe den over.'));

  const gemKnap = h('button', { type: 'submit', class: 'knap' });

  // Viser de felter, der hører til stedet, og opdaterer hjælpeteksterne.
  function visFelter() {
    const koel = iKoeleskab();
    typeFelt.hidden = koel;
    frysetidFelt.hidden = koel;
    holdbarFelt.hidden = !koel;
    datoFelt.hidden = koel && ny;
    datoEtiket.textContent = koel ? 'Lagt i køleskabet' : 'Frosset ned';
    if (ny) gemKnap.textContent = koel ? 'Læg i køleskabet' : 'Læg i fryseren';
    else gemKnap.textContent = 'Gem';

    frysetid.saet(gaeldendeMaaneder());
    frysetidHjaelp.textContent = `Brug helst inden ${visDato(plusMaaneder(udkast.frosset, gaeldendeMaaneder()))}.`;
    nulstil.hidden = udkast.maaneder == null;
    nulstil.textContent = `Brug typens frysetid (${visMaaneder(typensMaaneder())})`;
    typeHjaelp.textContent = gaetTypen
      ? (navn.value.trim() ? 'Gættet ud fra navnet. Ret den, hvis den er forkert.' : 'Appen gætter typen, når du skriver navnet.')
      : '';
    typeHjaelp.hidden = !typeHjaelp.textContent;
  }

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
    const koel = iKoeleskab();
    return {
      ...udkast,
      navn: navnet,
      maengde: afrund(antal),
      frosset: dato.value,
      maaneder: koel ? null : udkast.maaneder,
      holdbar: koel ? (holdbar.value || null) : null,
    };
  }

  const lagtTekst = (v) => `${v.navn} er lagt i ${stedTekst(stedFor(v))}`;

  // efter: 'luk' | 'en-til' | 'scan'
  async function gem(efter = 'luk') {
    const faerdig = laes();
    if (!faerdig) return;

    // Sættes mængden til 0 på en vare, der ligger der i forvejen, er den brugt op.
    if (!ny && faerdig.maengde === 0) {
      await fjernVare(vare.id);
      ark.luk();
      toast(`${vare.navn} er markeret som brugt`, { fortryd: () => gemVare(vare) });
      return;
    }

    if (faerdig.stregkode) {
      await huskStregkode(faerdig.stregkode, { navn: faerdig.navn, maengde: faerdig.maengde, enhed: faerdig.enhed, type: faerdig.type });
    }

    if (efter === 'en-til') {
      // Klar til den næste vare med det samme: behold dato, enhed og sted.
      udkast = { ...nyVare(udkast.stedId), enhed: udkast.enhed, frosset: udkast.frosset };
      gaetTypen = true;
      navn.value = '';
      navnHjaelp.hidden = true;
      maengde.value = visTal(udkast.maengde);
      type.value = udkast.type;
      holdbar.value = '';
      visFelter();
      navn.focus();
      await gemVare(faerdig);
      const fortrydKoebt = await erLagtPaaPlads(faerdig);
      toast(lagtTekst(faerdig), { fortryd: async () => { await fjernVare(faerdig.id); await fortrydKoebt(); } });
      return;
    }

    await gemVare(faerdig);
    const fortrydKoebt = ny ? await erLagtPaaPlads(faerdig) : async () => {};
    ark.luk();
    toast(ny ? lagtTekst(faerdig) : `${faerdig.navn} er rettet`,
      ny ? { fortryd: async () => { await fjernVare(faerdig.id); await fortrydKoebt(); } } : { fortryd: () => gemVare(vare) });
    if (efter === 'scan') ark.lukket.then(() => vedScanNaeste(faerdig.stedId));
  }

  async function brugt() {
    await fjernVare(vare.id);
    ark.luk();
    toast(`${vare.navn} er markeret som brugt`, { fortryd: () => gemVare(vare) });
  }

  const formular = h('form', { class: 'formular', novalidate: true, onsubmit: (e) => { e.preventDefault(); gem(); } },
    tilstand.steder.length > 1 && h('div', { class: 'felt' }, h('span', { class: 'etiket' }, 'Hvor'), steder),
    h('div', { class: 'felt' }, h('label', { for: 'vare-navn' }, 'Navn'), navn, navnHjaelp),
    h('div', { class: 'felt' },
      h('label', { for: 'vare-maengde' }, 'Mængde'),
      h('div', { class: 'maengde' },
        h('button', { type: 'button', class: 'rund', 'aria-label': 'Mindre mængde', onclick: () => skift(-1) }, '−'),
        maengde,
        h('button', { type: 'button', class: 'rund', 'aria-label': 'Større mængde', onclick: () => skift(1) }, '+')),
      enheder),
    holdbarFelt,
    datoFelt,
    typeFelt,
    frysetidFelt,
    fejl,
    h('div', { class: 'knapper' },
      gemKnap,
      ny && vedScanNaeste && h('button', { type: 'button', class: 'knap sekundaer', onclick: () => gem('scan') }, 'Gem og scan næste'),
      ny && !vedScanNaeste && h('button', { type: 'button', class: 'knap sekundaer', onclick: () => gem('en-til') }, 'Gem og tilføj en til'),
      !ny && h('button', { type: 'button', class: 'knap sekundaer', onclick: brugt }, 'Markér som brugt')),
  );

  visFelter();
  const ark = aabnArk({
    titel: ny ? 'Ny vare' : 'Ret vare',
    indhold: formular,
    handling: { tekst: 'Gem', klik: () => gem() },
    klasse: 'hoej',
  });
  if (ny && !udkast.navn) navn.focus();
  return ark;
}
