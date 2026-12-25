// Arkene til madplanen: vælg en ret til en dag, ret rettens ingredienser,
// og markér den som lavet (med spørgsmål om, hvad der skal trækkes fra).

import {
  tilstand, saetPlan, rydPlan, huskRet, fjernRet, saetPersoner, gemVare, fjernVare, slagsFor, stedFor, stedTekst, billedeAf,
  gemIndkoeb, fjernIndkoeb,
} from './tilstand.js';
import { IDEER, GRUPPENAVNE, LANDENAVNE, billedeFor, fotoFor, skalIngenIngredienser, opskriftFor } from './data/retter.js';
import { ENHEDER, visTal, laesTal, afrund, visMaengde } from './data/enheder.js';
import { medStatus } from './holdbarhed.js';
import { fordel } from './lager.js';
import { sammeNavn } from './navne.js';
import { medRettelser, brugteAfkrydsninger } from './indkoebslogik.js';
import { findForslag, udenForslag } from './forslag.js';
import { iDag, visUgedag, visKortDato, dagIMaaned } from './dato.js';
import { h, ikon, aabnArk, bekraeft, toast, taeller, enAdGangen } from './ui.js';
import { lilleBillede } from './billede.js';
import { STANDARD_PERSONER, FLEST_PERSONER, omregn, omregnMaengde, visPersoner } from './personer.js';

const stort = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
const dagTitel = (dato) => `${stort(visUgedag(dato))} ${visKortDato(dato)}`;
const kopi = (ingredienser) => ingredienser.map(({ navn, maengde, enhed }) => ({ navn, maengde, enhed }));

function varerMedStatus() {
  return medStatus(tilstand.varer, slagsFor, iDag(), tilstand.frysetider);
}

// Alle retter, der kan vælges: dine egne først, så idéerne (uden dem, du allerede har gemt).
export function alleRetter() {
  const egne = tilstand.retter.map((ret) => ({ ...ret, egen: true, ikon: billedeFor(ret.navn) }));
  const ideer = IDEER.filter((ide) => !egne.some((ret) => sammeNavn(ret.navn, ide.navn)));
  return { egne, ideer };
}

// Forslag ud fra det, der ligger hjemme. Tom liste, når forslag er slået fra.
// (Fjernes forslagene helt, skal denne funktion bare svare med tomme lister.)
export function forslagNu(hoejst = 4, undtagen = []) {
  if (!tilstand.forslagTil) return { forslag: [], inspiration: [] };
  const { egne, ideer } = alleRetter();
  const varer = varerMedStatus();
  const retter = [...egne, ...ideer].filter((ret) => !undtagen.some((navn) => sammeNavn(navn, ret.navn)));
  const forslag = findForslag(retter, varer, hoejst);
  return { forslag, inspiration: udenForslag(varer, forslag) };
}

// Sætter en ret fra listen på en dag og husker den under "Dine retter".
// "luk" lukker det ark, retten blev valgt i, før beskeden vises.
// Mængderne regnes om til det antal personer, der er valgt i arket (ellers det, der blev valgt sidst).
export function brugRet(dato, ret, luk = () => {}, personer = tilstand.personer) {
  return enAdGangen(`ret:${dato}`, async () => {
    const fra = ret.personer ?? STANDARD_PERSONER;
    await saetPlan(dato, {
      navn: ret.navn, ingredienser: omregn(kopi(ret.ingredienser), fra, personer),
      noter: ret.noter || opskriftFor(ret.navn), personer,
    });
    await huskPersoner(personer);
    if (!ret.egen) await huskRet(ret.navn, ret.ingredienser, ret.noter, undefined, fra);
    luk();
    toast(`${ret.navn} er sat på ${visUgedag(dato)}`);
  });
}

// Antallet fra sidste valg er udgangspunktet næste gang, man vælger aftensmad.
async function huskPersoner(personer) {
  if (personer !== tilstand.personer) await saetPersoner(personer);
}

// "Hvor mange?" i de ark, hvor man vælger aftensmad. Antallet kan skifte fra dag til dag,
// så det vælges her og ikke under Indstillinger. Det starter på det, der blev valgt sidst
// (eller på dagens antal, når man skifter retten på en dag).
function personvalg(start = tilstand.personer) {
  let antal = start;
  const tal = taeller({
    vaerdi: antal, min: 1, max: FLEST_PERSONER, vis: visPersoner,
    mindre: 'Færre personer', mere: 'Flere personer', vedAendring: (ny) => { antal = ny; },
  });
  return {
    el: h('div', { class: 'personraekke personvalg', role: 'group', 'aria-label': 'Hvor mange spiser med' }, h('span', null, 'Hvor mange?'), tal.el),
    antal: () => antal,
  };
}

// Rettens lille billede i lister: dit eget foto, hvis du har lagt et ind, ellers appens foto
// af retten, og ellers en tegning. Kan fotoet ikke hentes (uden net første gang), vises tegningen.
export function retIkon(navn, tegning) {
  const foto = billedeAf(navn) || fotoFor(navn);
  const el = h('span', { class: 'vare-ikon', 'aria-hidden': 'true' });
  const visTegning = () => { el.classList.remove('foto'); el.replaceChildren(tegning ?? billedeFor(navn)); };
  if (!foto) { visTegning(); return el; }
  el.classList.add('foto');
  el.append(h('img', { src: foto, alt: '', loading: 'lazy', onerror: visTegning }));
  return el;
}

// En række med en ret, til listerne i arkene og på Madplan-fanen.
export function retRaekke(ret, undertekst, vedTryk) {
  return h('button', { type: 'button', class: 'ret-raekke', onclick: vedTryk },
    retIkon(ret.navn, ret.ikon),
    h('span', { class: 'vare-tekst' },
      h('span', { class: 'vare-navn' }, ret.navn),
      undertekst && h('span', { class: 'vare-detalje' }, undertekst)));
}

const ingredienserKort = (ret) => ret.ingredienser.map((i) => i.navn).slice(0, 4).join(', ')
  + (ret.ingredienser.length > 4 ? ' …' : '');

// --- Vælg en ret til en dag ---

export function aabnRetvalg(dato) {
  const soeg = h('input', {
    type: 'text', id: 'ret-soeg', placeholder: 'Skriv en ret, fx lasagne', 'aria-label': 'Skriv en ret',
    autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', oninput: () => tegn(),
  });
  const liste = h('div', { class: 'retvalg' });
  const personer = personvalg(tilstand.plan[dato]?.personer);
  const ark = aabnArk({
    titel: dagTitel(dato),
    klasse: 'hoej',
    indhold: [
      h('form', { class: 'retsoeg', onsubmit: (e) => { e.preventDefault(); if (soeg.value.trim()) nyRet(soeg.value.trim()); } }, soeg),
      personer.el,
      liste,
    ],
  });

  const vaelg = (ret) => brugRet(dato, ret, () => ark.luk(), personer.antal());
  let land = null;     // det valgte køkken (Dansk, Italiensk, Asiatisk …); null = alle lande
  let gruppe = null;   // den valgte slags ret (Kylling, Fisk …); null = alle slags

  // Idéerne med to rækker knapper øverst: først landet, så slagsen.
  // Så kan man nøjes med fx "Asiatisk", "Fisk" eller "Dansk" + "Supper".
  function ideAfsnit(ideer) {
    if (ideer.length === 0) return null;
    if (land && !ideer.some((ide) => ide.land === land)) land = null;
    const iLandet = land ? ideer.filter((ide) => ide.land === land) : ideer;
    if (gruppe && !iLandet.some((ide) => ide.gruppe === gruppe)) gruppe = null;
    const viste = gruppe ? iLandet.filter((ide) => ide.gruppe === gruppe) : iLandet;
    const knap = (navn, valgt, vedTryk) => h('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(valgt), onclick: () => { vedTryk(); tegn(); },
    }, navn);
    return h('section', { class: 'retafsnit ideer' },
      h('h3', null, 'Idéer', h('span', { class: 'antal-retter' }, ` · ${viste.length} ${viste.length === 1 ? 'ret' : 'retter'}`)),
      h('div', { class: 'chips lande', role: 'group', 'aria-label': 'Land' },
        knap('Alle lande', land === null, () => { land = null; }),
        LANDENAVNE.filter((navn) => ideer.some((ide) => ide.land === navn))
          .map((navn) => knap(navn, land === navn, () => { land = navn; }))),
      h('div', { class: 'chips slags', role: 'group', 'aria-label': 'Slags ret' },
        knap('Alle slags', gruppe === null, () => { gruppe = null; }),
        GRUPPENAVNE.filter((navn) => iLandet.some((ide) => ide.gruppe === navn))
          .map((navn) => knap(navn, gruppe === navn, () => { gruppe = navn; }))),
      h('ul', { class: 'kort retliste' }, viste.map((ret) => h('li', null, retRaekke(ret, ingredienserKort(ret), () => vaelg(ret))))));
  }

  // En ret, der ikke findes i forvejen: sæt den på dagen, og åbn den, så ingredienserne kan skrives ind.
  async function nyRet(navn) {
    const { egne, ideer } = alleRetter();
    const kendt = [...egne, ...ideer].find((ret) => sammeNavn(ret.navn, navn));
    if (kendt) {
      await vaelg(kendt);
      return;
    }
    await saetPlan(dato, { navn, ingredienser: [], personer: personer.antal() });
    await huskRet(navn, [], undefined, undefined, personer.antal());
    await huskPersoner(personer.antal());
    ark.luk();
    await ark.lukket;
    aabnRetark(dato, { nyRet: true });
  }

  function afsnit(titel, raekker) {
    if (raekker.length === 0) return null;
    return h('section', { class: 'retafsnit' }, h('h3', null, titel), h('ul', { class: 'kort retliste' }, raekker.map((r) => h('li', null, r))));
  }

  function tegn() {
    const tekst = soeg.value.trim();
    const { egne, ideer } = alleRetter();
    const lille = tekst.toLowerCase();
    // Skriver man et land ("asiatisk", "indisk"), kommer landets retter også frem.
    const passer = (ret) => ret.navn.toLowerCase().includes(lille)
      || (lille.length >= 3 && Boolean(ret.land) && ret.land.toLowerCase().split(' ').some((ord) => ord.startsWith(lille)));

    if (tekst) {
      const findes = [...egne, ...ideer].some((ret) => sammeNavn(ret.navn, tekst));
      liste.replaceChildren(...[
        !findes && h('button', { type: 'button', class: 'kort ret-raekke nyret', onclick: () => nyRet(tekst) },
          h('span', { class: 'vare-ikon', 'aria-hidden': 'true' }, ikon('plus', 24)),
          h('span', { class: 'vare-tekst' },
            h('span', { class: 'vare-navn' }, `Brug “${tekst}”`),
            h('span', { class: 'vare-detalje' }, 'Ny ret. Du kan skrive ingredienser på bagefter.'))),
        afsnit('Dine retter', egne.filter(passer).map((ret) => egenRaekke(ret))),
        afsnit('Idéer', ideer.filter(passer).map((ret) => retRaekke(ret, ingredienserKort(ret), () => vaelg(ret)))),
      ].filter(Boolean));
      return;
    }

    const { forslag, inspiration } = forslagNu(4);
    const rullet = ['lande', 'slags'].map((slags) => liste.querySelector(`.chips.${slags}`)?.scrollLeft ?? 0);
    liste.replaceChildren(...[
      afsnit('Forslag ud fra det, du har', forslag.map((f) => retRaekke(f.ret, f.grund, () => vaelg(f.ret)))),
      inspiration.length > 0 && h('p', { class: 'hjaelp inspiration' },
        `Bør ${forslag.length > 0 ? 'også ' : ''}bruges snart: ${inspiration.map((vare) => vare.navn).slice(0, 5).join(', ')}.`),
      afsnit('Dine retter', egne.map((ret) => egenRaekke(ret))),
      ideAfsnit(ideer),
    ].filter(Boolean));
    // Knaprækkerne bliver, hvor de var rullet hen (landet nulstiller rækken med slags).
    const lande = liste.querySelector('.chips.lande');
    if (lande) lande.scrollLeft = rullet[0];
    const slags = liste.querySelector('.chips.slags');
    if (slags) slags.scrollLeft = slags.querySelector('[aria-pressed="true"]') === slags.firstElementChild ? 0 : rullet[1];
  }

  // Egne retter kan fjernes fra listen igen.
  function egenRaekke(ret) {
    let undertekst = ingredienserKort(ret);
    if (ret.ingredienser.length === 0) undertekst = skalIngenIngredienser(ret.navn) ? '' : 'Ingen ingredienser skrevet ind';
    return h('div', { class: 'egen-ret' },
      retRaekke(ret, undertekst, () => vaelg(ret)),
      h('button', {
        type: 'button', class: 'fjern-ret', 'aria-label': `Fjern ${ret.navn} fra dine retter`,
        onclick: async () => {
          const ja = await bekraeft({ titel: `Fjern ${ret.navn}?`, tekst: 'Retten forsvinder fra dine retter. Madplanen ændres ikke.', ja: 'Fjern' });
          if (!ja) return;
          await fjernRet(ret.id);
          tegn();
        },
      }, '×'));
  }

  tegn();
}

// --- Felterne til en ret: ingredienser og "sådan laver jeg den" ---
// Bruges både til dagens ret og til "Dine retter".

export function retFelter(ret) {
  const raekker = h('div', { class: 'ingredienser' });
  let personer = ret.personer ?? STANDARD_PERSONER;

  // Hver række husker den mængde, der sidst blev skrevet, og hvor mange den var til ("grund").
  // Så giver 4 → 5 → 4 personer præcis det, man startede med, uden at afrundingen flytter noget.
  function tilfoejRaekke(ingrediens = { navn: '', maengde: 1, enhed: 'stk' }, til = personer) {
    const grund = { maengde: ingrediens.maengde, personer: til };
    const vist = omregnMaengde(ingrediens.maengde, ingrediens.enhed, til, personer);
    const raekke = h('div', { class: 'ingrediens' },
      h('input', {
        type: 'text', class: 'ing-navn', value: ingrediens.navn, placeholder: 'Fx hakket oksekød', 'aria-label': 'Ingrediens',
        autocomplete: 'off', autocapitalize: 'none', enterkeyhint: 'next',
      }),
      h('input', {
        type: 'text', class: 'ing-maengde', inputmode: 'decimal', value: visTal(vist), 'aria-label': 'Mængde',
        autocomplete: 'off', onfocus: (e) => e.target.select(),
        oninput: (e) => {
          const tal = laesTal(e.target.value);
          if (!Number.isNaN(tal) && tal > 0) raekke.grund = { maengde: tal, personer };
        },
      }),
      h('select', { class: 'ing-enhed', 'aria-label': 'Enhed' },
        ENHEDER.map((enhed) => h('option', { value: enhed.id, selected: enhed.id === ingrediens.enhed }, enhed.navn))),
      h('button', { type: 'button', class: 'fjern-ret', 'aria-label': 'Fjern ingrediens', onclick: () => raekke.remove() }, '×'));
    raekke.grund = grund;
    raekker.append(raekke);
    return raekke;
  }
  ret.ingredienser.forEach((ingrediens) => tilfoejRaekke(ingrediens));
  if (ret.ingredienser.length === 0) tilfoejRaekke();

  // Antal personer: plus og minus regner alle mængderne om.
  const antal = taeller({
    vaerdi: personer, min: 1, max: FLEST_PERSONER, vis: visPersoner,
    mindre: 'Færre personer', mere: 'Flere personer',
    vedAendring: (ny) => {
      personer = ny;
      for (const raekke of raekker.children) {
        const { maengde, personer: til } = raekke.grund;
        raekke.querySelector('.ing-maengde').value = visTal(omregnMaengde(maengde, raekke.querySelector('.ing-enhed').value, til, personer));
      }
    },
  });
  const personfelt = h('div', { class: 'felt personfelt' },
    h('span', { class: 'etiket' }, 'Antal personer'), antal.el);

  // Billedet af retten: tag et med kameraet, eller vælg et, der ligger på enheden.
  // Har du ikke lagt et ind, vises appens foto af retten, hvis den har et.
  let billede = ret.billede ?? '';
  const appfoto = fotoFor(ret.navn);
  let henter = false;
  const fil = h('input', { type: 'file', id: 'ret-billedfil', class: 'skjult-fil', accept: 'image/*', 'aria-label': 'Vælg billede af retten' });
  const visning = h('div', { class: 'retbillede' });
  const tilfoej = h('label', { class: 'tilfoej-billede', for: 'ret-billedfil' });
  const skift = h('label', { class: 'linkknap', for: 'ret-billedfil' }, 'Skift billede');
  const fjern = h('button', { type: 'button', class: 'linkknap', onclick: () => { billede = ''; tegnBillede(); } }, 'Fjern billede');
  const valg = h('div', { class: 'billedvalg' }, skift, fjern);
  const billedfejl = h('p', { class: 'fejltekst', role: 'alert', hidden: true });
  function tegnBillede() {
    const vist = billede || appfoto;
    valg.hidden = !vist;
    visning.hidden = !vist;
    visning.classList.toggle('appfoto', !billede && Boolean(appfoto));
    visning.replaceChildren(...(vist ? [h('img', {
      src: vist, alt: billede ? 'Dit billede af retten' : `Billede af ${ret.navn}`,
      // Kan appens foto ikke hentes, er der bare ikke noget billede.
      onerror: () => { if (!billede) { visning.hidden = true; } },
    })] : []));
    tilfoej.hidden = Boolean(vist);
    tilfoej.replaceChildren(h('span', { 'aria-hidden': 'true' }, '📷'), henter ? 'Henter billedet …' : 'Tilføj billede');
    skift.hidden = !vist;
    skift.textContent = henter ? 'Henter billedet …' : (billede ? 'Skift billede' : 'Brug dit eget billede');
    fjern.hidden = !billede || henter;
    fjern.textContent = appfoto ? 'Brug appens billede' : 'Fjern billede';
  }
  fil.addEventListener('change', async () => {
    const valgt = fil.files?.[0];
    fil.value = '';   // så det samme billede kan vælges igen
    if (!valgt) return;
    henter = true;
    billedfejl.hidden = true;
    tegnBillede();
    try {
      billede = await lilleBillede(valgt);
    } catch {
      billedfejl.textContent = 'Billedet kunne ikke læses. Prøv et andet billede.';
      billedfejl.hidden = false;
    }
    henter = false;
    tegnBillede();
  });
  tegnBillede();
  const billedfelt = h('div', { class: 'felt billedfelt' },
    visning, tilfoej, valg, fil, billedfejl);

  const noter = h('textarea', {
    id: 'ret-noter', rows: 5, autocapitalize: 'sentences', 'aria-label': 'Opskrift',
    placeholder: 'Fx: Brun kødet godt. Lad saucen simre en time. Server med rugbrød.',
  });
  // Har retten ingen opskrift, men hedder den som en af appens retter, vises appens opskrift.
  noter.value = ret.noter || opskriftFor(ret.navn);

  // Opskriften ligger gemt bag én knap, så den ikke fylder, før man vil se eller skrive den.
  const opskrift = h('div', { class: 'opskrift-indhold', id: 'ret-opskrift', hidden: true },
    noter,
    h('p', { class: 'hjaelp' }, 'Appens opskrifter er skrevet til 4 personer. Mængder, der står inde i teksten, følger ikke antallet ovenfor. Ret opskriften til, eller skriv din egen.'));
  const opskriftTekst = h('span', { class: 'opskrift-tekst' });
  const opskriftKnap = h('button', {
    type: 'button', class: 'opskrift-knap', 'aria-expanded': 'false', 'aria-controls': 'ret-opskrift',
    onclick: () => {
      visOpskrift(opskrift.hidden);
      // Opskriften ligger nederst i arket, så rul den frem, når den åbnes.
      if (!opskrift.hidden) opskriftKnap.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
  }, h('span', { 'aria-hidden': 'true' }, '📖'), opskriftTekst, ikon('pil', 20));
  // Feltet følger tekstens længde, så hele opskriften kan læses uden at rulle inde i feltet.
  const tilpasHoejde = () => { noter.style.height = 'auto'; noter.style.height = `${noter.scrollHeight + 2}px`; };
  noter.addEventListener('input', tilpasHoejde);
  function visOpskrift(aaben) {
    opskrift.hidden = !aaben;
    opskriftKnap.setAttribute('aria-expanded', String(aaben));
    if (aaben) opskriftTekst.textContent = 'Skjul opskriften';
    else opskriftTekst.textContent = noter.value.trim() ? 'Se opskriften' : 'Skriv opskrift';
    if (aaben) tilpasHoejde();
  }
  visOpskrift(false);

  const el = [
    personfelt,
    h('div', { class: 'felt' },
      h('span', { class: 'etiket' }, 'Ingredienser'),
      raekker,
      h('button', { type: 'button', class: 'linkknap', onclick: () => tilfoejRaekke().querySelector('.ing-navn').focus() }, '+ Tilføj ingrediens'),
      h('p', { class: 'hjaelp' }, 'Skriv det, retten skal bruge. Så kan appen se, hvad du har, og hvad der skal købes.')),
    h('div', { class: 'felt opskrift' }, opskriftKnap, opskrift),
  ];

  // Giver { ingredienser, noter, billede, personer } eller null, hvis en mængde mangler (visFejl fortæller hvorfor).
  function laes(visFejl) {
    if (henter) return visFejl(tilfoej, 'Billedet er ved at blive gjort klar. Prøv igen om et øjeblik.');
    const ingredienser = [];
    for (const raekke of raekker.children) {
      const ingNavn = raekke.querySelector('.ing-navn');
      const ingMaengde = raekke.querySelector('.ing-maengde');
      if (!ingNavn.value.trim()) continue;   // tomme rækker springes over
      const maengde = laesTal(ingMaengde.value);
      if (Number.isNaN(maengde) || maengde <= 0) return visFejl(ingMaengde, `Skriv en mængde over 0 for ${ingNavn.value.trim()}.`);
      ingredienser.push({ navn: ingNavn.value.trim(), maengde: afrund(maengde), enhed: raekke.querySelector('.ing-enhed').value });
    }
    return { ingredienser, noter: noter.value.trim(), billede, personer };
  }

  // Skifter ingredienserne ud, fx med dem fra en idé. "til" er, hvor mange de rækker til.
  function saet(ingredienser, til = personer) {
    raekker.replaceChildren();
    ingredienser.forEach((ingrediens) => tilfoejRaekke(ingrediens, til));
    if (ingredienser.length === 0) tilfoejRaekke();
  }
  const erTom = () => [...raekker.querySelectorAll('.ing-navn')].every((felt) => !felt.value.trim());
  // Sætter en opskrift ind, hvis der ikke er skrevet noget i forvejen.
  function saetOpskrift(tekst) {
    if (noter.value.trim() || !tekst) return;
    noter.value = tekst;
    visOpskrift(!opskrift.hidden);
  }

  return { el, billedfelt, laes, saet, saetOpskrift, erTom, foersteIngrediens: () => raekker.querySelector('.ing-navn') };
}

// --- Ret dagens ret: navn, ingredienser og noter ---

export function aabnRetark(dato, { nyRet = false } = {}) {
  const dag = tilstand.plan[dato];
  if (!dag) return;

  const navn = h('input', {
    type: 'text', id: 'ret-navn', value: dag.navn, autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done',
  });
  const felter = retFelter({ ...dag, personer: dag.personer ?? STANDARD_PERSONER, billede: billedeAf(dag.navn) });
  const fejl = h('p', { class: 'fejl', role: 'alert', hidden: true });

  // Læser felterne. Giver null og viser en forklaring, hvis noget mangler.
  function laes() {
    const visFejl = (felt, tekst) => { fejl.textContent = tekst; fejl.hidden = false; felt.focus(); return null; };
    const rettensNavn = navn.value.trim();
    if (!rettensNavn) return visFejl(navn, 'Skriv, hvad retten hedder.');
    const resten = felter.laes(visFejl);
    if (!resten) return null;
    fejl.hidden = true;
    return { navn: rettensNavn, ...resten };
  }

  async function gem() {
    const ret = laes();
    if (!ret) return null;
    const gemt = await saetPlan(dato, { ...ret, lavet: dag.lavet });
    await huskRet(ret.navn, ret.ingredienser, ret.noter, ret.billede, ret.personer);
    return gemt;
  }

  const gemOgLuk = async () => {
    if (!(await gem())) return;
    ark.luk();
    toast('Retten er gemt');
  };

  // En fejlbesked forsvinder, så snart der rettes i felterne.
  const formular = h('form', { class: 'formular', oninput: () => { fejl.hidden = true; }, onsubmit: (e) => { e.preventDefault(); gemOgLuk(); } },
    fejl,
    felter.billedfelt,
    // Vil man alligevel ikke have retten den dag: skift den eller tag den af, uden at rulle ned.
    h('div', { class: 'dagvalg' },
      h('button', {
        type: 'button', class: 'dagvalg-knap skift',
        onclick: async () => { ark.luk(); await ark.lukket; aabnRetvalg(dato); },
      }, 'Vælg en anden ret'),
      h('button', {
        type: 'button', class: 'dagvalg-knap',
        onclick: async () => { ark.luk(); fjernFraDag(dato); },
      }, 'Fjern fra dagen')),
    h('div', { class: 'felt' }, h('label', { for: 'ret-navn' }, 'Ret'), navn),
    felter.el,
    h('div', { class: 'knapper' },
      h('button', { type: 'submit', class: 'knap' }, 'Gem'),
      dag.lavet
        ? h('button', {
          type: 'button', class: 'knap sekundaer',
          onclick: async () => { await saetPlan(dato, { ...dag, lavet: false }); ark.luk(); },
        }, 'Ikke lavet alligevel')
        : h('button', {
          type: 'button', class: 'knap sekundaer',
          onclick: async () => { if (!(await gem())) return; ark.luk(); await ark.lukket; markerLavet(dato); },
        }, 'Markér som lavet')));

  const ark = aabnArk({ titel: dagTitel(dato), indhold: formular, handling: { tekst: 'Gem', klik: gemOgLuk }, klasse: 'hoej' });
  if (nyRet) felter.foersteIngrediens()?.focus();
}

// Spørger, hvilken dag i den viste uge en ret skal sættes på.
export function vaelgDag(ret, dage) {
  const kommende = dage.filter((dato) => dato >= iDag());
  const valgbare = kommende.length > 0 ? kommende : dage;
  const personer = personvalg();
  const ark = aabnArk({
    titel: ret.navn,
    indhold: [
      personer.el,
      h('p', { class: 'ark-tekst' }, 'Hvilken dag?'),
      h('ul', { class: 'kort retliste' }, valgbare.map((dato) => {
        const optaget = tilstand.plan[dato];
        return h('li', null, h('button', {
          type: 'button', class: 'ret-raekke',
          onclick: () => brugRet(dato, ret, () => ark.luk(), personer.antal()),
        },
          h('span', { class: 'dag-dato', 'aria-hidden': 'true' },
            h('span', { class: 'dag-navn' }, visUgedag(dato).slice(0, 3)),
            h('span', { class: 'dag-tal' }, String(dagIMaaned(dato)))),
          h('span', { class: 'vare-tekst' },
            h('span', { class: 'vare-navn' }, `${visUgedag(dato).charAt(0).toUpperCase()}${visUgedag(dato).slice(1)}`),
            h('span', { class: 'vare-detalje' }, optaget ? `Erstatter ${optaget.navn}` : 'Ledig'))));
      })),
    ],
  });
}

export async function fjernFraDag(dato) {
  const dag = await rydPlan(dato);
  if (dag) toast(`${dag.navn} er taget af ${visUgedag(dato)}`, { fortryd: () => saetPlan(dato, dag) });
}

// --- Lavet: spørg, før noget trækkes fra ---

export function markerLavet(dato) {
  return enAdGangen(`lavet:${dato}`, () => spoergOmLavet(dato));
}

async function spoergOmLavet(dato) {
  const dag = tilstand.plan[dato];
  if (!dag || dag.lavet) return;
  const varer = varerMedStatus().map(({ vare }) => vare);
  const linjer = fordel(dag.ingredienser, varer, medRettelser(tilstand.rettelser));

  // Det, der kan trækkes fra, lagt sammen pr. vare.
  const traek = new Map();
  for (const linje of linjer) {
    for (const { vare, maengde } of linje.brugt) {
      traek.set(vare.id, { vare, maengde: afrund((traek.get(vare.id)?.maengde ?? 0) + maengde), hele: false });
    }
  }
  // Varer, hvor mængden ikke kan sammenlignes (fx stk. og gram): tilbyd at bruge hele varen.
  for (const linje of linjer) {
    if (linje.mangler <= 0) continue;
    for (const vare of linje.uklare) if (!traek.has(vare.id)) traek.set(vare.id, { vare, maengde: vare.maengde, hele: true });
  }

  // Markerer retten som lavet. Svarer med en funktion, der fortryder det hele igen.
  let faerdig = false;
  const erLavet = async (trukket = []) => {
    if (faerdig) return null;   // et dobbelttryk må ikke trække fra to gange
    faerdig = true;
    // Det, der blev købt til retten, er nu brugt og skal ikke tælle med på indkøbslisten mere.
    const koebt = brugteAfkrydsninger(tilstand.indkoeb, dag);
    for (const { post, maengde } of koebt) {
      if (maengde <= 0) await fjernIndkoeb(post.id);
      else await gemIndkoeb({ ...post, maengde });
    }
    await saetPlan(dato, { ...dag, lavet: true });
    return async () => {
      for (const vare of trukket) await gemVare(vare);
      for (const { post } of koebt) await gemIndkoeb(post);
      await saetPlan(dato, { ...dag, lavet: false });
    };
  };
  if (traek.size === 0) {
    const fortryd = await erLavet();
    toast(`${dag.navn} er lavet`, { fortryd });
    return;
  }

  const valg = [...traek.values()].map((post) => {
    const { vare, maengde, hele } = post;
    const opbrugt = maengde >= vare.maengde;
    const tjek = h('input', { type: 'checkbox', checked: !hele });
    const tekst = hele
      ? `Hele varen (${visMaengde(vare.maengde, vare.enhed)} i ${stedTekst(stedFor(vare))})`
      : `${visMaengde(maengde, vare.enhed)} af ${visMaengde(vare.maengde, vare.enhed)} i ${stedTekst(stedFor(vare))}${opbrugt ? ' – så er den brugt op' : ''}`;
    return { post, tjek, el: h('label', { class: 'tjekraekke' }, tjek, h('span', { class: 'vare-tekst' }, h('span', { class: 'vare-navn' }, vare.navn), h('span', { class: 'vare-detalje' }, tekst))) };
  });

  const traekFra = async () => {
    if (faerdig) return;
    const valgte = valg.filter((v) => v.tjek.checked).map((v) => v.post);
    const fortryd = await erLavet(valgte.map(({ vare }) => vare));
    if (!fortryd) return;
    for (const { vare, maengde } of valgte) {
      const rest = afrund(vare.maengde - maengde);
      if (rest <= 0) await fjernVare(vare.id);
      else await gemVare({ ...vare, maengde: rest });
    }
    ark.luk();
    const antal = valgte.length === 1 ? '1 vare' : `${valgte.length} varer`;
    toast(valgte.length > 0 ? `${dag.navn} er lavet. ${antal} er trukket fra.` : `${dag.navn} er lavet`, { fortryd });
  };

  const ark = aabnArk({
    titel: 'Træk varerne fra?',
    indhold: [
      h('p', { class: 'ark-tekst' }, `Du har lavet ${dag.navn}. Skal det, du har brugt, trækkes fra? Fjern fluebenet ved det, der skal blive liggende.`),
      h('div', { class: 'kort tjekliste' }, valg.map((v) => v.el)),
      h('div', { class: 'knapper' },
        h('button', { type: 'button', class: 'knap', onclick: traekFra }, 'Træk fra'),
        h('button', {
          type: 'button', class: 'knap sekundaer',
          onclick: async () => {
            const fortryd = await erLavet();
            if (!fortryd) return;
            ark.luk();
            toast(`${dag.navn} er lavet. Intet er trukket fra.`, { fortryd });
          },
        }, 'Nej, lad dem ligge')),
    ],
  });
}
