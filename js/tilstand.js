// Appens data i hukommelsen. Alle ændringer går gennem funktionerne her,
// som gemmer i databasen og giver skærmen besked om at tegne sig igen.
// Er enheden med i en husstand, sendes ændringerne også til de andre enheder.

import * as db from './db.js';
import * as synk from './synk.js';
import { nytStempel } from './synklogik.js';
import { sammeNavn } from './navne.js';
import { foraeldede } from './indkoebslogik.js';
import { iDag } from './dato.js';
import { STANDARD_PERSONER } from './personer.js';
import { medFavorit } from './varekatalog.js';

export const tilstand = {
  varer: [],
  steder: [],          // frysere og køleskabe: { id, navn, slags: 'fryser' | 'koeleskab' }
  retter: [],          // gemte retter: { id, navn, ingredienser: [{ navn, maengde, enhed }], noter, billede, personer }
  plan: {},            // madplanen, én ret pr. dato: { '2026-12-23': { id, navn, ingredienser, lavet } }
  forslagTil: true,    // skal appen foreslå retter?
  personer: STANDARD_PERSONER,   // så mange blev der sidst valgt aftensmad til
  guide: { indkoebSet: false },   // hvor langt man er i vejledningen (gælder kun denne enhed)
  indkoeb: [],         // indkøbslistens gemte poster: egne varer og afkrydsninger (se indkoebslogik.js)
  favoritter: [],      // favoritvarer til indkøbslisten: navne, fx ['Mælk', 'Toiletpapir']
  rettelser: [],       // dine rettelser af, hvad der er samme vare: [{ ingrediens, vare, ens }]
  frysetider: {},      // brugerens rettelser pr. type: { hjortevildt: 12 }
  stregkoder: {},      // det, appen husker om scannede varer: { '5701234…': { navn, enhed, … } }
  sidstSted: null,     // stedet, der sidst blev lagt en vare på
  sidstEksport: null,  // dato for seneste sikkerhedskopi
  vedvarende: null,    // har browseren lovet ikke at rydde data? true / false / null = ukendt
  nyeste: null,        // id på den vare, der sidst blev gemt (så den kan fremhæves)
};

const lyttere = new Set();

export function lyt(funktion) {
  lyttere.add(funktion);
}

export function meld() {
  for (const funktion of lyttere) funktion();
}

export function nytId() {
  return globalThis.crypto?.randomUUID?.()
    ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Gemmer en post, som husstanden er fælles om. Posten får et tidsstempel, så den
// seneste rettelse kan vinde, hvis samme post er rettet på to enheder.
async function gemDelt(lager, post) {
  const medIHusstand = Boolean(synk.deling.kode);
  const { usendt, slettet, ...ren } = post;
  const gemt = await db.ret(lager, post.id, (gammel) => {
    const ny = { ...ren, aendret: nytStempel(gammel) };
    if (medIHusstand) ny.usendt = true;
    return ny;
  });
  synk.sendPost(lager, gemt);
  return gemt;
}

// Fjerner en fælles post. I en husstand bliver der liggende en markering,
// til de andre enheder har fået besked.
async function sletDelt(lager, id) {
  if (!synk.deling.kode) {
    await db.slet(lager, id);
    return;
  }
  const maerke = await db.ret(lager, id, (gammel) => ({ id, slettet: true, aendret: nytStempel(gammel), usendt: true }));
  synk.sendPost(lager, maerke);
}

// Læser alt fra databasen. Kaldes ved opstart, og når andre enheder har ændret noget.
export async function indlaes() {
  const [alleVarer, alleSteder, alleStregkoder, indstillinger, alleRetter, helePlanen] = await Promise.all([
    db.alle('varer'), db.alle('frysere'), db.alle('stregkoder'), db.alle('indstillinger'),
    db.alle('retter'), db.alle('plan'),
  ]);
  const alleIndkoeb = await db.alle('indkoeb');
  const findes = (post) => !post.slettet;
  const varer = alleVarer.filter(findes);
  const steder = alleSteder.filter(findes);
  const stregkoder = alleStregkoder.filter(findes);
  const gemt = Object.fromEntries(indstillinger.map((post) => [post.id, post.vaerdi]));

  // Første gang: opret en fryser og et køleskab. Har appen været brugt før køleskabet
  // kom til, får den ét køleskab føjet til én gang.
  if (!gemt.stederOprettet) {
    const mangler = [];
    if (!steder.some((s) => (s.slags ?? 'fryser') === 'fryser')) mangler.push({ id: 'fryser', navn: 'Fryser', slags: 'fryser', oprettet: Date.now() });
    if (!steder.some((s) => s.slags === 'koeleskab')) mangler.push({ id: 'koeleskab', navn: 'Køleskab', slags: 'koeleskab', oprettet: Date.now() + 1 });
    for (const sted of mangler) await db.gem('frysere', sted);
    steder.push(...mangler);
    await gemIndstilling('stederOprettet', true);
  }

  tilstand.steder = steder
    .map((s) => ({ ...s, slags: s.slags ?? 'fryser' }))
    .sort((a, b) => (a.oprettet ?? 0) - (b.oprettet ?? 0));
  // Ældre varer kalder stedet "fryserId".
  tilstand.varer = varer.map(({ fryserId, ...vare }) => ({ ...vare, stedId: vare.stedId ?? fryserId }));
  tilstand.stregkoder = Object.fromEntries(stregkoder.map(({ id, aendret, usendt, ...rest }) => [id, rest]));
  tilstand.retter = alleRetter.filter(findes).sort((a, b) => a.navn.localeCompare(b.navn, 'da'));
  tilstand.plan = Object.fromEntries(helePlanen.filter(findes).map((dag) => [dag.id, dag]));
  tilstand.forslagTil = gemt.forslagTil ?? true;
  tilstand.personer = gemt.personer ?? STANDARD_PERSONER;
  tilstand.guide = { indkoebSet: false, ...gemt.guide };
  tilstand.rettelser = gemt.rettelser ?? [];
  tilstand.favoritter = gemt.favoritter ?? [];
  // Afkrydsninger fra en indkøbstur for flere dage siden ryddes væk.
  const indkoeb = alleIndkoeb.filter(findes);
  const gamle = foraeldede(indkoeb, Date.now(), iDag());
  for (const post of gamle) await sletDelt('indkoeb', post.id);
  tilstand.indkoeb = indkoeb.filter((post) => !gamle.includes(post));
  tilstand.frysetider = gemt.frysetider ?? {};
  tilstand.sidstSted = gemt.sidstSted ?? null;
  tilstand.sidstEksport = gemt.sidstEksport ?? null;
  meld();
}

// Indstillinger, der kun gælder denne enhed.
async function gemIndstilling(id, vaerdi) {
  await db.gem('indstillinger', { id, vaerdi });
}

// --- Varer ---

export async function gemVare(nyVare) {
  const vare = await gemDelt('varer', nyVare);
  const plads = tilstand.varer.findIndex((v) => v.id === vare.id);
  if (plads === -1) tilstand.varer.push(vare);
  else tilstand.varer[plads] = vare;
  tilstand.nyeste = vare.id;
  if (vare.stedId !== tilstand.sidstSted) {
    tilstand.sidstSted = vare.stedId;
    await gemIndstilling('sidstSted', vare.stedId);
  }
  meld();
  return vare;
}

// Fjerner varen og giver den tilbage, så handlingen kan fortrydes med gemVare.
export async function fjernVare(id) {
  const vare = tilstand.varer.find((v) => v.id === id);
  if (!vare) return null;
  await sletDelt('varer', id);
  tilstand.varer = tilstand.varer.filter((v) => v.id !== id);
  meld();
  return vare;
}

// --- Steder (frysere og køleskabe) ---

// Stedet, en vare ligger på. Peger varen på et sted, der ikke findes, bruges det første.
export function stedFor(vare) {
  return tilstand.steder.find((s) => s.id === vare.stedId) ?? tilstand.steder[0];
}

// Stedet skrevet i en sætning: "fryseren" eller "køleskabet", når der kun er ét
// af slagsen; ellers stedets eget navn ("Kummefryser").
export function stedTekst(sted) {
  const eneste = tilstand.steder.filter((s) => s.slags === sted.slags).length === 1;
  if (!eneste) return sted.navn;
  return sted.slags === 'koeleskab' ? 'køleskabet' : 'fryseren';
}

export function slagsFor(vare) {
  return stedFor(vare).slags;
}

export function antalPaaSted(stedId) {
  return tilstand.varer.filter((v) => stedFor(v).id === stedId).length;
}

// Stedet, en ny vare foreslås lagt på: det ønskede, ellers det sidst brugte.
export function foreslaaetSted(oensket) {
  return tilstand.steder.find((s) => s.id === oensket)
    ?? tilstand.steder.find((s) => s.id === tilstand.sidstSted)
    ?? tilstand.steder[0];
}

export async function tilfoejSted(navn, slags) {
  const sted = await gemDelt('frysere', { id: nytId(), navn, slags, oprettet: Date.now() });
  tilstand.steder.push(sted);
  meld();
  return sted;
}

export async function omdoebSted(id, navn) {
  const sted = tilstand.steder.find((s) => s.id === id);
  if (!sted) return;
  sted.navn = navn;
  Object.assign(sted, await gemDelt('frysere', sted));
  meld();
}

// Kun tomme steder kan fjernes, og der skal altid være mindst ét.
export async function fjernSted(id) {
  if (tilstand.steder.length <= 1 || antalPaaSted(id) > 0) return false;
  await sletDelt('frysere', id);
  tilstand.steder = tilstand.steder.filter((s) => s.id !== id);
  meld();
  return true;
}

// --- Madplan og retter ---

// Sætter en ret på en dag (én ret pr. dag). ret: { navn, ingredienser, noter?, personer?, lavet? }
// Mængderne er dem, der skal bruges den dag, til så mange personer.
export async function saetPlan(dato, ret) {
  const dag = await gemDelt('plan', {
    id: dato,
    navn: ret.navn,
    ingredienser: ret.ingredienser.map(({ navn, maengde, enhed }) => ({ navn, maengde, enhed })),
    noter: (ret.noter ?? '').trim(),
    personer: ret.personer ?? STANDARD_PERSONER,
    lavet: Boolean(ret.lavet),
  });
  tilstand.plan = { ...tilstand.plan, [dato]: dag };
  meld();
  return dag;
}

// Tager retten af dagen og giver den tilbage, så det kan fortrydes med saetPlan.
export async function rydPlan(dato) {
  const dag = tilstand.plan[dato];
  if (!dag) return null;
  await sletDelt('plan', dato);
  const { [dato]: fjernet, ...resten } = tilstand.plan;
  tilstand.plan = resten;
  meld();
  return dag;
}

// Gemmer en ret under "Dine retter", så den kan vælges igen. Findes navnet allerede,
// får retten de nye ingredienser. Noterne ("sådan laver jeg den") bliver stående,
// medmindre der følger nye med.
export async function huskRet(navn, ingredienser, noter, billede, personer) {
  const kendt = tilstand.retter.find((ret) => sammeNavn(ret.navn, navn));
  return gemRet({
    id: kendt?.id, navn: kendt?.navn ?? navn, ingredienser,
    noter: noter ?? kendt?.noter, billede: billede ?? kendt?.billede, personer,
  });
}

// Dit eget billede af en ret (som tekst, se js/billede.js), eller '' hvis der ikke er noget.
export function billedeAf(navn) {
  return tilstand.retter.find((ret) => sammeNavn(ret.navn, navn))?.billede || '';
}

// Gemmer en af dine egne retter. Med id rettes den ret (også navnet); uden id oprettes en ny.
// personer: hvor mange ingredienserne rækker til.
export async function gemRet({ id, navn, ingredienser, noter, billede, personer }) {
  const kendt = tilstand.retter.find((ret) => ret.id === id);
  const ret = await gemDelt('retter', {
    ...(kendt ?? { id: nytId(), oprettet: Date.now() }),
    navn: navn.trim(),
    ingredienser: ingredienser.map((i) => ({ navn: i.navn, maengde: i.maengde, enhed: i.enhed })),
    noter: (noter ?? '').trim(),
    billede: billede ?? '',
    personer: personer ?? STANDARD_PERSONER,
  });
  tilstand.retter = [...tilstand.retter.filter((r) => r.id !== ret.id), ret]
    .sort((a, b) => a.navn.localeCompare(b.navn, 'da'));
  meld();
  return ret;
}

export async function fjernRet(id) {
  await sletDelt('retter', id);
  tilstand.retter = tilstand.retter.filter((ret) => ret.id !== id);
  meld();
}

// Vejledningen: { indkoebSet: true } husker, at indkøbslisten er set.
export async function saetGuide(aendring) {
  tilstand.guide = { ...tilstand.guide, ...aendring };
  meld();   // skærmen først, så knappen virker med det samme
  await gemIndstilling('guide', tilstand.guide);
}

// Hvor mange husstanden normalt laver mad til. Deles med de andre enheder.
export async function saetPersoner(antal) {
  tilstand.personer = antal;
  meld();
  await gemDelt('indstillinger', { id: 'personer', vaerdi: antal });
}

export async function saetForslagTil(til) {
  await gemIndstilling('forslagTil', til);
  tilstand.forslagTil = til;
  meld();
}

// --- Indkøb ---

// Gemmer en post på indkøbslisten (en egen vare eller en afkrydsning).
export async function gemIndkoeb(post) {
  const gemt = await gemDelt('indkoeb', post);
  tilstand.indkoeb = [...tilstand.indkoeb.filter((p) => p.id !== gemt.id), gemt];
  meld();
  return gemt;
}

// Fjerner en post og giver den tilbage, så det kan fortrydes med gemIndkoeb.
export async function fjernIndkoeb(id) {
  const post = tilstand.indkoeb.find((p) => p.id === id);
  if (!post) return null;
  await sletDelt('indkoeb', id);
  tilstand.indkoeb = tilstand.indkoeb.filter((p) => p.id !== id);
  meld();
  return post;
}

// Gør en vare til favorit (til = true) eller tager den af favoritterne. Deles med de andre enheder.
export async function saetFavorit(navn, til) {
  tilstand.favoritter = medFavorit(tilstand.favoritter, navn, til);
  meld();
  await gemDelt('indstillinger', { id: 'favoritter', vaerdi: tilstand.favoritter });
}

// Husker, at to navne er (eller ikke er) samme vare. En ny rettelse for samme par erstatter den gamle.
export async function saetRettelse(rettelse) {
  const erSammePar = (r) => sammeNavn(r.ingrediens, rettelse.ingrediens) && sammeNavn(r.vare, rettelse.vare);
  await gemRettelser([...tilstand.rettelser.filter((r) => !erSammePar(r)), rettelse]);
}

export async function fjernRettelse(rettelse) {
  const erSammePar = (r) => sammeNavn(r.ingrediens, rettelse.ingrediens) && sammeNavn(r.vare, rettelse.vare);
  await gemRettelser(tilstand.rettelser.filter((r) => !erSammePar(r)));
}

async function gemRettelser(rettelser) {
  await gemDelt('indstillinger', { id: 'rettelser', vaerdi: rettelser });
  tilstand.rettelser = rettelser;
  meld();
}

// --- Stregkoder ---

// Husker, hvad en scannet vare hedder, så den kendes næste gang, også uden net.
export async function huskStregkode(kode, oplysninger) {
  await gemDelt('stregkoder', { id: kode, ...oplysninger });
  tilstand.stregkoder[kode] = oplysninger;
}

// --- Indstillinger ---

// maaneder = null fjerner rettelsen, så typen igen bruger startværdien.
export async function saetFrysetid(typeId, maaneder) {
  const ny = { ...tilstand.frysetider };
  if (maaneder == null) delete ny[typeId];
  else ny[typeId] = maaneder;
  tilstand.frysetider = ny;   // før der ventes, så to rettelser lige efter hinanden begge kommer med
  meld();
  await gemDelt('indstillinger', { id: 'frysetider', vaerdi: ny });
}

export async function noterEksport(dato) {
  await gemIndstilling('sidstEksport', dato);
  tilstand.sidstEksport = dato;
  meld();
}
