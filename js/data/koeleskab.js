// KØLESKAB – ret tallene her.
//
// I køleskabet regner appen ikke selv en holdbarhed ud. Den bruger den dato,
// du skriver ind fra pakken ("Holdbar til"). Uden dato viser den kun, hvor
// længe varen har ligget.

// En vare bliver gul ("Brug snart"), når der er så mange dage eller færre tilbage.
export const SNART_DAGE_KOEL = 2;

// Hurtige valg til datoen "Holdbar til", regnet fra i dag.
export const HOLDBAR_GENVEJE = [
  { navn: '3 dage', dage: 3 },
  { navn: '1 uge', dage: 7 },
  { navn: '2 uger', dage: 14 },
];

// Kun til rækkefølgen i listen: en vare uden dato sorteres, som om den holder
// så mange dage fra den blev lagt i køleskabet.
export const SORTERING_UDEN_DATO = 14;
