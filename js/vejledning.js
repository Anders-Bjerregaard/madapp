// "Sådan virker appen": en kort vejledning i tre trin. Den vises kun, når man selv beder
// om den (nederst på forsiden eller under Indstillinger). Appen skal kunne bruges uden.

import { tilstand } from './tilstand.js';
import { IDEER } from './data/retter.js';
import { h, ikon, aabnArk } from './ui.js';
import { gaaTil } from './rute.js';
import { skrivVare, scanVare } from './tilfoej.js';

// De tre trin, og om de er klaret på denne enhed.
export function vejledningstrin() {
  const harPlan = Object.keys(tilstand.plan).length > 0;
  return [
    {
      faerdig: tilstand.varer.length > 0,
      titel: 'Læg dine varer ind',
      tekst: 'Skriv, hvad der ligger i fryseren og køleskabet. Så viser appen, hvad der bør bruges snart.',
      knapper: [['Scan vare', () => scanVare()], ['Skriv vare', () => skrivVare()]],
    },
    {
      faerdig: harPlan,
      titel: 'Lav ugens madplan',
      tekst: `Vælg en ret til hver dag. Der er ${IDEER.length} at vælge imellem, og du kan skrive dine egne ind.`,
      knapper: [['Åbn Madplan', () => gaaTil('madplan')]],
    },
    {
      faerdig: harPlan && tilstand.guide.indkoebSet,
      titel: 'Se indkøbslisten',
      tekst: 'Appen regner selv ud, hvad du mangler til ugens retter, når den har trukket det fra, du har hjemme.',
      knapper: [['Åbn Indkøb', () => gaaTil('indkoeb')]],
    },
  ];
}

export function aabnVejledning() {
  // Knapperne lukker vejledningen og går direkte til stedet.
  const gaa = (vedTryk) => async () => { ark.luk(); await ark.lukket; vedTryk(); };
  const ark = aabnArk({
    titel: 'Sådan virker appen',
    klasse: 'hoej',
    indhold: [
      h('ol', { class: 'kort guide-trin' }, vejledningstrin().map((trin, nr) =>
        h('li', { class: trin.faerdig ? 'faerdig' : 'mangler' },
          h('span', { class: 'guide-nr', 'aria-hidden': 'true' }, trin.faerdig ? ikon('flueben', 20) : String(nr + 1)),
          h('div', { class: 'guide-tekst' },
            h('h3', null, trin.titel, trin.faerdig && h('span', { class: 'kun-oplaest' }, ' (klaret)')),
            h('p', null, trin.tekst),
            h('div', { class: 'guide-knapper' }, trin.knapper.map(([tekst, vedTryk]) =>
              h('button', { type: 'button', class: 'knap sekundaer', onclick: gaa(vedTryk) }, tekst))))))),
      h('p', { class: 'hjaelp guide-efter' },
        'Alt gemmes på denne enhed. Under tandhjulet øverst kan du gemme en sikkerhedskopi og rette frysetiderne.'),
    ],
  });
}
