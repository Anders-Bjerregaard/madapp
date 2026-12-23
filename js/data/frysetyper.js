// FRYSETIDER – ret dem her.
//
// Vejledende frysetid i måneder ved -18 grader. Tiderne handler om smag og
// konsistens, ikke om sikkerhed. Kilderne er ikke helt enige, så værdierne kan
// også rettes inde i appen under Indstillinger. Det er disse tal, appen starter med.

export const FRYSETYPER = [
  { id: 'hjortevildt', navn: 'Hjortevildt, hele stykker', ikon: '🦌', maaneder: 9, kilde: 'Liebherr' },
  { id: 'vildt', navn: 'Andet vildt og fuglevildt', ikon: '🦆', maaneder: 6, kilde: 'Forsigtigt skøn' },
  { id: 'hakket', navn: 'Hakket kød, også af vildt', ikon: '🥩', maaneder: 3, kilde: 'foodsafety.gov (3-4)' },
  { id: 'okse', navn: 'Oksekød, hele stykker', ikon: '🥩', maaneder: 10, kilde: 'Too Good To Go (10-12)' },
  { id: 'lam', navn: 'Lam', ikon: '🐑', maaneder: 10, kilde: 'Liebherr' },
  { id: 'svin', navn: 'Svinekød', ikon: '🐖', maaneder: 6, kilde: 'Too Good To Go, Liebherr' },
  { id: 'fjerkrae', navn: 'Kylling og andet fjerkræ', ikon: '🍗', maaneder: 4, kilde: 'Too Good To Go' },
  { id: 'bacon', navn: 'Bacon og pølser', ikon: '🥓', maaneder: 1, kilde: 'Samsung, foodsafety.gov (1-2)' },
  { id: 'magerfisk', navn: 'Mager fisk', ikon: '🐟', maaneder: 6, kilde: 'Too Good To Go' },
  { id: 'fedfisk', navn: 'Fed fisk', ikon: '🐟', maaneder: 3, kilde: 'Too Good To Go (3-4)' },
  { id: 'broed', navn: 'Brød', ikon: '🍞', maaneder: 6, kilde: 'Too Good To Go (6-7)' },
  { id: 'groent', navn: 'Grøntsager', ikon: '🥦', maaneder: 6, kilde: 'Liebherr (6-12)' },
  { id: 'frugt', navn: 'Frugt og bær', ikon: '🍓', maaneder: 8, kilde: 'Liebherr (8-12)' },
  { id: 'faerdigret', navn: 'Færdigretter, supper og rester', ikon: '🍲', maaneder: 3, kilde: 'Liebherr' },
  { id: 'andet', navn: 'Andet', ikon: '🍽️', maaneder: 3, kilde: 'Forsigtigt skøn' },
];

// Typen, en vare får, når navnet ikke siger noget.
export const STANDARDTYPE = 'andet';

// Hvornår en vare bliver gul ("Brug snart"):
// Ved frysetider på KORT_FRYSETID måneder eller mindre: under SNART_DAGE_KORT dage tilbage.
// Ellers: under en måned tilbage.
export const KORT_FRYSETID = 3;
export const SNART_DAGE_KORT = 14;

// GÆT AF TYPE UD FRA NAVNET
//
// Reglerne prøves oppefra, og den første, der passer, vinder. Rækkefølgen betyder
// derfor noget: "hjortegryde" skal være en færdigret, før "hjort" gør den til vildt.
//   del:   teksten indgår et sted i navnet        ("laks" passer på "røget laks")
//   helt:  et helt ord i navnet                   ("and" passer ikke på "mandler")
//   start: et ord begynder sådan                  ("lam" passer på "lammekølle")
//   slut:  et ord ender sådan                     ("suppe" passer på "kyllingesuppe")
//   undtagen: reglen gælder ikke, hvis navnet også passer på en af disse typer
export const GAETTEREGLER = [
  {
    type: 'faerdigret',
    del: ['lasagne', 'bolognese', 'sovs', 'sauce', 'bouillon', 'frikadelle', 'kødbolle', 'pizza',
      'tærte', 'pandekage', 'forårsrulle', 'biksemad', 'ragout', 'risotto', 'postej', 'chili con',
      'færdig', 'tarteletfyld', 'pirog', 'burrito', 'karry'],
    helt: ['rest', 'rester', 'ret', 'retter'],
    slut: ['suppe', 'supper', 'gryde', 'gryder', 'ret', 'retter', 'fond'],
  },
  {
    type: 'bacon',
    del: ['bacon', 'pølse', 'medister', 'chorizo', 'salami', 'frankfurter', 'pepperoni'],
  },
  {
    type: 'hakket',
    del: ['hakket', 'hakkekød', 'hakkebøf', 'karbonade', 'burgerbøf'],
    slut: ['fars'],
    undtagen: ['groent', 'frugt'],
  },
  { type: 'lam', start: ['lam'] },
  {
    type: 'hjortevildt',
    del: ['hjort', 'rådyr', 'dådyr', 'krondyr', 'sikadyr', 'rensdyr', 'råbuk', 'kronvildt', 'dåvildt', 'råvildt'],
    start: ['dyre', 'elg'],
    helt: ['buk'],
  },
  {
    type: 'vildt',
    del: ['vildsvin', 'vildt', 'fasan', 'gråand', 'krikand', 'vildand', 'grågås', 'vildgås', 'skovdue',
      'sneppe', 'agerhøne', 'rype', 'kanin'],
    start: ['hare'],
    helt: ['due', 'duer'],
  },
  {
    type: 'okse',
    del: ['okse', 'kalv', 'entrecote', 'entrecôte', 'culotte', 'cuvette', 'roastbeef', 'ribeye',
      'tyksteg', 'tyndsteg', 'spidsbryst'],
    helt: ['bøf', 'bøffer', 'steak', 'steaks'],
  },
  {
    type: 'svin',
    del: ['svin', 'flæsk', 'kotelet', 'mørbrad', 'skinke', 'spareribs', 'ribben', 'kamsteg',
      'nakkefilet', 'schnitzel', 'pork', 'gris'],
  },
  {
    type: 'fjerkrae',
    del: ['kylling', 'kalkun', 'høne', 'høns', 'poussin', 'fjerkræ', 'andebryst', 'andelår', 'andesteg', 'gåse'],
    helt: ['and', 'ænder', 'gås', 'gæs', 'hane'],
  },
  {
    type: 'fedfisk',
    del: ['laks', 'makrel', 'sild', 'ørred', 'hellefisk', 'tunbøf', 'tunfisk', 'sardin', 'ansjos'],
    helt: ['ål', 'tun'],
  },
  {
    type: 'magerfisk',
    del: ['fisk', 'torsk', 'rødspætte', 'kuller', 'skrubbe', 'aborre', 'gedde', 'sandart', 'reje',
      'pighvar', 'slethvar', 'flynder', 'kulmule', 'pangasius', 'havkat', 'musling', 'krebs',
      'hummer', 'blæksprutte', 'søtunge'],
    helt: ['sej', 'lange', 'ising'],
  },
  {
    type: 'broed',
    del: ['brød', 'rundstykke', 'baguette', 'flute', 'toast', 'croissant', 'bagel', 'naan',
      'tortilla', 'pita', 'focaccia', 'ciabatta'],
    slut: ['bolle', 'boller', 'dej'],
  },
  {
    type: 'groent',
    del: ['ærter', 'bønne', 'spinat', 'broccoli', 'majs', 'grønt', 'gulerod', 'gulerødder', 'kål',
      'porre', 'løg', 'peber', 'svamp', 'champignon', 'kantarel', 'edamame', 'wok', 'rodfrugt',
      'græskar', 'squash', 'asparges', 'kartof', 'pommes', 'persille', 'dild', 'rødbede', 'selleri',
      'tomat', 'chili', 'ingefær', 'basilikum', 'pastinak', 'urter'],
  },
  {
    type: 'frugt',
    del: ['bær', 'frugt', 'rabarber', 'æble', 'mango', 'banan', 'ananas', 'hyben', 'fersken', 'pære',
      'smoothie', 'hyld', 'blomme', 'ribs', 'abrikos', 'melon', 'citron', 'appelsin', 'figen', 'druer'],
  },
];
