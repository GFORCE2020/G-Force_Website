// intro.js — the opening: three short camera shots in the 3D arena, then the title screen.
// Any key, click, tap or controller button goes on to the menu at any time.
const CARDS = [['track', 'FTC TEAM', '19013'], ['chase', 'FROM', 'MUMBAI, INDIA'], ['rise', 'YOUR ROBOT', 'YOUR CODE']];
const SHOT_MS = 2300;

export function playIntro({ root, arena, sound, onDone }) {
  const card = root.querySelector('.intro-card'), timers = [];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let over = false, scene = null, raf = 0, held = false;
  root.hidden = false; root.className = 'intro loading'; document.body.classList.add('in-intro');
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function title() {
    if (over) return;
    root.className = 'intro title' + (scene ? ' has-3d' : '');
    if (scene) scene.setShot('title');
    sound.hit();
    root.querySelector('#introGo').focus({ preventScroll: true });
  }
  function shots(i) {
    if (over) return;
    if (i >= CARDS.length) return title();
    const [shot, small, big] = CARDS[i];
    scene.setShot(shot);
    root.className = 'intro shots has-3d';
    card.innerHTML = `<small>${small}</small><b>${big}</b>`;
    card.classList.remove('go'); void card.offsetWidth; card.classList.add('go');
    sound.cut();
    later(() => shots(i + 1), SHOT_MS);
  }
  function finish() {
    if (over) return; over = true;
    timers.forEach(clearTimeout); cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey, true); root.removeEventListener('click', finish);
    sound.start();
    if (scene) scene.setShot('menu');
    root.classList.add('hide'); document.body.classList.remove('in-intro');
    setTimeout(() => { root.hidden = true; onDone && onDone(); }, calm ? 0 : 600);
  }
  const onKey = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.key === 'Shift') return;
    if (document.activeElement && document.activeElement.id === 'introBot' && (e.key === 'Enter' || e.key === ' ')) return; // its own click does the job
    e.preventDefault(); e.stopPropagation(); finish(); };
  addEventListener('keydown', onKey, true); root.addEventListener('click', finish);
  // controller: acts when the button is let go, so the press does not also choose a menu item
  (function pad() {
    const any = navigator.getGamepads ? [...navigator.getGamepads()].some(p => p && p.buttons.some(b => b.pressed)) : false;
    if (held && !any) return finish();
    held = any; raf = requestAnimationFrame(pad);
  })();

  // no 3D after 6 s (slow network, no WebGL): show the title without it
  Promise.race([arena, new Promise(ok => later(() => ok(null), 6000))]).then(a => {
    if (over) return;
    scene = a;
    if (a && !calm) shots(0); else title();
  });
}
