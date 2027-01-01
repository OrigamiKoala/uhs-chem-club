/**
 * lab/plates.js — The chromatography strip: spots on a pencil line, a solvent that climbs, dyes that keep up with it or fall behind.
 *
 * A strip is an item `{ ware: 'plate', line (cm from its foot), front, lanes [{ of, dyes [{ id, at, amount }] }], start }`. How far a dye keeps up is its Rf in that solvent,
 * from `DYES_ON_PAPER`. The three are measured on Whatman 1 chromatography paper (Kandel 1992, J. Chem. Educ. 69, 988, and the usual school lab built on it): in dilute salt
 * water the dyes part, in plain water they all ride near the front, in 2-propanol they barely leave the line.
 */
import { ware } from './ware.js';

export const STRIP = { w: 7.5, h: 11, lanes: 4, top: 9.6 };
export const DYES_ON_PAPER = {
  red40: { name: 'Red 40', rgb: [0.78, 0.07, 0.13], rf: { salt: 0.42, water: 0.9, propanol: 0.05 } },
  yellow5: { name: 'Yellow 5', rgb: [0.93, 0.76, 0.05], rf: { salt: 0.64, water: 0.95, propanol: 0.03 } },
  blue1: { name: 'Blue 1', rgb: [0.04, 0.32, 0.75], rf: { salt: 0.93, water: 0.98, propanol: 0.22 } }
};
/** How deep the solvent stands in a jar, cm from the foot of a strip in it. */
export const depthIn = jar => { const w = ware(jar.ware); return jar.c.ml > 0.01 ? w.levelOf(jar.c.ml) - w.floor : 0; };

const key = (id, label, x = {}) => ({ id, label, ...x });
export const PLATE = {
  keys(s, a, b) {
    if (a.ware === 'plate') return b.ware === 'developing-jar' ? [key('stand', 'Stand it in the jar')] : [];
    return a.dyes && b.ware === 'plate' ? [key('spot', 'Touch a spot')] : [];
  },
  keysOn(s, i) { return [...(i.in ? [key('unstand', 'Take it out')] : [key('line', 'Line at 1.0 cm', { v: 1, on: i.line === 1 }), key('line', 'Line at 0.5 cm', { v: 0.5, on: i.line === 0.5 })]), key('fresh', 'Take a new strip')]; },
  acts: say => ({
    line(s, i, b, n, v) { if (i.lanes.length) return say(s, 'The spots are already on. Take a new strip to change the line.'); i.line = v; return s; },
    spot(s, a, b) { if (b.in) return say(s, 'Take the strip out first.'); if (!b.line) return say(s, 'Pencil a line first, so you know where the spots began.'); const had = b.lanes.find(l => l.of === a.id); if (had) { had.dyes.forEach(d => { d.amount = Math.min(1.6, d.amount * 1.3); }); return s; } if (b.lanes.length >= STRIP.lanes) return say(s, 'The strip is full.'); b.lanes.push({ of: a.id, label: a.short || a.label, dyes: Object.entries(a.dyes).map(([id, amount]) => ({ id, at: b.line, amount })) }); return s; },
    stand(s, a, b) { const d = depthIn(b); if (d < 0.1) return say(s, 'Pour solvent into the jar first.'); a.in = b.id; a.on = null; a.front = Math.max(a.front || 0, d); a.solvent = b.solvent || 'water'; if (d >= a.line - 0.05) { a.drowned = true; for (const l of a.lanes) for (const q of l.dyes) q.amount *= 0.18; return say(s, 'The solvent covers the spots, and color is streaming off into the jar.'); } return s; },
    unstand(s, a) { a.in = null; return s; },
    fresh(s, a) { Object.assign(a, { in: null, line: null, lanes: [], front: 0, drowned: false, solvent: null }); return s; }
  }),
  pass(s, i, seconds) {
    if (!i.in || !i.lanes) return; const jar = s.items[i.in]; const from = depthIn(jar); if (from < 0.1) return;
    // A front climbs as the square root of time: 8 cm takes about 25 minutes.
    const was = i.front; const x2 = Math.max(0, was - from) ** 2 + seconds * 0.043; i.front = Math.min(STRIP.top, from + Math.sqrt(x2));
    for (const l of i.lanes) for (const d of l.dyes) { const rf = DYES_ON_PAPER[d.id].rf[i.solvent] ?? 0.5; if (i.front > i.line) d.at = i.line + rf * (i.front - i.line); }
  }
};
