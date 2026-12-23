// Idéer til aftensmad, som appen kan foreslå, før du har gemt dine egne retter.
// Mængderne er et udgangspunkt til cirka 4 personer; ret dem, når retten er sat på en dag.
// Krydderier, olie, salt og den slags er ikke med.
//
// Hver idé: [navn, billede, ingredienser, ekstra søgeord]
// En ingrediens: [navn, mængde, enhed] med enhederne fra enheder.js (stk, g, kg, l, portioner).
// Ekstra søgeord er varer, retten også kan laves af (fx "dyrekølle" til vildtgryde).

const LISTE = [
  ['Lasagne', '🍝', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['hakkede tomater', 2, 'stk'], ['lasagneplader', 250, 'g'], ['mælk', 0.5, 'l'], ['revet ost', 150, 'g']]],
  ['Spaghetti med kødsovs', '🍝', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['gulerødder', 2, 'stk'], ['hakkede tomater', 2, 'stk'], ['spaghetti', 400, 'g']]],
  ['Frikadeller med kartofler', '🥔', [['hakket svinekød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['kartofler', 1, 'kg']], ['hakket kalv og flæsk']],
  ['Hakkebøf med bløde løg', '🥩', [['hakket oksekød', 500, 'g'], ['løg', 4, 'stk'], ['kartofler', 1, 'kg']]],
  ['Boller i karry', '🍛', [['hakket svinekød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['ris', 300, 'g'], ['mælk', 0.5, 'l']]],
  ['Chili con carne', '🌶️', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['kidneybønner', 2, 'stk'], ['hakkede tomater', 2, 'stk'], ['ris', 300, 'g']]],
  ['Tacos', '🌮', [['hakket oksekød', 500, 'g'], ['tacoskaller', 12, 'stk'], ['salat', 1, 'stk'], ['tomater', 3, 'stk'], ['revet ost', 150, 'g']]],
  ['Burgere', '🍔', [['hakket oksekød', 500, 'g'], ['burgerboller', 4, 'stk'], ['salat', 1, 'stk'], ['tomater', 2, 'stk'], ['løg', 1, 'stk']]],
  ['Karbonader med ærter og gulerødder', '🥕', [['hakket svinekød', 500, 'g'], ['ærter', 300, 'g'], ['gulerødder', 4, 'stk'], ['kartofler', 1, 'kg']]],
  ['Forloren hare', '🥓', [['hakket svinekød', 600, 'g'], ['bacon', 150, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']]],
  ['Kylling i karry', '🍛', [['kyllingebryst', 500, 'g'], ['løg', 1, 'stk'], ['kokosmælk', 1, 'stk'], ['ris', 300, 'g']], ['kylling']],
  ['Ovnstegt kylling med kartofler', '🍗', [['hel kylling', 1, 'stk'], ['kartofler', 1, 'kg'], ['gulerødder', 4, 'stk']], ['kyllingelår', 'kyllingeoverlår']],
  ['Wok med kylling', '🥡', [['kyllingebryst', 400, 'g'], ['wokgrøntsager', 500, 'g'], ['nudler', 250, 'g']], ['kylling']],
  ['Tarteletter med høns i asparges', '🥧', [['kylling', 400, 'g'], ['tarteletter', 10, 'stk'], ['asparges', 1, 'stk'], ['mælk', 0.5, 'l']]],
  ['Stegt flæsk med persillesovs', '🥓', [['stegeflæsk', 600, 'g'], ['kartofler', 1, 'kg'], ['mælk', 0.5, 'l'], ['persille', 1, 'stk']]],
  ['Flæskesteg', '🐖', [['flæskesteg', 1.5, 'kg'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk']]],
  ['Koteletter i fad', '🍖', [['koteletter', 4, 'stk'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['ris', 300, 'g']]],
  ['Mørbradgryde', '🍲', [['svinemørbrad', 500, 'g'], ['bacon', 150, 'g'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['ris', 300, 'g']]],
  ['Pasta carbonara', '🍝', [['spaghetti', 400, 'g'], ['bacon', 200, 'g'], ['æg', 3, 'stk'], ['parmesan', 100, 'g']]],
  ['Æggekage med bacon', '🍳', [['æg', 8, 'stk'], ['bacon', 200, 'g'], ['tomater', 2, 'stk'], ['rugbrød', 1, 'stk']]],
  ['Biksemad', '🍳', [['kartofler', 800, 'g'], ['løg', 2, 'stk'], ['æg', 4, 'stk']], ['rester', 'steg']],
  ['Hotdogs', '🌭', [['pølser', 8, 'stk'], ['pølsebrød', 8, 'stk'], ['ristede løg', 1, 'stk']]],
  ['Vildtgryde', '🦌', [['vildtkød', 600, 'g'], ['bacon', 100, 'g'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']], ['dyrekølle', 'dyrebov', 'hjort', 'krondyr', 'rådyr', 'dådyr', 'vildsvin']],
  ['Dyresteg med flødekartofler', '🦌', [['dyrekølle', 1.2, 'kg'], ['kartofler', 1, 'kg'], ['fløde', 0.5, 'l'], ['tyttebær', 1, 'stk']], ['dyreryg', 'dyresteg', 'krondyr', 'rådyr', 'dådyr', 'hjort']],
  ['Andesteg', '🦆', [['and', 1, 'stk'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk'], ['æbler', 3, 'stk']], ['gråand', 'andebryst']],
  ['Fasan i flødesovs', '🦆', [['fasan', 2, 'stk'], ['bacon', 100, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']], ['agerhøne', 'due']],
  ['Gullasch', '🍲', [['oksekød i tern', 600, 'g'], ['løg', 2, 'stk'], ['peberfrugt', 2, 'stk'], ['hakkede tomater', 1, 'stk'], ['kartofler', 1, 'kg']], ['okseklump', 'gullasch']],
  ['Laks med kartofler og broccoli', '🐟', [['laks', 500, 'g'], ['kartofler', 800, 'g'], ['broccoli', 1, 'stk']]],
  ['Fiskefrikadeller', '🐟', [['fiskefars', 500, 'g'], ['kartofler', 1, 'kg'], ['remoulade', 1, 'stk']]],
  ['Stegt fisk med persillesovs', '🐟', [['fiskefilet', 600, 'g'], ['kartofler', 1, 'kg'], ['mælk', 0.5, 'l'], ['persille', 1, 'stk']], ['rødspætte', 'torsk', 'sej']],
  ['Tomatsuppe', '🍅', [['hakkede tomater', 3, 'stk'], ['løg', 1, 'stk'], ['fløde', 0.25, 'l'], ['brød', 1, 'stk']]],
  ['Kartoffel-porre-suppe', '🥣', [['kartofler', 600, 'g'], ['porrer', 3, 'stk'], ['bacon', 100, 'g'], ['fløde', 0.25, 'l']]],
  ['Grøntsagssuppe', '🥣', [['gulerødder', 4, 'stk'], ['kartofler', 400, 'g'], ['porrer', 2, 'stk'], ['løg', 1, 'stk']]],
  ['Pizza', '🍕', [['pizzadej', 2, 'stk'], ['tomatsauce', 1, 'stk'], ['revet ost', 200, 'g'], ['skinke', 150, 'g']]],
  ['Pandekager', '🥞', [['mel', 250, 'g'], ['mælk', 0.5, 'l'], ['æg', 3, 'stk']]],
  ['Risengrød', '🥣', [['grødris', 250, 'g'], ['mælk', 1.5, 'l'], ['smør', 50, 'g']]],
];

export const IDEER = LISTE.map(([navn, ikon, ingredienser, soeg = []]) => ({
  id: `ide-${navn.toLowerCase().replace(/[^a-zæøå]+/g, '-')}`,
  navn,
  ikon,
  ingredienser: ingredienser.map(([ingrediens, maengde, enhed]) => ({ navn: ingrediens, maengde, enhed })),
  soeg,
}));

// Billedet til en ret, du selv har skrevet: gættet ud fra navnet.
const BILLEDER = [
  [['lasagne', 'pasta', 'spaghetti', 'carbonara', 'kødsovs'], '🍝'], [['pizza'], '🍕'], [['burger'], '🍔'], [['taco', 'tortilla', 'wrap'], '🌮'],
  [['suppe'], '🥣'], [['karry', 'curry', 'gryde', 'gullasch'], '🍲'], [['kylling', 'høns'], '🍗'], [['fisk', 'laks', 'torsk', 'rødspætte', 'sild'], '🐟'],
  [['dyr', 'vildt', 'hjort'], '🦌'], [['and', 'fasan', 'gås'], '🦆'], [['bøf', 'steg', 'kotelet', 'mørbrad'], '🥩'], [['flæsk', 'bacon'], '🥓'],
  [['æg', 'omelet'], '🍳'], [['pandekage'], '🥞'], [['grød'], '🥣'], [['salat'], '🥗'], [['pølse', 'hotdog'], '🌭'], [['rugbrød', 'smørrebrød', 'madder'], '🥪'],
  [['frikadelle', 'kartof'], '🥔'], [['wok', 'nudler', 'ris'], '🥡'],
];

export function billedeFor(navn) {
  const tekst = String(navn ?? '').toLowerCase();
  const fundet = BILLEDER.find(([ord]) => ord.some((etOrd) => tekst.includes(etOrd)));
  return fundet ? fundet[1] : '🍽️';
}
