/**
 * cinderhalo/arch.js — The confinement arch: what the Fifth began to build over the burst Core and never closed.
 *
 *   the arch         five ribs of tube lattice eighty-two metres across and forty-six high, tied by purlins and braces, standing on bogies on the skid rails it was
 *                    to be rolled along. Only its rear bay is clad; the wind has had some of that. Under its crown hang catwalks and the crane that was to take the
 *                    wreck apart, a piece of the dome still on its hook.
 *   the hammerhead   a tower crane on the ledge by the wreck, a bundle of plate on its hook
 *   the masts        four floodlight masts round the rim
 *
 * The arch's feet stand on two levelled strips off the walk (`PLOTS`). All of it is over 20 m up where anybody walks.
 */

import { structure, moving, PI, Q } from './build.js';

const TAU = PI * 2, SPAN = 41, CROWN = 45, BASE = 4.4, DEEP = 3.0, N = 26, RIBS = [-44, -37, -30, -23, -16];
const CORE = { x: 0, z: -26, y: -15 };
/** A point of the arch's outer line at `u` (0 its west foot, 1 its east), `d` metres in from it. The legs start upright and lean over into a flat crown. */
export function archAt(u, z, d = 0) {
  const f = q => { const a = PI * q, s = Math.sin(a); return [-SPAN * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.92, BASE + (CROWN - BASE) * Math.max(0, s) ** 0.78]; };
  const p = f(u); if (!d) return [p[0], p[1], z];
  if (u < 1e-6 || u > 1 - 1e-6) return [p[0] + (u < 0.5 ? d : -d), p[1], z];
  const e = 0.004, a = f(Math.max(0, u - e)), b = f(Math.min(1, u + e)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / L * d, p[1] - (b[0] - a[0]) / L * d, z];
}
// Joints evenly spaced along the line, not along the angle.
const U = (() => { const fine = 900, P = Array.from({ length: fine + 1 }, (_, i) => archAt(i / fine, 0)), S = [0]; for (let i = 1; i <= fine; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: N + 1 }, (_, k) => { const s = S[fine] * k / N; let i = 1; while (i < fine && S[i] < s) i++; return k === 0 ? 0 : k === N ? 1 : (i - (S[i] - s) / (S[i] - S[i - 1] || 1)) / fine; }); })();

function arch(w) {
  const { ctx } = w, lite = Boolean(ctx.lite);
  const steel = structure(ctx, 'arch-steel', F => {
    const seg = lite ? 6 : 9;
    for (const z of RIBS) for (let k = 0; k < N; k++) {
      const a = archAt(U[k], z), b = archAt(U[k + 1], z), c = archAt(U[k], z, DEEP), d = archAt(U[k + 1], z, DEEP), m = archAt((U[k] + U[k + 1]) / 2, z);
      F.tube('arch', a, b, 0.24, seg + 2); F.tube('arch', c, d, 0.21, seg + 2); F.tube('arch', a, c, 0.11, seg - 2); F.tube('arch', c, m, 0.10, seg - 2); F.tube('arch', m, d, 0.10, seg - 2);
      if (!lite) { F.ball('arch', 0.30, ...a, 1, 10); F.ball('arch', 0.27, ...c, 1, 10); if (k % 3 === 1) for (const s of [-1, 1]) F.along(a, b, L => { F.cyl('arch', 0.32, 0.32, 0.05, 16, 0, 0, L / 2 + s * 0.035, PI / 2); }); }
      if (k === N - 1) { F.tube('arch', b, d, 0.12, seg); }
    }
    // Purlins from rib to rib on both chords, crossed ties in the outer skin of the end bays and every third panel between.
    for (let k = 0; k <= N; k++) for (let i = 0; i < 4; i++) { const z0 = RIBS[i], z1 = RIBS[i + 1]; F.tube('arch', archAt(U[k], z0), archAt(U[k], z1), 0.13, seg - 2); if (k % 2 === 0) F.tube('arch', archAt(U[k], z0, DEEP), archAt(U[k], z1, DEEP), 0.10, seg - 3); if (k < N && (i === 0 || i === 3 || k % 3 === 0)) { F.tube('arch', archAt(U[k], z0), archAt(U[k + 1], z1), 0.045, 5); F.tube('arch', archAt(U[k + 1], z0), archAt(U[k], z1), 0.045, 5); } }
    // Catwalks under the crown, end to end, on hangers; a ladder up each side by the front rib.
    if (!lite) { for (const u of [0.38, 0.62]) { const p = archAt(u, 0, DEEP + 1.2); F.walkway([p[0], p[1], -43.5], [p[0], p[1], -15.5], 1.0, { rail: 'rail' }); for (let z = -43; z < -15; z += 3.5) for (const s of [-0.5, 0.5]) F.tube('darkSteel', [p[0] + s, p[1], z], [p[0] + s * 0.8, p[1] + 1.5, z], 0.018, 5); }
      for (const s of [0, 1]) for (let k = 0; k < 9; k++) { const q = i => s ? U[N - i] : U[i], a = archAt(q(k), -15.35, DEEP / 2), b = archAt(q(k + 1), -15.35, DEEP / 2); F.ladder('rail', a, b, 0.5, 0.024, [0, 0, 1]); if (k % 2) F.box('steel', 0.9, 0.05, 1.0, b[0], b[1], b[2] + 0.2, 0, 0, 0, 0); } }
  }, { phys: 'ambient', seed: 811, shadow: true });

  // The skin: sheet laid on in strips a metre wide, whole over the rear bay's crown, torn away toward its feet and out over the second.
  const skin = structure(ctx, 'arch-skin', F => {
    const strip = (k, z, wide, key, hang) => { const a = archAt(U[k], z, -0.32), b = archAt(U[k + 1], z, -0.32), L = Math.hypot(b[0] - a[0], b[1] - a[1]); F.along(a, b, () => { if (hang) F.turned(0, 0, 0, hang, 0, (F.r() - 0.5) * 0.3, () => F.box(key, wide, 0.03, L * 0.96, 0, 0, L * 0.48, 0, 0, 0, 0)); else F.box(key, wide, 0.035, L + 0.06, 0, (F.r() - 0.5) * 0.02, L / 2, 0, 0, 0, 0); if (!lite && !hang) for (const o of [-0.38, 0, 0.38]) F.box(key, 0.07, 0.05, L, o, 0.03, L / 2, 0, 0, 0, 0); }); };
    for (let k = 0; k < N; k++) for (let j = 0; j < 13; j++) {
      const z = -43.9 + (j + 0.5) * 1.04, mid = Math.abs(k + 0.5 - N / 2) / (N / 2), r = F.r(), late = (z + 37) / 7, gone = z < -37 ? (mid > 0.86 ? 0.75 : 0.07 + mid * mid * 0.4) : 0.35 + late * 0.75 + mid * 0.5; if (r < gone) continue;
      strip(k, z, 1.05, F.r() < 0.24 ? 'sheetRust' : 'sheetWhite', F.r() < (z < -37 ? 0.03 : 0.22) ? 0.25 + F.r() * 0.5 : 0);
    }
    // The end wall behind the wreck: posts down from the rear rib, girts across them, sheet on the upper part of it.
    const top = x => { let best = 0; for (let i = 0; i <= 200; i++) { const p = archAt(i / 200, 0, DEEP); if (Math.abs(p[0] - x) < 0.6) best = Math.max(best, p[1]); } return best; };
    const X = [-32, -24, -16, -8, 0, 8, 16, 24, 32], low = 23; for (const x of X) { const t = top(x); if (t > low) F.iBeam('arch', [x, low, -44.6], [x, t + 0.6, -44.6], 0.5, 0.3); } for (let y = low; y < 42; y += 3.2) { const xs = X.filter(x => top(x) > y + 0.5); if (xs.length > 1) F.iBeam('arch', [xs[0], y, -44.9], [xs.at(-1), y, -44.9], 0.24, 0.16); }
    for (let x = -31.5; x < 31.5; x += 1.02) for (let y = low + 0.4; y < 42; y += 3.2) { const t = top(x + 0.5); if (y > t - 0.6) continue; const h = Math.min(3.25, t - y + 1.4); if (F.r() < 0.16 + (y < 30 ? 0.4 : 0) + Math.abs(x) / 160) continue; F.box(F.r() < 0.3 ? 'sheetRust' : 'sheetWhite', 1.06, h, 0.035, x + 0.5, y + h / 2, -45.08 + (F.r() - 0.5) * 0.03, F.r() < 0.05 ? 0.16 : 0, 0, 0, 0); if (!lite) for (const o of [-0.36, 0, 0.36]) F.box('sheetWhite', 0.07, h, 0.03, x + 0.5 + o, y + h / 2, -45.12, 0, 0, 0, 0); }
    // Rope and torn membrane off the open edge.
    if (!lite) for (let i = 0; i < 12; i++) { const u = 0.2 + F.r() * 0.6, p = archAt(u, -30 + F.r() * 13, DEEP); F.tube('cable', p, [p[0] + (F.r() - 0.5) * 0.6, p[1] - 3 - F.r() * 9, p[2]], 0.02, 4); }
  }, { phys: 'ambient', seed: 829 });

  // What it stands on: the skid beams on their piers, bogies under every rib, jacks behind the last.
  const feet = structure(ctx, 'arch-feet', F => {
    for (const s of [-1, 1]) {
      const lvl = w.getTerrainHeight(s * 41, -30), x = s * (SPAN - DEEP / 2); F.span('concreteDark', x - 2.5, x + 2.5, lvl - 1.4, lvl + 0.7, -48.6, -11.4, 0.05); for (let z = -47; z < -12; z += 2.9) F.span('concrete', x - 2.1, x + 2.1, lvl + 0.7, 3.0, z - 0.7, z + 0.7, 0.04); F.span('concrete', x - 2.3, x + 2.3, 3.0, 3.3, -48.4, -11.6, 0.04);
      for (const o of [-1.2, 1.2]) { F.iBeam('girder', [x + o, 3.52, -48.2], [x + o, 3.52, -11.8], 0.42, 0.34); F.box('bright', 0.12, 0.08, 36.2, x + o, 3.77, -30, 0, 0, 0, 0.01); for (let z = -47.6; z < -12; z += 1.4) for (const q of [-1, 1]) F.box('darkSteel', 0.14, 0.1, 0.2, x + o + q * 0.24, 3.34, z, 0, 0, 0, 0); }
      for (const z of RIBS) { F.box('paintYellow', 3.7, 0.42, 1.5, x, 4.35, z, 0, 0, 0, 0.03); for (const o of [-1.2, 1.2]) for (const q of [-0.45, 0.45]) { F.cyl('castIron', 0.17, 0.17, 0.2, 18, x + o, 3.98, z + q, 0, 0, PI / 2); F.box('paintYellow', 0.4, 0.4, 0.12, x + o, 4.05, z + q * 1.7, 0, 0, 0, 0.02); } for (const o of [-1.5, 1.5]) { F.cyl('darkSteel', 0.42, 0.46, 0.24, 20, x + o, 4.62, z); F.studs('bright', 0.36, 8, x + o, 4.72, z, { s: 0.04, h: 0.1 }); } }
      F.at(x, 3.3, -46.6, 0, () => { F.box('paintGrey', 3.2, 1.2, 1.5, 0, 0.9, 0, 0, 0, 0, 0.03); for (const o of [-1.2, 1.2]) { F.cyl('paintYellow', 0.24, 0.24, 1.6, 18, o, 0.75, 1.3, PI / 2); F.cyl('bright', 0.15, 0.15, 1.0, 16, o, 0.75, 2.3, PI / 2); } }); F.fence([[x - s * 3.4, -50], [x - s * 3.4, -10.5]], (a, b) => w.getTerrainHeight(a, b), { h: 2.0, step: 3.2, out: s, cant: false });
    }
  }, { phys: 'ground', seed: 853, colliders: [] });
  return [steel, skin, feet];
}

/** The crane under the crown: its rails hung from the ribs, and the bridge that runs on them with a piece of the dome on its hook. */
function hung(w) {
  const { ctx } = w, Y = 37.2, HX = 15;
  const rails = structure(ctx, 'arch-crane-rails', F => { for (const s of [-1, 1]) { F.iBeam('girder', [s * HX, Y, -43.5], [s * HX, Y, -15], 0.7, 0.36); for (const z of RIBS) for (const o of [-0.5, 0.5]) { const z1 = Math.min(-15.4, Math.max(-43.6, z + o)), u = (() => { let b = 0.5, e = 9; for (let i = 0; i <= 300; i++) { const p = archAt(i / 300, 0, DEEP), d = Math.abs(p[0] - s * HX); if (p[1] > 20 && d < e) { e = d; b = i / 300; } } return b; })(); F.tube('arch', [s * HX, Y + 0.3, z1], archAt(u, z1, DEEP), 0.07, 7); } } F.tube('cable', [-HX, Y + 0.8, -43], [-HX, Y + 0.8, -16], 0.05, 6); }, { phys: 'ambient', seed: 861 });
  const bridge = structure(ctx, 'arch-crane', F => {
    F.at(0, Y, -27.5, 0, () => {
      for (const z of [-1.5, 1.5]) F.truss('paintYellow', [-HX - 0.8, -2.55, z], [HX + 0.8, -2.55, z], 2.0, 18, { chord: 0.32, web: 0.15, gusset: false }); for (const s of [-1, 1]) { F.box('paintYellow', 0.7, 0.6, 5.0, s * HX, -0.72, 0, 0, 0, 0, 0.03); for (const z of [-1.9, 1.9]) F.cyl('castIron', 0.26, 0.26, 0.2, 20, s * HX, -0.42, z, 0, 0, PI / 2); Q.motor(F, s * (HX - 0.7), -0.6, 1.2, 0.22, 0.8); } F.walkway([-HX, -2.4, 2.35], [HX, -2.4, 2.35], 0.8, { rail: 'rail' });
      F.at(4.6, -0.5, 0, 0, () => { F.box('paintGrey', 3.0, 0.36, 3.8, 0, 0.18, 0, 0, 0, 0, 0.02); for (const z of [-0.8, 0.8]) F.turned(0, 0.95, z, 0, 0, PI / 2, () => { F.cyl('castIron', 0.5, 0.5, 1.7, 26, 0, 0, 0); for (const y of [-0.85, 0.85]) F.cyl('steel', 0.66, 0.66, 0.07, 26, 0, y, 0); for (let i = 0; i < 12; i++) F.ring('darkSteel', 0.51, 0.02, 0, -0.75 + i * 0.136, 0, PI / 2, 0, 22, 4); }); Q.motor(F, 1.1, 0.8, 0, 0.3, 1.0); F.box('sheetWhite', 1.2, 1.5, 1.3, -1.6, 1.1, 0, 0, 0, 0, 0.02); });
    });
  }, { phys: 'ambient', seed: 871 });
  // The load: a rebar-fringed sector of the dome in chains, turning a little in the air.
  const load = moving(ctx, 'arch-crane-load', F => {
    const L = 22.5; for (const [x, z] of [[-0.3, -0.8], [0.3, -0.8], [-0.3, 0.8], [0.3, 0.8]]) F.tube('darkSteel', [x, 0, z], [x * 0.7, -L, z * 0.3], 0.022, 6); F.hook(0, -L + 0.4, 0, 2.2); const y = -L - 4.0; for (const [x, z] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) F.chain('darkSteel', [0, -L - 1.0, 0], [x, y + 0.6, z], 0.045);
    const P = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, r = 2.4 + F.r() * 0.7; return [Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.85]; }); F.turned(0, y, 0, PI / 2 + 0.06, 0, 0.05, () => { F.prism('spall', P, 0.85); F.prism('concrete', P.map(p => [p[0] * 0.95, p[1] * 0.95]), 0.05, g => g.translate(0, 0, -0.05)); F.prism('liner', P.map(p => [p[0] * 1.02, p[1] * 1.02]), 0.03, g => g.translate(0, 0, 0.86)); for (let i = 0; i < 40; i++) { const k = Math.floor(F.r() * 11), t = F.r(), p = P[k], q = P[(k + 1) % 11], b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], z = 0.15 + F.r() * 0.55, e = 1.08 + F.r() * 0.26; F.tube('rusted', [b[0] * 0.96, b[1] * 0.96, z], [b[0] * e, b[1] * e, z + (F.r() - 0.4) * 0.5], 0.022, 5); } });
  }, { move: (o, t) => { o.rotation.y = 0.5 + Math.sin(t * 0.11) * 0.22; o.rotation.z = Math.sin(t * 0.52) * 0.006; o.rotation.x = Math.sin(t * 0.43 + 1) * 0.005; } }, { seed: 877 });
  load.position.set(4.6, Y - 0.4, -27.5);
  return [rails, bridge, load];
}

/** The tower crane on the ledge north-east of the wreck; its jib is over the arch's floor, clear of the wreck itself. */
function hammerhead(w) {
  const { ctx } = w, X = 30, Z = -38.5, y = w.getTerrainHeight(X, Z), H = 18.5;
  const mast = structure(ctx, 'tower-crane', F => {
    F.span('concrete', X - 2.6, X + 2.6, y - 0.8, y + 0.9, Z - 2.6, Z + 2.6, 0.06); for (const [a, b] of [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) F.span('concreteDark', X + a - 0.6, X + a + 0.6, y + 0.9, y + 1.8, Z + b - 0.6, Z + b + 0.6, 0.04);
    const s = 0.85, n = 8, h = (H - 0.9) / n; for (const [a, b] of [[-s, -s], [s, -s], [s, s], [-s, s]]) F.beam('paintYellow', [X + a, y + 0.9, Z + b], [X + a, y + H, Z + b], 0.17, 0.17); for (let i = 0; i < n; i++) { const y0 = y + 0.9 + i * h, y1 = y0 + h; [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]].forEach(([a, b]) => { F.beam('paintYellow', [X + a[0], y0, Z + a[1]], [X + b[0], y0, Z + b[1]], 0.09, 0.09); const [p, q] = i % 2 ? [a, b] : [b, a]; F.beam('paintYellow', [X + p[0], y0, Z + p[1]], [X + q[0], y1, Z + q[1]], 0.08, 0.08); }); F.ladder('rail', [X + 0.3, y0, Z - 0.4], [X + 0.3, y1 - 0.05, Z - 0.4], 0.4, 0.018); F.box('steel', 1.1, 0.04, 0.8, X - 0.25, y1 - 0.02, Z + 0.35, 0, 0, 0, 0); }
    F.cyl('castIron', 1.05, 1.05, 0.5, 28, X, y + H + 0.25, Z);
  }, { seed: 883 });
  mast.userData.colliders = [{ x: X, z: Z, r: 3.8 }];
  const head = moving(ctx, 'tower-crane-head', F => {
    F.box('paintYellow', 2.0, 0.7, 2.0, 0, 0.4, 0, 0, 0, 0, 0.04); const J = 31, B = 7.4; const mastTop = [0, 5.6, 0]; for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) F.beam('paintYellow', [a, 0.7, b], [a * 0.15, 5.6, b * 0.15], 0.14, 0.14);
    // The jib along +x: a triangular lattice; the counter-jib with its blocks and winch.
    const n = 22; for (let i = 0; i < n; i++) { const a = 1 + i * (J - 1) / n, b = 1 + (i + 1) * (J - 1) / n, m = (a + b) / 2, h = 1.25; for (const z of [-0.6, 0.6]) { F.beam('paintYellow', [a, 0.8, z], [b, 0.8, z], 0.11, 0.11); F.beam('paintYellow', [a, 0.8, z], [m, 0.8 + h, 0], 0.06, 0.06); F.beam('paintYellow', [m, 0.8 + h, 0], [b, 0.8, z], 0.06, 0.06); } F.beam('paintYellow', [a, 0.8, -0.6], [a, 0.8, 0.6], 0.06, 0.06); if (i < n - 1) F.beam('paintYellow', [m, 0.8 + h, 0], [m + (J - 1) / n, 0.8 + h, 0], 0.1, 0.1); }
    F.box('paintYellow', B, 0.24, 1.5, -B / 2 - 0.8, 0.8, 0, 0, 0, 0, 0.02); F.railing('rail', [[-1, 0.92, 0.72], [-B - 0.7, 0.92, 0.72]], { step: 1.4 }); F.railing('rail', [[-1, 0.92, -0.72], [-B - 0.7, 0.92, -0.72]], { step: 1.4 }); for (let i = 0; i < 4; i++) F.box('concreteDark', 0.42, 2.3, 1.3, -B - 0.3 + i * 0.47, -0.2, 0, 0, 0, 0, 0.03); F.box('paintGrey', 1.6, 0.9, 1.1, -3.6, 1.4, 0, 0, 0, 0, 0.03); F.cyl('castIron', 0.36, 0.36, 0.9, 22, -2.2, 1.35, 0, PI / 2);
    for (const x of [J * 0.42, J * 0.78]) F.tube('darkSteel', mastTop, [x, 2.05, 0], 0.035, 6); F.tube('darkSteel', mastTop, [-B - 0.2, 0.95, 0], 0.035, 6);
    // The cab under the jib, on the side.
    F.at(1.3, -0.75, 1.4, 0, () => { F.box('paintWhite', 1.5, 0.12, 1.2, 0, -0.95, 0, 0, 0, 0, 0.02); F.box('paintWhite', 1.5, 0.12, 1.2, 0, 0.95, 0, 0, 0, 0, 0.02); for (const [a, b] of [[-0.7, -0.55], [0.7, -0.55], [0.7, 0.55], [-0.7, 0.55]]) F.box('paintWhite', 0.08, 1.85, 0.08, a, 0, b, 0, 0, 0, 0); for (const b of [-0.56, 0.56]) F.box('pane', 1.35, 1.3, 0.02, 0, 0.2, b, 0, 0, 0, 0); F.box('pane', 0.02, 1.3, 1.05, 0.72, 0.2, 0, 0, 0, 0, 0); F.box('paintWhite', 1.4, 0.5, 1.14, 0, -0.65, 0, 0, 0, 0, 0.01); });
    // The trolley, its fall, plates of steel in a sling.
    F.at(21, 0, 0, 0, () => { F.box('paintGrey', 1.4, 0.24, 1.5, 0, 0.6, 0, 0, 0, 0, 0.02); for (const [a, b] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) F.tube('darkSteel', [a, 0.5, b], [a * 0.6, -8.6, b * 0.6], 0.015, 5); F.hook(0, -8.4, 0, 1.3); for (const a of [-1, 1]) F.tube('darkSteel', [0, -9.3, 0], [a * 1.3, -10.8, 0], 0.02, 5); for (let i = 0; i < 6; i++) F.box(i % 2 ? 'rusted' : 'steel', 3.6, 0.05, 1.5, (i % 3) * 0.06, -10.85 - i * 0.07, 0, 0, i * 0.02, 0, 0); });
  }, { move: (o, t) => { o.rotation.y = PI * 0.99 + Math.sin(t * 0.05) * 0.05; } }, { seed: 887 });
  head.position.set(X, y + H + 0.5, Z);
  return [mast, head];
}

/** Four masts round the great crater's rim, a ring of floods on each, a cage round its ladder. */
function masts(w) {
  const { ctx } = w;
  return [[-31.5, 6.5], [31.5, -1.5], [-20, 14.8], [15.5, 17.5]].map(([x, z], i) => {
    const y = w.getTerrainHeight(x, z), H = 17;
    return structure(ctx, 'flood-mast', F => {
      F.foot('concreteDark', 2.6, 1.6, 2.6, x, y - 0.35, z); F.lattice('galv', [x, y + 0.4, z], [x, y + H, z], 1.5, 0.7, 11, { chord: 0.09, brace: 0.05 }); F.ladder('rail', [x + 0.2, y + 0.4, z], [x + 0.2, y + H, z], 0.42, 0.018); F.cyl('steel', 1.15, 1.15, 0.08, 24, x, y + H + 0.05, z); F.ring('rail', 1.15, 0.025, x, y + H + 1.05, z, PI / 2, 0, 24, 6); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; F.tube('rail', [x + Math.cos(a) * 1.15, y + H + 0.08, z + Math.sin(a) * 1.15], [x + Math.cos(a) * 1.15, y + H + 1.05, z + Math.sin(a) * 1.15], 0.02, 5); }
      const to = Math.atan2(CORE.x - x, CORE.z - z); for (let k = -2; k <= 2; k++) for (const h of [0.45, 1.0]) F.at(x, y + H + h, z, to + k * 0.4, () => F.turned(0, 0, 1.28, 0.5, 0, 0, () => { F.box('darkSteel', 0.5, 0.42, 0.2, 0, 0, 0, 0, 0, 0, 0.02); F.box('pane', 0.44, 0.36, 0.012, 0, 0, 0.105, 0, 0, 0, 0); for (let q = 0; q < 5; q++) F.box('darkSteel', 0.46, 0.02, 0.08, 0, -0.16 + q * 0.08, -0.13, 0, 0, 0, 0); }));
      F.box('paintGrey', 0.6, 0.9, 0.34, x + 1.1, y + 1.0, z, 0, 0, 0, 0.02); F.tube('galv', [x + 0.7, y + 1.4, z], [x + 0.5, y + H, z], 0.03, 6);
    }, { seed: 900 + i, colliders: [{ x, z, r: 1.4 }] });
  });
}

export const ARCH = [arch, hung, hammerhead, masts];
