// Indstillinger: sikkerhedskopi, frysere og frysetider pr. type.

import * as db from './db.js';
import {
  tilstand, indlaes, noterEksport, saetFrysetid,
  tilfoejFryser, omdoebFryser, fjernFryser, antalIFryser,
} from './tilstand.js';
import { FRYSETYPER } from './data/frysetyper.js';
import { maanederForType } from './frysetid.js';
import { iDag, visDato } from './dato.js';
import { h, aabnArk, bekraeft, toast, taeller } from './ui.js';

export function aabnIndstillinger() {
  const kopi = h('section', { class: 'sektion' });
  const frysere = h('section', { class: 'sektion' });
  const tider = h('section', { class: 'sektion' });

  tegnKopi(kopi);
  tegnFrysere(frysere);
  tegnTider(tider);
  aabnArk({ titel: 'Indstillinger', indhold: [kopi, frysere, tider] });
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
    tekst: `Kopien er fra ${visDato(kopi.eksporteret.slice(0, 10))} og har ${antal} ${antal === 1 ? 'vare' : 'varer'} i fryseren. Den erstatter alt, der ligger i appen nu.`,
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

// --- Frysere ---

function tegnFrysere(sektion) {
  const igen = () => tegnFrysere(sektion);
  const kanFjernes = tilstand.frysere.length > 1;

  const raekker = tilstand.frysere.map((fryser) => {
    const antal = antalIFryser(fryser.id);
    const navn = h('input', {
      type: 'text', value: fryser.navn, 'aria-label': 'Navn på fryser', autocomplete: 'off', enterkeyhint: 'done',
      onchange: async () => {
        const nyt = navn.value.trim();
        if (nyt) await omdoebFryser(fryser.id, nyt);
        else navn.value = fryser.navn;
      },
    });
    return h('li', { class: 'fryserraekke' },
      navn,
      kanFjernes && h('button', {
        type: 'button', class: 'linkknap', disabled: antal > 0,
        'aria-label': `Fjern ${fryser.navn}`,
        onclick: async () => { await fjernFryser(fryser.id); igen(); },
      }, antal > 0 ? `${antal} ${antal === 1 ? 'vare' : 'varer'}` : 'Fjern'));
  });

  const nyt = h('input', { type: 'text', placeholder: 'Fx kummefryser', 'aria-label': 'Navn på ny fryser', autocomplete: 'off', enterkeyhint: 'done' });
  const tilfoej = async (e) => {
    e.preventDefault();
    const navn = nyt.value.trim();
    if (!navn) { nyt.focus(); return; }
    await tilfoejFryser(navn);
    igen();
  };

  sektion.replaceChildren(
    h('h3', null, 'Frysere'),
    h('p', { class: 'hjaelp' }, 'Har du flere frysere, kan du se, hvor hver vare ligger. En fryser kan fjernes, når den er tom.'),
    h('ul', { class: 'fryserliste' }, raekker),
    h('form', { class: 'fryserraekke', onsubmit: tilfoej },
      nyt,
      h('button', { type: 'submit', class: 'knap sekundaer lille' }, 'Tilføj')),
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
