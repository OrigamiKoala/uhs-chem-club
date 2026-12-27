/**
 * lodestone/plant.js — What the Fifth fitted to the canyon's walls and over its runs.
 *
 *   the lamps       caged work lamps on brackets bolted to the rock, every 13 m down the canyon, side to side, each fed by a conduit from the cable tray over it
 *   the services    a cable tray and two pipes down one wall of the canyon, on brackets, crossing over where an alcove opens
 *   the cable       the Coil's feed, from the magnetite pocket along the foot of the last two runs into the pothole, to its switch-house
 *   the crossings   footbridges, pipe bridges and stays from wall to wall, all of them over a walker's head
 *
 * Every builder takes the world and returns a group placed in world coordinates; `userData.colliders` are world discs `{ x, z, r }`. Nothing carries lettering.
 */

import { POTHOLE } from './canyon-plan.js';
import { structure, PI } from './build.js';

/** A canyon lamp: hung higher and in the open, so brighter and longer than an alcove's. */
const CANYON_LAMP = { intensity: 9, distance: 16 };

/** The point `t` m along run `r`, `c` m across it (to the run's left, +), and the outward normal on that side. */
export function onRun(r, t, c) {
  const x = r.A.x + r.dx * t - r.dz * c, z = r.A.z + r.dz * t + r.dx * c, s = Math.sign(c) || 1;
  return { x, z, n: [-r.dz * s, r.dx * s] };
}

/** A lamp on the hollow's floor: a bent tube standard in a cast shoe, a caged lantern under a spun hood. */
export function buildLampPost(ctx, index = 0) {
  const g = structure(ctx, 'lamp-post', (F, group) => {
    const H = 3.6; F.cyl('concrete', 0.24, 0.27, 0.16, 14, 0, 0.08, 0); F.lathe('castIron', [[0.15, 0.16], [0.15, 0.22], [0.09, 0.30], [0.075, 0.7], [0.06, 0.74]], 0, 0, 0, 14); F.tube('darkSteel', [0, 0.5, 0], [0, H - 0.5, 0], 0.048, 12);
    let p = [0, H - 0.5, 0]; for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2, q = [0.5 - Math.cos(a) * 0.5, H - 0.5 + Math.sin(a) * 0.5, 0]; F.tube('darkSteel', p, q, 0.04, 10); p = q; } F.tube('darkSteel', p, [0.62, H, 0], 0.04, 10); F.tube('darkSteel', [0, H - 0.95, 0], [0.42, H - 0.02, 0], 0.016, 6);
    caged(F, group, 0.62, H - 0.36, 0, { intensity: 5, distance: 13 }); F.box('ironBox', 0.2, 0.34, 0.14, 0, 1.25, 0.11); F.tube('rubber', [0, 1.08, 0.11], [0.02, 0.2, 0.10], 0.016, 6);
    group.children.at(-1).userData.lampMount = { kind: 'bracket', anchor: [0, H - 0.36, 0], arm: [0.62, 0] };
  }, { seed: 11 + index, colliders: [{ x: 0, z: 0, r: 0.3 }] });
  g.rotation.y = (index * 2.399) % (PI * 2);
  return g;
}
/** The lamp every bracket carries: a spun hood, a glass, a wire cage. Its top is at y + 0.36. */
export function caged(F, group, x, y, z, o) {
  F.lathe('ironBox', [[0.23, 0.12], [0.235, 0.14], [0.19, 0.20], [0.09, 0.25], [0.06, 0.34], [0, 0.36]], x, y, z, 18); F.lathe('paintWhite', [[0.06, 0.225], [0.17, 0.19], [0.225, 0.122]], x, y, z, 18);
  F.lamp(group, x, y, z, { w: 0.13, h: 0.24, ...o });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, q = r => [x + Math.cos(a) * r, z + Math.sin(a) * r], [ax, az] = q(0.115), [bx, bz] = q(0.06); F.tube('darkSteel', [ax, y + 0.15, az], [ax, y - 0.1, az], 0.006, 4); F.tube('darkSteel', [ax, y - 0.1, az], [bx, y - 0.17, bz], 0.006, 4); }
  for (const k of [0.04, -0.06]) F.ring('darkSteel', 0.117, 0.006, x, y + k, z, PI / 2, 0, 16, 4);
  return F;
}

/** Where the lamps go: every 13 m, on one wall then the other; where that wall is an alcove's mouth or a corner, the other wall, or a stride on. */
export function lampSpots(plan) {
  const out = [], solidAt = (r, t, c) => { const q = onRun(r, t, c); return plan.sample(q.x + q.n[0] * 0.6, q.z + q.n[1] * 0.6).depth <= -0.3; }; let side = 1;
  for (let sv = 6; sv < plan.length - 2; sv += 13) {
    const r = plan.runs.find(rn => sv <= rn.s0 + rn.L) || plan.runs[plan.runs.length - 1]; side = -side; let spot = null;
    for (const dt of [0, 2, -2, 4, -4, 6, 8]) for (const sd of [side, -side]) { const t = sv - r.s0 + dt; if (!spot && t > 1 && t < r.L - 1 && solidAt(r, t, sd * (r.hw + 0.1))) spot = { ...onRun(r, t, sd * (r.hw - 0.1)), r, t, sd }; }
    if (spot) out.push(spot);
  }
  return out;
}

/** The lamps down the canyon's walls: an angle-iron bracket on a plate bolted to the rock, its conduit up the wall behind it. */
export function buildCanyonLamps(w) {
  const { plan, field, probe } = w, spots = lampSpots(plan).map(p => ({ ...p, y: field.height(p.x - p.n[0] * 0.8, p.z - p.n[1] * 0.8) + 3.35 }));
  // The hollow's way into the cleft: one lamp on its wall at the cleft's mouth.
  spots.push({ x: 33.2, z: 79.3, n: [0, 1], y: field.height(33.2, 77.5) + 3.2 });
  return structure(w.ctx, 'canyon-lamps', (F, g) => {
    for (const q of spots) {
      const gap = p => probe.wall(p.x - p.n[0] * 0.6, p.y + 0.36, p.z - p.n[1] * 0.6, p.n[0], p.n[1], 7) - 0.6;
      // A stride up or down the wall, to where the rock stands nearest.
      let p = q, d = gap(q); if (q.r) for (const dt of [-1.5, 1.5, -2.5, 2.5]) { const c = { ...q, ...onRun(q.r, q.t + dt, q.sd * (q.r.hw - 0.1)) }, e = gap(c); if (e < d - 0.15 && plan.sample(c.x + c.n[0] * 0.6, c.z + c.n[1] * 0.6).depth <= -0.3) { p = c; d = e; } }
      const reach = Math.max(0.9, d + 0.75), turn = Math.atan2(-p.n[0], -p.n[1]);
      // In its own frame: the wall at z = 0, the arm out along +z.
      F.at(p.x + p.n[0] * d, p.y, p.z + p.n[1] * d, turn, () => {
        F.box('darkSteel', 0.34, 0.46, 0.5, 0, 0.36, -0.2); F.box('steel', 0.26, 0.36, 0.05, 0, 0.36, 0.06); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.cyl('darkSteel', 0.018, 0.018, 0.03, 6, a * 0.09, 0.36 + b * 0.13, 0.095, PI / 2);
        F.beam('darkSteel', [0, 0.40, 0], [0, 0.40, reach], 0.06, 0.06); F.beam('darkSteel', [0, 0.05, 0.02], [0, 0.38, Math.min(0.55, reach * 0.7)], 0.04, 0.04); F.tube('rubber', [0.05, 0.44, 0.05], [0.05, 0.44, reach], 0.014, 6);
        F.box('ironBox', 0.2, 0.26, 0.13, 0.02, 0.74, 0.02);  F.tube('steel', [0.02, 0.62, 0.02], [0.05, 0.44, 0.08], 0.018, 6);
        caged(F, g, 0, 0, reach, CANYON_LAMP); g.children.at(-1).userData.lampMount = { kind: 'bracket', anchor: [p.x + p.n[0] * d, p.y + 0.4, p.z + p.n[1] * d], arm: [-p.n[0] * reach, -p.n[1] * reach] };
      });
    }
  }, { seed: 21 });
}

/** The Coil's feed: from the magnetite pocket's mouth along the foot of the last runs, into the pothole, to its switch-house. */
export function buildCoilCable(w) {
  const { field } = w, way = [[-27.6, -33.0], [-27.6, -31.9], [10.4, -31.9], [10.4, -46], [6.0, -58.5]], y = POTHOLE.floor, [ex, ez] = way.at(-1);
  return structure(w.ctx, 'coil-cable', F => {
    // Three armoured cables side by side, snaking a little, strapped to sleepers.
    for (let i = 0; i < way.length - 1; i++) {
      const [ax, az] = way[i], [bx, bz] = way[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.1)), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let k = 0; k < 3; k++) { let p = null; for (let s = 0; s <= n; s++) { const t = s / n, e = Math.min(1, Math.min(s, n - s) / 2), o = (k - 1) * 0.12 + Math.sin(s * 1.3 + k) * 0.022 * e, x = ax + (bx - ax) * t + nx * o, z = az + (bz - az) * t + nz * o, q = [x, field.height(x, z) + 0.10, z]; if (p) F.tube('rubber', p, q, 0.048, 9); p = q; } }
      for (let s = 1.2; s < L - 0.6; s += 2.4) { const t = s / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = field.height(x, z); F.at(x, h, z, Math.atan2(bx - ax, bz - az), () => { F.box('timberDark', 0.62, 0.09, 0.16, 0, 0.015, 0); F.box('darkSteel', 0.4, 0.008, 0.05, 0, 0.152, 0, 0, 0, 0, 0); for (const q of [-1, 1]) F.box('darkSteel', 0.008, 0.10, 0.05, q * 0.2, 0.10, 0, 0, 0, 0, 0); }); }
    }
    // The switch-house: an oil switch in its tank between two cabinets, on a plinth.
    F.at(ex - 1.4, y, ez - 1.2, 0, () => {
      F.box('concrete', 2.0, 0.22, 1.2, 0, 0.11, 0); for (const s of [-1, 1]) { F.box('paintGrey', 0.62, 1.7, 0.72, s * 0.62, 1.07, 0); F.box('paintGrey', 0.54, 1.56, 0.03, s * 0.62, 1.07, 0.37); for (let i = 0; i < 5; i++) F.box('darkSteel', 0.34, 0.012, 0.01, s * 0.62, 1.55 + i * 0.045, 0.388, 0, 0, 0, 0); F.cyl('brass', 0.03, 0.03, 0.06, 10, s * 0.62 - s * 0.2, 1.05, 0.40, PI / 2); }
      F.cyl('plant', 0.27, 0.27, 1.25, 20, 0, 0.86, 0.02); F.cyl('castIron', 0.3, 0.3, 0.06, 20, 0, 1.5, 0.02); for (const k of [-0.13, 0, 0.13]) { F.lathe('sash', [[0.05, 1.53], [0.05, 1.56], [0.075, 1.58], [0.04, 1.62], [0.075, 1.65], [0.04, 1.69], [0.065, 1.72], [0.02, 1.76], [0.02, 1.86], [0, 1.86]], k, 0, 0.02, 12); }
      F.box('darkSteel', 1.9, 0.08, 0.8, 0, 1.96, 0);
    });
    for (let k = 0; k < 3; k++) F.path('rubber', [[ex + 0.12 * (k - 1), y + 0.10, ez], [ex - 0.5 + 0.1 * k, y + 0.12, ez - 0.45], [ex - 1.0 + 0.1 * k, y + 0.26, ez - 0.66]], 0.048, 9);
  }, { seed: 23, colliders: [{ x: ex - 1.4, z: ez - 1.2, r: 1.05 }] });
}

/** The services down the canyon's walls and the crossings from wall to wall: bolted to the rock, so the rock's. */
export function buildCrossings(w) {
  const { plan, field, probe } = w, R = id => plan.runs[id];
  /** The rock's face at `t` along run `r` on side `s`, `h` over the floor there: [x, y, z], and how far it stands back from the walk's edge. */
  const face = (r, t, s, h) => { const m = onRun(r, t, 0), y = field.height(m.x, m.z) + h, n = [-r.dz * s, r.dx * s], d = probe.wall(m.x, y, m.z, n[0], n[1], 16); return { p: [m.x + n[0] * d, y, m.z + n[1] * d], d, n, back: d - r.hw }; };
  return structure(w.ctx, 'canyon-crossings', (F, g) => {
    // Two pipes and a tray of cable down one wall of each run, following the rock, on brackets.
    for (const [i, s, h] of [[0, 1, 4.1], [1, -1, 4.4], [3, 1, 4.4], [4, -1, 4.4], [6, 1, 4.6], [7, 1, 4.6], [8, -1, 4.8]]) {
      const r = R(i); if (!r) continue; let last = null;
      for (let t = 2.2; t < r.L - 1.5; t += 1.9) {
        const f = face(r, t, s, h); if (f.back > 4.2) { last = null; continue; }
        const at = (o, dy) => [f.p[0] - f.n[0] * o, f.p[1] + dy, f.p[2] - f.n[1] * o]; F.beam('darkSteel', at(-0.8, 0), at(0.72, 0), 0.06, 0.08); F.beam('darkSteel', at(-0.5, -0.55), at(0.5, -0.05), 0.04, 0.05); F.box('darkSteel', 0.2, 0.3, 0.2, ...at(-0.02, -0.02));
        const now = { a: at(0.22, 0.14), b: at(0.44, 0.11), c: at(0.63, 0.07) }; if (last && Math.hypot(last.a[0] - now.a[0], last.a[2] - now.a[2]) < 3.2) { F.tube('plant', last.a, now.a, 0.1, 12); F.tube('rusted', last.b, now.b, 0.065, 10); for (let k = 0; k < 3; k++) F.rope('rubber', [last.c[0], last.c[1] + k * 0.03, last.c[2]], [now.c[0], now.c[1] + k * 0.03, now.c[2]], 0.07 + k * 0.03, 0.02, 6, 4); F.ball('plant', 0.105, ...now.a, 1, 10); } last = now;
      }
    }
    // Trussed bridges from wall to wall: pipes over run 2 and run 5, walkways over runs 4, 7 and 9.
    const span = (i, t, h, build) => { const r = R(i), a = face(r, t, -1, h), b = face(r, t, 1, h), y = a.p[1], e = f => [f.p[0] + f.n[0] * 0.9, y, f.p[2] + f.n[1] * 0.9]; for (const f of [a, b]) {
      // It bears on two joists let into the rock, with a strut under each side to wherever the wall is two metres down.
      F.at(f.p[0], 0, f.p[2], Math.atan2(f.n[0], f.n[1]), () => { for (const x of [-0.7, 0.7]) F.iBeam('girder', [x, y - 0.42, -1.1], [x, y - 0.42, 1.9], 0.24, 0.18); F.iBeam('girder', [-1.0, y - 0.42, -0.95], [1.0, y - 0.42, -0.95], 0.2, 0.14); });
      for (const x of [-0.7, 0.7]) { const px = f.p[0] + f.n[1] * x, pz = f.p[2] - f.n[0] * x, d = probe.wall(px - f.n[0] * 3, y - 2.6, pz - f.n[1] * 3, f.n[0], f.n[1], 12); if (d > 2.6 && d < 5.2) { const o = d - 2.8; F.beam('girder', [px - f.n[0] * 0.5, y - 0.36, pz - f.n[1] * 0.5], [px + f.n[0] * o, y - 2.6, pz + f.n[1] * o], 0.16, 0.18); F.box('darkSteel', 0.36, 0.44, 0.36, px + f.n[0] * o, y - 2.6, pz + f.n[1] * o); } }
    } build(e(a), e(b), r); };
    const pipes = (a, b) => { const px = Math.sign(b[0] - a[0]) ? [0, 1] : [1, 0], o = (p, k, dy = 0) => [p[0] + px[0] * k, p[1] + dy, p[2] + px[1] * k]; for (const s of [-1, 1]) F.truss('bridge', o(a, s * 0.75), o(b, s * 0.75), 1.15, 9, { chord: 0.16, web: 0.09, gusset: false }); for (let k = 0; k <= 9; k++) { const p = [0, 1, 2].map(q => a[q] + (b[q] - a[q]) * k / 9); F.iBeam('bridge', o(p, -0.75), o(p, 0.75), 0.14, 0.1); } F.pipe('plant', [o(a, -0.36, 0.28), o(b, -0.36, 0.28)], 0.19, { every: 2.6, seg: 16 }); F.pipe('rusted', [o(a, 0.1, 0.22), o(b, 0.1, 0.22)], 0.12, { every: 3.1 }); F.pipe('copper', [o(a, 0.45, 0.17), o(b, 0.45, 0.17)], 0.06, { every: 0 }); };
    const walk = (a, b) => { const px = Math.sign(b[0] - a[0]) ? [0, 1] : [1, 0], o = (p, k, dy = 0) => [p[0] + px[0] * k, p[1] + dy, p[2] + px[1] * k]; for (const s of [-1, 1]) F.iBeam('girder', o(a, s * 0.6, -0.16), o(b, s * 0.6, -0.16), 0.3, 0.16); F.walkway(a, b, 1.25, { plank: true, key: 'deck' }); };
    span(1, 17, 7.4, pipes); span(4, 14, 8.2, pipes); span(3, 9, 7.6, walk); span(6, 12, 7.6, walk); span(8, 11, 9.4, walk);
    // The cliff-hung winch house over run 7, its rope and skip bucket down the wall, the chute beside it.
    { const r = R(6), f = face(r, 20, -1, 6.4), t = Math.atan2(-f.n[0], -f.n[1]); F.at(f.p[0], f.p[1], f.p[2], t, () => { for (const x of [-1.7, 1.7]) { F.iBeam('girder', [x, -0.16, -1.2], [x, -0.16, 2.7], 0.3, 0.2); F.iBeam('girder', [x, -0.3, 2.3], [x, -2.7, -0.4], 0.24, 0.18); } F.box('timber', 3.9, 0.08, 3.0, 0, 0.04, 1.3); for (const x of [-1.8, 1.8]) for (const z of [0.1, 2.6]) F.box('timberDark', 0.16, 2.6, 0.16, x, 1.35, z); F.sheeting('sheetRust', [-1.9, 0.08, 0.0], [-1.9, 0.08, 2.7], 2.5); F.sheeting('sheetRust', [1.9, 0.08, 0.0], [1.9, 0.08, 2.7], 2.5); F.box('sheetRust', 3.8, 0.95, 0.04, 0, 0.55, 2.72); F.box('sheet', 4.5, 0.06, 3.6, 0, 2.85, 1.25, 0.14, 0, 0, 0); F.turned(0, 0.95, 1.4, 0, 0, PI / 2, () => { F.cyl('darkSteel', 0.3, 0.3, 1.5, 20, 0, 0, 0); for (const s of [-1, 1]) F.cyl('paintRed', 0.44, 0.44, 0.06, 20, 0, s * 0.76, 0); }); F.motor('plant', 1.2, 0.1, 1.4, 0.7, 0.22); F.beam('girder', [0, 2.5, 0.6], [0, 2.5, 3.9], 0.16, 0.2); F.wheel('castIron', 0.2, 0.07, 0, 2.28, 3.7, { spokes: 0, rim: 0.05 }); F.tube('darkSteel', [0, 2.3, 3.9], [0, -2.0, 3.9], 0.014, 5); F.lathe('rusted', [[0.02, -3.0], [0.32, -2.98], [0.42, -2.2], [0.46, -2.2], [0.46, -2.14], [0.4, -2.14], [0.28, -2.9]], 0, 0, 3.9, 16); caged(F, g, 0, -1.0, 2.0, CANYON_LAMP); g.children.at(-1).userData.lampMount = null; }); }
  }, { phys: 'ground', seed: 27 });
}
/** The rope bridge over run 4, from tableland to tableland. */
export function buildRopeBridge(w) {
  const z = 26.5, x0 = 23.2, x1 = 48.8, foot = (x) => w.field.height(x, z), y0 = foot(x0) + 0.9, y1 = foot(x1) + 1.1, sag = 1.5, at = (t, dz, dy) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t) + dy, z + dz];
  return structure(w.ctx, 'rope-bridge', F => {
    for (const [x, y] of [[x0, y0], [x1, y1]]) { F.foot('concrete', 1.6, 5.4, 2.6, x, y - 2.75, z); for (const s of [-1, 1]) { F.box('timberDark', 0.26, 2.0, 0.26, x, y + 0.95, z + s * 0.75); F.tube('darkSteel', [x, y + 1.7, z + s * 0.75], [x + (x === x0 ? -3.4 : 3.4), foot(x + (x === x0 ? -3.4 : 3.4)) + 0.2, z + s * 0.9], 0.022, 6); F.foot('concrete', 0.5, 1.4, 0.5, x + (x === x0 ? -3.4 : 3.4), foot(x + (x === x0 ? -3.4 : 3.4)) - 0.45, z + s * 0.9); } F.box('timberDark', 0.24, 0.24, 2.1, x, y + 1.9, z); }
    const n = 74; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(t, 0, 0); if (F.r() < 0.03) continue; F.box('deck', 0.27, 0.045, 1.25 + F.r() * 0.12, p[0], p[1], p[2] + (F.r() - 0.5) * 0.05, 0, (F.r() - 0.5) * 0.05, (F.r() - 0.5) * 0.03); }
    for (const s of [-1, 1]) for (const [dz, dy, q] of [[0.56, -0.04, 0.02], [0.7, 1.05, 0.024], [0.66, 0.55, 0.014]]) { let p = at(0, s * dz, dy); for (let i = 1; i <= 18; i++) { const c = at(i / 18, s * dz, dy); F.tube('rope', p, c, q, 6); p = c; } } for (const s of [-1, 1]) for (let i = 1; i < 24; i++) F.tube('rope', at(i / 24, s * 0.56, -0.04), at(i / 24, s * 0.7, 1.05), 0.01, 4);
  }, { seed: 29 });
}
export const PLANT_BUILDERS = [buildCanyonLamps, buildCoilCable, buildCrossings, buildRopeBridge];
