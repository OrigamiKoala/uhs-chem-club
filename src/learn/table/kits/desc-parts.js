/**
 * kits/desc-parts.js — what the instruments of Kettle's descriptive benches (q13 to q16) share: a printed line, a tube in a row, the row's rack, and two
 * cards narrow enough for a formula (a statement card is 34 wide, so five of them cannot lie in a row).
 */

import { say } from './matter-draw.js';
import { INKS } from './graph-draw.js';
import { standAt } from './instrument.js';
import { registerPiece } from './pot-registry.js';
import { slab } from './pot-draw.js';

/** The usual vessel on the left of a 120 by 64 plate. */
export const GLASS = { x: 7, y: 13, w: 34, h: 34 };
/** Water with a white solid hanging in it. */
export const WHITE = '#dfe3e0';
export const ce = f => `$\\ce{${f}}$`;
/** One line of print, centered on `x` unless told otherwise, never wider than `w`. */
export const line = (ctx, F, t, x, y, u = 2.4, color = INKS.text, w = 70, align = 'center') => say(ctx, t, F.x(x), F.y(y), F.size(u, 5.4), { align, color, weight: 700, maxW: F.len(w) });

/** A test tube in a row: `tint` null for a clear one. `more` goes on the glass as it is. */
export const TUBE = { y: 10, w: 10.5, h: 33 };
export const tube = (key, x, tint, ions, more = {}) => ({ key, shape: 'tube', x, ...TUBE, fit: 0.9, water: 3, contents: ions.map(([f, n, phase = 'aq']) => ({ f, phase, n })), liquid: tint ? { level: 0.62, tint, deep: true } : { level: 0.62 }, ...more });
/** The wooden rack that carries a row of them (`lab-rigs.js`'s `rackRig`). */
export const rackOf = (list, pad = 2) => ({ x0: list[0].x - pad, x1: list[list.length - 1].x + TUBE.w + pad, y: standAt({ ...TUBE, y: list[0].y }), h: TUBE.h * 0.86, r: TUBE.w / 2 });

/** A card for one formula: `ioncard` for an ion, `saltcard` to lie under a tube. */
const formulaCard = (kind, rect, u) => {
  registerPiece(kind, {
    kind: { r: 7, rect, nojoin: true },
    paint(ctx, p, state, o) { const box = slab(ctx, o, rect, '#2a2620'); say(ctx, p.label, o.x, o.y, Math.max(7.2, u * o.sc), { align: 'center', weight: 600, maxW: box.w - 1.6 * o.sc, color: INKS.text }); },
    faceKey: p => `${kind}|${p.label}`,
    printed: p => String(p.label)
  });
  return (id, label, at) => ({ id, kind, label, at, props: {} });
};
export const ionCard = formulaCard('ioncard', { hw: 10.5, hh: 5 }, 3.1);
export const saltCard = formulaCard('saltcard', { hw: 7.2, hh: 4.5 }, 2.7);
