// Starter appen og styrer fanerne i bunden.

import { tilstand, indlaes, meld } from './tilstand.js';
import * as hjem from './hjem.js';
import * as varer from './varer.js';
import * as madplan from './madplan.js';
import * as indkoeb from './indkoeb.js';
import { aabnIndstillinger } from './indstillinger.js';
import { saetNavigator } from './rute.js';
import * as synk from './synk.js';
import { iDag, visLangDato } from './dato.js';
import { h, ikon, toast } from './ui.js';
import { vedGemmefejl } from './db.js';
import { startTema } from './tema.js';

const FANER = [
  { id: 'hjem', navn: 'Hjem', ikon: 'hus', modul: hjem },
  { id: 'varer', navn: 'Varer', ikon: 'koeleskab', modul: varer },
  { id: 'madplan', navn: 'Madplan', ikon: 'kalender', modul: madplan },
  { id: 'indkoeb', navn: 'Indkøb', ikon: 'kurv', modul: indkoeb },
];

const titel = document.getElementById('titel');
const undertitel = document.getElementById('undertitel');
const indhold = document.getElementById('indhold');
const bund = document.getElementById('faner');
let valgtFane = null;

function visTitel() {
  const fane = FANER.find((f) => f.id === valgtFane);
  if (!fane) return;
  const forside = fane.id === 'hjem';
  titel.textContent = forside ? hjem.hilsen() : fane.navn;
  undertitel.textContent = forside ? visLangDato(iDag()) : '';
  undertitel.hidden = !forside;
}

function visFane(id, valg) {
  const skifter = id !== valgtFane;
  valgtFane = id;
  for (const fane of FANER) {
    const valgt = fane.id === id;
    fane.side.hidden = !valgt;
    if (valgt) fane.knap.setAttribute('aria-current', 'page');
    else fane.knap.removeAttribute('aria-current');
  }
  visTitel();
  const fane = FANER.find((f) => f.id === id);
  if (skifter || valg) fane.modul.vis?.(valg);
  if (skifter) indhold.scrollTop = 0;
}

async function start() {
  startTema();
  if (window.madappForGammel) return;   // telefonen er for gammel; index.html har skrevet hvorfor
  // Kan noget ikke gemmes (det sker sjældent), skal det ikke ske i stilhed.
  vedGemmefejl((fejl) => {
    console.error('Kunne ikke gemme:', fejl);
    toast('Det kunne ikke gemmes. Luk appen helt, og åbn den igen.');
  });
  document.getElementById('aabn-indstillinger').append(ikon('tandhjul'));

  try {
    await indlaes();
  } catch (fejl) {
    console.error(fejl);
    indhold.append(h('div', { class: 'tom' },
      h('h2', null, 'Appen kan ikke åbne sine data'),
      h('p', null, 'Prøv at lukke appen helt og åbne den igen. Bruger du privat browsing, så slå det fra.')));
    return;
  }

  for (const fane of FANER) {
    fane.side = h('section', { class: `fane fane-${fane.id}`, hidden: true });
    fane.knap = h('button', { type: 'button', onclick: () => visFane(fane.id) }, ikon(fane.ikon), h('span', null, fane.navn));
    indhold.append(fane.side);
    bund.append(fane.knap);
    fane.modul.opret(fane.side);
  }
  saetNavigator(visFane);
  visFane('hjem');

  document.getElementById('aabn-indstillinger').addEventListener('click', aabnIndstillinger);

  // Farver og hilsen afhænger af dato og tid, så tegn igen, når appen kommer frem.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    visTitel();
    meld();
  });

  // Er enheden med i en husstand, hentes de andres ændringer nu og fremover.
  synk.start(indlaes).catch((fejl) => console.error('Deling:', fejl));

  // Bed browseren om ikke at rydde data, når der mangler plads.
  if (navigator.storage?.persist) {
    tilstand.vedvarende = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  }
}

// Gør appen brugbar uden net. Appen åbner altid fra de gemte filer, så den er hurtig, også med
// dårligt net. En ny udgave hentes i baggrunden og tages i brug, når det ikke forstyrrer:
// straks, hvis appen lige er åbnet og ikke er rørt endnu, ellers når den lægges væk.
if ('serviceWorker' in navigator) {
  const havdeUdgave = Boolean(navigator.serviceWorker.controller);
  let roert = false;
  let nyKlar = false;
  let genindlaest = false;
  const tagIBrug = () => {
    if (!nyKlar || genindlaest || (roert && !document.hidden)) return;
    genindlaest = true;
    location.reload();
  };
  for (const slags of ['pointerdown', 'keydown']) {
    addEventListener(slags, () => { roert = true; }, { once: true, capture: true });
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!havdeUdgave) return;   // første gang appen åbnes, er der ikke noget at skifte fra
    nyKlar = true;
    tagIBrug();
  });
  document.addEventListener('visibilitychange', tagIBrug);
  navigator.serviceWorker.register('sw.js')
    .then((registrering) => {
      // Se efter en ny udgave, hver gang appen kommer frem igen.
      document.addEventListener('visibilitychange', () => { if (!document.hidden) registrering.update().catch(() => {}); });
    })
    .catch((fejl) => console.warn('Offline-støtte kunne ikke slås til:', fejl));
}

start();
