/**
 * verdigris/works/crowns.js — What the fort's towers wear: each one its own.
 *
 *   the tide tower (south-east)    machicolations, a round turret hung on every corner, a steep pavilion roof with dormers
 *   the acid store (south-west)    a boarded timber hoarding on struts, as it was hung for a siege and never taken down, a crow's-nest over it
 *   the water gate (north)         an arcaded octagon and a ribbed copper dome with a lantern
 *   the keep                       four turrets, pinnacles, a rose window, a crested ridge and a flèche
 *
 * The rooms under them are as they were. `terrain.js` builds the towers' walls and leaves their tops to this file.
 */

import { VdWorks, TAU, polar, mix, hoop } from './kit.js';
import { chimney } from './gate.js';

/** A turret hung on a corner: corbelled out of the wall in rings, loops round it, a cone. */
function bartizan(A, x, z, r, y0, y1, { h = 5.6, vane = null, skip = null } = {}) {
  const n = 6;
  for (let i = 0; i < n; i++) A.drum(x, z, [[r * (0.18 + 0.82 * i / n) , y0 + i * 0.34], [r * (0.18 + 0.82 * (i + 0.75) / n), y0 + i * 0.34 + 0.1], [r * (0.18 + 0.82 * (i + 1) / n), y0 + i * 0.34 + 0.3], [r * (0.18 + 0.82 * (i + 1) / n), y0 + i * 0.34 + 0.35]], { seg: 24 });
  const y = y0 + n * 0.34;
  A.drum(x, z, [[r, y], [r, y1]], { seg: 28 });
  A.course(x, z, r + 0.09, y, 0.22, 0.3, { shake: 0.004 });
  A.course(x, z, r + 0.1, y1 - 0.24, 0.26, 0.34, { shake: 0.004 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, [px, pz] = polar(x, z, r, a); if (skip && skip(a)) continue; A.lancet(px, y1 - 1.7, pz, a, 0.34, 0.75, { drip: false, bars: false }); A.at(px, y + 0.9, pz, a, () => { A.box('slit', [0.09, 0.9, 0.02], [0, 0.4, 0.012], { solid: false }); for (const s of [-1, 1]) A.box('copingG', [0.12, 1.1, 0.07], [s * 0.11, 0.4, 0.01], { solid: false }); }); }
  A.spire(x, z, r + 0.42, y1 + 0.05, h, { seams: 14, seg: 28, finial: 0.7, vane });
}

/** A gargoyle leaning out from a wall that looks along +z: haunches, a long neck, an open beak, folded wings. Copper, green with the water it has shed. */
export function gargoyle(A, x, y, z, yaw, s = 1) {
  A.at(x, y, z, yaw, () => {
    const P = (a, r) => a.map(([yy, zz]) => [0, yy * s, zz * s]);
    A.box('copingG', [0.36 * s, 0.3 * s, 0.5 * s], [0, -0.1 * s, 0.1 * s], { c: 0.03, solid: false });
    A.skin('sheetCopper', 10, 12, (u, v) => {
      const a = u * TAU, spine = [[0.1, 0], [0.22, 0.3], [0.2, 0.62], [0.34, 0.95], [0.46, 1.2], [0.4, 1.46]], rr = [0.2, 0.24, 0.17, 0.12, 0.15, 0.05], q = v * 5, i = Math.min(4, Math.floor(q)), t = q - i, k = t * t * (3 - 2 * t);
      const cy = mix(spine[i][0], spine[i + 1][0], t), cz = mix(spine[i][1], spine[i + 1][1], t), r = mix(rr[i], rr[i + 1], k);
      return [Math.cos(a) * r * 0.85 * s, (cy + Math.sin(a) * r) * s, cz * s];
    }, { flip: true });
    for (const e of [-1, 1]) {
      A.skin('sheetCopper', 5, 4, (u, v) => [e * (0.14 + 0.32 * u * (1 - v * 0.3)) * s, (0.3 + 0.62 * u * (1 - v) + 0.1 * Math.abs(Math.sin(u * Math.PI * 2.5))) * s, (0.05 + 0.75 * v - 0.18 * u) * s]);
      A.tube('sheetCopper', P([[0.55, 1.18], [0.72, 1.1], [0.8, 0.98]]).map(p => [e * 0.07 * s, p[1], p[2]]), 0.022 * s, 5, 6);
      A.tube('sheetCopper', [[e * 0.16 * s, 0.05 * s, 0.35 * s], [e * 0.26 * s, -0.08 * s, 0.55 * s], [e * 0.18 * s, -0.22 * s, 0.62 * s]], 0.05 * s, 6, 6);
    }
    A.tube('sheetCopper', P([[0.3, 1.2], [0.24, 1.36], [0.27, 1.5]]), 0.03 * s, 5, 6);
  });
}

/** A square stone pinnacle: a shaft with sunk panels, gablets, a crocketed spirelet. `s` across. */
export function pinnacle(A, x, y, z, s, h) {
  A.at(x, y, z, 0, () => {
    A.box('copingG', [s, h * 0.42, s], [0, h * 0.21, 0], { c: 0.03, solid: false });
    for (let k = 0; k < 4; k++) A.at(0, 0, 0, k * Math.PI / 2, () => { A.box('slit', [s * 0.36, h * 0.26, 0.012], [0, h * 0.2, s / 2 + 0.002], { solid: false }); A.slab('copingG', [[-s * 0.6, 0], [s * 0.6, 0], [0, s * 1.0]], 0.09, [0, h * 0.42, s / 2 - 0.01]); });
    A.cyl('copingG', 0.03, s * 0.6, h * 0.56, 4, [0, h * 0.42 + h * 0.28, 0], { rot: [0, Math.PI / 4, 0], solid: false });
    for (let k = 0; k < 4; k++) for (let i = 1; i < 5; i++) { const t = i / 5, r = mix(s * 0.6, 0.03, t), a = k * Math.PI / 2 + Math.PI / 4; A.box('copingG', [0.1, 0.08, 0.1], [Math.sin(a) * (r + 0.03), h * (0.42 + 0.56 * t), Math.cos(a) * (r + 0.03)], { rot: [0.5, a, 0], c: 0.02, solid: false }); }
    A.box('copingG', [0.16, 0.12, 0.16], [0, h * 0.98, 0], { rot: [0, 0.78, 0], c: 0.03, solid: false });
  });
}

export function buildTideTower(w) {
  const A = new VdWorks(w, 'works-tide-tower'), r = [32, 48, 12.1, 27.9], top = 16.1;
  const y = A.gallery(r, top - 1.9, { out: 0.85 });
  for (const [x, z, s] of [[r[0], r[2], 'pennant'], [r[1], r[2], null], [r[0], r[3], null], [r[1], r[3], 'fish']]) bartizan(A, x + (x < 40 ? -0.35 : 0.35), z + (z < 20 ? -0.35 : 0.35), 1.75, 10.6, y + 1.5, { h: 6.4, vane: s });
  // A storey set back behind the wall-walk; the roof over it.
  const q = [34, 46, 14.1, 25.9];
  A.span('stoneG', q[0], q[1], top, top + 2.3, q[2], q[3]);
  A.courseLine([q[0], q[3] + 0.04], [q[1], q[3] + 0.04], top + 2.1, 0.24, 0.4); A.courseLine([q[1], q[2] - 0.04], [q[0], q[2] - 0.04], top + 2.1, 0.24, 0.4);
  A.courseLine([q[1] + 0.04, q[3]], [q[1] + 0.04, q[2]], top + 2.1, 0.24, 0.4); A.courseLine([q[0] - 0.04, q[2]], [q[0] - 0.04, q[3]], top + 2.1, 0.24, 0.4);
  for (const p of [36.2, 40, 43.8]) { A.lancet(p, top + 0.75, q[3], 0, 0.62, 0.72, { drip: false }); A.lancet(p, top + 0.75, q[2], Math.PI, 0.62, 0.72, { drip: false }); }
  for (const p of [16.4, 20, 23.6]) { A.lancet(q[1], top + 0.75, p, Math.PI / 2, 0.62, 0.72, { drip: false }); A.lancet(q[0], top + 0.75, p, -Math.PI / 2, 0.62, 0.72, { drip: false }); }
  const ends = A.hipped([q[0] - 0.5, q[1] + 0.5, q[2] - 0.5, q[3] + 0.5], top + 2.35, 9.6, { flat: 0.34 });
  for (const p of ends) A.finial(p[0], p[1], p[2], 1.0, p === ends[0] ? 'retort' : null);
  for (const [x, z, a] of [[37.6, 25.4, 0], [42.4, 25.4, 0], [37.6, 14.6, Math.PI], [42.4, 14.6, Math.PI], [45.5, 20, Math.PI / 2], [34.5, 20, -Math.PI / 2]]) A.dormer(x, top + 3.2, z, a, 1.15, 1.5, 2.0);
  chimney(A, 45.0, top + 2, 15.4, 1.3, 0.9, 8.2, 2);
  for (const [x, z, a] of [[36.5, 27.9, 0], [43.5, 27.9, 0], [48, 16.5, Math.PI / 2], [48, 23.5, Math.PI / 2], [32, 16.5, -Math.PI / 2], [32, 23.5, -Math.PI / 2]]) gargoyle(A, x, 12.6, z, a, 1.15);
  // A tall traceried window in each face over the water, a stair turret's slits beside it.
  for (const x of [40]) A.lancet(x, 7.6, 27.9, 0, 1.7, 2.2, { lights: 2 });
  A.lancet(48, 7.6, 20, Math.PI / 2, 1.7, 2.2, { lights: 2 });
  return A.done();
}

export function buildHoarding(w) {
  const A = new VdWorks(w, 'works-hoarding'), [x0, x1, z0, z1] = [-62, -46, 18.4, 33.2], top = 15.3, out = 1.7, y0 = 13.4, y1 = 16.4;
  // Struts out of putlog holes, a floor on them, boarded walls with drop shutters, a skirt of copper falling outward.
  for (const [cx, cz, yaw, L] of [[(x0 + x1) / 2, z1, 0, x1 - x0], [(x0 + x1) / 2, z0, Math.PI, x1 - x0], [x1, (z0 + z1) / 2, Math.PI / 2, z1 - z0], [x0, (z0 + z1) / 2, -Math.PI / 2, z1 - z0]]) {
    const ew = Math.abs(Math.abs(yaw) - Math.PI / 2) < 0.1, W = L + 2 * out, n = Math.round(W / 1.9);
    A.at(cx, 0, cz, yaw, () => {
      for (let i = 0; i <= n; i++) {
        const p = -W / 2 + 0.1 + i / n * (W - 0.2);
        if (Math.abs(p) > L / 2 + 0.05) continue;
        A.beam('timberG', [p, y0, -0.35], [p, y0, out + 0.15], [0.2, 0.24]);
        A.beam('timberG', [p, y0 - 2.1, 0.04], [p, y0 - 0.1, out - 0.25], [0.17, 0.2]);
        A.box('copingG', [0.4, 0.3, 0.3], [p, y0 - 2.2, 0.08], { c: 0.03, solid: false });
      }
      A.beam('timberG', [-W / 2 + (ew ? 0.3 : 0), y0 + 0.16, out - 0.02], [W / 2 - (ew ? 0.3 : 0), y0 + 0.16, out - 0.02], [0.2, 0.2]);
      for (let k = 0; k < 7; k++) if (k !== 3) A.box('timberG', [W - (ew ? 0.4 : 0), 0.05, 0.2], [0, y0 + 0.28, 0.12 + k * 0.225], { solid: false });
      const bays = Math.round(W / 1.9), s = W / bays;
      for (let i = 0; i <= bays; i++) if (!ew || (i && i < bays)) A.beam('timberG', [-W / 2 + 0.1 + i * (W - 0.2) / bays, y0 + 0.2, out - 0.05], [-W / 2 + 0.1 + i * (W - 0.2) / bays, y1 + 0.1, out - 0.05], [0.17, 0.17]);
      for (let i = 0; i < bays; i++) {
        const a = -W / 2 + i * s, b = a + s, open = i % 2 === 0;
        A.boards('timberG', a + 0.05, b - 0.05, y0 + 0.05, y0 + 1.35, out + 0.06, { w: 0.21, gone: 0.03 });
        A.boards('timberG', a + 0.05, b - 0.05, y0 + 2.35, y1, out + 0.06, { w: 0.21 });
        if (open) { A.box('slit', [s - 0.2, 1.0, 0.02], [(a + b) / 2, y0 + 1.85, out - 0.12], { solid: false }); A.within([(a + b) / 2, y0 + 2.36, out + 0.12], () => { A.boards('timberDark', -s / 2 + 0.12, s / 2 - 0.12, -0.95, 0, 0, { w: 0.2, t: 0.04 }); for (const e of [-0.2, -0.75]) A.box('rusted', [s - 0.3, 0.05, 0.02], [0, e, 0.035], { solid: false }); }, [-0.95 + this_rnd(A) * 0.5, 0, 0]); }
        else A.boards('timberG', a + 0.05, b - 0.05, y0 + 1.35, y0 + 2.35, out + 0.05, { w: 0.21, gone: 0.05 });
      }
      for (const y of [y0 + 1.38, y0 + 2.32]) A.beam('timberDark', [-W / 2 + 0.06, y, out + 0.11], [W / 2 - 0.06, y, out + 0.11], [0.1, 0.12], { solid: false });
      const O = out + 0.55;
      A.slope([-W / 2 - 0.5, y1 - 0.15, O], [W / 2 + 0.5, y1 - 0.15, O], [L / 2 - 1.5, y1 + 2.1, -1.5], [-L / 2 + 1.5, y1 + 2.1, -1.5], { laps: 1 });
      A.bar('roof', [-W / 2 - 0.5, y1 - 0.17, O], [W / 2 + 0.5, y1 - 0.17, O], 0.05, 6);
    });
  }
  // The upper stage: a square of framed oak filled with brick, a hipped roof, the crow's-nest on it.
  const q = [x0 + 2.4, x1 - 2.4, z0 + 2.4, z1 - 2.4], h = 3.0, y = y1 + 1.4;
  A.span('brickG', q[0], q[1], top - 0.4, y + h, q[2], q[3]);
  for (const [cx, cz, yaw, L] of [[(q[0] + q[1]) / 2, q[3], 0, q[1] - q[0]], [(q[0] + q[1]) / 2, q[2], Math.PI, q[1] - q[0]], [q[1], (q[2] + q[3]) / 2, Math.PI / 2, q[3] - q[2]], [q[0], (q[2] + q[3]) / 2, -Math.PI / 2, q[3] - q[2]]]) A.at(cx, y, cz, yaw, () => {
    const n = 6, s = L / n;
    for (let i = 0; i <= n; i++) A.box('timberDark', [0.24, h, 0.16], [-L / 2 + i * s + (i === 0 ? 0.05 : i === n ? -0.05 : 0), h / 2, 0.03], { c: 0.015, solid: false });
    for (const v of [0.12, h * 0.5, h - 0.12]) A.box('timberDark', [L, 0.22, 0.17], [0, v, 0.035], { c: 0.015, solid: false });
    for (let i = 0; i < n; i++) { const a = -L / 2 + i * s, e = i % 2 ? 1 : 0; A.beam('timberDark', [a + 0.12 + e * (s - 0.24), 0.2, 0.04], [a + 0.12 + (1 - e) * (s - 0.24), h * 0.5 - 0.1, 0.04], [0.15, 0.13], { solid: false }); if (i === 1 || i === 4) { A.box('slit', [s - 0.5, 0.95, 0.02], [a + s / 2, h * 0.75, 0.06], { solid: false }); for (let k = 0; k < 4; k++) A.box('timberDark', [0.05, 0.95, 0.06], [a + 0.3 + (k + 0.5) * (s - 0.6) / 4, h * 0.75, 0.07], { solid: false }); } }
  });
  const ends = A.hipped([q[0] - 0.6, q[1] + 0.6, q[2] - 0.6, q[3] + 0.6], y + h, 6.2, { flat: 0.3 });
  A.finial(ends[1][0], ends[1][1], ends[1][2], 0.9, 'pennant'); A.finial(ends[0][0], ends[0][1], ends[0][2], 0.9);
  chimney(A, -57.6, y + h - 0.4, 22.4, 1.7, 1.0, 7.4, 3);
  // The hoist: a beam out of the east side, its block and the hook over the ramp's far side.
  A.beam('timberDark', [x1 - 1, y1 + 4.2, 30.6], [x1 + 3.6, y1 + 4.2, 30.6], [0.26, 0.32]);
  A.beam('timberDark', [x1 - 2, y1 + 2.2, 30.6], [x1 + 2.4, y1 + 4.05, 30.6], [0.18, 0.2]);
  A.cable('rope', [x1 + 3.3, y1 + 4.0, 30.6], [x1 + 3.3, 6.2, 30.6], 0, 0.022, 2);
  A.lathe('timberDark', [[0.02, 0], [0.16, 0.03], [0.2, 0.2], [0.16, 0.37], [0.02, 0.4]], 10, [x1 + 3.3, y1 + 3.3, 30.6], { solid: false });
  A.piece('cask', [x1 + 3.3, 5.0, 30.6], 0.6, 1.0, { solid: false });
  return A.done();
}
const this_rnd = A => A.rnd();

export function buildWaterGateDome(w) {
  const A = new VdWorks(w, 'works-dome'), r = [-15.4, 0.6, -71, -55.2], top = 14.7, cx = -7.4, cz = -63.1;
  const y = A.gallery(r, top - 1.9, { out: 0.85 });
  for (const [x, z] of [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]]) { A.box('stoneG', [2.2, y - top + 1.3, 2.2], [x + (x < cx ? 0.5 : -0.5), top + (y - top + 1.3) / 2, z + (z < cz ? 0.5 : -0.5)]); pinnacle(A, x + (x < cx ? 0.5 : -0.5), y + 1.3, z + (z < cz ? 0.5 : -0.5), 1.5, 5.4); }
  // The octagon: an arcade of eight pointed openings between clustered shafts, dark within.
  const R = 5.4, h = 6.6, side = 2 * R * Math.tan(Math.PI / 8);
  A.drum(cx, cz, [[R + 1.2, top], [R + 1.0, top + 0.9], [R + 0.55, top + 1.3]], { seg: 8, key: 'drum' });
  for (let i = 0; i < 8; i++) A.at(cx, top + 1.2, cz, i / 8 * TAU, () => {
    A.box('stoneG', [side, 1.0, 0.7], [0, 0.5, R - 0.35]);
    A.slab('stoneG', [[-side / 2, 1.0], [-side / 2, h], [side / 2, h], [side / 2, 1.0], ...VdWorks.ogive(1.9, 3.7, 1, 1.0, 9)], 0.6, [0, 0, R - 0.32]);
    A.lancet(0, 1.0, R - 0.45, 0, 1.75, 2.7, { lights: 2, drip: false });
    A.at(0, 0, 0, 0, () => A.slab('copingG', hoop(VdWorks.ogive(2.5, 3.72, 1, 1.0, 9), VdWorks.ogive(1.9, 3.7, 1, 1.0, 9)), 0.18, [0, 0, R + 0.03]));
    A.box('copingG', [side + 0.24, 0.3, 0.95], [0, h + 0.1, R - 0.3], { c: 0.03, solid: false });
    for (let k = 0; k < 6; k++) A.box('copingG', [0.22, 0.24, 0.3], [(k - 2.5) * side / 6, h - 0.16, R + 0.1], { c: 0.02, solid: false });
    // Each corner's shaft, its base, its foliate cap, an urn over it.
    A.at(0, 0, 0, Math.PI / 8, () => { const q = R / Math.cos(Math.PI / 8) - 0.05; A.lathe('shaft', [[0.42, 0.8], [0.42, 1.1], [0.3, 1.2], [0.34, 1.3], [0.24, 1.4], [0.24, h - 1.0], [0.3, h - 0.92], [0.26, h - 0.84], [0.42, h - 0.4], [0.46, h - 0.3], [0.46, h - 0.05]], 14, [0, 0, q], { solid: false }); A.lathe('patina', [[0.14, 0], [0.2, 0.06], [0.1, 0.18], [0.3, 0.5], [0.33, 0.7], [0.2, 0.86], [0.26, 0.94], [0.06, 1.05], [0.05, 1.3], [0.002, 1.42]], 12, [0, h + 0.25, q - 0.25], { solid: false }); });
  });
  // The dome: sixteen gores between heavy ribs, bell-cast at the foot; its lantern, a small cupola, the finial.
  const dy = top + 1.2 + h + 0.25, D = R + 0.15, H = 6.0, prof = t => { const a = t * Math.PI / 2; return [D * Math.pow(Math.cos(a), 0.92) + 0.3 * (1 - t) ** 6, dy + H * Math.pow(Math.sin(a), 0.96)]; };
  A.skin('roof', 96, 16, (u, v) => { const a = u * TAU, t = v * 0.89, [q, yy] = prof(t), g = 1 - 0.022 * Math.abs(Math.cos(u * 16 * Math.PI)); const p = polar(cx, cz, q * g, a); return [p[0], yy, p[1]]; }, { solid: true });
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; A.tube('roof', Array.from({ length: 10 }, (_, k) => { const [q, yy] = prof(k / 9 * 0.89), p = polar(cx, cz, q + 0.02, a); return [p[0], yy, p[1]]; }), 0.075, 6, 22); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, [q, yy] = prof(0.3), p = polar(cx, cz, q - 0.55, a); A.at(p[0], yy - 0.15, p[1], a, () => { A.ring('roof', 0, 0, 0, 0, 0.001, { n: 3 }); A.lathe('roof', [[0.62, 0], [0.62, 0.1], [0.5, 0.16], [0.5, 0.2]], 18, [0, 0, 0], { solid: false }); A.cyl('sheetCopper', 0.5, 0.5, 0.9, 16, [0, 0.4, 0.35], { rot: [Math.PI / 2, 0, 0], solid: false }); A.cyl('slit', 0.4, 0.4, 0.04, 16, [0, 0.4, 0.81], { rot: [Math.PI / 2, 0, 0], solid: false }); A.within([0, 0.4, 0.82], () => A.ring('sheetCopper', 0, 0, 0, 0.45, 0.07, { n: 18 }), [Math.PI / 2, 0, 0]); }); }
  const ly = prof(0.89)[1] - 0.1;
  A.at(cx, ly, cz, 0, () => {
    A.cyl('sheetCopper', 1.35, 1.5, 0.45, 16, [0, 0.2, 0], { bevel: 0.05 });
    for (let i = 0; i < 8; i++) { const [px, pz] = polar(0, 0, 1.0, (i + 0.5) / 8 * TAU); A.lathe('sheetCopper', [[0.13, 0], [0.13, 0.1], [0.08, 0.16], [0.08, 1.8], [0.14, 1.9], [0.14, 2.0]], 10, [px, 0.4, pz]); }
    A.cyl('slit', 0.7, 0.7, 1.9, 10, [0, 1.4, 0], { solid: false });
    A.cyl('sheetCopper', 1.35, 1.25, 0.2, 16, [0, 2.45, 0], { bevel: 0.05 });
    A.spire(0, 0, 1.32, 2.55, 3.2, { seams: 8, seg: 24, finial: 1.0, vane: 'fish', cusp: 0.6, flare: 0.5 });
  });
  for (const [x, z, a] of [[-11.5, -55.2, 0], [-3.3, -55.2, 0], [0.6, -59.5, Math.PI / 2], [0.6, -67, Math.PI / 2], [-15.4, -59.5, -Math.PI / 2]]) gargoyle(A, x, 11.0, z, a, 1.1);
  A.lancet(-7.4, 8.4, -55.2, 0, 1.6, 1.9, { lights: 2 });
  return A.done();
}

export function buildKeepCrown(w) {
  const A = new VdWorks(w, 'works-keep'), [x0, x1, z0, z1] = [4.4, 21.2, -35.6, -20.4], L = 4.4, eave = 11.5, ridge = 15.7, cx = 12.8, cz = -28;
  // A turret at each corner from the plinth up: eight-sided, banded, loops up it, an open top stage, a spire.
  for (const [x, z, v] of [[x0 + 0.35, z0 + 0.35, null], [x1 - 0.75, z0 + 0.35, 'fish'], [x0 + 0.35, z1 - 0.35, 'retort'], [x1 - 0.75, z1 - 0.35, null]]) {
    const r = 1.32, y1 = 16.6, tw = Math.PI / 8;
    A.at(x, 0, z, tw, () => {
      A.lathe('drum', [[r + 0.3, L], [r + 0.3, L + 0.5], [r + 0.12, L + 0.75], [r, L + 0.85], [r, y1]], 8, [0, 0, 0]);
      for (const y of [8.2, 11.4, 14.0]) A.lathe('shaft', [[r, y], [r + 0.16, y + 0.1], [r + 0.16, y + 0.24], [r, y + 0.36]], 8, [0, 0, 0], { solid: false });
      A.lathe('shaft', [[r, y1 - 0.3], [r + 0.32, y1 + 0.05], [r + 0.32, y1 + 0.3], [r - 0.3, y1 + 0.3]], 8, [0, 0, 0], { solid: false });
    });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, ap = r * Math.cos(Math.PI / 8), [px, pz] = polar(x, z, ap, a); A.lancet(px, 14.6, pz, a, 0.4, 1.0, { drip: false, bars: false }); if (i % 2) A.at(px, 9.4, pz, a, () => { A.box('slit', [0.09, 1.0, 0.02], [0, 0.4, 0.012], { solid: false }); for (const s of [-1, 1]) A.box('copingG', [0.11, 1.2, 0.07], [s * 0.1, 0.4, 0.01], { solid: false }); }); const [qx, qz] = polar(x, z, r + 0.1, a + Math.PI / 8); A.box('copingG', [0.3, 0.62, 0.3], [qx, y1 + 0.6, qz], { rot: [0, a + Math.PI / 8, 0], c: 0.04, solid: false }); }
    A.spire(x, z, r + 0.02, y1 + 0.3, 6.6, { sides: 8, finial: 0.75, vane: v, flare: 0.1 });
  }
  // Along the eaves: a pierced parapet between the turrets, a pinnacle over each buttress, a gargoyle under it.
  for (const [z, yaw] of [[z1, 0], [z0, Math.PI]]) A.at(cx, 0, z, yaw, () => {
    const W = x1 - x0 - 3.4, n = 11, s = W / n;
    A.box('copingG', [W, 0.24, 0.5], [0, eave + 0.02, 0.22], { solid: false });
    for (let i = 0; i < n; i++) A.within([-W / 2 + (i + 0.5) * s, eave + 0.14, 0.32], () => { A.slab('copingG', [[-s / 2, 0], [s / 2, 0], [s / 2, 0.86], [-s / 2, 0.86]], 0.16, [0, 0, 0], { holes: [Array.from({ length: 24 }, (_, k) => { const t = -k / 24 * TAU, q = 0.32 * (0.68 + 0.3 * Math.abs(Math.cos(2 * t))); return [Math.cos(t) * q, 0.44 + Math.sin(t) * q]; })] }); });
    for (let i = 0; i < 14; i++) A.box('copingG', [W / 14 - 0.01, 0.16, 0.36], [-W / 2 + (i + 0.5) * W / 14, eave + 1.06, 0.32], { c: 0.02, solid: false });
    for (const p of [-0.15, 0.15]) { const c = p * (x1 - x0); A.box('copingG', [0.8, 1.5, 0.62], [c, eave - 0.6, 0.34], { c: 0.04 }); pinnacle(A, c, eave + 0.15, 0.42, 0.72, 3.6); gargoyle(A, c, eave - 0.55, 0.55, 0, 1.0); }
  });
  // The roof's own: cresting along the ridge, two dormers a side, a flèche over the middle.
  for (let i = 0; i < 40; i++) { const x = x0 - 0.3 + i / 39 * (x1 - x0 + 0.6); if (Math.abs(x - cx) < 1.4) continue; A.slab('patina', [[-0.09, 0], [0.09, 0], [0.05, 0.12], [0.14, 0.24], [0.05, 0.32], [0, 0.56], [-0.05, 0.32], [-0.14, 0.24], [-0.05, 0.12]], 0.035, [x, ridge + 0.1, cz], {}); }
  for (const [z, yaw] of [[cz + 5.0, 0], [cz - 5.0, Math.PI]]) for (const x of [cx - 4.2, cx + 4.2]) A.dormer(x, eave + 1.35, z, yaw, 1.3, 1.5, 2.3);
  A.at(cx, ridge - 0.7, cz, Math.PI / 8, () => {
    A.lathe('sheetCopper', [[1.75, -0.9], [1.5, 0.6], [1.25, 0.95], [1.3, 1.1]], 8, [0, 0, 0]);
    for (let i = 0; i < 8; i++) { const [px, pz] = polar(0, 0, 1.08, (i + 0.5) / 8 * TAU); A.beam('sheetCopper', [px, 1.0, pz], [px, 3.7, pz], [0.13, 0.13]); A.at(0, 0, 0, i / 8 * TAU, () => { A.slab('sheetCopper', [[-0.42, 0.55], [-0.42, 0.9], [0.42, 0.9], [0.42, 0.55], [0.3, 0.52], [0, 0.82], [-0.3, 0.52]], 0.05, [0, 2.85, 1.0]); A.slab('sheetCopper', [[-0.5, 0], [0.5, 0], [0, 0.95]], 0.06, [0, 3.72, 1.04]); A.box('sheetCopper', [0.8, 0.34, 0.05], [0, 1.25, 1.0], { solid: false }); }); }
    A.lathe('gearIron', [[0.05, 0], [0.42, 0.02], [0.4, 0.12], [0.3, 0.3], [0.26, 0.55], [0.12, 0.68], [0.02, 0.7]], 16, [0, 2.4, 0], { solid: false });
    A.spire(0, 0, 1.2, 3.72, 10.8, { sides: 8, finial: 1.1, vane: 'retort', flare: 0.02, cusp: 0.95 });
    for (let k = 0; k < 8; k++) for (let i = 1; i < 11; i++) { const t = i / 12, a = k / 8 * TAU, q = 1.2 * (1 - t) + 0.07, [px, pz] = polar(0, 0, q, a); A.at(px, 3.72 + 10.8 * Math.pow(t, 0.95 + 0.05 * t), pz, a, () => A.box('patina', [0.06, 0.16, 0.2], [0, 0.04, 0.05], { rot: [-0.7, 0, 0], solid: false })); }
  });
  // The gables: raked copings with crockets, a cross-finial; over the door a rose of eight petals.
  for (const [x, dir] of [[x0 - 0.34, -1], [x1 + 0.34, 1]]) {
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t0 = i / 9, t1 = (i + 1) / 9, hw = 8.1, a = [x, eave - 0.05 + 4.6 * t0, cz + s * hw * (1 - t0)], b = [x, eave - 0.05 + 4.6 * t1, cz + s * hw * (1 - t1)]; A.beam('copingG', a, b, [0.62, 0.26], { c: 0.025, solid: false }); if (i) A.box('copingG', [0.2, 0.26, 0.2], [x, a[1] + 0.26, a[2]], { rot: [0.785, 0, 0], c: 0.03, solid: false }); }
    A.finial(x, ridge + 0.55, cz, 0.62);
    if (dir > 0) continue;
    A.at(x0 - 0.02, eave + 1.0, cz, -Math.PI / 2, () => {
      const R = 1.45, circle = (r, n, back) => { const p = Array.from({ length: n }, (_, k) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r]); return back ? p.reverse() : p; };
      A.slab('slit', circle(R, 40), 0.03, [0, 0, 0.02]);
      A.slab('copingG', circle(R + 0.32, 44), 0.24, [0, 0, 0.09], { holes: [circle(R + 0.06, 40, true)] }); A.slab('copingG', circle(R + 0.08, 44), 0.13, [0, 0, 0.07], { holes: [circle(R - 0.08, 40, true)] });
      const petals = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU; return Array.from({ length: 16 }, (_, j) => { const t = -j / 16 * TAU, u = 0.88 + Math.cos(t) * 0.42, v = Math.sin(t) * 0.23 * (1 + 0.5 * Math.cos(t)); return [Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v]; }); });
      A.slab('copingG', circle(R, 40), 0.09, [0, 0, 0.06], { holes: [...petals, circle(0.26, 14, true)] });
    });
  }
  // The plinth's four corners carry stone beasts, looking out.
  for (const [x, z, a] of [[2.9, -19.5, 0.1], [21.4, -19.5, 0.4], [21.4, -36.5, 2.5]]) { A.box('copingG', [0.95, 0.9, 0.95], [x, L + 0.45, z], { c: 0.05 }); gargoyle(A, x, L + 1.05, z - 0.0, a, 1.25); }
  return A.done();
}
