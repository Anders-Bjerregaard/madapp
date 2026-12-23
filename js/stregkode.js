// Opslag af en stregkode: først det, appen selv husker, ellers Open Food Facts.
// Det eneste, der sendes ud af appen, er selve stregkoden.

const ADRESSE = 'https://world.openfoodfacts.org/api/v2/product/';
const FELTER = 'product_name,product_name_da,generic_name_da,brands,quantity,product_quantity,product_quantity_unit';
const VENT_MS = 7000;

// "500 g", "1,5 kg", "0.5 l", "330 ml", "70 cl" -> { maengde, enhed }. Ellers null.
export function laesMaengde(tekst) {
  const fund = String(tekst ?? '').toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|l)\b/);
  if (!fund) return null;
  const tal = Number(fund[1].replace(',', '.'));
  if (!(tal > 0)) return null;
  const afrund = (n) => Math.round(n * 1000) / 1000;
  switch (fund[2]) {
    case 'kg': return { maengde: tal, enhed: 'kg' };
    case 'g': return { maengde: tal, enhed: 'g' };
    case 'l': return { maengde: tal, enhed: 'l' };
    case 'dl': return { maengde: afrund(tal / 10), enhed: 'l' };
    case 'cl': return { maengde: afrund(tal / 100), enhed: 'l' };
    case 'ml': return { maengde: afrund(tal / 1000), enhed: 'l' };
    default: return null;
  }
}

// Gør svaret fra Open Food Facts til { navn, maengde, enhed }. Giver null, hvis
// varen ikke findes, eller der ikke står et navn.
export function laesProdukt(svar) {
  const produkt = svar?.product;
  if (!svar || svar.status !== 1 || !produkt) return null;
  const navn = [produkt.product_name_da, produkt.product_name, produkt.generic_name_da]
    .map((n) => String(n ?? '').trim())
    .find(Boolean);
  if (!navn) return null;
  const maengde = laesMaengde(produkt.quantity)
    ?? laesMaengde(`${produkt.product_quantity ?? ''} ${produkt.product_quantity_unit ?? ''}`);
  return { navn: navn[0].toUpperCase() + navn.slice(1), ...(maengde ?? {}) };
}

// Slår en kode op. Svaret har altid et felt "kilde":
//   'husket'  = du har selv givet varen et navn før
//   'net'     = fundet i Open Food Facts
//   'ukendt'  = findes ikke i Open Food Facts
//   'offline' = der er ikke net, eller opslaget svarede ikke
export async function slaaOp(kode, husket = {}, hent = globalThis.fetch) {
  if (husket[kode]) return { kilde: 'husket', ...husket[kode] };
  const afbryder = new AbortController();
  const frist = setTimeout(() => afbryder.abort(), VENT_MS);
  try {
    const svar = await hent(`${ADRESSE}${encodeURIComponent(kode)}?fields=${FELTER}`, { signal: afbryder.signal });
    const produkt = laesProdukt(await svar.json());
    return produkt ? { kilde: 'net', ...produkt } : { kilde: 'ukendt' };
  } catch {
    return { kilde: 'offline' };
  } finally {
    clearTimeout(frist);
  }
}
