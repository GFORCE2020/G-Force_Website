// names.js — random made-up team names for AI robots, the career and tournaments. None is meant to be a real FTC team.
const A = ['Cobalt', 'Copper', 'Paper', 'Velvet', 'Midnight', 'Marble', 'Saffron', 'Static', 'Crooked', 'Amber', 'Quiet', 'Rusty', 'Turbo', 'Pepper', 'Hollow', 'Lunar', 'Mango', 'Plastic', 'Thirsty', 'Wobbly', 'Neon', 'Granite', 'Lost', 'Sleepy'];
const B = ['Kettles', 'Orchard', 'Foxes', 'Teacups', 'Lanterns', 'Pigeons', 'Noodles', 'Harbour', 'Comets', 'Umbrellas', 'Otters', 'Biscuits', 'Tractors', 'Pancakes', 'Compass', 'Walnuts', 'Dominoes', 'Magpies', 'Buttons', 'Volcano', 'Trombones', 'Cactus', 'Suitcases', 'Penguins'];
const mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
// n different names; no word is used twice
export const teamNames = n => { const a = mix(A), b = mix(B); return Array.from({ length: Math.min(n, A.length) }, (_, i) => `${a[i]} ${b[i]}`); };
export const US = 'G-Force 19013';
