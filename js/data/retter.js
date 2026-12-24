// Idéer til aftensmad, som appen kan foreslå, før du har gemt dine egne retter.
// Mængderne er et udgangspunkt til cirka 4 personer; ret dem, når retten er sat på en dag.
// Krydderier, olie, salt og den slags er ikke med. Opskrifterne står i opskrifter.js.
//
// Idéerne står i grupper: [gruppens navn, [idéer]]
// Hver idé: [navn, billede, ingredienser, ekstra søgeord]
// Køkkenet (dansk, italiensk, asiatisk …) står for sig i LANDE længere nede.
// En ingrediens: [navn, mængde, enhed] med enhederne fra enheder.js (stk, g, kg, l, portioner).
// Ekstra søgeord er varer, retten også kan laves af (fx "dyrekølle" til vildtgryde).

import { OPSKRIFTER } from './opskrifter.js';
import { RETBILLEDER, MAPPE } from './retbilleder.js';

const GRUPPER = [
  ['Hakket kød', [
    ['Lasagne', '🍝', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['hakkede tomater', 2, 'stk'], ['lasagneplader', 250, 'g'], ['mælk', 0.5, 'l'], ['revet ost', 150, 'g']]],
    ['Spaghetti med kødsovs', '🍝', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['gulerødder', 2, 'stk'], ['hakkede tomater', 2, 'stk'], ['spaghetti', 400, 'g']]],
    ['Frikadeller med kartofler', '🥔', [['hakket svinekød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['kartofler', 1, 'kg']], ['hakket kalv og flæsk']],
    ['Hakkebøf med bløde løg', '🥩', [['hakket oksekød', 500, 'g'], ['løg', 4, 'stk'], ['kartofler', 1, 'kg']]],
    ['Boller i karry', '🍛', [['hakket svinekød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['ris', 300, 'g'], ['mælk', 0.5, 'l']]],
    ['Millionbøf med kartoffelmos', '🥘', [['hakket oksekød', 500, 'g'], ['løg', 2, 'stk'], ['kartofler', 1, 'kg'], ['mælk', 0.25, 'l']]],
    ['Chili con carne', '🌶️', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['kidneybønner', 2, 'stk'], ['hakkede tomater', 2, 'stk'], ['ris', 300, 'g']]],
    ['Tacos', '🌮', [['hakket oksekød', 500, 'g'], ['tacoskaller', 12, 'stk'], ['salat', 1, 'stk'], ['tomater', 3, 'stk'], ['revet ost', 150, 'g']]],
    ['Burgere', '🍔', [['hakket oksekød', 500, 'g'], ['burgerboller', 4, 'stk'], ['salat', 1, 'stk'], ['tomater', 2, 'stk'], ['løg', 1, 'stk']]],
    ['Kødboller i tomatsovs', '🍝', [['hakket svinekød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['hakkede tomater', 2, 'stk'], ['pasta', 400, 'g']], ['hakket kalv og flæsk']],
    ['Karbonader med ærter og gulerødder', '🥕', [['hakket svinekød', 500, 'g'], ['ærter', 300, 'g'], ['gulerødder', 4, 'stk'], ['kartofler', 1, 'kg']]],
    ['Krebinetter med stuvet hvidkål', '🥬', [['hakket svinekød', 500, 'g'], ['hvidkål', 1, 'stk'], ['mælk', 0.5, 'l'], ['kartofler', 1, 'kg']]],
    ['Forloren hare', '🥓', [['hakket svinekød', 600, 'g'], ['bacon', 150, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']]],
    ['Farsbrød', '🍖', [['hakket svinekød', 600, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['bacon', 100, 'g'], ['kartofler', 1, 'kg']], ['hakket kalv og flæsk']],
    ['Nachos med oksekød', '🧀', [['hakket oksekød', 400, 'g'], ['tortillachips', 1, 'stk'], ['revet ost', 200, 'g'], ['salsa', 1, 'stk'], ['creme fraiche', 1, 'stk']]],
    ['Pitabrød med oksekød', '🥙', [['hakket oksekød', 500, 'g'], ['pitabrød', 8, 'stk'], ['salat', 1, 'stk'], ['agurk', 1, 'stk'], ['tomater', 2, 'stk']]],
    ['Kåldolmere', '🥬', [['hakket svinekød', 500, 'g'], ['hvidkål', 1, 'stk'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['kartofler', 1, 'kg']], ['hakket kalv og flæsk']],
    ['Pariserbøf', '🥩', [['hakket oksekød', 500, 'g'], ['franskbrød', 1, 'stk'], ['æg', 4, 'stk'], ['løg', 1, 'stk'], ['rødbeder', 1, 'stk'], ['kapers', 1, 'stk']]],
    ['Burritos', '🌯', [['hakket oksekød', 500, 'g'], ['tortillas', 8, 'stk'], ['ris', 200, 'g'], ['kidneybønner', 1, 'stk'], ['revet ost', 150, 'g'], ['salsa', 1, 'stk']]],
    ['Köfte med bulgur', '🧆', [['hakket lammekød', 500, 'g'], ['løg', 1, 'stk'], ['bulgur', 300, 'g'], ['tomater', 3, 'stk'], ['yoghurt', 0.25, 'l']], ['hakket oksekød']],
    ['Lahmacun', '🫓', [['hakket lammekød', 300, 'g'], ['mel', 400, 'g'], ['løg', 1, 'stk'], ['tomater', 2, 'stk'], ['peberfrugt', 1, 'stk'], ['salat', 1, 'stk'], ['citron', 1, 'stk']], ['hakket oksekød']],
    ['Fyldte peberfrugter', '🫑', [['hakket oksekød', 400, 'g'], ['peberfrugt', 4, 'stk'], ['ris', 150, 'g'], ['løg', 1, 'stk'], ['hakkede tomater', 1, 'stk']], ['hakket lammekød']],
    ['Moussaka', '🍆', [['hakket lammekød', 500, 'g'], ['auberginer', 2, 'stk'], ['kartofler', 500, 'g'], ['løg', 1, 'stk'], ['hakkede tomater', 1, 'stk'], ['mælk', 0.5, 'l'], ['revet ost', 100, 'g']], ['hakket oksekød']],
    ['Svenske kødboller med kartoffelmos', '🧆', [['hakket kalv og flæsk', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg'], ['mælk', 0.25, 'l'], ['tyttebærsyltetøj', 1, 'stk']], ['hakket svinekød']],
    ['Cottage pie', '🥧', [['hakket oksekød', 500, 'g'], ['løg', 1, 'stk'], ['gulerødder', 2, 'stk'], ['ærter', 150, 'g'], ['kartofler', 1, 'kg'], ['mælk', 0.25, 'l']], ['hakket lammekød']],
  ]],
  ['Kylling', [
    ['Kylling i karry', '🍛', [['kyllingebryst', 500, 'g'], ['løg', 1, 'stk'], ['kokosmælk', 1, 'stk'], ['ris', 300, 'g']], ['kylling']],
    ['Ovnstegt kylling med kartofler', '🍗', [['hel kylling', 1, 'stk'], ['kartofler', 1, 'kg'], ['gulerødder', 4, 'stk']], ['kyllingelår', 'kyllingeoverlår']],
    ['Kyllingelår i ovn', '🍗', [['kyllingelår', 8, 'stk'], ['kartofler', 1, 'kg'], ['salat', 1, 'stk']], ['kyllingeoverlår', 'kyllingeunderlår']],
    ['Wok med kylling', '🥡', [['kyllingebryst', 400, 'g'], ['wokgrøntsager', 500, 'g'], ['nudler', 250, 'g']], ['kylling']],
    ['Butter chicken', '🍛', [['kyllingebryst', 500, 'g'], ['løg', 1, 'stk'], ['hakkede tomater', 1, 'stk'], ['fløde', 0.25, 'l'], ['ris', 300, 'g']], ['kylling']],
    ['Kylling i fad med bacon', '🍗', [['kyllingebryst', 500, 'g'], ['bacon', 150, 'g'], ['fløde', 0.25, 'l'], ['ris', 300, 'g']], ['kylling']],
    ['Fajitas med kylling', '🌯', [['kyllingebryst', 400, 'g'], ['tortillas', 8, 'stk'], ['peberfrugt', 2, 'stk'], ['løg', 1, 'stk'], ['revet ost', 100, 'g']], ['kylling']],
    ['Pasta med kylling og pesto', '🍝', [['kyllingebryst', 400, 'g'], ['pasta', 400, 'g'], ['pesto', 1, 'stk'], ['tomater', 3, 'stk']], ['kylling']],
    ['Kyllingesalat med bacon', '🥗', [['kyllingebryst', 400, 'g'], ['salat', 2, 'stk'], ['bacon', 100, 'g'], ['parmesan', 50, 'g'], ['brød', 1, 'stk']], ['kylling']],
    ['Tarteletter med høns i asparges', '🥧', [['kylling', 400, 'g'], ['tarteletter', 10, 'stk'], ['asparges', 1, 'stk'], ['mælk', 0.5, 'l']]],
    ['Hønsekødssuppe', '🍲', [['hel kylling', 1, 'stk'], ['gulerødder', 4, 'stk'], ['porrer', 2, 'stk'], ['kød- og melboller', 1, 'stk']], ['suppehøne', 'høne']],
    ['Coq au vin', '🍷', [['kyllingelår', 8, 'stk'], ['bacon', 150, 'g'], ['champignon', 250, 'g'], ['løg', 2, 'stk'], ['rødvin', 0.5, 'l'], ['kartofler', 1, 'kg']], ['hel kylling', 'kyllingeoverlår']],
    ['Pad thai', '🍜', [['kyllingebryst', 300, 'g'], ['risnudler', 250, 'g'], ['æg', 2, 'stk'], ['bønnespirer', 150, 'g'], ['forårsløg', 4, 'stk'], ['peanuts', 50, 'g'], ['lime', 1, 'stk']], ['kylling', 'rejer']],
    ['Thai rød karry med kylling', '🍛', [['kyllingebryst', 500, 'g'], ['rød karrypasta', 1, 'stk'], ['kokosmælk', 2, 'stk'], ['peberfrugt', 1, 'stk'], ['bambusskud', 1, 'stk'], ['ris', 300, 'g']], ['kylling']],
    ['Kylling i sursød sovs', '🍍', [['kyllingebryst', 500, 'g'], ['ananas', 1, 'stk'], ['peberfrugt', 2, 'stk'], ['løg', 1, 'stk'], ['sursød sauce', 1, 'stk'], ['ris', 300, 'g']], ['kylling']],
    ['Kyllingespyd med peanutsauce', '🍢', [['kyllingebryst', 500, 'g'], ['peanutbutter', 100, 'g'], ['kokosmælk', 1, 'stk'], ['ris', 300, 'g'], ['agurk', 1, 'stk']], ['kylling']],
    ['Kylling med cashewnødder', '🥡', [['kyllingebryst', 500, 'g'], ['cashewnødder', 100, 'g'], ['peberfrugt', 1, 'stk'], ['løg', 1, 'stk'], ['forårsløg', 4, 'stk'], ['ris', 300, 'g']], ['kylling']],
    ['Chicken tikka masala', '🍛', [['kyllingebryst', 500, 'g'], ['yoghurt', 0.25, 'l'], ['løg', 1, 'stk'], ['hakkede tomater', 1, 'stk'], ['fløde', 0.25, 'l'], ['ris', 300, 'g'], ['naanbrød', 4, 'stk']], ['kylling']],
    ['Tandoori kylling', '🍗', [['kyllingelår', 8, 'stk'], ['yoghurt', 0.25, 'l'], ['tandooripasta', 1, 'stk'], ['ris', 300, 'g'], ['agurk', 1, 'stk']], ['kyllingeoverlår', 'kyllingeunderlår']],
    ['Biryani med kylling', '🍚', [['kyllingebryst', 500, 'g'], ['basmatiris', 300, 'g'], ['løg', 2, 'stk'], ['yoghurt', 0.25, 'l'], ['tomater', 2, 'stk']], ['kylling', 'kyllingelår']],
    ['Quesadillas med kylling', '🧀', [['kyllingebryst', 300, 'g'], ['tortillas', 8, 'stk'], ['revet ost', 250, 'g'], ['peberfrugt', 1, 'stk'], ['salsa', 1, 'stk']], ['kylling']],
    ['Enchiladas', '🌯', [['kyllingebryst', 400, 'g'], ['tortillas', 8, 'stk'], ['hakkede tomater', 2, 'stk'], ['løg', 1, 'stk'], ['revet ost', 200, 'g'], ['creme fraiche', 1, 'stk']], ['kylling', 'hakket oksekød']],
    ['Shawarma med kylling', '🥙', [['kyllingeoverlår', 600, 'g'], ['pitabrød', 8, 'stk'], ['salat', 1, 'stk'], ['tomater', 2, 'stk'], ['agurk', 1, 'stk'], ['yoghurt', 0.25, 'l']], ['kylling', 'kyllingebryst']],
    ['Marokkansk kylling med couscous', '🍲', [['kyllingelår', 8, 'stk'], ['couscous', 300, 'g'], ['løg', 2, 'stk'], ['gulerødder', 3, 'stk'], ['kikærter', 1, 'stk'], ['hakkede tomater', 1, 'stk']], ['kyllingeoverlår', 'kylling']],
    ['Chicken wings', '🍗', [['kyllingevinger', 1.2, 'kg'], ['barbecuesauce', 1, 'stk'], ['pommes frites', 600, 'g'], ['agurk', 1, 'stk'], ['creme fraiche', 1, 'stk']]],
    ['Kyllingenuggets med pommes frites', '🍟', [['kyllingebryst', 500, 'g'], ['æg', 2, 'stk'], ['pommes frites', 600, 'g'], ['agurk', 1, 'stk'], ['ketchup', 1, 'stk']], ['kylling', 'kyllingenuggets']],
  ]],
  ['Svinekød', [
    ['Stegt flæsk med persillesovs', '🥓', [['stegeflæsk', 600, 'g'], ['kartofler', 1, 'kg'], ['mælk', 0.5, 'l'], ['persille', 1, 'stk']]],
    ['Flæskesteg', '🐖', [['flæskesteg', 1.5, 'kg'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk']], ['ribbensteg', 'svinekam']],
    ['Koteletter i fad', '🍖', [['koteletter', 4, 'stk'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['ris', 300, 'g']]],
    ['Mørbradgryde', '🍲', [['svinemørbrad', 500, 'g'], ['bacon', 150, 'g'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['ris', 300, 'g']]],
    ['Mørbradbøffer med bløde løg', '🥩', [['svinemørbrad', 500, 'g'], ['løg', 3, 'stk'], ['kartofler', 1, 'kg']]],
    ['Medisterpølse med rødkål', '🌭', [['medisterpølse', 600, 'g'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk']]],
    ['Hamburgerryg med flødekartofler', '🍖', [['hamburgerryg', 800, 'g'], ['kartofler', 1, 'kg'], ['fløde', 0.5, 'l']]],
    ['Skinkeschnitzler med ærter', '🍽️', [['skinkeschnitzler', 4, 'stk'], ['kartofler', 1, 'kg'], ['ærter', 300, 'g']]],
    ['Nakkekoteletter med kartoffelsalat', '🍖', [['nakkekoteletter', 4, 'stk'], ['kartoffelsalat', 1, 'stk'], ['salat', 1, 'stk']]],
    ['Pulled pork i burgerboller', '🍔', [['nakkefilet', 1.2, 'kg'], ['burgerboller', 6, 'stk'], ['coleslaw', 1, 'stk']], ['svinebov', 'pulled pork']],
    ['Spareribs', '🍖', [['spareribs', 1.5, 'kg'], ['kartofler', 1, 'kg'], ['coleslaw', 1, 'stk']], ['revelsben']],
    ['Brændende kærlighed', '🥔', [['kartofler', 1.2, 'kg'], ['bacon', 300, 'g'], ['løg', 3, 'stk'], ['mælk', 0.25, 'l']]],
    ['Æbleflæsk', '🍎', [['stegeflæsk', 500, 'g'], ['æbler', 6, 'stk'], ['løg', 2, 'stk'], ['rugbrød', 1, 'stk']]],
    ['Brunkål med flæsk', '🥬', [['stegeflæsk', 800, 'g'], ['hvidkål', 1, 'stk'], ['rugbrød', 1, 'stk'], ['sennep', 1, 'stk']], ['flæsk']],
    ['Flæskestegssandwich', '🥪', [['flæskesteg', 1, 'kg'], ['burgerboller', 4, 'stk'], ['rødkål', 1, 'stk'], ['agurkesalat', 1, 'stk'], ['mayonnaise', 1, 'stk']], ['ribbensteg', 'svinekam']],
    ['Dumplings med svinekød', '🥟', [['hakket svinekød', 300, 'g'], ['dumplingdej', 1, 'stk'], ['kinakål', 1, 'stk'], ['forårsløg', 4, 'stk'], ['sojasauce', 1, 'stk']]],
    ['Gyros i pitabrød', '🥙', [['nakkefilet', 600, 'g'], ['pitabrød', 8, 'stk'], ['tzatziki', 1, 'stk'], ['tomater', 2, 'stk'], ['løg', 1, 'stk'], ['pommes frites', 400, 'g']], ['svinekød i strimler']],
    ['Souvlaki med tzatziki', '🍢', [['svinemørbrad', 600, 'g'], ['tzatziki', 1, 'stk'], ['pitabrød', 4, 'stk'], ['tomater', 3, 'stk'], ['agurk', 1, 'stk'], ['citron', 1, 'stk']], ['nakkefilet', 'kyllingebryst']],
  ]],
  ['Oksekød og lam', [
    ['Gullasch', '🍲', [['oksekød i tern', 600, 'g'], ['løg', 2, 'stk'], ['peberfrugt', 2, 'stk'], ['hakkede tomater', 1, 'stk'], ['kartofler', 1, 'kg']], ['okseklump', 'gullasch']],
    ['Bøf stroganoff', '🍲', [['oksekød i strimler', 500, 'g'], ['løg', 2, 'stk'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']], ['okseklump', 'oksestrimler']],
    ['Bøf med bearnaise og pommes frites', '🥩', [['bøffer', 4, 'stk'], ['pommes frites', 750, 'g'], ['bearnaisesovs', 1, 'stk'], ['salat', 1, 'stk']], ['entrecote', 'ribeye', 'oksemørbrad', 'culotte', 'oksefilet']],
    ['Oksesteg med kartofler og bønner', '🥩', [['oksesteg', 1, 'kg'], ['kartofler', 1, 'kg'], ['bønner', 300, 'g']], ['roastbeef', 'culotte', 'oksefilet', 'cuvette']],
    ['Skipperlabskovs', '🥘', [['oksekød i tern', 600, 'g'], ['kartofler', 1.5, 'kg'], ['løg', 3, 'stk']], ['okseklump', 'oksebryst']],
    ['Lammekølle med kartofler', '🍖', [['lammekølle', 1.5, 'kg'], ['kartofler', 1, 'kg'], ['hvidløg', 1, 'stk'], ['bønner', 300, 'g']], ['lam', 'lammesteg']],
    ['Lammefrikadeller med tzatziki', '🥙', [['hakket lammekød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['tzatziki', 1, 'stk'], ['pitabrød', 8, 'stk']]],
    ['Engelsk bøf', '🥩', [['bøffer', 4, 'stk'], ['løg', 4, 'stk'], ['kartofler', 1, 'kg']], ['tyksteg', 'oksefilet', 'oksemørbrad']],
    ['Benløse fugle', '🥘', [['okseinderlår i skiver', 600, 'g'], ['bacon', 150, 'g'], ['løg', 2, 'stk'], ['gulerødder', 3, 'stk'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']], ['okseinderlår', 'kalveinderlår']],
    ['Stegt lever med bløde løg', '🍳', [['kalvelever', 500, 'g'], ['løg', 4, 'stk'], ['kartofler', 1, 'kg']], ['svinelever', 'lever']],
    ['Boeuf bourguignon', '🍷', [['oksekød i tern', 800, 'g'], ['bacon', 150, 'g'], ['champignon', 250, 'g'], ['løg', 2, 'stk'], ['gulerødder', 3, 'stk'], ['rødvin', 0.5, 'l'], ['kartofler', 1, 'kg']], ['okseklump', 'oksebov', 'gullasch']],
    ['Wienerschnitzel', '🍽️', [['kalveschnitzler', 4, 'stk'], ['æg', 2, 'stk'], ['kartofler', 1, 'kg'], ['ærter', 300, 'g'], ['citron', 1, 'stk']], ['skinkeschnitzler']],
    ['Bibimbap', '🍚', [['oksekød i strimler', 400, 'g'], ['ris', 300, 'g'], ['æg', 4, 'stk'], ['gulerødder', 2, 'stk'], ['spinat', 200, 'g'], ['bønnespirer', 150, 'g']], ['hakket oksekød']],
    ['Lammekarry', '🍛', [['lammekød i tern', 600, 'g'], ['løg', 2, 'stk'], ['hakkede tomater', 1, 'stk'], ['yoghurt', 0.25, 'l'], ['ris', 300, 'g'], ['naanbrød', 4, 'stk']], ['lammebov', 'lammekølle']],
    ['Dürüm med kebab', '🌯', [['kebabkød', 500, 'g'], ['tortillas', 4, 'stk'], ['salat', 1, 'stk'], ['tomater', 2, 'stk'], ['løg', 1, 'stk'], ['yoghurt', 0.25, 'l']], ['oksekød i strimler', 'lammekød']],
    ['Grillspyd med lam', '🍢', [['lammekød i tern', 600, 'g'], ['peberfrugt', 2, 'stk'], ['løg', 2, 'stk'], ['bulgur', 300, 'g'], ['yoghurt', 0.25, 'l']], ['lammekølle', 'oksekød i tern']],
  ]],
  ['Vildt og fjerkræ', [
    ['Vildtgryde', '🦌', [['vildtkød', 600, 'g'], ['bacon', 100, 'g'], ['champignon', 250, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']], ['dyrekølle', 'dyrebov', 'hjort', 'krondyr', 'rådyr', 'dådyr', 'vildsvin']],
    ['Dyresteg med flødekartofler', '🦌', [['dyrekølle', 1.2, 'kg'], ['kartofler', 1, 'kg'], ['fløde', 0.5, 'l'], ['tyttebær', 1, 'stk']], ['dyreryg', 'dyresteg', 'krondyr', 'rådyr', 'dådyr', 'hjort']],
    ['Dyreryg med waldorfsalat', '🦌', [['dyreryg', 1.2, 'kg'], ['kartofler', 1, 'kg'], ['fløde', 0.25, 'l'], ['waldorfsalat', 1, 'stk']], ['rådyrryg', 'krondyrryg', 'dådyrryg']],
    ['Vildtfrikadeller', '🦌', [['hakket vildtkød', 500, 'g'], ['løg', 1, 'stk'], ['æg', 1, 'stk'], ['kartofler', 1, 'kg'], ['tyttebær', 1, 'stk']], ['hakket krondyr', 'hakket dådyr', 'hakket rådyr', 'hakket hjort', 'hakket vildt']],
    ['Vildsvinesteg', '🐗', [['vildsvinekølle', 1.2, 'kg'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk'], ['fløde', 0.25, 'l']], ['vildsvin']],
    ['Andesteg', '🦆', [['and', 1, 'stk'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk'], ['æbler', 3, 'stk']], ['gråand', 'andebryst']],
    ['Andebryst med rødkål', '🦆', [['andebryst', 2, 'stk'], ['kartofler', 1, 'kg'], ['rødkål', 1, 'stk']], ['gråand']],
    ['Fasan i flødesovs', '🦆', [['fasan', 2, 'stk'], ['bacon', 100, 'g'], ['fløde', 0.25, 'l'], ['kartofler', 1, 'kg']], ['agerhøne', 'due']],
  ]],
  ['Fisk', [
    ['Laks med kartofler og broccoli', '🐟', [['laks', 500, 'g'], ['kartofler', 800, 'g'], ['broccoli', 1, 'stk']]],
    ['Pasta med laks og spinat', '🍝', [['laks', 300, 'g'], ['pasta', 400, 'g'], ['fløde', 0.25, 'l'], ['spinat', 200, 'g']]],
    ['Fiskefrikadeller', '🐟', [['fiskefars', 500, 'g'], ['kartofler', 1, 'kg'], ['remoulade', 1, 'stk']]],
    ['Stegt fisk med persillesovs', '🐟', [['fiskefilet', 600, 'g'], ['kartofler', 1, 'kg'], ['mælk', 0.5, 'l'], ['persille', 1, 'stk']], ['rødspætte', 'torsk', 'sej']],
    ['Torsk med kartofler og gulerødder', '🐟', [['torsk', 600, 'g'], ['kartofler', 1, 'kg'], ['gulerødder', 4, 'stk']], ['torskefilet', 'torskeloins']],
    ['Fiskepinde med kartoffelmos', '🐟', [['fiskepinde', 12, 'stk'], ['kartofler', 1, 'kg'], ['ærter', 300, 'g'], ['mælk', 0.25, 'l']]],
    ['Wok med rejer', '🍤', [['rejer', 300, 'g'], ['wokgrøntsager', 500, 'g'], ['nudler', 250, 'g']]],
    ['Pasta med tun', '🍝', [['tun', 2, 'stk'], ['pasta', 400, 'g'], ['majs', 1, 'stk'], ['creme fraiche', 1, 'stk']]],
    ['Stjerneskud', '🍤', [['rødspættefileter', 8, 'stk'], ['rejer', 200, 'g'], ['franskbrød', 1, 'stk'], ['salat', 1, 'stk'], ['citron', 1, 'stk'], ['dressing', 1, 'stk']], ['fiskefilet', 'rødspætte']],
    ['Sushi', '🍣', [['laks', 300, 'g'], ['sushiris', 400, 'g'], ['noriark', 1, 'stk'], ['agurk', 1, 'stk'], ['avocado', 2, 'stk'], ['sojasauce', 1, 'stk']], ['tun', 'rejer']],
    ['Laks teriyaki med ris', '🐟', [['laks', 600, 'g'], ['teriyakisauce', 1, 'stk'], ['ris', 300, 'g'], ['broccoli', 1, 'stk']], ['laksefilet']],
    ['Sommerruller med rejer', '🥬', [['rejer', 300, 'g'], ['rispapir', 1, 'stk'], ['risnudler', 100, 'g'], ['gulerødder', 2, 'stk'], ['agurk', 1, 'stk'], ['salat', 1, 'stk']]],
    ['Poke bowl med laks', '🥗', [['laks', 400, 'g'], ['sushiris', 300, 'g'], ['avocado', 2, 'stk'], ['agurk', 1, 'stk'], ['edamamebønner', 200, 'g'], ['sojasauce', 1, 'stk']], ['tun']],
    ['Muslinger i hvidvin', '🦪', [['blåmuslinger', 2, 'kg'], ['løg', 1, 'stk'], ['hvidvin', 0.25, 'l'], ['fløde', 0.25, 'l'], ['pommes frites', 600, 'g']], ['muslinger']],
    ['Paella', '🥘', [['rejer', 300, 'g'], ['blåmuslinger', 500, 'g'], ['kyllingeoverlår', 400, 'g'], ['paellaris', 350, 'g'], ['peberfrugt', 1, 'stk'], ['ærter', 150, 'g'], ['hakkede tomater', 1, 'stk']], ['muslinger', 'kylling']],
    ['Fish and chips', '🍟', [['torskefilet', 600, 'g'], ['pommes frites', 800, 'g'], ['ærter', 300, 'g'], ['citron', 1, 'stk'], ['remoulade', 1, 'stk']], ['torsk', 'fiskefilet']],
  ]],
  ['Pasta, ris og æg', [
    ['Pasta carbonara', '🍝', [['spaghetti', 400, 'g'], ['bacon', 200, 'g'], ['æg', 3, 'stk'], ['parmesan', 100, 'g']]],
    ['Pasta med skinke og ærter', '🍝', [['pasta', 400, 'g'], ['skinke', 200, 'g'], ['ærter', 200, 'g'], ['fløde', 0.25, 'l']]],
    ['Pasta med tomatsovs', '🍝', [['pasta', 400, 'g'], ['hakkede tomater', 2, 'stk'], ['løg', 1, 'stk'], ['hvidløg', 1, 'stk'], ['parmesan', 50, 'g']]],
    ['Svamperisotto', '🍚', [['risottoris', 300, 'g'], ['champignon', 250, 'g'], ['løg', 1, 'stk'], ['parmesan', 75, 'g']]],
    ['Stegte ris med æg og grønt', '🍚', [['ris', 300, 'g'], ['æg', 4, 'stk'], ['ærter', 200, 'g'], ['gulerødder', 2, 'stk']]],
    ['Æggekage med bacon', '🍳', [['æg', 8, 'stk'], ['bacon', 200, 'g'], ['tomater', 2, 'stk'], ['rugbrød', 1, 'stk']]],
    ['Tærte med skinke og porrer', '🥧', [['tærtedej', 1, 'stk'], ['skinke', 200, 'g'], ['porrer', 2, 'stk'], ['æg', 4, 'stk'], ['fløde', 0.25, 'l'], ['revet ost', 100, 'g']]],
    ['Pizza', '🍕', [['pizzadej', 2, 'stk'], ['tomatsauce', 1, 'stk'], ['revet ost', 200, 'g'], ['skinke', 150, 'g']]],
    ['Omelet med skinke og ost', '🍳', [['æg', 8, 'stk'], ['skinke', 150, 'g'], ['revet ost', 100, 'g'], ['rugbrød', 1, 'stk'], ['tomater', 2, 'stk']]],
    ['Mac and cheese', '🧀', [['makaroni', 400, 'g'], ['cheddar', 250, 'g'], ['mælk', 0.75, 'l'], ['bacon', 100, 'g']]],
    ['Spansk omelet med kartofler', '🥔', [['æg', 6, 'stk'], ['kartofler', 800, 'g'], ['løg', 2, 'stk'], ['salat', 1, 'stk'], ['brød', 1, 'stk']]],
    ['Shakshuka', '🍳', [['æg', 6, 'stk'], ['hakkede tomater', 2, 'stk'], ['peberfrugt', 2, 'stk'], ['løg', 1, 'stk'], ['feta', 100, 'g'], ['brød', 1, 'stk']]],
  ]],
  ['Supper', [
    ['Tomatsuppe', '🍅', [['hakkede tomater', 3, 'stk'], ['løg', 1, 'stk'], ['fløde', 0.25, 'l'], ['brød', 1, 'stk']]],
    ['Kartoffel-porre-suppe', '🥣', [['kartofler', 600, 'g'], ['porrer', 3, 'stk'], ['bacon', 100, 'g'], ['fløde', 0.25, 'l']]],
    ['Grøntsagssuppe', '🥣', [['gulerødder', 4, 'stk'], ['kartofler', 400, 'g'], ['porrer', 2, 'stk'], ['løg', 1, 'stk']]],
    ['Blomkålssuppe', '🥣', [['blomkål', 1, 'stk'], ['kartofler', 300, 'g'], ['fløde', 0.25, 'l'], ['bacon', 100, 'g']]],
    ['Græskarsuppe', '🎃', [['hokkaido', 1, 'stk'], ['løg', 1, 'stk'], ['kokosmælk', 1, 'stk'], ['brød', 1, 'stk']], ['græskar']],
    ['Linsesuppe', '🥣', [['røde linser', 300, 'g'], ['løg', 1, 'stk'], ['kokosmælk', 1, 'stk'], ['hakkede tomater', 1, 'stk'], ['brød', 1, 'stk']]],
    ['Nudelsuppe med kylling', '🍜', [['kyllingebryst', 300, 'g'], ['nudler', 250, 'g'], ['æg', 4, 'stk'], ['gulerødder', 2, 'stk']], ['kylling']],
    ['Gule ærter', '🥣', [['gule flækærter', 500, 'g'], ['saltet flæsk', 500, 'g'], ['medisterpølse', 400, 'g'], ['gulerødder', 4, 'stk'], ['porrer', 2, 'stk'], ['løg', 2, 'stk'], ['rugbrød', 1, 'stk']], ['stegeflæsk', 'hamburgerryg']],
    ['Fiskesuppe', '🐟', [['torskefilet', 400, 'g'], ['rejer', 200, 'g'], ['porrer', 2, 'stk'], ['gulerødder', 3, 'stk'], ['fløde', 0.25, 'l'], ['brød', 1, 'stk']], ['laks', 'torsk', 'fiskefilet']],
    ['Minestrone', '🥣', [['gulerødder', 3, 'stk'], ['løg', 1, 'stk'], ['bladselleri', 2, 'stk'], ['hakkede tomater', 1, 'stk'], ['hvide bønner', 1, 'stk'], ['suppepasta', 150, 'g'], ['parmesan', 50, 'g'], ['brød', 1, 'stk']]],
    ['Fransk løgsuppe', '🧅', [['løg', 1, 'kg'], ['oksebouillon', 1, 'l'], ['hvidvin', 0.25, 'l'], ['flute', 1, 'stk'], ['revet ost', 150, 'g']]],
    ['Ramen', '🍜', [['ramennudler', 300, 'g'], ['nakkefilet', 400, 'g'], ['æg', 4, 'stk'], ['forårsløg', 4, 'stk'], ['spinat', 150, 'g'], ['misopasta', 1, 'stk']], ['kylling', 'flæsk']],
    ['Pho', '🍜', [['oksekød i tynde skiver', 400, 'g'], ['risnudler', 300, 'g'], ['oksebouillon', 1.5, 'l'], ['løg', 1, 'stk'], ['bønnespirer', 150, 'g'], ['forårsløg', 4, 'stk'], ['lime', 1, 'stk']], ['oksefilet', 'bøffer']],
    ['Thai kokossuppe med kylling', '🥥', [['kyllingebryst', 400, 'g'], ['kokosmælk', 2, 'stk'], ['champignon', 200, 'g'], ['citrongræs', 2, 'stk'], ['lime', 2, 'stk'], ['ris', 200, 'g']], ['kylling']],
  ]],
  ['Uden kød', [
    ['Grøntsagslasagne', '🍝', [['squash', 2, 'stk'], ['spinat', 300, 'g'], ['hakkede tomater', 2, 'stk'], ['lasagneplader', 250, 'g'], ['mælk', 0.5, 'l'], ['revet ost', 150, 'g']]],
    ['Dhal med ris', '🍛', [['røde linser', 300, 'g'], ['løg', 1, 'stk'], ['kokosmælk', 1, 'stk'], ['hakkede tomater', 1, 'stk'], ['ris', 300, 'g']]],
    ['Falafel i pitabrød', '🥙', [['falafel', 16, 'stk'], ['pitabrød', 8, 'stk'], ['salat', 1, 'stk'], ['tomater', 2, 'stk'], ['agurk', 1, 'stk']]],
    ['Bagte kartofler med fyld', '🥔', [['bagekartofler', 4, 'stk'], ['creme fraiche', 1, 'stk'], ['revet ost', 100, 'g'], ['majs', 1, 'stk']]],
    ['Grøntsagstærte', '🥧', [['tærtedej', 1, 'stk'], ['broccoli', 1, 'stk'], ['æg', 4, 'stk'], ['fløde', 0.25, 'l'], ['revet ost', 150, 'g']]],
    ['Wok med grønt og nudler', '🥡', [['wokgrøntsager', 600, 'g'], ['nudler', 250, 'g'], ['æg', 2, 'stk']]],
    ['Gnocchi med tomatsovs', '🥔', [['gnocchi', 800, 'g'], ['hakkede tomater', 2, 'stk'], ['løg', 1, 'stk'], ['mozzarella', 2, 'stk'], ['basilikum', 1, 'stk']]],
    ['Ravioli med spinat og ricotta', '🥟', [['ravioli med spinat og ricotta', 600, 'g'], ['hakkede tomater', 1, 'stk'], ['løg', 1, 'stk'], ['parmesan', 50, 'g'], ['salat', 1, 'stk']]],
    ['Penne arrabbiata', '🌶️', [['penne', 400, 'g'], ['hakkede tomater', 2, 'stk'], ['hvidløg', 1, 'stk'], ['chili', 2, 'stk'], ['parmesan', 50, 'g']]],
    ['Ratatouille', '🍆', [['auberginer', 1, 'stk'], ['squash', 2, 'stk'], ['peberfrugt', 2, 'stk'], ['løg', 1, 'stk'], ['hakkede tomater', 1, 'stk'], ['brød', 1, 'stk']]],
    ['Palak paneer', '🥬', [['paneer', 400, 'g'], ['spinat', 500, 'g'], ['løg', 1, 'stk'], ['tomater', 2, 'stk'], ['fløde', 0.1, 'l'], ['ris', 300, 'g']]],
    ['Chana masala', '🍛', [['kikærter', 2, 'stk'], ['løg', 2, 'stk'], ['hakkede tomater', 1, 'stk'], ['ris', 300, 'g'], ['naanbrød', 4, 'stk']]],
    ['Hummus med brød og grønt', '🫓', [['kikærter', 2, 'stk'], ['tahin', 1, 'stk'], ['citron', 1, 'stk'], ['pitabrød', 8, 'stk'], ['gulerødder', 4, 'stk'], ['agurk', 1, 'stk']]],
    ['Bulgursalat med feta', '🥗', [['bulgur', 300, 'g'], ['tomater', 4, 'stk'], ['agurk', 1, 'stk'], ['persille', 2, 'stk'], ['feta', 200, 'g'], ['citron', 1, 'stk']]],
    ['Börek med spinat og feta', '🥧', [['filodej', 1, 'stk'], ['spinat', 500, 'g'], ['feta', 300, 'g'], ['æg', 2, 'stk'], ['yoghurt', 0.25, 'l'], ['tomater', 3, 'stk']]],
    ['Græsk salat', '🥗', [['tomater', 6, 'stk'], ['agurk', 1, 'stk'], ['rødløg', 1, 'stk'], ['feta', 200, 'g'], ['oliven', 1, 'stk'], ['brød', 1, 'stk']]],
  ]],
  ['Hurtigt og nemt', [
    ['Hotdogs', '🌭', [['pølser', 8, 'stk'], ['pølsebrød', 8, 'stk'], ['ristede løg', 1, 'stk']]],
    ['Pølsemix', '🌭', [['pølser', 8, 'stk'], ['kartofler', 1, 'kg'], ['løg', 2, 'stk']]],
    ['Svensk pølseret', '🌭', [['pølser', 6, 'stk'], ['kartofler', 1, 'kg'], ['løg', 1, 'stk'], ['fløde', 0.25, 'l']]],
    ['Biksemad', '🍳', [['kartofler', 800, 'g'], ['løg', 2, 'stk'], ['æg', 4, 'stk']], ['rester', 'steg']],
    ['Toast med skinke og ost', '🥪', [['toastbrød', 1, 'stk'], ['skinke', 200, 'g'], ['ost', 200, 'g']]],
    ['Rugbrødsmadder', '🥪', [['rugbrød', 1, 'stk'], ['leverpostej', 1, 'stk'], ['æg', 4, 'stk'], ['pålæg', 2, 'stk']]],
    ['Forårsruller med ris', '🥢', [['forårsruller', 8, 'stk'], ['ris', 300, 'g'], ['sursød sauce', 1, 'stk'], ['salat', 1, 'stk']]],
    ['Club sandwich', '🥪', [['toastbrød', 1, 'stk'], ['kyllingebryst', 300, 'g'], ['bacon', 150, 'g'], ['salat', 1, 'stk'], ['tomater', 3, 'stk'], ['mayonnaise', 1, 'stk']], ['kylling']],
    ['Tapas', '🫒', [['serranoskinke', 150, 'g'], ['chorizo', 150, 'g'], ['manchego', 150, 'g'], ['oliven', 1, 'stk'], ['flute', 2, 'stk'], ['tomater', 4, 'stk']]],
    ['Currywurst', '🌭', [['bratwurst', 8, 'stk'], ['ketchup', 1, 'stk'], ['pommes frites', 800, 'g']], ['pølser', 'grillpølser']],
    ['Rester', '🥡', []],
    ['Vi spiser ude', '🍽️', []],
  ]],
  ['Sødt', [
    ['Pandekager', '🥞', [['mel', 250, 'g'], ['mælk', 0.5, 'l'], ['æg', 3, 'stk']]],
    ['Risengrød', '🥣', [['grødris', 250, 'g'], ['mælk', 1.5, 'l'], ['smør', 50, 'g']]],
    ['Risalamande', '🍒', [['grødris', 250, 'g'], ['mælk', 1.5, 'l'], ['fløde', 0.5, 'l'], ['mandler', 100, 'g'], ['kirsebærsovs', 1, 'stk']]],
    ['Æbleskiver', '🍎', [['æbleskiver', 20, 'stk'], ['syltetøj', 1, 'stk'], ['flormelis', 1, 'stk']]],
    ['Koldskål med kammerjunkere', '🥣', [['kærnemælk', 1, 'l'], ['æg', 2, 'stk'], ['citron', 1, 'stk'], ['kammerjunkere', 1, 'stk'], ['jordbær', 250, 'g']]],
    ['Arme riddere', '🍞', [['franskbrød', 1, 'stk'], ['æg', 3, 'stk'], ['mælk', 0.25, 'l'], ['syltetøj', 1, 'stk']]],
    ['Amerikanske pandekager', '🥞', [['mel', 300, 'g'], ['æg', 2, 'stk'], ['mælk', 0.3, 'l'], ['ahornsirup', 1, 'stk'], ['blåbær', 150, 'g']]],
  ]],
];

export const GRUPPENAVNE = GRUPPER.map(([gruppe]) => gruppe);

// Hvilket køkken en ret hører til. Retter, der ikke står her, er danske.
// "Rester" og "Vi spiser ude" hører ikke til noget land.
const DANSK = 'Dansk';
const LANDE = [
  ['Italiensk', ['Lasagne', 'Spaghetti med kødsovs', 'Kødboller i tomatsovs', 'Pasta med kylling og pesto', 'Pasta med laks og spinat',
    'Pasta med tun', 'Pasta carbonara', 'Pasta med skinke og ærter', 'Pasta med tomatsovs', 'Svamperisotto', 'Pizza', 'Grøntsagslasagne',
    'Minestrone', 'Gnocchi med tomatsovs', 'Ravioli med spinat og ricotta', 'Penne arrabbiata']],
  ['Asiatisk', ['Wok med kylling', 'Wok med rejer', 'Stegte ris med æg og grønt', 'Nudelsuppe med kylling', 'Wok med grønt og nudler',
    'Sushi', 'Forårsruller med ris', 'Pad thai', 'Thai rød karry med kylling', 'Kylling i sursød sovs', 'Ramen', 'Pho',
    'Dumplings med svinekød', 'Laks teriyaki med ris', 'Kyllingespyd med peanutsauce', 'Bibimbap', 'Thai kokossuppe med kylling',
    'Kylling med cashewnødder', 'Sommerruller med rejer', 'Poke bowl med laks']],
  ['Indisk', ['Butter chicken', 'Dhal med ris', 'Kylling i karry', 'Chicken tikka masala', 'Tandoori kylling', 'Palak paneer',
    'Biryani med kylling', 'Chana masala', 'Lammekarry']],
  ['Mexicansk', ['Chili con carne', 'Tacos', 'Nachos med oksekød', 'Fajitas med kylling', 'Burritos', 'Quesadillas med kylling', 'Enchiladas']],
  ['Tyrkisk og mellemøstlig', ['Pitabrød med oksekød', 'Falafel i pitabrød', 'Linsesuppe', 'Dürüm med kebab', 'Shawarma med kylling',
    'Köfte med bulgur', 'Lahmacun', 'Shakshuka', 'Hummus med brød og grønt', 'Bulgursalat med feta', 'Grillspyd med lam',
    'Fyldte peberfrugter', 'Börek med spinat og feta', 'Marokkansk kylling med couscous']],
  ['Græsk', ['Lammefrikadeller med tzatziki', 'Moussaka', 'Gyros i pitabrød', 'Souvlaki med tzatziki', 'Græsk salat']],
  ['Amerikansk', ['Burgere', 'Pulled pork i burgerboller', 'Spareribs', 'Kyllingesalat med bacon', 'Mac and cheese', 'Chicken wings',
    'Club sandwich', 'Kyllingenuggets med pommes frites', 'Amerikanske pandekager']],
  ['Fransk', ['Bøf med bearnaise og pommes frites', 'Tærte med skinke og porrer', 'Grøntsagstærte', 'Coq au vin', 'Boeuf bourguignon',
    'Ratatouille', 'Fransk løgsuppe', 'Muslinger i hvidvin']],
  ['Spansk', ['Paella', 'Spansk omelet med kartofler', 'Tapas']],
  ['Resten af Europa', ['Gullasch', 'Bøf stroganoff', 'Svensk pølseret', 'Wienerschnitzel', 'Fish and chips',
    'Svenske kødboller med kartoffelmos', 'Cottage pie', 'Currywurst']],
];
export const LANDENAVNE = [DANSK, ...LANDE.map(([land]) => land)];
// Kun til testen: navnene, som de står i listen ovenfor.
export const RETTER_I_LANDE = LANDE.flatMap(([, navne]) => navne);
const LAND_FOR = new Map(LANDE.flatMap(([land, navne]) => navne.map((navn) => [navn, land])));

export const IDEER = GRUPPER.flatMap(([gruppe, liste]) => liste.map(([navn, ikon, ingredienser, soeg = []]) => ({
  id: `ide-${navn.toLowerCase().replace(/[^a-zæøå]+/g, '-')}`,
  navn,
  ikon,
  gruppe,
  land: ingredienser.length === 0 ? '' : (LAND_FOR.get(navn) ?? DANSK),
  ingredienser: ingredienser.map(([ingrediens, maengde, enhed]) => ({ navn: ingrediens, maengde, enhed })),
  noter: OPSKRIFTER[navn] ?? '',
  foto: RETBILLEDER[navn] ? MAPPE + RETBILLEDER[navn].fil : '',
  soeg,
})));

// Appens opskrift til en ret, der hedder som en af idéerne. Ellers ''.
export function opskriftFor(navn) {
  const tekst = String(navn ?? '').trim().toLowerCase();
  return IDEER.find((ide) => ide.navn.toLowerCase() === tekst)?.noter ?? '';
}

// Appens foto af en ret, der hedder præcis som en af idéerne. Ellers ''.
// (Kun ved præcis samme navn, så billedet altid viser den ret, der står.)
export function fotoFor(navn) {
  const tekst = String(navn ?? '').trim().toLowerCase();
  return IDEER.find((ide) => ide.navn.toLowerCase() === tekst)?.foto ?? '';
}

// Tegningen til en ret uden foto: idéens egen, ellers gættet ud fra navnet.
const BILLEDER = [
  [['lasagne', 'pasta', 'spaghetti', 'carbonara', 'kødsovs'], '🍝'], [['pizza'], '🍕'], [['burger'], '🍔'], [['taco', 'tortilla', 'wrap', 'fajita'], '🌮'],
  [['suppe'], '🥣'], [['karry', 'curry', 'gryde', 'gullasch'], '🍲'], [['kylling', 'høns'], '🍗'], [['fisk', 'laks', 'torsk', 'rødspætte', 'sild'], '🐟'],
  [['vildsvin'], '🐗'], [['dyr', 'vildt', 'hjort'], '🦌'], [['fasan', 'gås'], '🦆'], [['bøf', 'steg', 'kotelet', 'mørbrad'], '🥩'], [['flæsk', 'bacon'], '🥓'],
  [['æg', 'omelet'], '🍳'], [['pandekage'], '🥞'], [['grød'], '🥣'], [['salat'], '🥗'], [['pølse', 'hotdog'], '🌭'], [['rugbrød', 'smørrebrød', 'madder', 'toast'], '🥪'],
  [['frikadelle', 'kødbolle'], '🧆'], [['kartof'], '🥔'], [['wok', 'nudler', 'ris'], '🥡'],
];
// "and" skal stå som sit eget ord eller først i et ord (andesteg), ikke inde i fx "sandwich".
const ANDEORD = /(^|[^a-zæøå])(and|ænder|ande(steg|bryst|lår|suppe|confit|ragout|burger)[a-zæøå]*)($|[^a-zæøå])/;

// Retter som "Rester" og "Vi spiser ude" har med vilje ingen ingredienser.
export function skalIngenIngredienser(navn) {
  const tekst = String(navn ?? '').trim().toLowerCase();
  return IDEER.some((ide) => ide.ingredienser.length === 0 && ide.navn.toLowerCase() === tekst);
}

export function billedeFor(navn) {
  const tekst = String(navn ?? '').trim().toLowerCase();
  const ide = IDEER.find((enIde) => enIde.navn.toLowerCase() === tekst);
  if (ide) return ide.ikon;
  if (ANDEORD.test(tekst)) return '🦆';
  const fundet = BILLEDER.find(([ord]) => ord.some((etOrd) => tekst.includes(etOrd)));
  return fundet ? fundet[1] : '🍽️';
}
