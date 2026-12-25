// phone.js — the simulator is for computers. A phone gets this page instead of the field.
export const isPhone = () => {
  const ua = navigator.userAgent, small = Math.min(screen.width, screen.height) < 600;
  return /iPhone|iPod|Windows Phone/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua)) || (small && matchMedia('(pointer: coarse)').matches);
};
export function phoneGate(home = '../index.html') {
  if (!isPhone()) return false;
  document.body.className = 'phone-stop';
  document.body.innerHTML = `<main><h1>You need a computer</h1><p>The simulator runs on a laptop or PC, with a keyboard or a game controller. Open this page there to drive.</p>
    <p>On your phone you can still use our Scorer, How To and the rules.</p>
    <p class="row wrap"><a class="btn primary" href="${home}#game">See this year’s game</a><a class="btn" href="${home}#scorer">Scorer</a></p></main>`;
  return true;
}
