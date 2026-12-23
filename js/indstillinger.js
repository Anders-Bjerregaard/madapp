// Indstillinger: frysere og køleskabe, frysetider pr. type og sikkerhedskopi.

import * as db from './db.js';
import {
  tilstand, indlaes, noterEksport, saetFrysetid,
  tilfoejSted, omdoebSted, fjernSted, antalPaaSted,
} from './tilstand.js';
import { FRYSETYPER } from './data/frysetyper.js';
import { maanederForType } from './frysetid.js';
import { iDag, visDato } from './dato.js';
import { h, ikon, aabnArk, bekraeft, toast, taeller } from './ui.js';

export function aabnIndstillinger() {
  const kopi = h('section', { class: 'sektion' });
  const steder = h('section', { class: 'sektion' });
  const tider = h('section', { class: 'sektion' });

  tegnKopi(kopi);
  tegnSteder(steder);
  tegnTider(tider);
  aabnArk({ titel: 'Indstillinger', indhold: [steder, tider, kopi], klasse: 'hoej' });
}

// --- Sikkerhedskopi ---

function tegnKopi(sektion) {
  const filvalg = h('input', {
    type: 'file', accept: 'application/json,.json', hidden: true,
    onchange: async () => {
      const fil = filvalg.files[0];
      filvalg.value = '';
      if (fil) await indlaesKopi(fil, () => tegnKopi(sektion));
    },
  });
  const lagring = tilstand.vedvarende === true
    ? 'Telefonen har lovet at beholde appens data.'
    : 'Telefonen kan i sjældne tilfælde rydde appens data. Gem derfor en kopi en gang imellem.';

  sektion.replaceChildren(
    h('h3', null, 'Sikkerhedskopi'),
    h('p', null, 'Dine data ligger kun på denne enhed.'),
    h('p', { class: 'hjaelp' }, tilstand.sidstEksport
      ? `Seneste kopi: ${visDato(tilstand.sidstEksport)}.`
      : 'Du har ikke gemt en kopi endnu.'),
    h('div', { class: 'knapper' },
      h('button', { type: 'button', class: 'knap', onclick: () => gemKopi(() => tegnKopi(sektion)) }, 'Gem en kopi'),
      h('button', { type: 'button', class: 'knap sekundaer', onclick: () => filvalg.click() }, 'Indlæs en kopi')),
    filvalg,
    h('p', { class: 'hjaelp' }, lagring),
  );
}

async function gemKopi(bagefter) {
  const navn = `madapp-sikkerhedskopi-${iDag()}.json`;
  const tekst = JSON.stringify(await db.eksporter(), null, 2);
  const fil = new File([tekst], navn, { type: 'application/json' });

  // På telefonen åbnes delearket, så filen kan gemmes i Filer. På computeren hentes den.
  const paaTelefon = matchMedia('(pointer: coarse)').matches;
  let delt = false;
  if (paaTelefon && navigator.canShare?.({ files: [fil] })) {
    try {
      await navigator.share({ files: [fil] });
      delt = true;
    } catch (fejl) {
      if (fejl.name === 'AbortError') return;   // brugeren fortrød
    }
  }
  if (!delt) {
    const adresse = URL.createObjectURL(fil);
    const link = h('a', { href: adresse, download: navn });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(adresse), 30000);
  }
  await noterEksport(iDag());
  bagefter();
  toast('Kopien er gemt');
}

async function indlaesKopi(fil, bagefter) {
  let kopi;
  try {
    kopi = JSON.parse(await fil.text());
    db.tjekKopi(kopi);
  } catch (fejl) {
    toast(fejl instanceof SyntaxError ? 'Filen kan ikke læses som en sikkerhedskopi.' : fejl.message);
    return;
  }
  const antal = (kopi.data.varer ?? []).length;
  const ja = await bekraeft({
    titel: 'Indlæs kopien?',
    tekst: `Kopien er fra ${visDato(kopi.eksporteret.slice(0, 10))} og har ${antal} ${antal === 1 ? 'vare' : 'varer'}. Den erstatter alt, der ligger i appen nu.`,
    ja: 'Indlæs',
  });
  if (!ja) return;
  try {
    await db.importer(kopi);
    await indlaes();
    toast('Kopien er indlæst');
    bagefter();
  } catch (fejl) {
    toast(`Kopien kunne ikke indlæses: ${fejl.message}`);
  }
}

// --- Steder: frysere og køleskabe ---

const SLAGS = [
  { id: 'fryser', navn: 'Fryser', ikon: 'snefnug' },
  { id: 'koeleskab', navn: 'Køleskab', ikon: 'koeleskab' },
];

function tegnSteder(sektion) {
  const igen = () => tegnSteder(sektion);
  const kanFjernes = tilstand.steder.length > 1;

  const raekker = tilstand.steder.map((sted) => {
    const antal = antalPaaSted(sted.id);
    const navn = h('input', {
      type: 'text', value: sted.navn, 'aria-label': 'Navn på sted', autocomplete: 'off', enterkeyhint: 'done',
      onchange: async () => {
        const nyt = navn.value.trim();
        if (nyt) await omdoebSted(sted.id, nyt);
        else navn.value = sted.navn;
      },
    });
    return h('li', { class: 'stedraekke' },
      h('span', { class: `stedikon ${sted.slags}`, 'aria-hidden': 'true' }, ikon(sted.slags === 'koeleskab' ? 'koeleskab' : 'snefnug', 22)),
      navn,
      kanFjernes && h('button', {
        type: 'button', class: 'linkknap', disabled: antal > 0,
        'aria-label': `Fjern ${sted.navn}`,
        onclick: async () => { await fjernSted(sted.id); igen(); },
      }, antal > 0 ? `${antal} ${antal === 1 ? 'vare' : 'varer'}` : 'Fjern'));
  });

  let nySlags = 'fryser';
  const nyt = h('input', { type: 'text', placeholder: 'Fx kummefryser', 'aria-label': 'Navn på nyt sted', autocomplete: 'off', enterkeyhint: 'done' });
  const slagsvalg = h('div', { class: 'valg', role: 'radiogroup', 'aria-label': 'Slags' },
    SLAGS.map((s) => h('label', null,
      h('input', { type: 'radio', name: 'ny-slags', value: s.id, checked: s.id === nySlags, onchange: () => { nySlags = s.id; } }),
      h('span', { class: 'chip' }, s.navn))));
  const tilfoej = async (e) => {
    e.preventDefault();
    const navn = nyt.value.trim();
    if (!navn) { nyt.focus(); return; }
    await tilfoejSted(navn, nySlags);
    igen();
  };

  sektion.replaceChildren(
    h('h3', null, 'Frysere og køleskabe'),
    h('p', { class: 'hjaelp' }, 'Har du flere, kan du se, hvor hver vare ligger. Et sted kan fjernes, når det er tomt.'),
    h('ul', { class: 'stedliste' }, raekker),
    h('form', { class: 'nytsted', onsubmit: tilfoej },
      h('span', { class: 'etiket' }, 'Tilføj et sted'),
      slagsvalg,
      h('div', { class: 'stedraekke' }, nyt, h('button', { type: 'submit', class: 'knap sekundaer lille' }, 'Tilføj'))),
  );
}

// --- Frysetider ---

function tegnTider(sektion) {
  const raekker = FRYSETYPER.map((type) => {
    const nulstil = h('button', {
      type: 'button', class: 'linkknap',
      onclick: async () => { await saetFrysetid(type.id, null); tal.saet(type.maaneder); vis(); },
    }, `Tilbage til ${type.maaneder} mdr.`);
    const vis = () => { nulstil.hidden = maanederForType(type.id, tilstand.frysetider) === type.maaneder; };
    const tal = taeller({
      vaerdi: maanederForType(type.id, tilstand.frysetider), min: 1, max: 60, navn: `frysetid for ${type.navn}`,
      vis: (antal) => `${antal} mdr.`,
      vedAendring: async (antal) => { await saetFrysetid(type.id, antal === type.maaneder ? null : antal); vis(); },
    });
    vis();
    return h('li', { class: 'tidsraekke' },
      h('div', { class: 'tidsnavn' },
        h('span', null, type.navn),
        h('span', { class: 'hjaelp' }, `Kilde: ${type.kilde}`),
        nulstil),
      tal.el);
  });

  sektion.replaceChildren(
    h('h3', null, 'Frysetider'),
    h('p', { class: 'hjaelp' }, 'Vejledende tider ved -18 grader. De handler om smag og konsistens, ikke om sikkerhed. Kilderne er ikke helt enige, så ret dem, som det passer dig.'),
    h('ul', { class: 'tidsliste' }, raekker),
  );
}
