// "Læg appen på hjemmeskærmen": en besked øverst på forsiden, som kun vises i Safari på
// iPhone og iPad, når appen ikke er lagt på hjemmeskærmen endnu. Den er vigtig, fordi
// appen på hjemmeskærmen har sine egne data: det, man skriver ind i Safari, følger ikke med.
// Åbnes appen fra hjemmeskærmen, vises beskeden aldrig.

import { h, ikon, aabnArk } from './ui.js';

const SKJULT = 'madapp-install-skjult';

// Er det en iPhone eller iPad, hvor appen kører i browseren og ikke fra hjemmeskærmen?
// (En iPad kalder sig selv en Mac, men har en trykfølsom skærm.) Ren logik, testet i test/installer.test.js.
export function kanInstalleres({ userAgent = '', platform = '', maxTouchPoints = 0, standalone = false } = {}) {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1);
  return ios && !standalone;
}

function skalVises() {
  try {
    if (localStorage.getItem(SKJULT) === '1') return false;
  } catch { /* uden adgang til lageret vises beskeden bare */ }
  return kanInstalleres({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
  });
}

function skjul(beholder) {
  try { localStorage.setItem(SKJULT, '1'); } catch { /* så vises den igen næste gang */ }
  beholder.replaceChildren();
  beholder.hidden = true;
}

const TRIN = [
  ['Åbn siden i Safari', 'Åbnede du linket inde i en anden app, fx en besked, så vælg «Åbn i Safari» først.'],
  ['Tryk på Del-knappen', 'Firkanten med pilen op. Den sidder nederst på iPhone og øverst på iPad. Ser du den ikke, så tryk på de tre prikker.'],
  ['Vælg «Føj til hjemmeskærm»', 'Rul lidt ned i listen for at finde den, og tryk på «Tilføj».'],
  ['Åbn Madapp fra hjemmeskærmen', 'Brug appen derfra. Det, du skriver ind her i Safari, følger ikke med over i appen.'],
];

function aabnTrin(beholder) {
  const ark = aabnArk({
    titel: 'På hjemmeskærmen',
    indhold: [
      h('p', { class: 'ark-tekst' }, 'Så åbner Madapp som en almindelig app, virker uden net, og dine data bliver liggende på telefonen.'),
      h('ol', { class: 'kort guide-trin' }, TRIN.map(([titel, tekst], nr) =>
        h('li', { class: 'mangler' },
          h('span', { class: 'guide-nr', 'aria-hidden': 'true' }, String(nr + 1)),
          h('div', { class: 'guide-tekst' }, h('h3', null, titel), h('p', null, tekst))))),
      h('button', { type: 'button', class: 'linkknap midt', onclick: () => { skjul(beholder); ark.luk(); } }, 'Vis ikke beskeden igen'),
    ],
  });
}

// Tegner beskeden i beholderen, hvis den skal vises.
export function visInstallering(beholder) {
  if (!skalVises()) {
    beholder.hidden = true;
    return;
  }
  beholder.hidden = false;
  beholder.replaceChildren(
    h('button', { type: 'button', class: 'kort install-kort', onclick: () => aabnTrin(beholder) },
      h('span', { class: 'install-ikon', 'aria-hidden': 'true' }, ikon('plus', 24)),
      h('span', { class: 'vare-tekst' },
        h('span', { class: 'vare-navn' }, 'Læg appen på hjemmeskærmen'),
        h('span', { class: 'vare-detalje' }, 'Gør det først. Se hvordan')),
      ikon('pil', 22)));
}
