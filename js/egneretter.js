// "Dine retter": de retter, du selv laver. Her kan de skrives ind, rettes og slettes
// uden først at vælge en dag, med ingredienser og din egen opskrift.

import { tilstand, gemRet, fjernRet } from './tilstand.js';
import { STANDARD_PERSONER } from './personer.js';
import { IDEER, billedeFor, skalIngenIngredienser, opskriftFor } from './data/retter.js';
import { sammeNavn } from './navne.js';
import { h, ikon, aabnArk, bekraeft, toast } from './ui.js';
import { retFelter, retRaekke, vaelgDag } from './retark.js';

const kopi = (ingredienser) => ingredienser.map(({ navn, maengde, enhed }) => ({ navn, maengde, enhed }));

function undertekst(ret) {
  if (ret.ingredienser.length === 0) return skalIngenIngredienser(ret.navn) ? '' : 'Ingen ingredienser skrevet ind';
  const navne = ret.ingredienser.map((i) => i.navn);
  return navne.slice(0, 4).join(', ') + (navne.length > 4 ? ' …' : '');
}

// --- Listen med dine retter ---
// hentDage giver dagene i den uge, Madplan viser, så en ret kan sættes på en af dem.

export function aabnEgneRetter(hentDage) {
  const soeg = h('input', {
    type: 'text', id: 'egne-soeg', placeholder: 'Søg i dine retter', 'aria-label': 'Søg i dine retter',
    autocomplete: 'off', enterkeyhint: 'search', oninput: () => tegn(),
  });
  const soegefelt = h('div', { class: 'retsoeg' }, soeg);
  const liste = h('div', { class: 'retvalg' });

  // Når arket med en ret lukkes, kommer listen frem igen.
  const aabn = async (ret) => {
    ark.luk();
    await ark.lukket;
    aabnEgenRet(ret, { hentDage, tilbage: () => aabnEgneRetter(hentDage) });
  };

  function tegn() {
    const retter = tilstand.retter;
    soegefelt.hidden = retter.length < 8;   // få retter kan overskues uden at søge
    const tekst = soegefelt.hidden ? '' : soeg.value.trim().toLowerCase();
    const viste = retter.filter((ret) => ret.navn.toLowerCase().includes(tekst));
    liste.replaceChildren(...[
      h('button', { type: 'button', class: 'kort ret-raekke nyret', onclick: () => aabn(null) },
        h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, ikon('plus', 24)),
        h('span', { class: 'vare-tekst' },
          h('span', { class: 'vare-navn' }, 'Ny ret'),
          h('span', { class: 'vare-detalje' }, 'Skriv en ret, du selv laver på din måde'))),
      retter.length === 0 && h('p', { class: 'hjaelp tom-egne' },
        'Du har ikke gemt nogen retter endnu. Skriv dem, du er god til, så kan du sætte dem på madplanen med ét tryk.'),
      retter.length > 0 && viste.length === 0 && h('p', { class: 'hjaelp tom-egne' }, `Ingen af dine retter hedder noget med “${soeg.value.trim()}”.`),
      viste.length > 0 && h('ul', { class: 'kort retliste egneliste' },
        viste.map((ret) => h('li', null, retRaekke({ ...ret, ikon: billedeFor(ret.navn) },
          [undertekst(ret), (ret.noter || opskriftFor(ret.navn)) && 'med opskrift'].filter(Boolean).join(' · '), () => aabn(ret))))),
    ].filter(Boolean));
  }

  const ark = aabnArk({ titel: 'Dine retter', klasse: 'hoej', indhold: [soegefelt, liste] });
  tegn();
}

// --- Én ret: ny eller en, du har i forvejen ---

export function aabnEgenRet(ret, { hentDage, tilbage } = {}) {
  const udgangspunkt = ret
    ? { ...ret, personer: ret.personer ?? STANDARD_PERSONER }
    : { navn: '', ingredienser: [], noter: '', billede: '', personer: tilstand.personer };
  let videre = false;   // sættes, når arket lukker for at gå videre til noget andet end listen

  const navn = h('input', {
    type: 'text', id: 'ret-navn', value: udgangspunkt.navn, placeholder: 'Fx mormors frikadeller',
    autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', oninput: () => visIde(),
  });
  const felter = retFelter(udgangspunkt);
  const fejl = h('p', { class: 'fejl', role: 'alert', hidden: true });

  // Hedder retten det samme som en af idéerne, kan dens ingredienser og opskrift hentes som udgangspunkt.
  const ideknap = h('button', { type: 'button', class: 'linkknap hent-ide', hidden: true });
  function visIde() {
    const ide = IDEER.find((kendt) => sammeNavn(kendt.navn, navn.value.trim()));
    ideknap.hidden = !ide || !felter.erTom();
    if (ideknap.hidden) return;
    ideknap.textContent = `Start med ingredienser og opskrift fra “${ide.navn}”`;
    ideknap.onclick = () => { felter.saet(kopi(ide.ingredienser), STANDARD_PERSONER); felter.saetOpskrift(ide.noter); ideknap.hidden = true; };
  }

  function laes() {
    const visFejl = (felt, tekst) => { fejl.textContent = tekst; fejl.hidden = false; felt.focus(); return null; };
    const rettensNavn = navn.value.trim();
    if (!rettensNavn) return visFejl(navn, 'Skriv, hvad retten hedder.');
    const anden = tilstand.retter.find((kendt) => kendt.id !== ret?.id && sammeNavn(kendt.navn, rettensNavn));
    if (anden) return visFejl(navn, `Du har allerede en ret, der hedder ${anden.navn}.`);
    const resten = felter.laes(visFejl);
    if (!resten) return null;
    fejl.hidden = true;
    return { id: ret?.id, navn: rettensNavn, ...resten };
  }

  const gemOgLuk = async () => {
    const laest = laes();
    if (!laest) return;
    await gemRet(laest);
    ark.luk();
    if (!tilbage) toast(`${laest.navn} er gemt under dine retter`);
  };

  const saetPaaDag = async () => {
    const laest = laes();
    if (!laest) return;
    const gemt = await gemRet(laest);
    videre = true;
    ark.luk();
    await ark.lukket;
    vaelgDag({ ...gemt, egen: true }, hentDage());
  };

  const slet = async () => {
    const ja = await bekraeft({ titel: `Slet ${ret.navn}?`, tekst: 'Retten forsvinder fra dine retter. Madplanen ændres ikke.', ja: 'Slet' });
    if (!ja) return;
    await fjernRet(ret.id);
    ark.luk();
  };

  // En fejlbesked forsvinder, så snart der rettes i felterne.
  const formular = h('form', { class: 'formular', oninput: () => { fejl.hidden = true; }, onsubmit: (e) => { e.preventDefault(); gemOgLuk(); } },
    fejl,
    felter.billedfelt,
    h('div', { class: 'felt' }, h('label', { for: 'ret-navn' }, 'Ret'), navn, ideknap),
    felter.el,
    h('div', { class: 'knapper' },
      h('button', { type: 'submit', class: 'knap' }, 'Gem'),
      hentDage && h('button', { type: 'button', class: 'knap sekundaer', onclick: saetPaaDag }, 'Gem og sæt på en dag'),
      ret && h('button', { type: 'button', class: 'linkknap midt', onclick: slet }, 'Slet retten')));

  const ark = aabnArk({ titel: ret ? 'Din ret' : 'Ny ret', indhold: formular, handling: { tekst: 'Gem', klik: gemOgLuk }, klasse: 'hoej' });
  ark.lukket.then(() => { if (tilbage && !videre) tilbage(); });
  if (!ret) navn.focus();
  visIde();
}
