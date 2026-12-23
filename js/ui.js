// Små byggeklodser til skærmen: elementer, ark (sider der glider op), spørgsmål,
// beskeder med Fortryd og en plus/minus-tæller. Ingen viden om fryser eller madplan.

// Bygger et element: h('button', { class: 'knap', onclick: f }, 'Gem')
export function h(tag, egenskaber, ...boern) {
  const el = document.createElement(tag);
  for (const [navn, vaerdi] of Object.entries(egenskaber ?? {})) {
    if (vaerdi == null || vaerdi === false) continue;
    if (navn.startsWith('on')) el.addEventListener(navn.slice(2), vaerdi);
    else if (navn === 'class') el.className = vaerdi;
    else if (navn === 'value') el.value = vaerdi;
    else el.setAttribute(navn, vaerdi === true ? '' : vaerdi);
  }
  el.append(...boern.flat(Infinity).filter((barn) => barn != null && barn !== false));
  return el;
}

// Faste ikoner (24 x 24, tegnet med streg i tekstens farve).
const IKONER = {
  tandhjul: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  snefnug: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/><path d="m9 4 3 3 3-3M9 20l3-3 3 3M3 11.5l4-1.2-1-4M21 12.5l-4 1.2 1 4M18 6.3l-1 4 4 1.2M6 17.7l1-4-4-1.2"/>',
  kalender: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  kurv: '<path d="M3.5 9.5h17l-1.6 9a2 2 0 0 1-2 1.6H7.1a2 2 0 0 1-2-1.6l-1.6-9z"/><path d="m8 9.5 3-5.5M16 9.5 13 4M9.5 13.5v3M14.5 13.5v3"/>',
};

export function ikon(navn) {
  const skabelon = document.createElement('template');
  skabelon.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONER[navn]}</svg>`;
  return skabelon.content.firstChild;
}

// --- Ark: en side, der lægger sig oven på appen ---

// handling: valgfri knap øverst til højre, fx { tekst: 'Gem', klik: f }
export function aabnArk({ titel, indhold, handling, bred = false }) {
  const dialog = h('dialog', { class: bred ? 'ark bred' : 'ark', 'aria-label': titel });
  const luk = () => dialog.close();
  dialog.append(
    h('header', { class: 'ark-top' },
      h('button', { type: 'button', class: 'ark-knap', onclick: luk }, handling ? 'Annuller' : 'Luk'),
      h('h2', null, titel),
      handling
        ? h('button', { type: 'button', class: 'ark-knap vigtig', onclick: handling.klik }, handling.tekst)
        : h('span', { class: 'ark-knap', 'aria-hidden': 'true' })),
    h('div', { class: 'ark-krop' }, indhold),
  );
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, luk };
}

// Ja/nej-spørgsmål. Giver true, hvis brugeren siger ja.
export function bekraeft({ titel, tekst, ja = 'OK', nej = 'Annuller' }) {
  return new Promise((resolve) => {
    let svar = false;
    const dialog = h('dialog', { class: 'spoerg' },
      h('h2', null, titel),
      tekst && h('p', null, tekst),
      h('div', { class: 'spoerg-knapper' },
        h('button', { type: 'button', class: 'knap sekundaer', onclick: () => dialog.close() }, nej),
        h('button', { type: 'button', class: 'knap', onclick: () => { svar = true; dialog.close(); } }, ja)));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(svar); });
    document.body.append(dialog);
    dialog.showModal();
  });
}

// --- Besked i bunden, eventuelt med Fortryd ---

let aktivBesked;

export function toast(tekst, { fortryd, varighed = 7000 } = {}) {
  aktivBesked?.remove();
  const el = h('div', { class: 'toast', role: 'status' },
    h('span', null, tekst),
    fortryd && h('button', { type: 'button', onclick: async () => { el.remove(); await fortryd(); } }, 'Fortryd'));
  // Et åbent ark ligger øverst, så beskeden skal ind i det for at kunne ses.
  const aabne = document.querySelectorAll('dialog[open]');
  (aabne[aabne.length - 1] ?? document.body).append(el);
  aktivBesked = el;
  setTimeout(() => el.remove(), varighed);
}

// --- Tæller med minus og plus ---

export function taeller({ vaerdi, min = 1, max = 60, vis = String, navn = 'værdi', vedAendring }) {
  let nu = vaerdi;
  const tal = h('output', { class: 'taeller-tal' });
  const minus = h('button', { type: 'button', class: 'rund', 'aria-label': `Mindre ${navn}`, onclick: () => saet(nu - 1) }, '−');
  const plus = h('button', { type: 'button', class: 'rund', 'aria-label': `Mere ${navn}`, onclick: () => saet(nu + 1) }, '+');

  function saet(ny, givBesked = true) {
    nu = Math.min(max, Math.max(min, ny));
    tal.textContent = vis(nu);
    minus.disabled = nu <= min;
    plus.disabled = nu >= max;
    if (givBesked) vedAendring?.(nu);
  }

  saet(nu, false);
  return { el: h('div', { class: 'taeller' }, minus, tal, plus), saet: (ny) => saet(ny, false) };
}
