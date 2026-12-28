// live.js — the official FTC Events page, shown inside the scouter. On a competition day it has the scores first.
// FTC Events asks websites not to copy its pages, so this shows the real page itself and reads nothing from it.
const SITE = 'https://ftc-events.firstinspires.org/2026/'; // 2026–27, BIOBUZZ
// views: [[label, path]]; the first one opens straight away
// note: set when that page may not exist; then it opens only when someone asks for it
export function livePanel(box, views, note) {
  let cur = views[0][1];
  box.className = 'live';
  box.innerHTML = `<div class="row wrap lhead"><h4>Live on FTC Events</h4><button type="button" class="ghost sm" data-l="re">Reload</button><a class="link" target="_blank" rel="noopener">Open the page ↗</a></div>
    ${views.length > 1 ? `<div class="chips">${views.map(([t], i) => `<button type="button" data-v="${i}">${t}</button>`).join('')}</div>` : ''}<div class="lframe"></div>`;
  const load = () => {
    const f = document.createElement('iframe'); // a new one each time, so Back in the browser still works
    f.title = 'Official FTC Events page'; f.referrerPolicy = 'no-referrer'; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'); f.src = SITE + cur;
    box.querySelector('.lframe').replaceChildren(f); box.querySelector('a').href = SITE + cur;
    box.querySelectorAll('[data-v]').forEach((b, i) => b.classList.toggle('on', views[i][1] === cur));
  };
  const ask = () => {
    box.className = '';
    box.innerHTML = `<p class="note">${note} <button type="button" class="linkbtn" data-l="re">Check FTC Events</button></p>`;
    box.onclick = e => { if (!e.target.closest('button')) return; e.stopPropagation(); livePanel(box, views); };
  };
  if (note) return ask();
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.v) cur = views[+b.dataset.v][1]; load(); };
  load();
}
