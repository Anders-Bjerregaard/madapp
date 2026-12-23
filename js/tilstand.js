// Appens data i hukommelsen. Alle ændringer går gennem funktionerne her,
// som gemmer i databasen og giver skærmen besked om at tegne sig igen.

import * as db from './db.js';

export const tilstand = {
  varer: [],
  steder: [],          // frysere og køleskabe: { id, navn, slags: 'fryser' | 'koeleskab' }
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

export async function indlaes() {
  const [varer, steder, stregkoder, indstillinger] = await Promise.all([
    db.alle('varer'), db.alle('frysere'), db.alle('stregkoder'), db.alle('indstillinger'),
  ]);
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
  tilstand.stregkoder = Object.fromEntries(stregkoder.map(({ id, ...rest }) => [id, rest]));
  tilstand.frysetider = gemt.frysetider ?? {};
  tilstand.sidstSted = gemt.sidstSted ?? null;
  tilstand.sidstEksport = gemt.sidstEksport ?? null;
  meld();
}

async function gemIndstilling(id, vaerdi) {
  await db.gem('indstillinger', { id, vaerdi });
}

// --- Varer ---

export async function gemVare(vare) {
  await db.gem('varer', vare);
  const plads = tilstand.varer.findIndex((v) => v.id === vare.id);
  if (plads === -1) tilstand.varer.push(vare);
  else tilstand.varer[plads] = vare;
  tilstand.nyeste = vare.id;
  if (vare.stedId !== tilstand.sidstSted) {
    tilstand.sidstSted = vare.stedId;
    await gemIndstilling('sidstSted', vare.stedId);
  }
  meld();
}

// Fjerner varen og giver den tilbage, så handlingen kan fortrydes med gemVare.
export async function fjernVare(id) {
  const vare = tilstand.varer.find((v) => v.id === id);
  if (!vare) return null;
  await db.slet('varer', id);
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
  const sted = { id: nytId(), navn, slags, oprettet: Date.now() };
  await db.gem('frysere', sted);
  tilstand.steder.push(sted);
  meld();
  return sted;
}

export async function omdoebSted(id, navn) {
  const sted = tilstand.steder.find((s) => s.id === id);
  if (!sted) return;
  sted.navn = navn;
  await db.gem('frysere', sted);
  meld();
}

// Kun tomme steder kan fjernes, og der skal altid være mindst ét.
export async function fjernSted(id) {
  if (tilstand.steder.length <= 1 || antalPaaSted(id) > 0) return false;
  await db.slet('frysere', id);
  tilstand.steder = tilstand.steder.filter((s) => s.id !== id);
  meld();
  return true;
}

// --- Stregkoder ---

// Husker, hvad en scannet vare hedder, så den kendes næste gang, også uden net.
export async function huskStregkode(kode, oplysninger) {
  await db.gem('stregkoder', { id: kode, ...oplysninger });
  tilstand.stregkoder[kode] = oplysninger;
}

// --- Indstillinger ---

// maaneder = null fjerner rettelsen, så typen igen bruger startværdien.
export async function saetFrysetid(typeId, maaneder) {
  const ny = { ...tilstand.frysetider };
  if (maaneder == null) delete ny[typeId];
  else ny[typeId] = maaneder;
  await gemIndstilling('frysetider', ny);
  tilstand.frysetider = ny;
  meld();
}

export async function noterEksport(dato) {
  await gemIndstilling('sidstEksport', dato);
  tilstand.sidstEksport = dato;
  meld();
}
