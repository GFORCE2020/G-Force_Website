// ftc.js — the FTC Scout + Events tab: one box for a team number or an event. Each result shows the live FTC Events page
// and the FTCScout numbers together.
import { officialView } from './official.js';
import { eventsView } from './events.js';

export function ftcTab({ form, input, quick, team, event, esc, fmt }) {
  const results = officialView({ form, input, out: team, esc, fmt });
  const events = eventsView({ quick, out: event, esc, fmt, onTeam: n => { show(n); form.scrollIntoView({ block: 'center' }); } });
  const show = (n, fresh) => { events.clear(); results.show(n, fresh); };
  form.onsubmit = e => {
    e.preventDefault(); input.blur(); const t = input.value.trim(); if (!t) return;
    if (/^\d+$/.test(t)) show(t, true); else { results.clear(); events.find(t); }
  };
  quick.onclick = e => { const b = e.target.closest('[data-c]'); if (b) { input.value = ''; results.clear(); events.show(b.dataset.c); } };
  return { show, open: events.open };
}
