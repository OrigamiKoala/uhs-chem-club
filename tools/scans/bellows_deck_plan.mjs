/**
 * scans/bellows_deck_plan.mjs — the works from above, for `prep_bellows.py`'s part `deck` to paint dirt, wear and white lines on.
 *
 *   node tools/scans/bellows_deck_plan.mjs <download dir>        writes <download dir>/plan.json
 *
 * Read off `works-plan.js`, so it is run again whenever the walk's layout moves (then `prep_bellows.py ... deck`).
 */
import fs from 'node:fs';
import { makeWorksPlan, PAD, PAD_R, PLINTH, SPHERE, HOLDER, COLDBOX, WALL_HALF, DECK_MAP } from '../../src/three/bellows/works-plan.js';

const plan = makeWorksPlan(), r2 = v => +v.toFixed(2);
const rect = (r, o = 0) => [r.minX - o, r.maxX + o, r.minZ - o, r.maxZ + o].map(r2);
const worn = [];
for (const v of plan.openVols) {
  // The lines walked over a deck: between every pair of its doorways, cutting across on a dog-leg through its middle rather than along its edge.
  const doors = v.openings.filter(o => o.pass !== false).map(o => plan.doorPoint(v, o)), mid = [(v.rect.minX + v.rect.maxX) / 2, (v.rect.minZ + v.rect.maxZ) / 2];
  for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++) {
    const a = doors[i], b = doors[j];
    if (Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1) worn.push([a, mid], [mid, b]); else worn.push([a, b]);
  }
}
/** A white line 0.45 m in from the edge of every deck and catwalk, broken where a way through crosses it. */
const lines = [];
for (const v of plan.openVols) {
  const r = v.rect, o = 0.45;
  for (const side of ['minX', 'maxX', 'minZ', 'maxZ']) {
    const alongZ = side.endsWith('X'), lo = (alongZ ? r.minZ : r.minX) + o, hi = (alongZ ? r.maxZ : r.maxX) - o, at = r[side] + (side.startsWith('min') ? o : -o);
    const gaps = v.openings.filter(q => q.side === side && q.pass !== false).map(q => [q.lo - 0.1, q.hi + 0.1]).sort((a, b) => a[0] - b[0]);
    let t = lo;
    for (const [a, b] of [...gaps, [hi, hi]]) { if (a - t > 0.4) lines.push(alongZ ? [[at, r2(t)], [at, r2(Math.min(a, hi))]] : [[r2(t), at], [r2(Math.min(a, hi)), at]]); t = Math.max(t, b); }
  }
}
const [px, pz] = PAD;
fs.writeFileSync(`${process.argv[2]}/plan.json`, JSON.stringify({
  m: DECK_MAP.m, c: DECK_MAP.c, worn: worn.map(l => l.map(p => p.map(r2))), lines,
  solid: [...plan.roofedVols.map(v => rect(v.rect, WALL_HALF)), rect(PLINTH, 0.45), rect(SPHERE.skirt), rect(COLDBOX, 0.25)], round: [[HOLDER.x, HOLDER.z, HOLDER.r + 0.45]],
  open: plan.openVols.map(v => rect(v.rect)), pad: [px, pz, PAD_R]
}));
console.log('plan.json', plan.openVols.length, 'decks', worn.length, 'worn', lines.length, 'lines', 'pad', px, pz);
