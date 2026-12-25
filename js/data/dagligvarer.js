// DAGLIGVARER – de varer, man kan vælge til indkøbslisten uden at skrive dem selv.
//
// Varerne står i afdelinger, nogenlunde som man går rundt i en butik. "mad: false"
// er ting, der ikke skal i fryser eller køleskab (rengøring, papir, pleje …).
// Et navn må kun stå ét sted. Mangler der en vare, kan den altid skrives på listen
// i hånden, og den kan gøres til favorit ligesom varerne her.
// Ingen mærkenavne: skriv "Chokoladepålæg", ikke navnet på et bestemt mærke.

export const AFDELINGER = [
  { navn: 'Frugt og grønt', mad: true, varer: [
    'Æbler', 'Pærer', 'Bananer', 'Appelsiner', 'Clementiner', 'Citroner', 'Lime', 'Grapefrugt',
    'Vindruer', 'Jordbær', 'Blåbær', 'Hindbær', 'Melon', 'Vandmelon', 'Ananas', 'Mango', 'Kiwi',
    'Ferskner', 'Nektariner', 'Blommer', 'Avocado', 'Granatæble',
    'Tomater', 'Cherrytomater', 'Agurk', 'Salat', 'Icebergsalat', 'Hjertesalat', 'Rucola', 'Spinat',
    'Peberfrugt', 'Gulerødder', 'Kartofler', 'Nye kartofler', 'Bagekartofler', 'Søde kartofler',
    'Løg', 'Rødløg', 'Forårsløg', 'Hvidløg', 'Porrer', 'Broccoli', 'Blomkål', 'Hvidkål', 'Rødkål',
    'Spidskål', 'Grønkål', 'Rosenkål', 'Squash', 'Aubergine', 'Champignon', 'Majskolber',
    'Bladselleri', 'Knoldselleri', 'Pastinak', 'Persillerod', 'Rødbeder', 'Radiser', 'Asparges',
    'Grønne bønner', 'Sukkerærter', 'Fennikel', 'Græskar', 'Ingefær', 'Chili',
    'Persille', 'Purløg', 'Dild', 'Basilikum', 'Koriander', 'Timian', 'Mynte',
  ] },
  { navn: 'Brød og bagværk', mad: true, varer: [
    'Rugbrød', 'Franskbrød', 'Fuldkornsbrød', 'Toastbrød', 'Sandwichbrød', 'Boller', 'Grovboller',
    'Rundstykker', 'Flutes', 'Baguette', 'Ciabatta', 'Pitabrød', 'Naanbrød', 'Burgerboller',
    'Pølsebrød', 'Tortillas', 'Madpandekager', 'Knækbrød', 'Kiks', 'Riskiks', 'Tvebakker',
    'Kammerjunkere', 'Wienerbrød', 'Kage', 'Lagkagebunde', 'Tærtebund',
  ] },
  { navn: 'Mejeri og æg', mad: true, varer: [
    'Mælk', 'Letmælk', 'Minimælk', 'Skummetmælk', 'Sødmælk', 'Kærnemælk', 'Kakaomælk', 'Havredrik',
    'Piskefløde', 'Madlavningsfløde', 'Creme fraiche', 'Yoghurt', 'Græsk yoghurt', 'Skyr', 'Tykmælk',
    'Ymer', 'Koldskål', 'Smør', 'Smørbart', 'Margarine', 'Ost', 'Skiveost', 'Revet ost',
    'Mozzarella', 'Feta', 'Flødeost', 'Hytteost', 'Parmesan', 'Brie', 'Rygeost', 'Mascarpone',
    'Ricotta', 'Halloumi', 'Æg', 'Gær',
  ] },
  { navn: 'Kød og fisk', mad: true, varer: [
    'Hakket oksekød', 'Hakket svinekød', 'Hakket kalv og flæsk', 'Hakket kylling',
    'Kyllingebryst', 'Kyllingeinderfilet', 'Kyllingelår', 'Hel kylling', 'Kalkun', 'And',
    'Bacon', 'Koteletter', 'Nakkekoteletter', 'Svinemørbrad', 'Flæskesteg', 'Stegeflæsk',
    'Hamburgerryg', 'Medister', 'Pølser', 'Grillpølser', 'Bøffer', 'Oksesteg', 'Culotte',
    'Entrecote', 'Gullaschkød', 'Kebabkød', 'Lammekølle', 'Lammekoteletter', 'Lever',
    'Laks', 'Torsk', 'Rødspættefilet', 'Fiskefilet', 'Fiskefrikadeller', 'Rejer', 'Muslinger',
    'Røget laks', 'Røget makrel',
  ] },
  { navn: 'Pålæg', mad: true, varer: [
    'Leverpostej', 'Spegepølse', 'Rullepølse', 'Skinke', 'Kyllingepålæg', 'Kalkunpålæg',
    'Roastbeef', 'Salami', 'Pepperoni', 'Kødpølse', 'Sylte', 'Marinerede sild', 'Karrysild',
    'Makrel i tomat', 'Torskerogn', 'Æggesalat', 'Rejesalat', 'Tunsalat', 'Hønsesalat',
    'Italiensk salat', 'Hummus', 'Pålægschokolade',
  ] },
  { navn: 'Kolonial', mad: true, varer: [
    'Pasta', 'Spaghetti', 'Lasagneplader', 'Ris', 'Basmatiris', 'Jasminris', 'Grødris', 'Bulgur',
    'Couscous', 'Nudler', 'Linser', 'Havregryn', 'Mysli', 'Cornflakes',
    'Hvedemel', 'Rugmel', 'Fuldkornsmel', 'Kartoffelmel', 'Majsstivelse', 'Rasp', 'Sukker',
    'Flormelis', 'Brun farin', 'Sirup', 'Vaniljesukker', 'Bagepulver', 'Natron', 'Tørgær',
    'Kakao', 'Bagechokolade', 'Rosiner', 'Mandler', 'Nødder',
    'Salt', 'Peber', 'Paprika', 'Karry', 'Kanel', 'Oregano', 'Tacokrydderi', 'Chiliflager',
    'Bouillon', 'Olivenolie', 'Rapsolie', 'Eddike', 'Balsamico', 'Sojasauce',
    'Ketchup', 'Sennep', 'Remoulade', 'Mayonnaise', 'Dressing', 'Ristede løg',
    'Tomatpuré', 'Hakkede tomater', 'Pastasauce', 'Pesto', 'Karrypasta', 'Kokosmælk',
    'Majs på dåse', 'Kikærter', 'Kidneybønner', 'Bønner i tomatsauce', 'Tun på dåse',
    'Rødkål på glas', 'Rødbeder på glas', 'Agurkesalat', 'Asier', 'Oliven',
    'Syltetøj', 'Marmelade', 'Honning', 'Chokoladepålæg', 'Peanutbutter',
    'Tacoskaller', 'Sovs på brev', 'Suppe på dåse', 'Kaffe', 'Te',
  ] },
  { navn: 'Frost', mad: true, varer: [
    'Frosne ærter', 'Frosne grøntsager', 'Wokblanding', 'Frossen spinat', 'Frosne bær',
    'Pommes frites', 'Kartoffelrösti', 'Frossen pizza', 'Frossen færdigret', 'Fiskepinde',
    'Frossen fisk', 'Frosne rejer', 'Frossen kylling', 'Forårsruller', 'Frosne boller',
    'Frosne rundstykker', 'Butterdej', 'Is', 'Ispinde', 'Isterninger',
  ] },
  { navn: 'Drikkevarer', mad: true, varer: [
    'Vand', 'Danskvand', 'Sodavand', 'Cola', 'Appelsinjuice', 'Æblejuice', 'Saft', 'Iste',
    'Smoothie', 'Energidrik', 'Øl', 'Alkoholfri øl', 'Rødvin', 'Hvidvin', 'Rosévin',
    'Mousserende vin', 'Cider',
  ] },
  { navn: 'Slik og snacks', mad: true, varer: [
    'Chips', 'Popcorn', 'Peanuts', 'Saltstænger', 'Blandede nødder', 'Slik', 'Vingummi',
    'Lakrids', 'Chokolade', 'Chokoladebar', 'Marcipan', 'Flødeboller', 'Småkager', 'Müslibar',
    'Tyggegummi', 'Pastiller',
  ] },
  { navn: 'Rengøring og vask', mad: false, varer: [
    'Opvaskemiddel', 'Opvasketabs', 'Afspændingsmiddel', 'Salt til opvaskemaskine', 'Maskinrens',
    'Vaskepulver', 'Flydende vaskemiddel', 'Skyllemiddel', 'Pletfjerner',
    'Universalrengøring', 'Toiletrens', 'Kalkfjerner', 'Glasrens', 'Klor', 'Brun sæbe',
    'Afløbsrens', 'Ovnrens', 'Luftfrisker', 'Karklude', 'Svampe', 'Opvaskebørste', 'Gulvklude',
    'Mikrofiberklude', 'Gummihandsker', 'Støvsugerposer',
  ] },
  { navn: 'Papir og køkken', mad: false, varer: [
    'Toiletpapir', 'Køkkenrulle', 'Servietter', 'Papirlommetørklæder', 'Affaldsposer',
    'Fryseposer', 'Madpakkeposer', 'Madpapir', 'Bagepapir', 'Sølvpapir', 'Husholdningsfilm',
    'Kaffefiltre', 'Muffinforme', 'Tandstikkere', 'Sugerør', 'Engangsservice',
    'Stearinlys', 'Fyrfadslys', 'Tændstikker', 'Lighter', 'Batterier', 'Elpærer',
    'Grillkul', 'Optændingsblokke',
  ] },
  { navn: 'Personlig pleje', mad: false, varer: [
    'Tandpasta', 'Tandbørste', 'Tandtråd', 'Mundskyl', 'Shampoo', 'Balsam', 'Bodyshampoo',
    'Håndsæbe', 'Håndsprit', 'Deodorant', 'Barberskum', 'Barberblade', 'Bodylotion', 'Håndcreme',
    'Ansigtscreme', 'Solcreme', 'Læbepomade', 'Hårvoks', 'Hårspray', 'Vatpinde', 'Vatrondeller',
    'Vådservietter', 'Bind', 'Tamponer', 'Trusseindlæg', 'Kondomer', 'Plaster',
    'Smertestillende', 'Halspastiller', 'Vitaminpiller', 'Linsevæske',
  ] },
  { navn: 'Baby', mad: false, varer: [
    'Bleer', 'Bleposer', 'Babygrød', 'Babymos', 'Modermælkserstatning', 'Zinksalve', 'Babyolie',
    'Sutter',
  ] },
  { navn: 'Kæledyr', mad: false, varer: [
    'Hundemad', 'Hundegodbidder', 'Hundeposer', 'Kattemad', 'Kattegrus', 'Fuglefrø',
    'Foder til smådyr',
  ] },
  { navn: 'Andet', mad: false, varer: [
    'Blomster', 'Potteplante', 'Blomsterjord', 'Gavepapir', 'Gavebånd', 'Kort', 'Tape',
    'Blade', 'Frimærker', 'Myggespray', 'Sprinklervæske',
  ] },
];

// Alle varer på én liste: { navn, afdeling, mad }
export const DAGLIGVARER = AFDELINGER.flatMap(({ navn: afdeling, mad, varer }) =>
  varer.map((navn) => ({ navn, afdeling, mad })));
