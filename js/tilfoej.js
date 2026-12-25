// De to måder at lægge en vare ind på: skriv selv eller scan stregkoden.
// Bruges både fra forsiden og fra listen over varer.

import { tilstand, gemVare, fjernVare, stedFor, stedTekst } from './tilstand.js';
import { aabnVareark } from './vareark.js';
import { aabnScanner } from './scan.js';
import { slaaOp } from './stregkode.js';
import { iDag } from './dato.js';
import { toast, enAdGangen } from './ui.js';

export function skrivVare(stedId) {
  aabnVareark(null, { stedId });
}

export function scanVare(stedId) {
  // Én scanning ad gangen, også mens varen slås op.
  return enAdGangen('scan', async () => {
    const svar = await aabnScanner();
    if (!svar) return;
    if (svar.selv) {
      aabnVareark(null, { stedId });
      return;
    }
    // Opslaget kan tage nogle sekunder på et langsomt net. Vis, at der sker noget.
    const venter = tilstand.stregkoder[svar.kode] ? null : toast('Slår varen op …', { varighed: 9000 });
    const forslag = await slaaOp(svar.kode, tilstand.stregkoder);
    venter?.remove();
    aabnVareark(null, { stedId, forslag, stregkode: svar.kode, vedScanNaeste: scanVare });
  });
}

export async function markerBrugt(vare) {
  await fjernVare(vare.id);
  toast(`${vare.navn} er markeret som brugt`, { fortryd: () => gemVare(vare) });
}

// Tager en vare op af fryseren og lægger den i køleskabet til optøning.
export async function flytTilKoeleskab(vare) {
  const koeleskab = tilstand.steder.find((s) => s.slags === 'koeleskab');
  if (!koeleskab || stedFor(vare).slags !== 'fryser') return;
  await gemVare({ ...vare, stedId: koeleskab.id, frosset: iDag(), maaneder: null, holdbar: null });
  toast(`${vare.navn} er flyttet til ${stedTekst(koeleskab)}`, { fortryd: () => gemVare(vare) });
}
