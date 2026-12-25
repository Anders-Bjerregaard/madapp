// Indkøbslisten: det, ugens madplan skal bruge, minus det, der ligger hjemme.
// Ren logik, testet i test/indkoeb.test.js.
//
// Listen består af tre slags:
//   - varer fra madplanen, der mangler (regnes ud hver gang, gemmes ikke)
//   - egne varer, du selv har skrevet på           (poster med slags 'egen')
//   - det, du har krydset af som købt              (poster med slags 'koebt')
// Egne varer og afkrydsninger er gemte poster. De forsvinder derfor ikke, når madplanen ændres.
//
// En afkrydsning gælder den uge, den blev sat i (feltet "til" er ugens søndag). Den tæller,
// indtil ugen er slut, retten er lavet, eller varen er lagt i fryser eller køleskab.
// "Ryd købte" skjuler den kun (skjult: true); ellers ville varen komme på listen igen.

import { fordel, omregn, basisenhed } from './lager.js';
import { behovFra } from './planlogik.js';
import { passer, sammeNavn } from './navne.js';
import { afrund } from './data/enheder.js';

// Samme navn og samme slags enhed er samme linje på listen ("Løg" i stk. og "løg" i stk.).
export function noegleFor(navn, enhed) {
  return `${String(navn).trim().toLowerCase().replace(/\s+/g, ' ')}|${basisenhed(enhed)}`;
}

// Navnesammenligning, der først ser på dine egne rettelser:
//   { ingrediens: 'hakket kød', vare: 'Hakket svinekød', ens: false }  = ikke samme vare
//   { ingrediens: 'fars',       vare: 'Hakket oksekød',  ens: true }   = samme vare
export function medRettelser(rettelser = [], standard = passer) {
  return (ingrediens, varenavn) => {
    const rettelse = rettelser.find((r) => sammeNavn(r.ingrediens, ingrediens) && sammeNavn(r.vare, varenavn));
    return rettelse ? rettelse.ens : standard(ingrediens, varenavn);
  };
}

// Det, retterne fra "fra" til "til" skal bruge, samlet pr. vare og holdt op mod det, der ligger hjemme.
// Dagene fra i dag og frem til "fra" får varerne først, så de ikke bliver lovet væk to gange.
//
// Svar pr. vare:
//   behov    hvad retterne skal bruge i alt
//   mangler  hvad der ikke ligger hjemme (0, når der er nok)
//   retter   navnene på de retter, der bruger varen
//   hjemme   hvad der tages hjemmefra: [{ vare, maengde }]
//   uklare   varer hjemme med samme navn, hvor mængden ikke kan sammenlignes (fx stk. og gram)
export function ugensVarer({ plan, varer, iDag, fra, til, rettelser = [] }) {
  const linjer = fordel(behovFra(plan, iDag, til), varer, medRettelser(rettelser))
    .filter((linje) => linje.behov.dato >= fra);

  const samlet = new Map();
  for (const { behov, brugt, mangler, uklare } of linjer) {
    const noegle = noegleFor(behov.navn, behov.enhed);
    if (!samlet.has(noegle)) {
      samlet.set(noegle, { noegle, navn: behov.navn, enhed: behov.enhed, behov: 0, mangler: 0, retter: [], hjemme: [], uklare: [] });
    }
    const post = samlet.get(noegle);
    post.behov = afrund(post.behov + omregn(behov.maengde, behov.enhed, post.enhed));
    post.mangler = afrund(post.mangler + omregn(mangler, behov.enhed, post.enhed));
    if (!post.retter.includes(behov.ret)) post.retter.push(behov.ret);
    for (const { vare, maengde } of brugt) {
      const kendt = post.hjemme.find((h) => h.vare.id === vare.id);
      if (kendt) kendt.maengde = afrund(kendt.maengde + maengde);
      else post.hjemme.push({ vare, maengde });
    }
    for (const vare of uklare) if (!post.uklare.some((u) => u.id === vare.id)) post.uklare.push(vare);
  }
  return [...samlet.values()];
}

// Selve listen.
//   uge:    svaret fra ugensVarer
//   poster: de gemte poster (egne varer og afkrydsninger)
//   til:    den viste uges søndag; kun afkrydsninger fra den uge tæller
// Svar:
//   skalKoebes  varer fra madplanen, der mangler, minus det, der allerede er krydset af
//               (maengde er det, der skal købes; stk. er rundet op til hele)
//   egne        egne varer, der ikke er købt endnu
//   koebt       det, der er krydset af og ikke ryddet væk (nyeste først)
//   hjemme      varer fra madplanen, som helt eller delvist ligger hjemme
export function lavListe({ uge, poster, til }) {
  const afkrydset = poster.filter((post) => post.slags === 'koebt' && post.til === til);
  const egne = poster.filter((post) => post.slags === 'egen');

  const skalKoebes = [];
  for (const vare of uge) {
    if (vare.mangler <= 0) continue;
    const alleredeKoebt = afkrydset
      .filter((post) => post.noegle === vare.noegle)
      .reduce((sum, post) => sum + (omregn(post.maengde, post.enhed, vare.enhed) ?? 0), 0);
    const rest = afrund(vare.mangler - alleredeKoebt);
    // Man kan ikke købe et halvt løg: stk. rundes op til et helt antal.
    if (rest > 0) skalKoebes.push({ ...vare, maengde: vare.enhed === 'stk' ? Math.ceil(rest - 0.0001) : rest });
  }
  skalKoebes.sort((a, b) => a.navn.localeCompare(b.navn, 'da'));

  return {
    skalKoebes,
    egne: egne.filter((post) => !post.koebt).sort((a, b) => (a.oprettet ?? 0) - (b.oprettet ?? 0)),
    koebt: [...afkrydset.filter((post) => !post.skjult), ...egne.filter((post) => post.koebt)]
      .sort((a, b) => (b.koebtTid ?? 0) - (a.koebtTid ?? 0)),
    hjemme: uge.filter((vare) => vare.hjemme.length > 0).sort((a, b) => a.navn.localeCompare(b.navn, 'da')),
  };
}

// Poster, der kan ryddes væk: afkrydsninger fra en uge, der er slut, og egne varer,
// der blev købt for flere dage siden.
export function foraeldede(poster, nu, iDag, dage = 3) {
  const graense = nu - dage * 24 * 60 * 60 * 1000;
  return poster.filter((post) => (post.slags === 'koebt'
    ? post.til < iDag
    : post.koebt && (post.koebtTid ?? 0) < graense));
}

// Retter fra tidligere på ugen, der ikke er markeret som lavet, regnes for spist: det, der blev
// købt til dem, skal ikke tælle som købt til en senere ret. Posterne ændres ikke; svaret er
// en kopi af listen, hvor de brugte afkrydsninger er gjort mindre eller taget ud.
//   mandag: ugens mandag; iDag: dagen i dag
export function efterSpiste(poster, plan, mandag, iDag) {
  const spist = Object.values(plan)
    .filter((dag) => !dag.lavet && dag.id >= mandag && dag.id < iDag)
    .sort((a, b) => a.id.localeCompare(b.id));
  let nu = poster;
  for (const dag of spist) {
    const rettet = brugteAfkrydsninger(nu, dag);
    if (rettet.length === 0) continue;
    nu = nu
      .map((post) => {
        const ny = rettet.find((r) => r.post.id === post.id);
        return ny ? { ...post, maengde: ny.maengde } : post;
      })
      .filter((post) => post.slags !== 'koebt' || post.maengde > 0);
  }
  return nu;
}

// Når en ny vare lægges i fryser eller køleskab, er det, der var krydset af som købt, kommet
// på plads. Ellers ville den tælle to gange: både som købt og som noget, der ligger hjemme.
// Svarer med de afkrydsninger, der skal rettes: { post, maengde } (0 = fjern posten).
// Kan mængderne ikke sammenlignes (stk. og gram), regnes hele afkrydsningen for lagt på plads.
export function lagtPaaPlads(poster, vare, iDag, passerNavn = passer) {
  const rettet = [];
  let rest = vare.maengde;
  for (const post of poster) {
    if (post.slags !== 'koebt' || post.til < iDag || !passerNavn(post.navn, vare.navn)) continue;
    const kanDaekke = omregn(rest, vare.enhed, post.enhed);
    if (kanDaekke === null) {
      rettet.push({ post, maengde: 0 });
      continue;
    }
    const tages = Math.min(post.maengde, kanDaekke);
    if (tages <= 0) continue;
    rest = afrund(rest - omregn(tages, post.enhed, vare.enhed));
    rettet.push({ post, maengde: afrund(post.maengde - tages) });
  }
  return rettet;
}

// Når en ret er lavet, er det, der blev købt til den, brugt. Svarer med de afkrydsninger,
// der skal rettes: { post, maengde } hvor maengde er det, der er tilbage (0 = fjern posten).
//   dag: dagens ret fra madplanen ({ id: datoen, ingredienser })
export function brugteAfkrydsninger(poster, dag) {
  const rettet = [];
  for (const ingrediens of dag.ingredienser) {
    const noegle = noegleFor(ingrediens.navn, ingrediens.enhed);
    let brugt = ingrediens.maengde;
    for (const post of poster) {
      if (post.slags !== 'koebt' || post.noegle !== noegle || post.til < dag.id || brugt <= 0) continue;
      const kendt = rettet.find((r) => r.post.id === post.id);
      const haves = kendt ? kendt.maengde : post.maengde;
      const tages = Math.min(haves, omregn(brugt, ingrediens.enhed, post.enhed) ?? 0);
      if (tages <= 0) continue;
      brugt = afrund(brugt - omregn(tages, post.enhed, ingrediens.enhed));
      if (kendt) kendt.maengde = afrund(haves - tages);
      else rettet.push({ post, maengde: afrund(haves - tages) });
    }
  }
  return rettet;
}
