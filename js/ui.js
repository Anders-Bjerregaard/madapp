// Små byggeklodser til skærmen: elementer, ikoner, ark (der glider op fra bunden),
// spørgsmål, beskeder med Fortryd og en plus/minus-tæller.
// Ingen viden om fryser, køleskab eller madplan.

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
  hus: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/>',
  koeleskab: '<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 10h12M9.5 6v1.5M9.5 13v3"/>',
  snefnug: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/><path d="m9 4 3 3 3-3M9 20l3-3 3 3M3 11.5l4-1.2-1-4M21 12.5l-4 1.2 1 4M18 6.3l-1 4 4 1.2M6 17.7l1-4-4-1.2"/>',
  kalender: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  kurv: '<path d="M3.5 9.5h17l-1.6 9a2 2 0 0 1-2 1.6H7.1a2 2 0 0 1-2-1.6l-1.6-9z"/><path d="m8 9.5 3-5.5M16 9.5 13 4M9.5 13.5v3M14.5 13.5v3"/>',
  tandhjul: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  scan: '<path d="M3 8V6a2 2 0 0 1 2-2h2M17 4h2a2 2 0 0 1 2 2v2M21 16v2a2 2 0 0 1-2 2h-2M7 20H5a2 2 0 0 1-2-2v-2"/><path d="M7.5 9v6M10.5 9v6M13.5 9v6M16.5 9v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flueben: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  soeg: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  pil: '<path d="m9 6 6 6-6 6"/>',
  stjerne: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
};

export function ikon(navn, stoerrelse = 26) {
  const skabelon = document.createElement('template');
  skabelon.innerHTML = `<svg viewBox="0 0 24 24" width="${stoerrelse}" height="${stoerrelse}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONER[navn]}</svg>`;
  return skabelon.content.firstChild;
}

// --- Ét tryk ad gangen ---

// Kører en handling, der gemmer noget, men ikke to gange oven i hinanden: et hurtigt
// dobbelttryk må ikke give to varer på listen eller trække en ret fra to gange.
// Det andet tryk med samme nøgle springes over, indtil det første er færdigt.
const iGang = new Set();

export async function enAdGangen(noegle, handling) {
  if (iGang.has(noegle)) return undefined;
  iGang.add(noegle);
  try {
    return await handling();
  } finally {
    iGang.delete(noegle);
  }
}

// --- Bevægelse ---

export function roligBevaegelse() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Husker, hvor en listes rækker står, så de kan glide på plads, når listen tegnes om.
// Brug: const foer = husPladser(liste); … tegn listen om …; glidPaaPlads(liste, foer);
// Rækkerne genkendes på data-id. De kan trykkes på under hele bevægelsen.
export function husPladser(liste) {
  if (roligBevaegelse() || liste.offsetParent === null) return null;
  const pladser = new Map();
  for (const raekke of liste.children) pladser.set(raekke.dataset.id, raekke.getBoundingClientRect());
  return pladser;
}

export function glidPaaPlads(liste, foer) {
  if (!foer) return;
  for (const raekke of liste.children) {
    const gammel = foer.get(raekke.dataset.id);
    if (!gammel) {
      // Ny i listen: ton ind (men ikke når hele listen er ny).
      if (foer.size > 0) raekke.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      continue;
    }
    const ny = raekke.getBoundingClientRect();
    const dx = gammel.left - ny.left;
    const dy = gammel.top - ny.top;
    if (dx || dy) {
      raekke.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
  }
}

// Lader et element glide ud og tone væk, før det fjernes. Venter, til det er sket.
export async function forsvind(el, tilX = 0) {
  if (roligBevaegelse()) return;
  const fra = getComputedStyle(el).transform;
  await el.animate(
    [{ transform: fra === 'none' ? 'none' : fra, opacity: 1 }, { transform: `translateX(${tilX}px) scale(${tilX ? 1 : 0.96})`, opacity: 0 }],
    { duration: 170, easing: 'ease-in', fill: 'forwards' },
  ).finished.catch(() => {});
}

// --- Ark: en side, der glider op fra bunden ---

// handling: valgfri knap øverst til højre, fx { tekst: 'Gem', klik: f }
// klasse:   'hoej' fylder næsten hele skærmen (til formularer), 'scanner' fylder alt
export function aabnArk({ titel, indhold, handling, klasse = '' }) {
  const dialog = h('dialog', { class: `ark ${klasse}`.trim(), 'aria-label': titel });
  let lukker = false;

  const luk = () => {
    if (lukker || !dialog.open) return;
    lukker = true;
    const faerdig = () => { if (dialog.open) dialog.close(); };
    if (roligBevaegelse()) {
      faerdig();
      return;
    }
    dialog.classList.add('lukker');
    dialog.addEventListener('animationend', faerdig, { once: true });
    setTimeout(faerdig, 350);
  };

  const top = h('header', { class: 'ark-top' },
    h('button', { type: 'button', class: 'ark-knap', onclick: luk }, handling ? 'Annuller' : 'Luk'),
    h('h2', null, titel),
    handling
      ? h('button', { type: 'button', class: 'ark-knap vigtig', onclick: handling.klik }, handling.tekst)
      : h('span', { class: 'ark-knap', 'aria-hidden': 'true' }));
  dialog.append(h('div', { class: 'ark-greb', 'aria-hidden': 'true' }), top, h('div', { class: 'ark-krop' }, indhold));

  // Esc og tryk uden for arket lukker det.
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); luk(); });
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const kant = dialog.getBoundingClientRect();
    const udenfor = e.clientY < kant.top || e.clientY > kant.bottom || e.clientX < kant.left || e.clientX > kant.right;
    if (udenfor) luk();
  });
  traekNedForAtLukke(dialog, top, luk);

  const lukket = new Promise((resolve) => {
    dialog.addEventListener('close', () => { dialog.remove(); resolve(); });
  });
  document.body.append(dialog);
  dialog.showModal();
  roligtFokus(dialog);
  return { dialog, luk, lukket };
}

// Når et vindue åbner, sætter browseren fokus på den første knap, og Safari tegner en ramme
// om den, selv om man har brugt fingeren. Lad i stedet vinduet selv få fokus. Et felt,
// der bagefter beder om fokus, får det stadig, og tabulatortasten virker som før.
function roligtFokus(dialog) {
  const aktiv = document.activeElement;
  if (!aktiv || aktiv === dialog || !dialog.contains(aktiv) || aktiv.tagName !== 'BUTTON') return;
  dialog.tabIndex = -1;
  dialog.focus({ preventScroll: true });
}

// Arket kan trækkes ned i toppen, som i en almindelig app.
function traekNedForAtLukke(dialog, greb, luk) {
  let start = null;
  let traekker = false;

  greb.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    start = e.clientY;
    traekker = false;
  });
  greb.addEventListener('pointermove', (e) => {
    if (start == null) return;
    const ned = e.clientY - start;
    if (!traekker && ned > 8) {
      traekker = true;
      greb.setPointerCapture(e.pointerId);
      dialog.classList.add('traekkes');
    }
    if (traekker) dialog.style.transform = `translateY(${Math.max(0, ned)}px)`;
  });
  const slip = (e) => {
    if (start == null) return;
    const ned = e.clientY - start;
    start = null;
    if (!traekker) return;
    traekker = false;
    dialog.classList.remove('traekkes');
    dialog.style.transform = '';
    if (ned > 110) luk();
  };
  greb.addEventListener('pointerup', slip);
  greb.addEventListener('pointercancel', slip);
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
    roligtFokus(dialog);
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
  const aabne = document.querySelectorAll('dialog[open]:not(.lukker)');
  (aabne[aabne.length - 1] ?? document.body).append(el);
  aktivBesked = el;
  setTimeout(() => el.remove(), varighed);
  return el;
}

// --- Tæller med minus og plus ---

export function taeller({ vaerdi, min = 1, max = 60, vis = String, navn = 'værdi', mindre = `Mindre ${navn}`, mere = `Mere ${navn}`, vedAendring }) {
  let nu = vaerdi;
  const tal = h('output', { class: 'taeller-tal' });
  const minus = h('button', { type: 'button', class: 'rund', 'aria-label': mindre, onclick: () => saet(nu - 1) }, '−');
  const plus = h('button', { type: 'button', class: 'rund', 'aria-label': mere, onclick: () => saet(nu + 1) }, '+');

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
