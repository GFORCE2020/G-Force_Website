// text.js — shows the manual's capital-letter terms in normal writing: "HIVE TIP" becomes "Hive tip".
// Only for what people read. The score log and the leaderboard keep the manual's own labels.
const NAMES = /INTO THE DEEP|G-FORCE|CENTERSTAGE|BIOBUZZ|DECODE/g;
const KEEP = new Set(['FTC', 'FIRST', 'FRC', 'RP', 'USB', 'PNG', 'JSON', 'WASD', 'FPS', 'DEV', 'PDF', 'ID', 'CAD', 'OK', 'REC', 'LED', 'GPP', 'PGP', 'PPG']);
const SMALL = new Set(['NOT', 'ONE', 'ONLY', 'AND', 'OR', 'ALL']); // capitals used for stress
const RUN = /(?<![\w.])[A-Z]{2,}(?:['’]?s)?(?![\w(])(?:[ -][A-Z]{2,}(?:['’]?s)?(?![\w(]))*/g;

export function nice(text) {
  const kept = [];
  return String(text).replace(NAMES, m => `\u0001${kept.push(m) - 1}\u0002`)
    .replace(RUN, run => {
      let first = true;
      return run.replace(/[A-Z]{2,}(?:['’]?s)?/g, w => {
        const bare = w.replace(/['’]?s$/, '');
        if (KEEP.has(bare)) return w;
        if (first && SMALL.has(bare)) return w.toLowerCase();
        const out = first ? w[0] + w.slice(1).toLowerCase() : w.toLowerCase();
        first = false; return out;
      });
    })
    .replace(/\u0001(\d+)\u0002/g, (_, i) => kept[i]);
}
