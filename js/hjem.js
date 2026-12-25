// Forsiden: det, du ser, når appen åbner. Hvad bør bruges snart, og hvad ligger hvor.

import { tilstand, lyt, stedFor, slagsFor } from './tilstand.js';
import { medStatus, boerBrugesSnart, ikonFor } from './holdbarhed.js';
import { visMaengde } from './data/enheder.js';
import { iDag, plusDage, mandagFor } from './dato.js';
import { ugensVarer, lavListe, efterSpiste } from './indkoebslogik.js';
import { h, ikon } from './ui.js';
import { gaaTil } from './rute.js';
import { aabnVareark } from './vareark.js';
import { skrivVare, scanVare } from './tilfoej.js';
import { aabnIndstillinger } from './indstillinger.js';
import { deling } from './synk.js';
import { retIkon } from './retark.js';
import { aabnVejledning } from './vejledning.js';
import { visInstallering } from './installer.js';

const VIS_HOEJST = 4;   // så mange "brug snart"-varer vises på forsiden
let dele;

export function opret(beholder) {
  dele = {
    aften: h('section', { class: 'blok aftenblok' }),
    snart: h('section', { class: 'blok' }),
    steder: h('section', { class: 'blok' }),
    bund: h('div', { class: 'hjem-bund' }),
  };
  const installer = h('div', { class: 'install', hidden: true });
  visInstallering(installer);
  beholder.append(
    installer,
    h('h2', { class: 'hjem-etiket' }, 'Læg en vare i fryser eller køleskab'),
    h('div', { class: 'genveje' },
      h('button', { type: 'button', class: 'genvej vigtig', onclick: () => scanVare() },
        ikon('scan', 34), h('span', null, 'Scan vare')),
      h('button', { type: 'button', class: 'genvej', onclick: () => skrivVare() },
        ikon('plus', 34), h('span', null, 'Skriv vare'))),
    dele.aften,
    dele.snart,
    dele.steder,
    dele.bund,
  );
  lyt(opdater);
  opdater();
}

// Hilsen efter tidspunktet på dagen. Bruges som overskrift af app.js.
export function hilsen(nu = new Date()) {
  const time = nu.getHours();
  if (time < 5) return 'God nat';
  if (time < 10) return 'God morgen';
  if (time < 12) return 'God formiddag';
  if (time < 18) return 'God eftermiddag';
  return 'God aften';
}

export function opdater() {
  if (!dele) return;
  const varer = medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider);
  tegnAften();
  tegnSnart(varer.filter(({ status }) => boerBrugesSnart(status)));
  tegnSteder(varer);
  tegnBund();
}

// Nederst: vejledningen, for dem der vil have den, og tilslutning til en husstand.
function tegnBund() {
  dele.bund.replaceChildren(...[
    h('button', { type: 'button', class: 'linkknap vis-vejledning', onclick: aabnVejledning }, 'Sådan virker appen'),
    deling.mulig && !deling.kode && h('button', { type: 'button', class: 'linkknap tilslut', onclick: aabnIndstillinger },
      'Har I appen på en anden enhed? Tilslut med kode'),
  ].filter(Boolean));
}

// Dagens ret fra madplanen. Et tryk fører til Madplan.
function tegnAften() {
  const dag = tilstand.plan[iDag()];
  let haandtag = 'Vælg';
  if (dag) haandtag = dag.lavet ? 'Lavet' : '';
  dele.aften.replaceChildren(
    h('button', { type: 'button', class: 'kort aften', onclick: () => gaaTil('madplan', { dato: iDag() }) },
      dag ? retIkon(dag.navn) : h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, '🍽️'),
      h('span', { class: 'vare-tekst' },
        h('span', { class: 'vare-detalje' }, 'Aftensmad i dag'),
        h('span', { class: 'vare-navn' }, dag ? dag.navn : 'Ikke valgt endnu')),
      haandtag && h('span', { class: `aften-haandtag${dag ? ' lavet' : ''}` }, haandtag)),
    tegnIndkoeb());
}

// Hvor meget der står på indkøbslisten for resten af ugen.
function tegnIndkoeb() {
  const til = plusDage(mandagFor(iDag()), 6);
  const varer = medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider).map(({ vare }) => vare);
  const uge = ugensVarer({ plan: tilstand.plan, varer, iDag: iDag(), fra: iDag(), til, rettelser: tilstand.rettelser });
  const liste = lavListe({ uge, poster: efterSpiste(tilstand.indkoeb, tilstand.plan, mandagFor(iDag()), iDag()), til });
  const antal = liste.skalKoebes.length + liste.egne.length;
  if (antal === 0) {
    const planlagt = Object.keys(tilstand.plan).some((dato) => dato >= iDag() && dato <= til && !tilstand.plan[dato].lavet);
    return h('button', { type: 'button', class: 'kort aften', onclick: () => gaaTil('indkoeb') },
      h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, '🛒'),
      h('span', { class: 'vare-tekst' },
        h('span', { class: 'vare-detalje' }, 'Indkøb'),
        h('span', { class: 'vare-navn' }, 'Intet på listen'),
        h('span', { class: 'vare-detalje' }, planlagt ? 'Du har det, ugens retter skal bruge' : 'Listen laves ud fra madplanen')),
      h('span', { class: 'aften-haandtag' }, 'Åbn'));
  }
  const stort = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
  const navne = [...liste.skalKoebes.map((vare) => stort(vare.navn)), ...liste.egne.map((post) => post.navn)];
  return h('button', { type: 'button', class: 'kort aften', onclick: () => gaaTil('indkoeb') },
    h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, '🛒'),
    h('span', { class: 'vare-tekst' },
      h('span', { class: 'vare-detalje' }, 'Indkøb'),
      h('span', { class: 'vare-navn' }, antal === 1 ? '1 vare skal købes' : `${antal} varer skal købes`),
      h('span', { class: 'vare-detalje' }, navne.slice(0, 4).join(', ') + (navne.length > 4 ? ' …' : ''))));
}

function tegnSnart(haster) {
  // Uden varer er der ikke noget at holde øje med endnu.
  dele.snart.hidden = tilstand.varer.length === 0;
  if (tilstand.varer.length === 0) {
    dele.snart.replaceChildren();
    return;
  }
  if (haster.length === 0) {
    dele.snart.replaceChildren(
      h('h2', { class: 'blok-titel' }, 'Brug snart'),
      h('div', { class: 'kort ro' },
        h('span', { class: 'ro-ikon', 'aria-hidden': 'true' }, ikon('flueben', 26)),
        h('span', null, 'Alt har god tid lige nu.')));
    return;
  }

  const raekker = haster.slice(0, VIS_HOEJST).map(({ vare, status }) =>
    h('li', null,
      h('button', { type: 'button', class: `snart-raekke ${status.niveau}`, onclick: () => aabnVareark(vare) },
        h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, ikonFor(vare)),
        h('span', { class: 'vare-tekst' },
          h('span', { class: 'vare-navn' }, vare.navn),
          h('span', { class: 'vare-detalje' }, `${visMaengde(vare.maengde, vare.enhed)} · ${stedFor(vare).navn} · ${status.tidTekst}`)),
        h('span', { class: 'maerke' }, status.besked))));

  dele.snart.replaceChildren(
    h('div', { class: 'blok-top' },
      h('h2', { class: 'blok-titel' }, 'Brug snart'),
      h('button', { type: 'button', class: 'linkknap', onclick: () => gaaTil('varer', { kunSnart: true }) },
        haster.length > VIS_HOEJST ? `Se alle ${haster.length}` : 'Se i listen')),
    h('ul', { class: 'kort snartliste' }, raekker));
}

function tegnSteder(varer) {
  const fliser = tilstand.steder.map((sted) => {
    const her = varer.filter(({ vare }) => stedFor(vare).id === sted.id);
    const haster = her.filter(({ status }) => boerBrugesSnart(status)).length;
    const antal = her.length === 1 ? '1 vare' : `${her.length} varer`;
    let linje = 'Tomt';
    if (haster > 0) linje = haster === 1 ? '1 bør bruges snart' : `${haster} bør bruges snart`;
    else if (her.length > 0) linje = 'Alt har god tid';
    return h('button', { type: 'button', class: `flise ${sted.slags}`, onclick: () => gaaTil('varer', { stedId: sted.id }) },
      h('span', { class: 'flise-ikon', 'aria-hidden': 'true' }, ikon(sted.slags === 'koeleskab' ? 'koeleskab' : 'snefnug', 28)),
      h('span', { class: 'flise-navn' }, sted.navn),
      h('span', { class: 'flise-antal' }, antal),
      h('span', { class: `flise-linje${haster > 0 ? ' haster' : ''}` }, linje));
  });
  dele.steder.replaceChildren(
    h('h2', { class: 'blok-titel' }, 'Det har vi'),
    h('div', { class: 'fliser' }, fliser));
}
