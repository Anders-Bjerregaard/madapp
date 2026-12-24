// Billeder af dine retter. Et billede fra kameraet fylder flere megabyte, så det gøres
// mindre, før det gemmes sammen med retten (som en JPEG skrevet som tekst).

export const STOERSTE_TEKST = 400_000;   // så mange tegn må det gemte billede højst fylde (ca. 300 kB)

// Der prøves fra toppen, til billedet er lille nok: [længste side i punkter, kvalitet].
const TRIN = [[1000, 0.82], [1000, 0.7], [800, 0.7], [640, 0.6]];

// Mål for et billede, der højst må være "stoerst" på den længste led. Små billeder gøres ikke større.
export function tilpasMaal(bredde, hoejde, stoerst) {
  const faktor = Math.min(1, stoerst / Math.max(bredde, hoejde));
  return { bredde: Math.max(1, Math.round(bredde * faktor)), hoejde: Math.max(1, Math.round(hoejde * faktor)) };
}

// Læser en billedfil og giver et lille billede tilbage. Kaster en fejl, hvis filen ikke er et billede.
export async function lilleBillede(fil) {
  const adresse = URL.createObjectURL(fil);
  try {
    const billede = new Image();
    billede.src = adresse;
    await billede.decode();
    let tekst = '';
    for (const [side, kvalitet] of TRIN) {
      const maal = tilpasMaal(billede.naturalWidth, billede.naturalHeight, side);
      const laerred = document.createElement('canvas');
      laerred.width = maal.bredde;
      laerred.height = maal.hoejde;
      const tegning = laerred.getContext('2d');
      tegning.fillStyle = '#fff';   // gennemsigtige billeder får hvid baggrund
      tegning.fillRect(0, 0, maal.bredde, maal.hoejde);
      tegning.drawImage(billede, 0, 0, maal.bredde, maal.hoejde);
      tekst = laerred.toDataURL('image/jpeg', kvalitet);
      if (tekst.length <= STOERSTE_TEKST) break;
    }
    if (!tekst.startsWith('data:image/jpeg')) throw new Error('Billedet kunne ikke laves om');
    return tekst;
  } finally {
    URL.revokeObjectURL(adresse);
  }
}
