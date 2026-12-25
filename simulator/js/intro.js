// intro.js — the opening film: five short shots, shown before the loading screen.
// It starts at once on plain cards and uses the 3D arena as soon as that is ready.
// Any key, click, tap or controller button skips it.
// camera shot (arena.js), small line, big words, milliseconds
const CARDS = [
  ['track', 'FTC team', '19013', 2100],
  ['chase', 'From', 'Mumbai, India', 1900],
  ['around', '', 'Practise your <em>bot</em>', 1900],
  ['behind', '', 'Practise your <em>code</em>', 1900],
  ['rise', '', 'Practise your <em>match</em>', 2200],
];

export function playIntro({ root, arena, sound, onDone }) {
  const card = root.querySelector('.intro-card');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let over = false, scene = null, raf = 0, held = false, timer = 0, at = 0;
  if (calm) return onDone && onDone();
  root.hidden = false; document.body.classList.add('in-intro');

  function look() { root.className = 'intro shots ' + (scene ? 'has-3d' : at % 2 ? 'ink' : 'lime'); if (scene) scene.setShot(CARDS[at][0]); }
  function shots(i) {
    if (over) return;
    if (i >= CARDS.length) return finish();
    at = i; look();
    const [, small, big, ms] = CARDS[i];
    card.innerHTML = `${small ? `<small>${small}</small>` : ''}<b>${big}</b>`;
    card.classList.remove('go'); void card.offsetWidth; card.classList.add('go');
    sound.cut();
    timer = setTimeout(() => shots(i + 1), ms);
  }
  function finish() {
    if (over) return; over = true;
    clearTimeout(timer); cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true); root.removeEventListener('click', finish);
    document.body.classList.remove('in-intro');
    onDone && onDone();                       // the loading screen is already up behind the fade
    root.classList.add('hide');
    setTimeout(() => { root.hidden = true; }, 600);
  }
  const onKey = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return; e.preventDefault(); e.stopPropagation(); finish(); };
  addEventListener('keydown', onKey, true); root.addEventListener('click', finish);
  // controller: acts when the button is let go, so the press does not also choose something on the next screen
  (function pad() {
    const any = navigator.getGamepads ? [...navigator.getGamepads()].some(p => p && p.buttons.some(b => b.pressed)) : false;
    if (held && !any) return finish();
    held = any; raf = requestAnimationFrame(pad);
  })();

  shots(0);
  arena.then(a => { if (!over && a) { scene = a; look(); } });
}
