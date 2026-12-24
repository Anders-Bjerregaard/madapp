// Indstillinger: deling med andre enheder, frysere og køleskabe, frysetider og sikkerhedskopi.

import * as db from './db.js';
import {
  tilstand, indlaes, noterEksport, saetFrysetid, saetForslagTil, saetPersoner,
  tilfoejSted, omdoebSted, fjernSted, antalPaaSted,
} from './tilstand.js';
import { FRYSETYPER } from './data/frysetyper.js';
import { maanederForType } from './frysetid.js';
import { iDag, visDato } from './dato.js';
import { h, ikon, aabnArk, bekraeft, toast, taeller } from './ui.js';
import { deling, lytDeling, antalUsendte, opretHusstand, tilslutHusstand, forladHusstand } from './synk.js';
import { visKode } from './synklogik.js';
import { aabnVejledning } from './vejledning.js';
import { aabnOmBilleder } from './ombilleder.js';
import { FLEST_PERSONER, visPersoner } from './personer.js';
import { TEMAER, valgtTema, saetTema } from './tema.js';

export function aabnIndstillinger() {
  const delt = h('section', { class: 'sektion' });
  const kopi = h('section', { class: 'sektion' });
  const steder = h('section', { class: 'sektion' });
  const tider = h('section', { class: 'sektion' });
  const plan = h('section', { class: 'sektion' });
  const udseende = h('section', { class: 'sektion' });

  tegnDeling(delt);
  tegnUdseende(udseende);
  tegnMadplan(plan);
  tegnKopi(kopi);
  tegnSteder(steder);
  tegnTider(tider);
  const hjaelp = h('section', { class: 'sektion' },
    h('h3', null, 'Hjælp'),
    h('p', { class: 'hjaelp' }, 'En kort gennemgang af, hvad appen kan, og hvor du gør det.'),
    h('button', {
      type: 'button', class: 'knap sekundaer',
      onclick: async () => { ark.luk(); await ark.lukket; aabnVejledning(); },
    }, 'Sådan virker appen'),
    h('button', {
      type: 'button', class: 'linkknap om-billeder',
      onclick: async () => { ark.luk(); await ark.lukket; aabnOmBilleder(); },
    }, 'Om billederne af retterne'));
  const sektioner = deling.mulig ? [delt, steder, plan, udseende, tider, kopi, hjaelp] : [steder, plan, udseende, tider, kopi, hjaelp];
  const ark = aabnArk({ titel: 'Indstillinger', indhold: sektioner, klasse: 'hoej' });

  // Hold øje med delingen, så længe arket er åbent.
  const stop = lytDeling(() => { tegnDeling(delt); tegnKopi(kopi); });
  ark.lukket.then(stop);
}

// --- Udseende ---

function tegnUdseende(sektion) {
  const nu = valgtTema();
  sektion.replaceChildren(
    h('h3', null, 'Udseende'),
    h('div', { class: 'valg temavalg', role: 'radiogroup', 'aria-label': 'Tema' },
      TEMAER.map((tema) => h('label', null,
        h('input', { type: 'radio', name: 'tema', value: tema.id, checked: tema.id === nu, onchange: () => saetTema(tema.id) }),
        h('span', { class: 'chip' }, h('span', { class: `temaprik ${tema.id}` }), tema.navn)))),
    h('p', { class: 'hjaelp' }, 'Automatisk skifter mellem lyst og mørkt sammen med telefonen. Valget gælder kun denne enhed.'));
}

// --- Madplan ---

function tegnMadplan(sektion) {
  const kontakt = h('input', {
    type: 'checkbox', checked: tilstand.forslagTil,
    onchange: () => saetForslagTil(kontakt.checked),
  });
  const antal = taeller({
    vaerdi: tilstand.personer, min: 1, max: FLEST_PERSONER, vis: visPersoner,
    mindre: 'Færre personer', mere: 'Flere personer', vedAendring: (ny) => saetPersoner(ny),
  });
  sektion.replaceChildren(
    h('h3', null, 'Madplan'),
    h('div', { class: 'personraekke' }, h('span', null, 'Antal personer'), antal.el),
    h('p', { class: 'hjaelp' }, 'Retter, du sætter på madplanen, regnes om til så mange. Du kan ændre det for den enkelte ret.'),
    h('label', { class: 'kontakt' },
      h('span', { class: 'vare-tekst' },
        h('span', null, 'Vis forslag til retter'),
        h('span', { class: 'hjaelp' }, 'Forslagene bygger på det, der ligger i fryser og køleskab. Det, der snart bør bruges, kommer først.')),
      kontakt),
  );
}

// --- Deling med andre enheder ---

function tegnDeling(sektion) {
  if (deling.kode) tegnMedIHusstand(sektion);
  else tegnUdenHusstand(sektion);
}

function tegnUdenHusstand(sektion) {
  const fejl = h('p', { class: 'fejltekst', role: 'alert', hidden: true });
  const kode = h('input', {
    type: 'text', placeholder: 'Fx ABCD-EFGH-JKMN', 'aria-label': 'Kode fra en anden enhed',
    autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go',
  });
  const startKnap = h('button', { type: 'button', class: 'knap', onclick: () => proev(startKnap, 'Starter …', async () => {
    await opretHusstand();
    toast('Delingen er startet');
  }) }, 'Start deling fra denne enhed');
  const tilslutKnap = h('button', { type: 'submit', class: 'knap sekundaer lille' }, 'Tilslut');

  // Viser, at der arbejdes, og skriver en forklaring, hvis det går galt.
  async function proev(knap, imens, handling) {
    const tekst = knap.textContent;
    fejl.hidden = true;
    startKnap.disabled = true;
    tilslutKnap.disabled = true;
    knap.textContent = imens;
    try {
      await handling();
    } catch (grund) {
      fejl.textContent = grund.message;
      fejl.hidden = false;
    }
    knap.textContent = tekst;
    startKnap.disabled = false;
    tilslutKnap.disabled = false;
  }

  sektion.replaceChildren(
    h('h3', null, 'Del med andre enheder'),
    h('p', { class: 'hjaelp' }, 'Se det samme på telefonen, på iPad\'en i køkkenet og hos resten af husstanden.'),
    startKnap,
    h('form', {
      class: 'nytsted',
      onsubmit: (e) => {
        e.preventDefault();
        proev(tilslutKnap, 'Finder …', async () => {
          await tilslutHusstand(kode.value);
          toast('Enheden er nu med');
        });
      },
    },
      h('span', { class: 'etiket' }, 'Har du en kode fra en anden enhed?'),
      h('div', { class: 'stedraekke' }, kode, tilslutKnap),
      h('p', { class: 'hjaelp' }, 'Varerne på denne enhed kommer med over i den fælles liste.')),
    fejl,
  );
}

function tegnMedIHusstand(sektion) {
  const kode = visKode(deling.kode);
  const status = h('p', { class: 'delestatus' });
  skrivStatus(status);

  const delKoden = async () => {
    const tekst = `Kode til vores Madapp: ${kode}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: tekst });
      else {
        await navigator.clipboard.writeText(kode);
        toast('Koden er kopieret');
      }
    } catch (grund) {
      if (grund.name !== 'AbortError') toast('Koden kunne ikke kopieres. Skriv den af i stedet.');
    }
  };
  const stopDeling = async () => {
    const ja = await bekraeft({
      titel: 'Stop deling på denne enhed?',
      tekst: 'Varerne bliver liggende her, men enheden følger ikke længere med i de andres ændringer. De andre enheder mærker ikke noget.',
      ja: 'Stop deling',
    });
    if (!ja) return;
    await forladHusstand();
    toast('Delingen er stoppet på denne enhed');
  };

  sektion.replaceChildren(
    h('h3', null, 'Del med andre enheder'),
    h('p', null, 'Denne enhed deler sine lister med alle, der har koden:'),
    h('div', { class: 'kodeboks' },
      h('span', { class: 'kode' }, kode),
      h('button', { type: 'button', class: 'knap sekundaer lille', onclick: delKoden }, 'Del koden')),
    status,
    h('p', { class: 'hjaelp' }, 'På den anden enhed: åbn appen, tryk på tandhjulet og skriv koden under "Del med andre enheder".'),
    h('p', { class: 'hjaelp' }, 'Alle med koden kan se og rette jeres lister. Giv den kun til dem, der skal være med.'),
    h('button', { type: 'button', class: 'linkknap', onclick: stopDeling }, 'Stop deling på denne enhed'),
  );
}

async function skrivStatus(status) {
  const venter = await antalUsendte();
  const aendringer = venter === 1 ? '1 ændring' : `${venter} ændringer`;
  let tekst;
  if (deling.fejl) tekst = deling.fejl;
  else if (!deling.forbundet && venter > 0) tekst = `Ingen forbindelse lige nu. ${aendringer} sendes, når der er net igen.`;
  else if (!deling.forbundet) tekst = 'Ingen forbindelse lige nu. Appen virker stadig, og ændringer sendes, når der er net igen.';
  else if (venter > 0) tekst = `Sender ${aendringer} …`;
  else tekst = 'Alt er sendt og hentet.';
  status.textContent = tekst;
  status.classList.toggle('rolig', deling.forbundet && !deling.fejl && venter === 0);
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
    h('p', null, deling.kode
      ? 'Dine data ligger på denne enhed og hos de andre i husstanden.'
      : 'Dine data ligger kun på denne enhed.'),
    h('p', { class: 'hjaelp' }, tilstand.sidstEksport
      ? `Seneste kopi: ${visDato(tilstand.sidstEksport)}.`
      : 'Du har ikke gemt en kopi endnu.'),
    h('div', { class: 'knapper' },
      h('button', { type: 'button', class: 'knap', onclick: () => gemKopi(() => tegnKopi(sektion)) }, 'Gem en kopi'),
      h('button', {
        type: 'button', class: 'knap sekundaer',
        onclick: () => {
          // En kopi erstatter alt på enheden. Det må ikke ske hen over hovedet på de andre.
          if (deling.kode) toast('Stop først delingen på denne enhed. Så kan du indlæse en kopi.');
          else filvalg.click();
        },
      }, 'Indlæs en kopi')),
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
