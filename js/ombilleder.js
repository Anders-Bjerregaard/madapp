// Om billederne: hvem der har taget fotoet af hver ret, og på hvilke vilkår det må bruges.

import { RETBILLEDER, MAPPE } from './data/retbilleder.js';
import { h, aabnArk } from './ui.js';

export function aabnOmBilleder() {
  const link = (adresse, tekst) => h('a', { href: adresse, target: '_blank', rel: 'noopener noreferrer' }, tekst);
  aabnArk({
    titel: 'Om billederne',
    klasse: 'hoej',
    indhold: [
      h('p', { class: 'hjaelp' },
        'Billederne af appens retter kommer fra Wikimedia Commons, hvor fotograferne har givet lov til, at de bruges, når de bliver nævnt. Billederne er beskåret og gjort mindre. Dine egne billeder er ikke med her.'),
      h('ul', { class: 'kort kreditliste' }, Object.entries(RETBILLEDER).map(([ret, billede]) =>
        h('li', null,
          h('img', { src: MAPPE + billede.fil, alt: '', loading: 'lazy' }),
          h('span', { class: 'vare-tekst' },
            h('span', { class: 'vare-navn' }, ret),
            h('span', { class: 'vare-detalje' }, `Foto: ${billede.fotograf}`),
            h('span', { class: 'vare-detalje' },
              billede.licensurl ? link(billede.licensurl, billede.licens) : billede.licens, ' · ', link(billede.kilde, 'Se originalen')))))),
    ],
  });
}
