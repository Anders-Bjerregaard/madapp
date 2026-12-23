// Swipe på en række: træk til venstre eller højre for at udføre en handling.
// Lodret rulning virker som normalt, fordi rækken kun tager vandrette træk
// (CSS: touch-action: pan-y).

const START = 10;          // så langt skal fingeren flytte sig, før det tæller som et swipe
const UDLOES_ANDEL = 0.32; // andel af rækkens bredde, der udløser handlingen

// raekke:  elementet, der lyttes på
// indhold: den del, der flytter sig med fingeren
// venstre / hoejre: funktion, der kaldes, når der er swipet langt nok den vej (eller null)
export function goerSwipebar(raekke, indhold, { venstre, hoejre }) {
  let start = null;
  let swiper = false;
  let dx = 0;

  raekke.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    swiper = false;
    dx = 0;
  });

  raekke.addEventListener('pointermove', (e) => {
    if (!start) return;
    const x = e.clientX - start.x;
    const y = e.clientY - start.y;
    if (!swiper) {
      if (Math.abs(y) > START && Math.abs(y) > Math.abs(x)) { start = null; return; }   // der rulles
      if (Math.abs(x) < START) return;
      swiper = true;
      raekke.setPointerCapture(e.pointerId);
      raekke.classList.add('swipes');
    }
    // Den vej, der ikke har en handling, giver kun lidt efter.
    dx = (x < 0 && !venstre) || (x > 0 && !hoejre) ? x / 5 : x;
    indhold.style.transform = `translateX(${dx}px)`;
    raekke.classList.toggle('mod-venstre', dx < 0);
    raekke.classList.toggle('mod-hoejre', dx > 0);
    raekke.classList.toggle('udloeser', Math.abs(dx) > raekke.offsetWidth * UDLOES_ANDEL);
  });

  const slip = () => {
    if (!start) return;
    start = null;
    if (!swiper) return;
    swiper = false;
    const langtNok = Math.abs(dx) > raekke.offsetWidth * UDLOES_ANDEL;
    const handling = dx < 0 ? venstre : hoejre;
    raekke.classList.remove('swipes', 'udloeser');
    // Et swipe må ikke også tælle som et tryk på rækken.
    const slugKlik = (e) => { e.stopPropagation(); e.preventDefault(); };
    raekke.addEventListener('click', slugKlik, { capture: true, once: true });
    setTimeout(() => raekke.removeEventListener('click', slugKlik, { capture: true }), 60);
    if (langtNok && handling) {
      handling();
    } else {
      indhold.style.transform = '';
      raekke.classList.remove('mod-venstre', 'mod-hoejre');
    }
  };
  raekke.addEventListener('pointerup', slip);
  raekke.addEventListener('pointercancel', slip);
}
