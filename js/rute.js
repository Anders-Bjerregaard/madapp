// Skift af fane fra et andet sted i appen, fx fra forsiden til listen over varer.
// app.js fortæller her, hvordan der skiftes; alle andre kalder bare gaaTil.

let skift = () => {};

export function saetNavigator(funktion) {
  skift = funktion;
}

// gaaTil('varer', { stedId, kunSnart: true })
export function gaaTil(fane, valg) {
  skift(fane, valg);
}
