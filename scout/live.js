// live.js — the official FTC Events page, shown inside the scouter. On a competition day it has the scores first.
// FTC Events asks websites not to copy its pages, so this shows the real page itself and reads nothing from it.
const SITE = 'https://ftc-events.firstinspires.org/2026/'; // 2026–27, BIOBUZZ
// views: [[label, path]]; the first one opens straight away
export function livePanel(box, views) {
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
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.v) cur = views[+b.dataset.v][1]; load(); };
  load();
}
