// Appens data i hukommelsen. Alle ændringer går gennem funktionerne her,
// som gemmer i databasen og giver skærmen besked om at tegne sig igen.

import * as db from './db.js';

export const tilstand = {
  varer: [],
  frysere: [],
  frysetider: {},      // brugerens rettelser pr. type: { hjortevildt: 12 }
  sidstEksport: null,  // dato for seneste sikkerhedskopi
  vedvarende: null,    // har browseren lovet ikke at rydde data? true / false / null = ukendt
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
  const [varer, frysere, indstillinger] = await Promise.all([
    db.alle('varer'), db.alle('frysere'), db.alle('indstillinger'),
  ]);
  const gemt = Object.fromEntries(indstillinger.map((post) => [post.id, post.vaerdi]));

  if (frysere.length === 0) {
    const foerste = { id: nytId(), navn: 'Fryser', oprettet: Date.now() };
    await db.gem('frysere', foerste);
    frysere.push(foerste);
  }
  frysere.sort((a, b) => (a.oprettet ?? 0) - (b.oprettet ?? 0));

  tilstand.varer = varer;
  tilstand.frysere = frysere;
  tilstand.frysetider = gemt.frysetider ?? {};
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

// --- Frysere ---

// Fryseren, en vare ligger i. Peger varen på en fryser, der ikke findes, bruges den første.
export function fryserFor(vare) {
  return tilstand.frysere.find((f) => f.id === vare.fryserId) ?? tilstand.frysere[0];
}

export function antalIFryser(fryserId) {
  return tilstand.varer.filter((v) => fryserFor(v).id === fryserId).length;
}

export async function tilfoejFryser(navn) {
  const fryser = { id: nytId(), navn, oprettet: Date.now() };
  await db.gem('frysere', fryser);
  tilstand.frysere.push(fryser);
  meld();
  return fryser;
}

export async function omdoebFryser(id, navn) {
  const fryser = tilstand.frysere.find((f) => f.id === id);
  if (!fryser) return;
  fryser.navn = navn;
  await db.gem('frysere', fryser);
  meld();
}

// Kun tomme frysere kan fjernes, og der skal altid være mindst én.
export async function fjernFryser(id) {
  if (tilstand.frysere.length <= 1 || antalIFryser(id) > 0) return false;
  await db.slet('frysere', id);
  tilstand.frysere = tilstand.frysere.filter((f) => f.id !== id);
  meld();
  return true;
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
