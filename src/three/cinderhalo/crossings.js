/**
 * cinderhalo/crossings.js — What crosses the cuttings and holds their sides up, and the lookout over the great crater.
 *
 *   over them     a pipe bridge, two footbridges (one with its middle gone), a duct bridge, a cable gantry, a conveyor: each from rim to rim over the way through
 *   along them    their feet shored, a different way in each: gabions, timber lagging behind steel posts, concrete panels, sheet piles, mesh pinned to the rock,
 *                 timber sets, steel ribs; and a run of cable on brackets from crater to crater
 *   the lookout   a rail round the end of the landing's spur, and a long steel stair from beside it down the great crater's wall
 *
 * A bridge's underside is at least 3.2 m over the floor under it. What holds the sides up stands just outside the walk (`half` metres from its middle).
 */

import { structure, lerp3, PI } from './build.js';
import { CUT_SEGS, PARTS, walkDistance } from './site-plan.js';

const frameOf = s => { const L = Math.hypot(s.bx - s.ax, s.bz - s.az), u = [(s.bx - s.ax) / L, (s.bz - s.az) / L]; return { L, u, n: [-u[1], u[0]], turn: Math.atan2(u[0], u[1]), at: (d, o) => [s.ax + u[0] * d + -u[1] * o, s.az + u[1] * d + u[0] * o] }; };

/** Where a bridge over cutting `k` stands at `d` metres along it: its deck's height and its two abutments. */
function crossing(w, k, d, clear = 3.6) {
  const s = CUT_SEGS[k], f = frameOf(s), floor = s.fa + (s.fb - s.fa) * d / f.L, H = o => w.getTerrainHeight(...f.at(d, o)), far = sg => { let best = 5, h = -99; for (let o = 5; o <= 15; o += 0.5) { const y = H(o * sg); if (y > h + 0.25) { h = y; best = o; } } return [best, h]; };
  const [a, ha] = far(-1), [b, hb] = far(1), y = Math.max(floor + clear, Math.min(ha, hb) + 0.5); const end = (sg, o) => { let q = o; for (let t = 4.5; t <= 15; t += 0.25) if (H(t * sg) > y - 0.5) { q = t; break; } return q; };
  const oa = -end(-1, a) - 0.6, ob = end(1, b) + 0.6, P = o => { const [x, z] = f.at(d, o); return [x, y, z]; }; return { f, floor, y, oa, ob, P, H, mid: P(0) };
}
/** Concrete under each end of a bridge, down into the ground. */
const abut = (F, c, wide = 2.2) => { for (const o of [c.oa, c.ob]) { const [x, , z] = c.P(o), h = c.H(o); F.at(x, 0, z, c.f.turn, () => { F.sunk('box', 'concreteDark', 1.8, c.y - h + 2.2, wide, 0, (c.y + h) / 2 - 1.15, 0, 0, 0, 0, 0.05); F.sunk('box', 'concrete', 2.1, 0.3, wide + 0.3, 0, c.y - 0.2, 0, 0, 0, 0, 0.03); }); } };

function bridges(w) {
  const { ctx } = w, out = [];
  const mid = k => { // The stretch of a cutting that lies between its two craters, not in them.
    const s = CUT_SEGS[k], f = frameOf(s), inside = d => { const [x, z] = f.at(d, 0); return Object.values(PARTS).some(P => Math.hypot(x - P.x, z - P.z) < P.r); }; let a = 0, b = f.L; while (a < f.L && inside(a)) a += 0.5; while (b > 0 && inside(b)) b -= 0.5; return a < b ? [a, b] : [f.L * 0.4, f.L * 0.6]; };
  const side = (c, o, s, dy = 0) => { const p = c.P(o); return [p[0] + c.f.u[0] * s, p[1] + dy, p[2] + c.f.u[1] * s]; };
  { // C1: the pipe bridge, a box truss with three lagged mains and a tray in it.
    const [a, b] = mid(0), c = crossing(w, 0, a + (b - a) * 0.55, 4.2); out.push(structure(ctx, 'pipe-bridge', F => { abut(F, c, 2.8); for (const s of [-1.1, 1.1]) F.truss('girder', side(c, c.oa, s), side(c, c.ob, s), 1.9, 12, { chord: 0.22, web: 0.11 }); for (let i = 0; i <= 12; i++) { const o = c.oa + (c.ob - c.oa) * i / 12; F.iBeam('girder', side(c, o, -1.1), side(c, o, 1.1), 0.16, 0.12); F.iBeam('girder', side(c, o, -1.1, 1.9), side(c, o, 1.1, 1.9), 0.12, 0.1); } for (const [s, r, y] of [[-0.6, 0.27, 0.38], [0.1, 0.2, 0.31]]) F.lagged([side(c, c.oa - 2.2, s, y), side(c, c.ob + 2.2, s, y)], r); F.pipe('rusted', [side(c, c.oa - 2.2, 0.65, 0.24), side(c, c.ob + 2.2, 0.65, 0.24)], 0.13); for (const e of [-1, 1]) for (const [s, r, y] of [[-0.6, 0.27, 0.38], [0.1, 0.2, 0.31]]) { const o = e < 0 ? c.oa - 2.2 : c.ob + 2.2, p = side(c, o, s, y); F.ball('jacket', r * 1.02, ...p, 1, 14); F.tube('jacket', p, [p[0], c.H(o) - 0.6, p[2]], r, 16); } for (let i = 0; i < 5; i++) F.tube('cable', side(c, c.oa, -0.3 + i * 0.12, 1.55), side(c, c.ob, -0.3 + i * 0.12, 1.55), 0.03, 6); }, { seed: 1201 })); }
  for (const [k, t, gone] of [[1, 0.5, false], [5, 0.5, true]]) { // C2 and C6: footbridges; the second has lost its middle.
    const [a, b] = mid(k), c = crossing(w, k, a + (b - a) * t, 3.8), n = 9; out.push(structure(ctx, gone ? 'broken-bridge' : 'footbridge', F => { abut(F, c, 2.0); const X = i => c.oa + (c.ob - c.oa) * i / n; for (const s of [-0.75, 0.75]) for (const [i, j] of gone ? [[0, 4], [6, 9]] : [[0, 9]]) F.truss('rusted', side(c, X(i), s, -0.15), side(c, X(j), s, -0.15), 1.15, (j - i), { chord: 0.14, web: 0.07, gusset: false }); for (let i = 0; i < n; i++) { if (gone && (i === 4 || i === 5)) continue; F.grating(gone ? 'rusted' : 'steel', side(c, X(i) + 0.02, 0), side(c, X(i + 1) - 0.02, 0), 1.34); } if (gone) { for (const s of [-0.75, 0.75]) for (const [i, e] of [[4, 1], [6, -1]]) { const p = side(c, X(i), s, -0.15), q = side(c, X(i) + e * 0.8, s, -0.55); F.beam('rusted', p, q, 0.13, 0.13); } F.swags(side(c, X(4), 0.7, 0.9), side(c, X(6), 0.7, 0.9), { every: 9, sag: 0.55, n: 2, r: 0.02 }); } }, { seed: 1207 + k })); }
  { // C3: a troughed conveyor under an arched sheet cover.
    const [a, b] = mid(2), c = crossing(w, 2, a + (b - a) * 0.5, 4.0); out.push(structure(ctx, 'conveyor-bridge', F => { abut(F, c, 2.4); for (const s of [-0.8, 0.8]) F.truss('girder', side(c, c.oa, s, -0.1), side(c, c.ob, s, -0.1), 1.0, 11, { chord: 0.16, web: 0.08, gusset: false }); F.along(side(c, c.oa, 0, 0.95), side(c, c.ob, 0, 0.95), L => { F.box('rubber', 0.95, 0.02, L, 0, 0.1, L / 2, 0, 0, 0, 0); for (const s of [-1, 1]) F.box('rubber', 0.36, 0.02, L, s * 0.6, 0.2, L / 2, 0, 0, s * 0.6, 0); for (let z = 0.5; z < L; z += 1.1) { F.cyl('steel', 0.06, 0.06, 0.9, 10, 0, 0.03, z, 0, 0, PI / 2); } const m = Math.round(L / 1.05); for (let i = 0; i < m; i++) { if (F.r() < 0.14) continue; const z = (i + 0.5) * L / m, key = F.r() < 0.35 ? 'sheetRust' : 'sheet'; for (let q = 0; q < 6; q++) { const t = (q + 0.5) / 6 * PI; F.box(key, 0.52, 0.02, L / m - 0.02, Math.cos(t) * 0.92, 0.18 + Math.sin(t) * 0.9, z, 0, 0, t - PI / 2, 0); } } F.heap('ore', 0.5, L * 0.3, 0.16, 0, 0.1, L * 0.45); }); }, { seed: 1213 })); }
  { // C4: two round ducts on a trestle beam.
    const [a, b] = mid(3), c = crossing(w, 3, a + (b - a) * 0.5, 4.0); out.push(structure(ctx, 'duct-bridge', F => { abut(F, c, 3.0); for (const s of [-0.9, 0.9]) F.iBeam('girder', side(c, c.oa, s, -0.1), side(c, c.ob, s, -0.1), 0.7, 0.32); for (const [s, r, k] of [[-0.72, 0.62, 'cladding'], [0.74, 0.56, 'galv']]) { F.tube(k, side(c, c.oa - 1.6, s, 0.3 + r), side(c, c.ob + 1.6, s, 0.3 + r), r, 28); for (let o = c.oa - 1; o < c.ob + 1; o += 1.5) { F.along(side(c, o, s, 0.3 + r), side(c, o + 0.05, s, 0.3 + r), () => F.ring(k, r + 0.01, 0.03, 0, 0, 0, 0, 0, 28, 6)); F.beam('darkSteel', side(c, o, s - 0.4, 0.25), side(c, o, s + 0.4, 0.25), 0.14, 0.14); } for (const e of [c.oa - 1.6, c.ob + 1.6]) { const p = side(c, e, s, 0.3 + r); F.ball(k, r * 1.01, ...p, 1, 22); F.tube(k, p, [p[0], c.H(e) - 0.8, p[2]], r, 28); } } }, { seed: 1217 })); }
  { // C5: a cable gantry, three trays deep, on portal legs.
    const [a, b] = mid(4), c = crossing(w, 4, a + (b - a) * 0.5, 4.2); out.push(structure(ctx, 'cable-gantry', F => { abut(F, c, 1.9); F.truss('girder', side(c, c.oa, 0), side(c, c.ob, 0), 1.3, 11, { chord: 0.2, web: 0.1 }); for (let q = 0; q < 3; q++) for (const s of [-1, 1]) { const y = 0.12 + q * 0.42, z = s * 0.42; for (const e of [-0.24, 0.24]) F.beam('galv', side(c, c.oa, z + e, y), side(c, c.ob, z + e, y), 0.014, 0.09); for (let i = 0; i < 6; i++) F.tube(i % 2 ? 'cable' : 'rubber', side(c, c.oa - 1.4, z - 0.17 + i * 0.068, y + 0.02), side(c, c.ob + 1.4, z - 0.17 + i * 0.068, y + 0.02), 0.025, 6); for (let o = c.oa + 0.5; o < c.ob; o += 1.3) F.beam('galv', side(c, o, 0, y - 0.04), side(c, o, s * 0.7, y - 0.04), 0.05, 0.04); } }, { seed: 1219 })); }
  return out;
}

/** The foot of a cutting's side, from `a` to `b` metres along it, on side `sg`: what shores it. */
function shoring(w) {
  const { ctx } = w, KIND = ['gabion', 'lagging', 'panel', 'sheet', 'mesh', 'lagging', 'rib'];
  return CUT_SEGS.map((s, k) => {
    const f = frameOf(s), kind = KIND[k], steep = i => s.fa + (s.fb - s.fa) * i / f.L;
    return structure(ctx, `shoring-${kind}`, F => {
      for (const sg of [-1, 1]) {
        const off = s.half + 0.62, step = kind === 'gabion' ? 2.05 : kind === 'panel' ? 2.5 : kind === 'sheet' ? 0.6 : 1.8, ok = d => { const [x, z] = f.at(d, off * sg), [bx, bz] = f.at(d, (off + 2.0) * sg); const q = walkDistance(x, z).d; return q > 0.4 && q < 0.95 && w.getTerrainHeight(x, z) < steep(d) + 1.45 && w.getTerrainHeight(bx, bz) > steep(d) + 1.1; }; let run = [];
        const flush = () => { if (run.length > 4) for (let i = 0; i < run.length; i++) put(run[i], run[i + 1], i, run.length); run = []; };
        const put = (d, e, i, n) => {
          const [x, z] = f.at(d, off * sg), y = steep(d), H = Math.min(2.6, 1.0 + Math.min(i, n - 1 - i) * 0.7);
          const [nx, nz] = f.at(d, (off - 1) * sg), turn = Math.atan2(nx - x, nz - z);
          F.at(x, y, z, turn, () => {
            if (kind === 'gabion') { for (let q = 0; q < (H > 1.7 ? 2 : 1); q++) { F.box('stone', 1.94, 0.92, 0.7, 0, 0.44 + q * 0.95, -0.12 - q * 0.22, 0, 0, 0, 0.08); for (let r = 0; r < 28; r++) F.put(['ra', 'rb', 'rd'][r % 3], -0.86 + (r % 7) * 0.285 + (F.r() - 0.5) * 0.08, 0.02 + q * 0.95 + Math.floor(r / 7) * 0.22, 0.2 - q * 0.22, F.r() * 6, { key: F.r() < 0.3 ? 'stonePale' : 'stone', scale: 1.1 + F.r() * 0.4, cell: 0.1 }); for (let r = 0; r <= 8; r++) F.tube('galv', [-0.97 + r * 0.2425, q * 0.95, 0.29 - q * 0.22], [-0.97 + r * 0.2425, 0.93 + q * 0.95, 0.29 - q * 0.22], 0.006, 4); for (let r = 0; r <= 4; r++) F.tube('galv', [-0.97, q * 0.95 + r * 0.23, 0.29 - q * 0.22], [0.97, q * 0.95 + r * 0.23, 0.29 - q * 0.22], 0.006, 4); } return; }
            if (kind === 'sheet') { const o = i % 2; F.box(F.r() < 0.4 ? 'rust' : 'rusted', 0.36, H + 1.4, 0.03, 0, (H - 0.6) / 2, o ? 0.0 : -0.22, 0, 0, 0, 0); if (e !== undefined) F.turned(sg * 0.3, (H - 0.6) / 2, -0.11, 0, 0, 0, () => F.box('rusted', 0.03, H + 1.4, 0.26, 0, 0, 0, 0, o ? 0.42 : -0.42, 0, 0)); return; }
            if (kind === 'rib') { return; }
            if (kind === 'mesh') { F.cyl('rusted', 0.09, 0.09, 0.03, 8, 0, 0, 0); return; }
            F.iBeam(kind === 'panel' ? 'galv' : 'rusted', [0, -0.8, 0], [0, H + 0.25, -0.12], 0.24, 0.22);
          });
          if (e === undefined || kind === 'gabion' || kind === 'sheet') return; const [x1, z1] = f.at(e, off * sg), H1 = Math.min(H, 1.0 + Math.min(i + 1, n - 2 - i) * 0.7), y1 = steep(e);
          const back = 0.10, A = [x - (nx - x) * back, y, z - (nz - z) * back], B = [x1 - (nx - x) * back, y1, z1 - (nz - z) * back], up = (p, h) => [p[0] - (nx - x) * h * 0.045, p[1] + h, p[2] - (nz - z) * h * 0.045];
          if (kind === 'lagging') for (let h = 0.13; h < H1; h += 0.27) F.beam(F.r() < 0.5 ? 'timber' : 'timberDark', up(A, h), up(B, h), 0.08, 0.25); if (kind === 'panel') for (let h = 0.32; h < H1; h += 0.64) F.beam('concrete', up(A, h), up(B, h), 0.13, 0.62);
        };
        if (kind === 'rib') continue; for (let d = 0.6; d < f.L; d += step) { if (ok(d)) run.push(d); else flush(); } flush();
      }
      if (kind === 'rib') { // Steel sets over the way into the great crater: legs, a flattened arch, struts between, timber packed behind.
        const R = s.half + 0.72, sets = []; for (let d = 2; d < f.L; d += 2.6) { const [x, z] = f.at(d, 0), [ax, az] = f.at(d, R), [bx, bz] = f.at(d, -R); if (walkDistance(ax, az).d > 0.4 && walkDistance(bx, bz).d > 0.4 && w.getTerrainHeight(...f.at(d, R + 2.4)) > steep(d) + 1.4 && w.getTerrainHeight(...f.at(d, -R - 2.4)) > steep(d) + 1.4) sets.push([d, x, z]); } const rib = (d, i) => { const y = steep(d), a = i / 10, o = Math.cos(a * PI) * R, h = i === 0 || i === 10 ? 0 : 2.5 + Math.sin(a * PI) * 2.2; const [x, z] = f.at(d, o); return [x, y + h, z]; };
        sets.forEach(([d], q) => { for (let i = 0; i < 10; i++) F.iBeam('rusted', i ? rib(d, i) : [rib(d, 0)[0], steep(d) - 0.7, rib(d, 0)[2]], i === 9 ? [rib(d, 10)[0], steep(d) - 0.7, rib(d, 10)[2]] : rib(d, i + 1), 0.2, 0.18); const n = sets[q + 1]; if (n && n[0] - d < 2.7) { for (const i of [1, 3, 5, 7, 9]) F.tube('rusted', rib(d, i), rib(n[0], i), 0.045, 7); for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9]) if (F.r() < 0.7) F.beam(F.r() < 0.5 ? 'timber' : 'timberDark', lerp3(rib(d, i), rib(d, i + 1), 0.5).map((v, m) => v + (m === 1 ? 0.14 : 0)), lerp3(rib(n[0], i), rib(n[0], i + 1), 0.5).map((v, m) => v + (m === 1 ? 0.14 : 0)), 0.24, 0.07); } }); }
      if (kind === 'mesh') for (const sg of [-1, 1]) { // Rock bolts and their plates, chain-link over the face.
        let last = null; for (let d = 1; d < f.L; d += 1.7) { const P = [4.4, 5.6, 7.0].map(o => { const [x, z] = f.at(d, o * sg); return [x, w.getTerrainHeight(x, z), z, walkDistance(x, z).d]; }); if (P[0][3] < 0.4 || P[2][1] < steep(d) + 2.2) { last = null; continue; } P.forEach(p => { F.at(p[0], p[1] + 0.05, p[2], f.turn, () => { F.box('rusted', 0.26, 0.26, 0.03, 0, 0, 0, 0, sg > 0 ? -PI / 2 : PI / 2, 0, 0); F.tube('steel', [0, 0, 0], [-sg * 0.2, 0.05, 0], 0.02, 6); }); }); if (last) for (let q = 0; q < 3; q++) F.rope('galv', [last[q][0], last[q][1] + 0.06, last[q][2]], [P[q][0], P[q][1] + 0.06, P[q][2]], 0.04, 0.012); last = P; } }
    }, { phys: 'ground', seed: 1231 + k * 3 });
  });
}

/** The rail round the end of the spur, and the stair from beside it down the great crater's wall. */
function lookout(w) {
  const { ctx } = w, H = (x, z) => w.getTerrainHeight(x, z);
  const rail = structure(ctx, 'lookout-rail', F => {
    const P = []; for (let i = 0; i <= 12; i++) { const a = PI * (0.02 + i / 12 * 0.96); let r = 5; const c = [0, 34]; const q = t => [c[0] + Math.cos(a) * t, c[1] - Math.sin(a) * t]; while (r > 2 && walkDistance(...q(r + 0.0)).d > 0.02) r -= 0.1; const [x, z] = q(r + 0.25); P.push([x, H(x, z), z]); }
    F.railing('paintYellow', P.map(p => [p[0], p[1], p[2]]), { h: 1.1, step: 1.3, r: 0.03, rails: 3 }); for (const p of P) { F.cyl('concreteDark', 0.16, 0.2, 0.34, 12, p[0], p[1] + 0.02, p[2]); }
    const m = P[6]; F.at(m[0], m[1], m[2] + 0.5, PI, () => { F.cyl('castIron', 0.16, 0.2, 0.08, 16, 1.5, 0.04, 0); F.cyl('steel', 0.05, 0.06, 1.15, 12, 1.5, 0.6, 0); F.turned(1.5, 1.28, 0, 0.12, 0.1, 0, () => { F.box('paintGrey', 0.22, 0.2, 0.42, 0, 0, 0, 0, 0, 0, 0.03); for (const s of [-0.06, 0.06]) { F.cyl('caseDark', 0.05, 0.05, 0.1, 14, s, 0, 0.24, PI / 2); F.cyl('caseDark', 0.03, 0.035, 0.08, 12, s, 0.02, -0.24, PI / 2); } }); });
  }, { phys: 'ground', seed: 1261 });
  const stair = structure(ctx, 'wall-stair', F => {
    // Straight down the wall beside the spur, flight by flight: each flight's pitch is the wall's own under it, and it rides a hand's breadth or more clear of the rock.
    const X = -10, W = 1.1, ground = z => Math.max(...[-0.8, 0, 0.8].map(o => H(X + o, z))), Z = [29.4, 25.8, 22.2, 18.8, 15.6, 12.6, 10.2]; let y = ground(29.8) + 0.25;
    const land = (z, h, l) => { F.grating('steel', [X, h, z + l / 2], [X, h, z - l / 2], 1.5); for (const s of [-0.72, 0.72]) { F.railing('paintYellow', [[X + s, h, z + l / 2], [X + s, h, z - l / 2]], { step: 1 }); const g = H(X + s, z); if (h - g > 0.7) { F.iBeam('girder', [X + s, g - 0.8, z], [X + s, h - 0.06, z], 0.16, 0.14); F.box('concreteDark', 0.6, 0.9, 0.6, X + s, g - 0.25, z, 0, 0, 0, 0.03); } } if (h - H(X, z) > 1.6) { F.tube('darkSteel', [X - 0.72, h - 0.2, z], [X + 0.72, H(X + 0.72, z) + 0.3, z], 0.035, 6); F.tube('darkSteel', [X + 0.72, h - 0.2, z], [X - 0.72, H(X - 0.72, z) + 0.3, z], 0.035, 6); } };
    land(Z[0] + 0.7, y, 1.4);
    for (let i = 0; i < Z.length - 1; i++) { const a = Z[i], b = Z[i + 1] + 1.1; let low = -99; for (let t = 0.15; t <= 1.001; t += 0.05) { const g = ground(a + (Z[i + 1] - 0.1 - a) * t) + 0.35, k = Math.min(1, t * (a - Z[i + 1] + 0.1) / (a - b)); low = Math.max(low, y + (g - y) / k); } const next = Math.max(low, PARTS.G.floor + 0.02, y - (a - b) * 1.25); F.stair([X, next, b], [X, y, a], W, { rails: 'lr' }); y = next; if (y > PARTS.G.floor + 0.3) land(b - 0.55, y, 1.1); }
  }, { phys: 'ground', seed: 1263 });
  return [rail, stair];
}

export const CROSSINGS = [bridges, shoring, lookout];
