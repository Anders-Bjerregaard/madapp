// Scanner: viser kameraet og finder en stregkode i billedet.
//
// Bruger browserens egen stregkodelæser, når den findes og kan læse varekoder.
// Det kan Safari på iPhone ikke, så der hentes et bibliotek (ZXing), som ligger
// i appen selv (js/vendor/barcode) og derfor også virker uden net.

import { h, aabnArk } from './ui.js';

const VAREKODER = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
const PAUSE_MS = 140;

let bibliotek;

async function hentLaeser(formater) {
  if ('BarcodeDetector' in globalThis) {
    try {
      const kan = await globalThis.BarcodeDetector.getSupportedFormats();
      if (formater.every((f) => kan.includes(f))) return new globalThis.BarcodeDetector({ formats: formater });
    } catch { /* brug biblioteket i stedet */ }
  }
  bibliotek ??= import('./vendor/barcode/ponyfill.js').then((modul) => {
    const wasm = new URL('./vendor/barcode/zxing_reader.wasm', import.meta.url).href;
    modul.prepareZXingModule({
      overrides: { locateFile: (fil, mappe) => (fil.endsWith('.wasm') ? wasm : mappe + fil) },
      fireImmediately: true,
    });
    return modul;
  });
  const { BarcodeDetector } = await bibliotek;
  return new BarcodeDetector({ formats: formater });
}

function kameraFejl(fejl) {
  if (fejl?.name === 'NotAllowedError') return 'Appen har ikke fået lov til at bruge kameraet. Giv adgang i telefonens indstillinger, eller skriv varen selv.';
  if (fejl?.name === 'NotFoundError' || fejl?.name === 'OverconstrainedError') return 'Der blev ikke fundet et kamera på denne enhed.';
  if (!navigator.mediaDevices?.getUserMedia) return 'Kameraet kan ikke bruges her. Appen skal åbnes via https.';
  return 'Kameraet kunne ikke startes. Prøv igen, eller skriv varen selv.';
}

// Åbner scanneren. Giver:
//   { kode: '5701234567890' }  når en stregkode er læst
//   { selv: true }             når brugeren hellere vil skrive selv
//   null                       når scanneren lukkes uden resultat
export function aabnScanner({ formater = VAREKODER, titel = 'Scan stregkode', hjaelp = 'Hold stregkoden inden for rammen', selvTekst = 'Skriv varen selv' } = {}) {
  return new Promise((resolve) => {
    let resultat = null;
    let aktiv = true;
    let stroem;

    const video = h('video', { playsinline: true, muted: true, autoplay: true });
    video.muted = true;
    const status = h('p', { class: 'scan-status', role: 'status' }, 'Starter kameraet …');
    const indhold = h('div', { class: 'scan' },
      h('div', { class: 'scan-billede' }, video, h('div', { class: 'scan-ramme', 'aria-hidden': 'true' })),
      status,
      h('button', { type: 'button', class: 'knap lys', onclick: () => { resultat = { selv: true }; ark.luk(); } }, selvTekst));

    const ark = aabnArk({ titel, indhold, klasse: 'scanner' });
    ark.lukket.then(() => {
      aktiv = false;
      stroem?.getTracks().forEach((spor) => spor.stop());
      resolve(resultat);
    });

    (async () => {
      let laeser;
      try {
        // Læseren hentes imens. Kameraet gemmes for sig, så det kan slukkes, selv om læseren fejler.
        const laeserKlar = hentLaeser(formater);
        laeserKlar.catch(() => {});
        stroem = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        laeser = await laeserKlar;
      } catch (fejl) {
        stroem?.getTracks().forEach((spor) => spor.stop());
        status.textContent = kameraFejl(fejl);
        status.classList.add('fejlet');
        return;
      }
      if (!aktiv) {
        stroem.getTracks().forEach((spor) => spor.stop());
        return;
      }
      video.srcObject = stroem;
      await video.play().catch(() => {});
      status.textContent = hjaelp;

      while (aktiv) {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          try {
            const fund = await laeser.detect(video);
            const kode = fund.find((f) => f.rawValue)?.rawValue;
            if (kode && aktiv) {
              resultat = { kode };
              ark.luk();
              return;
            }
          } catch { /* et enkelt billede, der ikke kunne læses, betyder ikke noget */ }
        }
        await new Promise((r) => setTimeout(r, PAUSE_MS));
      }
    })();
  });
}
