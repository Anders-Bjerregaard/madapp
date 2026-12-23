// Starter appen og styrer de tre faner i bunden.

import { tilstand, indlaes, meld } from './tilstand.js';
import * as fryser from './fryser.js';
import { aabnIndstillinger } from './indstillinger.js';
import { h, ikon } from './ui.js';

// En fane, der ikke er bygget endnu.
const paaVej = (tekst) => ({
  opret(beholder) {
    beholder.append(h('div', { class: 'tom' }, h('h2', null, 'Kommer snart'), h('p', null, tekst)));
  },
});

const FANER = [
  { id: 'fryser', navn: 'Fryser', ikon: 'snefnug', modul: fryser },
  { id: 'madplan', navn: 'Madplan', ikon: 'kalender', modul: paaVej('Her kommer ugens madplan.') },
  { id: 'indkoeb', navn: 'Indkøb', ikon: 'kurv', modul: paaVej('Her kommer indkøbslisten.') },
];

const titel = document.getElementById('titel');
const indhold = document.getElementById('indhold');
const bund = document.getElementById('faner');

function visFane(id) {
  for (const fane of FANER) {
    const valgt = fane.id === id;
    fane.side.hidden = !valgt;
    if (valgt) fane.knap.setAttribute('aria-current', 'page');
    else fane.knap.removeAttribute('aria-current');
    if (valgt) titel.textContent = fane.navn;
  }
  indhold.scrollTop = 0;
}

async function start() {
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
    fane.side = h('section', { class: 'fane', hidden: true });
    fane.knap = h('button', { type: 'button', onclick: () => visFane(fane.id) }, ikon(fane.ikon), h('span', null, fane.navn));
    indhold.append(fane.side);
    bund.append(fane.knap);
    fane.modul.opret(fane.side);
  }
  visFane('fryser');

  document.getElementById('aabn-indstillinger').addEventListener('click', aabnIndstillinger);

  // Farverne afhænger af dags dato, så tegn igen, når appen kommer frem.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) meld(); });

  // Bed browseren om ikke at rydde data, når der mangler plads.
  if (navigator.storage?.persist) {
    tilstand.vedvarende = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  }
}

// Gør appen brugbar uden net.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((fejl) => console.warn('Offline-støtte kunne ikke slås til:', fejl));
}

start();
