// daily.js — the Daily challenge: one BIOBUZZ task a day, the same for everybody.
// The task comes from the date in India (UTC+5:30) and nothing else, so it needs no server and works offline.
// Everyone gets the same robot, alliance, start position and clock. The board is in global.js.
// Changing a list below changes past and coming days for everyone, so old and new copies would disagree.
import { store } from './storage.js';
import { PRESETS } from './robot-config.js';

const IST = 5.5 * 36e5, DAY = 864e5;
const dayNumber = ms => Math.floor((ms + IST) / DAY);
export const dayKey = (ms = Date.now()) => new Date(dayNumber(ms) * DAY).toISOString().slice(0, 10);
export const msLeft = (ms = Date.now()) => (dayNumber(ms) + 1) * DAY - IST - ms;
export const dayName = key => new Date(key + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

const KINDS = ['tips', 'points', 'rings', 'flowers', 'home'];
// Red's rings. Blue drives the same route turned half round, as the field itself is.
const A = [-45, 45], B = [-45, -45], C = [0, -45], D = [45, -45], E = [45, 45], F = [0, 45];
const ROUTES = [['Lap of the field', [A, B, C, D, E, F]], ['Lap the other way', [F, E, D, C, B, A]], ['Figure of eight', [A, B, C, F, E, D]], ['Zigzag', [B, C, F, A, B]], ['Under the Hive and back', [F, C, D, E, F, C]]];
const START = { red: [['by the left wall, in the middle', -63, 6], ['by the left wall, at the audience end', -63, 50]], blue: [['by the right wall, in the middle', 63, -6], ['by the right wall, at the rear end', 63, -50]] };

const TELEOP = 120;
export function dailyTask(key = dayKey()) {
  const n = Math.round(Date.parse(key + 'T00:00:00Z') / DAY);
  let s = n * 2654435761 >>> 0; // the same numbers on every device
  const roll = list => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return list[((t ^ t >>> 14) >>> 0) % list.length]; };
  const kind = KINDS[n % KINDS.length], drive = kind === 'rings' || kind === 'home';
  const alliance = roll(['red', 'blue']), start = roll([0, 1]);
  const id = roll(drive ? ['p-dart', 'p-anvil', 'p-gforce', 'p-twin'] : ['p-gforce', 'p-swivel', 'p-dart', 'p-twin']), robot = PRESETS.find(p => p.id === id);
  const [, x, z] = START[alliance][start];
  const t = { key, kind, alliance, start, robot, x, z, place: START[alliance][start][0], timed: kind !== 'points' && kind !== 'flowers' };
  if (kind === 'tips') { t.n = roll([2, 3, 4]); t.secs = TELEOP; t.name = `Race to ${t.n} Hive tips`; t.text = `Tip your Hive ${t.n} times as fast as you can.`; t.rule = 'Driver control, with 2 minutes on the clock. The fastest time wins.'; }
  if (kind === 'points') { t.secs = roll([60, 90, 120]); t.name = `Most points in ${t.secs} seconds`; t.text = `Score as much as you can in the last ${t.secs} seconds of a match.`; t.rule = `Flowers ${t.secs === 60 ? 'are open from the start' : 'open when 1:00 remains'}. Parking, Flowers, the Garden and what is left in your Hive count at the end.`; }
  if (kind === 'flowers') { t.secs = 60; t.name = 'Flowers only'; t.text = 'The last 60 seconds of a match, but only Flower points count.'; t.rule = 'You own a Flower when your Nectar is the top one in it: 2 points for each element, and 5 more if your Nectar is also the lowest. Your human player hands you Nectar in your Loading zone.'; }
  if (drive) {
    const [name, route] = roll(ROUTES); t.points = alliance === 'red' ? route : route.map(([a, b]) => [-a, -b]);
    t.name = kind === 'home' ? `${name}, then home` : name;
    t.text = `Drive through ${route.length} rings in order${kind === 'home' ? ', then stop in your Loading zone' : ''}, as fast as you can.`;
    t.rule = `Each touch of the field structures adds 1 second.${kind === 'home' ? ' At least half the robot must be inside the zone when it stops.' : ''}`;
  }
  return t;
}
// the points of a run that count today
export const countsToday = (task, label) => task.kind !== 'flowers' || label.startsWith('FLOWER');
export const showResult = (task, v) => task.timed ? v.toFixed(2) + ' s' : v + ' pts';

/* your best run today, kept in this browser only */
export const dailyBest = key => { const d = store.get('daily', null); return d && d.day === key ? d.best : null; };
export function keepBest(task, value) {
  const old = dailyBest(task.key); if (old != null && (task.timed ? old <= value : old >= value)) return false;
  store.set('daily', { day: task.key, best: value }); return true;
}
