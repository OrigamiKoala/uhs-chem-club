/**
 * ember/works/station.js — THE LAKE STATION: a walkway hung over the lava lake from one mast, with a laboratory at its tip that lowers a probe into
 * the crust.
 *
 * WHY A MAST. Nothing can be founded in the lake, so the deck has no legs: eight pairs of stays carry it from an A-frame on the terrace edge, and
 * four backstays pull the other way into blocks of concrete. The tip is shielded below with polished sheet, which sends most of the lake's heat
 * straight back.
 */

import { EmberWorks, TAU, mix, mix3, kit } from './kit.js';

const ROOT = [64, -66], TIP = [26, -132], L = Math.hypot(TIP[0] - ROOT[0], TIP[1] - ROOT[1]), YAW = Math.atan2(TIP[0] - ROOT[0], TIP[1] - ROOT[1]);
export const STATION = { ROOT, TIP, L, YAW };
const DECK = 5.6, HW = 1.5, DEEP = 2.3, MASTZ = 5, TOPY = 47;
/** Deck height along it: a slight camber. */
const dy = z => DECK + 0.9 * Math.sin(Math.min(1, z / L) * Math.PI) * 0.9;

function deck(w) {
  const N = 26, z0 = -1.5, z1 = L - 8, bay = (z1 - z0) / N;
  for (let i = 0; i < N; i++) {
    const a = z0 + i * bay, b = a + bay, ya = dy(a), yb = dy(b), m = (a + b) / 2, ym = (ya + yb) / 2;
    for (const s of [-1, 1]) {
      w.beam('redP', [s * HW, ya - 0.2, a], [s * HW, yb - 0.2, b], [0.22, 0.26]);
      w.beam('redP', [s * HW * 0.72, ya - DEEP, a], [s * HW * 0.72, yb - DEEP, b], [0.2, 0.2]);
      w.bar('redP', [s * HW, ya - 0.2, a], [s * HW * 0.72, ym - DEEP, m], 0.055, 6); w.bar('redP', [s * HW * 0.72, ym - DEEP, m], [s * HW, yb - 0.2, b], 0.055, 6);
    }
    w.bar('redP', [-HW, ya - 0.2, a], [HW, ya - 0.2, a], 0.08, 6); w.bar('redP', [-HW * 0.72, ya - DEEP, a], [HW * 0.72, ya - DEEP, a], 0.055, 5);
    w.bar('redP', i % 2 ? [-HW, ya - 0.2, a] : [HW, ya - 0.2, a], i % 2 ? [HW * 0.72, ya - DEEP, a] : [-HW * 0.72, ya - DEEP, a], 0.045, 5);
    w.bar('redP', [-HW * 0.72 * (i % 2 ? 1 : -1), ya - DEEP, a], [HW * 0.72 * (i % 2 ? 1 : -1), yb - DEEP, b], 0.045, 5);
    w.beam('perf', [0, ya, a], [0, yb, b], [2.4, 0.05]);
    // Pipe and cable carried under one side.
    w.bar('lagging', [HW + 0.28, ya - 0.55, a], [HW + 0.28, yb - 0.55, b], 0.14, 10); w.bar('cable', [-HW - 0.18, ya - 0.5, a], [-HW - 0.18, yb - 0.5, b], 0.05, 6); w.bar('cable', [-HW - 0.2, ya - 0.62, a], [-HW - 0.2, yb - 0.62, b], 0.04, 6);
    w.box('darkSteel', [0.5, 0.05, 0.08], [HW + 0.2, ya - 0.72, a], { solid: false }); w.box('darkSteel', [0.3, 0.05, 0.08], [-HW - 0.16, ya - 0.7, a], { solid: false });
  }
  const line = s => Array.from({ length: 14 }, (_, i) => { const z = mix(z0, z1, i / 13); return [s * 1.3, dy(z), z]; });
  for (const s of [-1, 1]) w.rail('yellowP', line(s), { step: 1.35, toe: 'yellowP', r: 0.026 });
  for (const z of [12, 26, 40, 54]) for (const s of [z % 4 ? 1 : -1]) { w.bar('galv', [s * 1.34, dy(z), z], [s * 1.34, dy(z) + 2.7, z], 0.035, 6); w.bar('galv', [s * 1.34, dy(z) + 2.7, z], [s * 0.7, dy(z) + 2.85, z], 0.03, 6); w.lamp(s * 0.7, dy(z) + 2.68, z, { intensity: 0, s: 1.4 }); }
}

function pylon(w) {
  // Two raking legs of stiffened box, joined at the waist and the head; the stays' anchorage is the tall box between.
  const foot = 6.4, waist = [2.0, 24], head = [0.62, 38];
  for (const s of [-1, 1]) {
    const g = w.land(s * foot, MASTZ);
    w.span('concrete', s * foot - 1.5, s * foot + 1.5, g - 2.4, g + 1.0, MASTZ - 1.8, MASTZ + 1.8, { c: 0.1 }); w.span('concrete', s * foot - 1.0, s * foot + 1.0, g + 1.0, g + 1.7, MASTZ - 1.3, MASTZ + 1.3, { c: 0.08 });
    const P = [[s * foot, g + 1.6, MASTZ], [s * waist[0], waist[1], MASTZ - 0.5], [s * head[0], head[1], MASTZ - 0.8]];
    for (let i = 1; i < 3; i++) { w.beam('whiteP', P[i - 1], P[i], [mix(1.15, 0.85, i / 2), mix(1.7, 1.2, i / 2)], { c: 0.06 }); const n = i === 1 ? 7 : 4; for (let k = 1; k < n; k++) { const q = mix3(P[i - 1], P[i], k / n); w.box('whiteP', [1.34 - i * 0.1, 0.09, 1.86 - i * 0.22], q, { rot: [0, 0, s * Math.atan2(P[i - 1][0] * s - P[i][0] * s, P[i][1] - P[i - 1][1])], solid: false }); } }
    w.fine(() => { for (let k = 0; k < 8; k++) w.cyl('steel', 0.05, 0.05, 0.3, 6, [s * foot + (k % 4 - 1.5) * 0.5, g + 1.8, MASTZ + (k < 4 ? -1.1 : 1.1)], { solid: false }); });
  }
  w.beam('whiteP', [-3.9, dy(MASTZ) - DEEP - 0.6, MASTZ - 0.12], [3.9, dy(MASTZ) - DEEP - 0.6, MASTZ - 0.12], [0.9, 0.7], { c: 0.04 }); w.beam('whiteP', [-2.2, waist[1], MASTZ - 0.5], [2.2, waist[1], MASTZ - 0.5], [0.8, 0.9], { c: 0.04 });
  w.beam('whiteP', [0, 36.5, MASTZ - 0.76], [0, TOPY, MASTZ - 1.0], [1.35, 1.35], { c: 0.08 }); w.beam('redP', [0, TOPY - 2.4, MASTZ - 0.98], [0, TOPY - 0.6, MASTZ - 1.0], [1.42, 1.42], { solid: false });
  w.deck(-1.3, 1.3, MASTZ - 2.3, MASTZ + 0.3, TOPY + 0.02); w.rail('yellowP', [[-1.25, TOPY, MASTZ - 2.25], [1.25, TOPY, MASTZ - 2.25], [1.25, TOPY, MASTZ + 0.25], [-1.25, TOPY, MASTZ + 0.25]], { close: true, step: 1.2 });
  w.bar('galv', [0.4, TOPY, MASTZ - 1.4], [0.4, TOPY + 4.2, MASTZ - 1.4], 0.04, 6); w.cyl('gearRed', 0.15, 0.17, 0.34, 10, [0.4, TOPY + 4.3, MASTZ - 1.4], { solid: false });
  // The climb: a caged ladder up one leg's inner face.
  const g = w.land(foot, MASTZ), dx = foot - waist[0], H = waist[1] - g - 1.6, lean = Math.atan2(dx, H);
  w.within([foot, g + 1.6, MASTZ - 1.05], () => w.ladder('galv', 0, 0.3, H / Math.cos(lean) - 1, 0, Math.PI, { hoops: 2.4, off: 0.2 }), [0, 0, lean]);
  // Stays: a fan of eight pairs forward, two pairs back, each into its own ear and strainer.
  for (let i = 0; i < 8; i++) {
    const z = mix(15, L - 9, i / 7), h = mix(38.8, TOPY - 1.4, i / 7);
    for (const s of [-1, 1]) { const a = [s * (HW + 0.12), dy(z) - 0.1, z], b = [s * 0.55, h, MASTZ - 0.3]; w.stay('cable', a, b, 0.036, 0.03); w.box('darkSteel', [0.09, 0.6, 0.4], [s * (HW + 0.12), dy(z) - 0.08, z], { solid: false }); w.box('darkSteel', [0.1, 0.36, 0.5], [s * 0.6, h, MASTZ - 0.2], { solid: false }); }
  }
  for (const s of [-1, 1]) {
    const bz = -21, bx = s * 2.6, gy = w.land(bx, bz);
    for (const [k, h] of [[0, TOPY - 1.2], [1, TOPY - 4.4]]) w.stay('cable', [bx, gy + 1.5, bz + k * 0.9], [s * 0.55, h, MASTZ - 1.7], 0.05, 0.02);
    w.slab('concrete', [[-2.6, -2], [2.4, -2], [2.4, 0.5], [1.0, 1.4], [-2.6, 1.0]], 1.7, [bx, gy, bz], { ry: Math.PI / 2 });
  }
}

function abutment(w) {
  // Where it leaves the ground: a stair and a landing on concrete, the gate, the winch house.
  const g = w.land(0, -2);
  w.span('concrete', -2.3, 2.3, g - 1.6, DECK - DEEP - 0.35, -3.4, 0.4, { c: 0.08 }); w.span('concrete', -2.3, 2.3, DECK - DEEP - 0.36, DECK - 0.06, -3.4, -1.7, { c: 0.05 });
  w.stair('darkSteel', [0, w.land(0, -13.2), -13.2], [0, DECK - 0.04, -3.4], 1.7, { rail: 'yellowP', tread: 'perf' });
  for (const z of [-10.3, -6.8]) for (const s of [-1, 1]) w.beam('darkSteel', [s * 0.78, w.land(0, z) - 0.4, z], [s * 0.78, (z + 13.2) / 9.8 * DECK - 0.2, z], [0.14, 0.14]);
  for (const s of [-1, 1]) w.beam('darkSteel', [s * 1.55, DECK - 0.05, -2.4], [s * 1.55, DECK + 2.9, -2.4], [0.16, 0.16]); w.beam('darkSteel', [-1.7, DECK + 2.9, -2.4], [1.7, DECK + 2.9, -2.4], [0.18, 0.2]);
  w.sign('lake', 2.9, [0, DECK + 3.35, -2.42], Math.PI); w.sign('gate', 1.3, [-1.55, DECK + 1.5, -2.52], Math.PI); w.sign('hot', 0.9, [1.55, DECK + 1.6, -2.52], Math.PI);
  w.lamp(0, DECK + 2.68, -2.4, { intensity: 7, distance: 14, s: 1.3 });
  w.at(-6.2, w.land(-6.2, -6), -6, 0, () => {
    w.span('concrete', -2.1, 2.1, -1, 0.2, -2.4, 2.4, { c: 0.04 }); w.span('sheetR', -1.8, 1.8, 0.2, 2.9, -2.1, 2.1, {}); for (const x of [-1.8, 1.8]) for (const z of [-2.1, 2.1]) w.box('darkSteel', [0.14, 2.8, 0.14], [x, 1.5, z], { solid: false });
    w.box('roofSheet', [4.2, 0.07, 4.9], [0, 3.1, 0], { rot: [0, 0, 0.09] }); w.box('greenP', [0.95, 2.05, 0.05], [0.6, 1.25, -2.12], { solid: false }); w.window(-0.8, 1.75, -2.11, Math.PI, 0.9, 0.8, { frame: 'whiteP', hood: false });
    w.box('greyP', [1.1, 0.9, 0.5], [-2.2, 1.4, 0.4], { c: 0.03, solid: false }); w.cyl('galv', 0.28, 0.28, 0.5, 12, [0.8, 3.45, 0.8], { solid: false });
  });
}

function lab(w) {
  // The tip: an eight-sided cabin on a ring beam, sloped glass all round, shields hung below it, its own small crane.
  const z = L - 3.6, y = dy(L - 8), R = 4.4, oct = (r, a0 = TAU / 16) => Array.from({ length: 8 }, (_, i) => { const a = a0 + i / 8 * TAU; return [Math.sin(a) * r, Math.cos(a) * r]; });
  w.within([0, y, z], () => {
    w.plate('darkSteel', oct(R + 1.7), 0.02, 0.3); w.plate('chequer', oct(R + 1.66), 0.05, 0.05, { solid: false });
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; w.beam('redP', [0, -DEEP + 0.3, -1], [Math.sin(a) * (R + 1.4), -0.35, Math.cos(a) * (R + 1.4)], [0.18, 0.26], { solid: false }); }
    w.cyl('redP', 0.9, 0.6, 2.2, 16, [0, -1.3, -0.6], { bevel: 0.05, solid: false });
    // Heat shields: three tiers of polished sheet, hung clear of one another so that air goes between.
    for (let k = 0; k < 3; k++) { const yy = -0.75 - k * 0.62, r = R + 1.35 - k * 0.85, a = oct(r); w.plate(k === 1 ? 'copper' : 'lagging', a, yy, 0.05, { solid: false }); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; w.beam(k === 1 ? 'copper' : 'lagging', [a[i][0], yy + 0.04, a[i][1]], [a[j][0], yy + 0.04, a[j][1]], [0.05, 0.2], { solid: false }); w.bar('darkSteel', [a[i][0] * 0.94, -0.2, a[i][1] * 0.94], [a[i][0] * 0.94, yy, a[i][1] * 0.94], 0.025, 4); } }
    // Walls: a skirt, raked glass between mullions, a deep eave.
    const lo = oct(R - 0.25), mi = oct(R - 0.1), hi = oct(R + 0.55), ev = oct(R + 1.15);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, door = i === 3, face = (key, A, ya, B, yb, inset = 0) => { const c = (p, k) => p * (1 - inset * k); w.skin(key, 1, 1, (u, v) => { const p = v ? (u ? B[j] : B[i]) : (u ? A[j] : A[i]); return [c(p[0], 0.01), mix(ya, yb, v), c(p[1], 0.01)]; }, { flip: false }); };
      if (!door) { face('whiteP', lo, 0.05, mi, 1.05); face('glassDark', mi, 1.05, hi, 2.75, 1.5); for (let k = 1; k < 3; k++) w.beam('blackP', [mix(mi[i][0], mi[j][0], k / 3), 1.05, mix(mi[i][1], mi[j][1], k / 3)], [mix(hi[i][0], hi[j][0], k / 3), 2.75, mix(hi[i][1], hi[j][1], k / 3)], [0.06, 0.09], { solid: false }); w.beam('blackP', [mi[i][0], 1.08, mi[i][1]], [mi[j][0], 1.08, mi[j][1]], [0.12, 0.1], { solid: false }); }
      else { face('whiteP', lo, 0.05, hi, 2.75); const cx = (lo[i][0] + lo[j][0]) / 2, cz = (lo[i][1] + lo[j][1]) / 2, ry = Math.atan2(cx, cz); w.at(cx * 1.04, 0, cz * 1.04, ry, () => { w.box('redP', [1.0, 2.05, 0.1], [0, 1.1, 0.02], { rot: [0.1, 0, 0], solid: false }); w.box('glassDark', [0.4, 0.5, 0.1], [0, 1.6, 0.09], { rot: [0.1, 0, 0], solid: false }); }); }
      face('whiteP', hi, 2.75, ev, 2.9); face('whiteP', ev, 2.9, ev, 3.25);
      w.beam('whiteP', [lo[i][0], 0, lo[i][1]], [hi[i][0], 2.8, hi[i][1]], [0.16, 0.16]);
    }
    w.plate('greyP', oct(R + 1.15), 3.3, 0.08); w.plate('galv', oct(R - 0.6), 3.55, 0.25, { solid: false });
    const rim = oct(R + 1.55).map(([a, b]) => [a, 0.05, b]);
    w.rail('yellowP', [rim[4], rim[5], rim[6], rim[7], rim[0], rim[1], rim[2], rim[3]], { step: 1.3, toe: 'yellowP' });
    // Roof: cooling unit, aerials, a wind vane, a floodlight pair.
    w.box('whiteP', [1.9, 0.9, 1.3], [-1.6, 4.0, 0.6], { c: 0.05 }); w.cyl('blackP', 0.45, 0.45, 0.08, 20, [-1.6, 4.48, 0.6], { solid: false }); w.lathe('gearWhite', [[0, 0], [0.5, 0.1], [0.85, 0.36], [0.95, 0.6]], 24, [1.6, 3.7, -1.2], { solid: false });
    w.bar('galv', [1.4, 3.5, 1.6], [1.4, 7.4, 1.6], 0.04, 6); w.bar('galv', [0.9, 6.9, 1.6], [1.9, 6.9, 1.6], 0.02, 5); for (const s of [-1, 1]) w.cyl('blackP', 0.07, 0.07, 0.12, 8, [1.4 + s * 0.5, 7.0, 1.6], { solid: false });
    // The probe crane: a post, a jib over the rail, a winch.
    w.cyl('yellowP', 0.24, 0.3, 3.0, 14, [2.7, 1.5, 4.2]); w.beam('yellowP', [2.6, 2.95, 4.0], [3.6, 3.7, 8.6], [0.24, 0.34]); w.bar('yellowP', [2.72, 1.2, 4.3], [3.15, 3.3, 6.5], 0.07, 6); w.cyl('darkSteel', 0.24, 0.24, 0.6, 16, [2.75, 2.4, 3.75], { rot: [0, 0, Math.PI / 2], solid: false });
    w.lamp(0, 2.6, -R - 0.9, { intensity: 8, distance: 14, s: 1.3 }); w.lamp(2.2, 2.55, 3.6 + 1.4, { intensity: 0, s: 1.3 });
  });
}

export function buildStation(W) {
  const w = new EmberWorks(W, 'works-station', { cell: 60 });
  w.at(ROOT[0], 0, ROOT[1], YAW, () => { deck(w); pylon(w); abutment(w); lab(w); });
  const y = dy(L - 8), c = Math.cos(YAW), s = Math.sin(YAW), at = (x, z) => [ROOT[0] + x * c + z * s, ROOT[1] - x * s + z * c], [px, pz] = at(3.6, L - 3.6 + 8.55), head = y + 3.55;
  // The probe on its cable: down into the lake, a minute there, and up again.
  const p = new EmberWorks(W, 'works-probe', { cell: 1e4, sink: false });
  p.lathe('gearSteel', [[0, -1.7], [0.1, -1.55], [0.13, -0.4], [0.2, -0.3], [0.2, 0.2], [0.05, 0.4]], 14, [0, 0, 0]); p.cyl('gearDark', 0.26, 0.26, 0.12, 14, [0, 0.0, 0]);
  const probe = p.mover(); const k = new EmberWorks(W, 'works-probe-line', { cell: 1e4, sink: false }); k.bar('gearDark', [0, 0, 0], [0, -1, 0], 0.022, 5); const line = k.mover();
  probe.position.set(px, 0, pz); line.position.set(px, head, pz);
  const place = h => { probe.position.y = h; line.scale.y = Math.max(0.1, head - h - 0.4); };
  place(-6);
  const q = x => x * x * (3 - 2 * x), LOW = W.data.floor.level - 0.25 + 1.2;
  return {
    groups: [w.done(), probe, line],
    vents: [{ x: px, y: W.data.floor.level + 0.4, z: pz, size: 1.6, rise: 26, life: 16, rate: 0.5, tint: 0.6, alpha: 0.2 }],
    update(t) { const u = (t % 120) / 120; place(u < 0.3 ? mix(2, LOW, q(u / 0.3)) : u < 0.6 ? LOW : u < 0.85 ? mix(LOW, 2, q((u - 0.6) / 0.25)) : 2); }
  };
}
