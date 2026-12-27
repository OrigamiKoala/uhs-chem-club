/**
 * mirrowen/ships.js — The harbour's ships: the ice-breaker, the tanker, the freighter the ice took, the tug in the dock, the launch on the slip, and the
 * windjammer lying off the mole.
 *
 * A HULL IS LOFTED (`hull`): rings of plating from the turn of the bilge to the rail, straight along the middle body (where the rooms are), drawn in to a
 * raked, flared stem and round a cruiser stern, with a sheer, a raised forecastle and a bulwark whose gaps are the gangways. Its rect in the plan is only
 * its middle body: stem and stern run on past it, over the water.
 *
 * What stands on deck is put down in the world's own coordinates, clear of every volume of the walk (`harbour-plan.js`) and 2.4 m over any deck one walks.
 */

import * as THREE from 'three';
import { HULLS, WATER, ICE, DOCK, TUG } from './harbour-plan.js';
import { lerp3 } from './forge.js';
import { pieceGeometry } from './pictures.js';

const PI = Math.PI, clamp01 = t => Math.max(0, Math.min(1, t));
const sm = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };

/** A scanned piece set down (`pictures.js`); `turn` about y, in the props' own picture. */
export function piece(F, name, x, y, z, turn = 0, scale = 1, key = 'props', tilt = null) {
  const g = pieceGeometry(name);
  g.scale(scale, scale, scale);
  if (tilt) g.rotateX(tilt[0]).rotateZ(tilt[1]);
  if (turn) g.rotateY(turn);
  g.translate(x, y, z);
  return F.add(key, g);
}

/* ================================================================== the hull */

/**
 * In a frame whose +x is forward, y = 0 the harbour's zero, z = 0 the centreline.
 *   half                half the beam          fwd, aft      where the straight body ends (x)
 *   stem, stern         where the waterline ends (x)         rake, hang    how far the deck line runs on past that
 *   deck                the main deck          bottom        how far down it is drawn
 *   top(x)              the rail over the deck, before the bulwark
 *   full                how blunt the bow is (2 sharp .. 4 bluff)
 *   gaps                [[x0, x1, side]] openings in the bulwark, side +1 / -1 (z)
 */
function hull(F, key, o) {
  const { half, fwd, aft, stem, stern, rake, hang, bottom, top, full = 2.6, bulwark = 1.05, gaps = [], tuck = 0.55, bilge = 0 } = o;
  const ref = o.deck;
  // At height y: 0 on the waterline, 1 at the deck.
  const up = y => clamp01((y - WATER) / (ref - WATER)), over = y => (y > ref ? (y - ref) / (ref - WATER) : 0), down = y => clamp01((WATER - y) / 5.5);
  const ends = y => [stem + rake * (Math.pow(up(y), 1.35) + over(y) * 0.8) - down(y) * rake * 0.5, stern - hang * (Math.pow(up(y), 0.7) + over(y) * 0.12) + down(y) * hang * 1.2];
  const width = y => half * (1 - (bilge ? Math.pow(clamp01((o.keel + bilge - y) / bilge), 2.4) * tuck : 0));
  const bowB = (t, y) => { const f = full + up(y) * 0.9 + over(y) * 0.4; return Math.pow(Math.max(0, 1 - Math.pow(t, f)), 0.62 - up(y) * 0.10); };
  const sternB = (t, y) => Math.pow(Math.max(0, 1 - Math.pow(t, 2.1 + up(y) * 0.5)), 0.55 + (1 - up(y)) * 0.25);
  const NB = 15, NS = 9, mid = []; { const n = Math.max(2, Math.round((fwd - aft) / 1.6)); for (let i = 1; i < n; i++) mid.push(fwd + (aft - fwd) * i / n); }
  for (const g of gaps) mid.push(g[0], g[1]);
  for (const x of o.breaks || []) mid.push(x);
  mid.sort((a, b) => b - a);
  /** The side's outline at height y(x): [x, z] from the stem aft to the stern, one side. `yOf(x)` may vary along it. */
  const side = (yOf, inset = 0) => {
    const pts = [];
    for (let i = 0; i <= NB; i++) {
      const c = Math.cos(i / NB * PI / 2); let x = fwd + (stem + rake - fwd) * c, y = yOf(x); const e = ends(y)[0]; x = fwd + (e - fwd) * c; y = yOf(x);
      pts.push([x - inset * c, y, Math.max(i ? 0.03 : 0, bowB(clamp01((x - fwd) / (e - fwd)), y) * width(y) - inset * (i ? 1 : 0))]);
    }
    for (const x of mid) pts.push([x, yOf(x), width(yOf(x)) - inset]);
    for (let i = 0; i <= NS; i++) {
      const c = Math.sin(i / NS * PI / 2); let y = yOf(aft); const e0 = ends(y)[1]; y = yOf(aft + (e0 - aft) * c); const e = ends(y)[1], x = aft + (e - aft) * c;
      pts.push([x + inset * c, y, Math.max(i < NS ? 0.03 : 0, sternB(clamp01((aft - x) / (aft - e)), y) * width(y) - inset * (i < NS ? 1 : 0))]);
    }
    return pts;
  };
  const ring = (yOf, inset) => { const s = side(yOf, inset); return [...s, ...s.slice(1, -1).reverse().map(p => [p[0], p[1], -p[2]])]; };
  // The shell, from its foot to the deck's edge.
  const rows = 12, R = [];
  for (let j = 0; j <= rows; j++) { const f = j / rows; R.push(ring(x => bottom + (top(x) - bottom) * f)); }
  F.loft(key, R, { close: true });
  if (bilge) F.loft(key, [R[0].map(p => [p[0] * 0.98, p[1] - 0.02, p[2] * 0.3]), R[0]], { close: true, capA: true });
  // The bulwark over it: plate, a cap rail, stays inside.
  if (bulwark) {
    const s = side(top), n = s.length;
    for (const z of [1, -1]) {
      const run = []; const flush = () => {
        if (run.length > 1) {
          const lift = (p, h, i = 0) => [p[0], p[1] + h, z * Math.max(0, p[2] + h * 0.03 - i)];
          F.loft(key, [run.map(p => lift(p, 0)), run.map(p => lift(p, bulwark))], { toward: [0, 0, z] });
          F.loft('hullPlate', [run.map(p => lift(p, 0, 0.09)), run.map(p => lift(p, bulwark, 0.09))], { toward: [0, 0, -z] });
          for (let i = 0; i < run.length - 1; i++) {
            F.beam('darkSteel', lift(run[i], bulwark + 0.03, 0.05), lift(run[i + 1], bulwark + 0.03, 0.05), 0.2, 0.06);
            const L = Math.hypot(run[i + 1][0] - run[i][0], run[i + 1][2] - run[i][2]);
            if (L > 0.9) F.beam('darkSteel', lift(run[i], 0.02, 0.5), lift(run[i], bulwark - 0.1, 0.12), 0.03, 0.10);
          }
          F.loft('drift', [run.map(p => lift(p, bulwark + 0.05, -0.05)), run.map(p => lift(p, bulwark + 0.15, 0.0)), run.map(p => lift(p, bulwark + 0.15, 0.10)), run.map(p => lift(p, bulwark + 0.05, 0.15))], { toward: [0, 1, 0] });
        }
        run.length = 0;
      };
      for (let i = 0; i < n; i++) {
        run.push(s[i]);
        const x0 = s[i][0], x1 = i < n - 1 ? s[i + 1][0] : x0, m = (x0 + x1) / 2;
        if (gaps.some(g => g[2] === z && m > g[0] && m < g[1])) flush();
      }
      flush();
    }
  }
  // Rubbing strakes and the bilge keel's shadow; the stem bar.
  // They run on through a step in the deck, easing up it as a bent bar would.
  const eased = x => { let t = 0; for (let i = -4; i <= 4; i++) t += top(x + i * 1.4); return t / 9; };
  for (const [h, r] of o.strakes || [[-0.28, 0.10], [-1.55, 0.12]]) { const s = side(x => eased(x) + h).filter(p => p[0] < fwd + 2.5); for (const z of [1, -1]) for (let i = 0; i < s.length - 1; i++) F.tube('darkSteel', [s[i][0], s[i][1], z * (s[i][2] + 0.03)], [s[i + 1][0], s[i + 1][1], z * (s[i + 1][2] + 0.03)], r, 6); }
  { const p = []; for (let j = 0; j <= 10; j++) { const y = bottom + (top(stem + rake) + (bulwark || 0) - bottom) * j / 10; p.push([ends(y)[0] + 0.02, y, 0]); } for (let j = 0; j < 10; j++) F.tube(key, p[j], p[j + 1], 0.14, 8); }
  return { side, ends, top, deckStrip(k, x0, x1, dy = 0, inset = 0.06, snow = 0) {
    // The deck between two stations, cambered a little.
    const s = side(top, inset), at = x => { if (x >= s[0][0]) return 0; for (let i = 0; i < s.length - 1; i++) if (x <= s[i][0] && x >= s[i + 1][0]) { const t = (s[i][0] - x) / Math.max(1e-6, s[i][0] - s[i + 1][0]); return s[i][2] + (s[i + 1][2] - s[i][2]) * t; } return 0; };
    const lo = Math.max(Math.min(x0, x1), s[s.length - 1][0] + 0.05), hi = Math.min(Math.max(x0, x1), s[0][0] - 0.05), n = Math.max(3, Math.round((hi - lo) / 0.8)), rows = [];
    for (let i = 0; i <= n; i++) { const x = lo + (hi - lo) * i / n, b = at(x) - (snow ? 0.25 : 0), r = []; for (let q = 0; q <= 8; q++) { const f = q / 4 - 1; r.push([x, top(x) + dy + (1 - f * f) * 0.08 + (snow ? snow * (Math.abs(f) === 1 || i === 0 || i === n ? -0.1 : 0.75 + 0.25 * Math.sin(x * 1.9 + q * 1.7)) : 0), f * Math.max(0.01, b)]); } rows.push(r); }
    F.loft(snow ? 'drift' : k, rows, { toward: [0, 1, 0] });
    return at;
  } };
}

/* ================================================================== deck gear, in a frame of its own */

/** The iron lip a mooring line comes out of the plating through. */
const fairlead = (F, p) => F.ball('darkSteel', 0.21, p[0], p[1], p[2], 0.8);

/** A clinker lifeboat on its chocks or falls, under a tarpaulin with snow on it. 7 m, along x. */
export function lifeboat(F, L = 6.6, B = 2.1) {
  const rows = [], n = 14;
  for (let j = 0; j <= 6; j++) {
    const f = j / 6, r = [];
    for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = Math.pow(1 - Math.pow(Math.abs(t), 2.6), 0.6) * B / 2; r.push([t * L / 2 * (0.86 + 0.14 * f), -0.95 * (1 - Math.pow(f, 2.2)) + Math.pow(Math.abs(t), 3) * 0.30 * f, w * Math.pow(Math.sin(f * PI / 2), 0.75)]); }
    rows.push(r);
  }
  F.loft('boat', rows, { toward: [0, 0, 1] }); F.loft('boat', rows.map(r => r.map(p => [p[0], p[1], -p[2]])), { toward: [0, 0, -1] });
  for (const s of [1, -1]) { const g = rows[6]; for (let i = 0; i < n; i++) F.tube('timberDark', [g[i][0], g[i][1], s * g[i][2]], [g[i + 1][0], g[i + 1][1], s * g[i + 1][2]], 0.05, 5); }
  const cover = [], snow = []; for (let q = 0; q <= 6; q++) { const f = q / 3 - 1; cover.push(rows[6].map(p => [p[0], p[1] + 0.03 + (1 - Math.abs(f)) * 0.42, p[2] * f])); snow.push(rows[6].map(p => [p[0] * 0.97, p[1] + 0.05 + (1 - Math.abs(f)) * 0.42 + (Math.abs(f) < 1 ? 0.12 : 0), p[2] * f * 0.96])); }
  F.loft('canvas', cover, { toward: [0, 1, 0] }); F.loft('drift', snow, { toward: [0, 1, 0] });
}
/** A lifeboat hung in a pair of radial davits whose feet stand at y = 0; the ship's side is toward +z. */
export function boatInDavits(F, L = 6.6, up = 2.5) {
  for (const x of [-L * 0.36, L * 0.36]) {
    F.cyl('darkSteel', 0.13, 0.16, 0.5, 10, x, 0.25, 0);
    let p = [x, 0.4, 0]; for (let i = 1; i <= 9; i++) { const t = i / 9, q = t < 0.5 ? [x, 0.4 + t * 2 * (up + 0.5), 0] : [x, 0.9 + up + Math.sin((t - 0.5) * PI) * 0.65, (1 - Math.cos((t - 0.5) * PI)) * 1.15]; F.tube('shipWhite', p, q, 0.075, 8); p = q; }
    F.tube('rope', [x, p[1] - 0.05, p[2]], [x, up + 0.18, p[2]], 0.025, 5); F.box('timberDark', 0.16, 0.26, 0.1, x, p[1] - 0.35, p[2]); F.box('timberDark', 0.16, 0.26, 0.1, x, up + 0.4, p[2]);
  }
  F.at(0, up, 1.15, 0, () => lifeboat(F, L));
}
/** A steam windlass: two gypsies, two warping drums, on a bed. Its shaft lies along z. */
function windlass(F, w = 3) {
  F.box('darkSteel', 1.9, 0.16, w, 0, 0.08, 0);
  F.tube('steel', [0, 0.72, -w / 2 - 0.5], [0, 0.72, w / 2 + 0.5], 0.09, 10);
  for (const s of [-1, 1]) {
    F.box('worn', 1.1, 1.05, 0.16, 0, 0.6, s * w * 0.30); F.cyl('rusted', 0.42, 0.42, 0.34, 16, 0, 0.72, s * w * 0.17, PI / 2); for (const d of [-0.2, 0.2]) F.cyl('rusted', 0.56, 0.56, 0.06, 18, 0, 0.72, s * w * 0.17 + d, PI / 2);
    F.turned(0, 0.72, s * (w / 2 + 0.3), PI / 2, 0, 0, () => F.lathe('steel', [[0.001, -0.33], [0.30, -0.32], [0.22, -0.22], [0.2, 0], [0.22, 0.22], [0.32, 0.32], [0.001, 0.33]], 0, 0, 0, 16));
    F.cyl('darkSteel', 0.24, 0.24, 0.9, 14, 0.75, 0.55, s * w * 0.30, 0, 0, PI / 2);
  }
  F.snow(-0.3, 0.3, -w * 0.3, w * 0.3, 1.13, 0.10, { cell: 0.4 });
}
/** A winch of a cargo derrick. */
function winch(F) {
  F.box('darkSteel', 1.5, 0.14, 1.5, 0, 0.07, 0); for (const s of [-1, 1]) F.box('worn', 0.9, 0.9, 0.1, 0, 0.52, s * 0.6);
  F.cyl('rope', 0.27, 0.27, 0.9, 14, 0, 0.6, 0, PI / 2); for (const d of [-0.46, 0.46]) F.cyl('rusted', 0.44, 0.44, 0.05, 16, 0, 0.6, d, PI / 2);
  F.cyl('steel', 0.18, 0.18, 0.34, 12, 0, 0.6, 0.86, PI / 2); F.cyl('worn', 0.18, 0.18, 0.6, 12, 0.6, 0.4, 0.3, 0, 0, PI / 2); F.snow(-0.4, 0.4, -0.55, 0.55, 0.97, 0.09, { cell: 0.4 });
}
/** Mooring bitts: a pair of posts on a bed. */
export function bitts(F, key = 'rusted') { F.box(key, 1.5, 0.1, 0.55, 0, 0.05, 0); for (const x of [-0.45, 0.45]) { F.lathe(key, [[0.19, 0.08], [0.17, 0.2], [0.17, 0.6], [0.23, 0.68], [0.23, 0.74], [0.1, 0.78], [0, 0.78]], x, 0, 0, 14); F.lathe('drift', [[0.24, 0.72], [0.22, 0.84], [0.12, 0.90], [0, 0.91]], x, 0, 0, 12); } }
/** A cowl ventilator facing +x. */
function cowl(F, h = 1.8, r = 0.3, key = 'shipWhite') {
  F.cyl(key, r * 0.8, r * 0.85, h, 14, 0, h / 2, 0);
  const R = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2, k = r * (0.8 + i * 0.09), c = [Math.sin(a) * r * 0.2 + (1 - Math.cos(a)) * r, h + Math.sin(a) * r * 1.1, 0]; const row = []; for (let q = 0; q < 14; q++) { const b = q / 14 * PI * 2; row.push([c[0] + Math.cos(b) * k * Math.cos(a), c[1] - Math.cos(b) * k * Math.sin(a), Math.sin(b) * k]); } R.push(row); }
  F.loft(key, R, { close: true, flip: true }); F.cyl('pane', r * 1.25, r * 1.25, 0.02, 14, r * 1.18, h + r * 1.1, 0, 0, 0, PI / 2, 0); F.heap('drift', r * 0.9, r * 0.9, r * 0.45, r * 0.5, h + r * 2.0, 0, { rings: 4, seg: 10 });
}
/** Round ports in brass on a wall at z = 0 that faces +z. */
function ports(F, x0, x1, y, step = 1.4, r = 0.2) { const n = Math.max(1, Math.floor((x1 - x0) / step)), pad = (x1 - x0 - (n - 1) * step) / 2; for (let i = 0; i < n; i++) { const x = x0 + pad + i * step; F.ring('brass', r + 0.02, 0.035, x, y, 0.03, 0, 0, 14, 5); F.cyl('pane', r, r, 0.03, 14, x, y, 0.02, PI / 2, 0, 0, 0); F.tube('shipWhite', [x - r - 0.06, y + r + 0.05, 0.05], [x + r + 0.06, y + r + 0.05, 0.05], 0.018, 4); } }
/** An anchor hove up in its hawse: at the origin, its ring up, lying in the x-y plane. */
function anchor(F, k = 1) { F.beam('rusted', [0, 0.1 * k, 0], [0, 1.7 * k, 0], 0.2 * k, 0.16 * k); F.ring('rusted', 0.17 * k, 0.045 * k, 0, 1.85 * k, 0, 0, 0, 12, 5); F.box('rusted', 1.0 * k, 0.24 * k, 0.4 * k, 0, 0.1 * k, 0); for (const s of [-1, 1]) F.prism('rusted', [[0, 0], [0.32 * k, 0], [0.12 * k, 1.05 * k]].map(p => [p[0] * s, p[1]]).sort(() => 0), 0.16 * k, g => g.translate(s * 0.4 * k, 0.1 * k, -0.08 * k)); }
/** A funnel: an oval casing, raked, banded, with its pipes and a cap of soot. Fore and aft along x. */
function funnel(F, key, band, rx, rz, h, rake = 0.6) {
  const R = [], at = (y, k = 1) => { const row = []; for (let q = 0; q < 22; q++) { const a = q / 22 * PI * 2; row.push([Math.cos(a) * rx * k - y / h * rake, y, Math.sin(a) * rz * k]); } return row; };
  F.loft(key, [at(0, 1.04), at(h * 0.62), at(h * 0.62)], { close: true, flip: true }); F.loft(band, [at(h * 0.62, 1.012), at(h * 0.8, 1.012)], { close: true, flip: true }); F.loft('soot', [at(h * 0.8), at(h), at(h, 0.9), at(h * 0.9, 0.86)], { close: true, flip: true, capB: true });
  for (const y of [0.1, h * 0.62, h * 0.8, h - 0.06]) { const r = at(y, 1.03); for (let q = 0; q < 22; q++) F.tube('darkSteel', r[q], r[(q + 1) % 22], 0.04, 4); }
  for (const s of [-1, 1]) F.cyl('soot', 0.16, 0.16, h * 0.5, 10, s * rx * 0.35 - rake * 1.02, h + 0.1, 0);
  F.tube('steel', [rx + 0.18 - rake * 0.05, 0.2, 0], [rx + 0.18 - rake, h + 0.6, 0], 0.07, 8); F.ladder('darkSteel', [-rx * 1.04, 0.2, 0], [-rx * 1.04 - rake, h, 0], 0.4, 0.018, [0, 0, 1]);
}
/** A pole mast with crosstrees, a crow's nest, stays. */
function mast(F, h, r = 0.26, nest = 0.7) { F.cyl('mastPaint', r * 0.45, r, h, 14, 0, h / 2, 0); F.tube('darkSteel', [0, h * 0.86, -1.6], [0, h * 0.86, 1.6], 0.05, 6); if (nest) { F.cyl('shipWhite', 0.62, 0.52, 1.0, 16, 0, h * nest, 0); F.cyl('drift', 0.5, 0.58, 0.14, 14, 0, h * nest + 0.54, 0); } F.ladder('darkSteel', [-r - 0.08, 0.3, 0], [-r * 0.6 - 0.08, h * 0.8, 0], 0.36, 0.016, [0, 0, 1]); F.ball('brass', 0.12, 0, h + 0.05, 0); }

/** A block of accommodation: plate walls, a deck over it with rail and snow, windows or ports on its sides. */
function house(F, x0, x1, z0, z1, y0, y1, { rows = [], over = 0.35, rail = true, key = 'shipWhite', snow = true, faces = 'NSEW', open = [] } = {}) {
  F.span(key, x0, x1, y0, y1, z0, z1, 0.05); F.span('deckPlate', x0 - over, x1 + over, y1, y1 + 0.12, z0 - over, z1 + over);
  F.beam('darkSteel', [x0, y0 + 0.08, z1 + 0.02], [x1, y0 + 0.08, z1 + 0.02], 0.05, 0.16); F.beam('darkSteel', [x0, y0 + 0.08, z0 - 0.02], [x1, y0 + 0.08, z0 - 0.02], 0.05, 0.16);
  const wall = (id, len, build) => { if (faces.includes(id)) build(len); };
  for (const [y, kind, step] of rows) {
    const put = L => (kind === 'port' ? ports(F, -L / 2 + 0.4, L / 2 - 0.4, y, step || 1.4) : (() => { const n = Math.max(1, Math.floor((L - 0.8) / (step || 1.9))), s = (L - 0.8) / n; for (let i = 0; i < n; i++) F.window(-L / 2 + 0.4 + s * (i + 0.5), y, 0.86, 0.72, { frame: 'darkSteel', sill: null, bars: [1, 1], deep: 0.05 }); })());
    wall('S', x1 - x0, L => F.at((x0 + x1) / 2, 0, z1, 0, () => put(L))); wall('N', x1 - x0, L => F.at((x0 + x1) / 2, 0, z0, PI, () => put(L)));
    wall('E', z1 - z0, L => F.at(x1, 0, (z0 + z1) / 2, PI / 2, () => put(L))); wall('W', z1 - z0, L => F.at(x0, 0, (z0 + z1) / 2, -PI / 2, () => put(L)));
  }
  const o = over - 0.08, y = y1 + 0.12;
  if (rail) F.railing('railWhite', [[x0 - o, y, z0 - o], [x1 + o, y, z0 - o], [x1 + o, y, z1 + o], [x0 - o, y, z1 + o], [x0 - o, y, z0 - o]], { rails: 3 });
  if (snow) { let cells = [[x0 - o + 0.1, x1 + o - 0.1, z0 - o + 0.1, z1 + o - 0.1]]; for (const h of open) cells = cells.flatMap(c => cut(c, h)); for (const c of cells) if (c[1] - c[0] > 0.3 && c[3] - c[2] > 0.3) F.snow(c[0], c[1], c[2], c[3], y, 0.14, { cell: 1 }); }
  F.icicles([x0 - over, y1, z1 + over], [x1 + over, y1, z1 + over], 0.42, 2.4); F.icicles([x0 - over, y1, z0 - over], [x1 + over, y1, z0 - over], 0.42, 2.4);
}
const cut = ([a, b, c, d], [e, f, g, h]) => (e >= b || f <= a || g >= d || h <= c ? [[a, b, c, d]] : [[a, e, c, d], [f, b, c, d], [Math.max(a, e), Math.min(b, f), c, g], [Math.max(a, e), Math.min(b, f), h, d]].filter(r => r[1] > r[0] && r[3] > r[2]));

/** A tube-legged lattice mast with yards, a radar bar and aerials. */
function trussMast(F, h, w = 1.1) { F.lattice('mastPaint', [0, 0, 0], [0, h, 0], w, w * 0.4, 7, { chord: 0.055, brace: 0.028, up: [1, 0, 0] }); for (const [y, l] of [[h * 0.62, 2.2], [h * 0.82, 1.5]]) { F.tube('mastPaint', [0, y, -l], [0, y, l], 0.045, 6); for (const s of [-1, 1]) F.tube('darkSteel', [0, y, s * l * 0.9], [0, y + 1.5, s * l * 0.9], 0.014, 4); } F.box('darkSteel', 0.9, 0.06, 0.9, 0.3, h * 0.72, 0); F.tube('mastPaint', [0, h, 0], [0, h + 2.4, 0], 0.03, 5); }

const rigging = (F, pts, r = 0.016) => { for (const [a, b] of pts) F.tube('rope', a, b, r, 4); };

/* ================================================================== the three moored ships */

const spec = id => HULLS.find(h => h.id === id);

export function iceBreaker(F, group) {
  const h = spec('icebreaker'), D = h.deck;
  // Forward is west: local x = 4 - X, local z = 8 - Z.
  const FO = 3.42, brk = 17.4;
  const top = x => D + (FO - D) * sm(brk - 0.6, brk + 1.0, x) + Math.pow(Math.max(0, x - 24) / 18, 1.6) * 1.5;
  let form;
  F.at(4, 0, 8, PI, () => {
    form = hull(F, 'hullRed', { half: 10, fwd: 26, aft: -28, stem: 36.6, stern: -31.2, rake: 3.3, hang: 3.0, deck: D, bottom: WATER - 1.6, top, full: 2.1, gaps: [[-16, -12, -1]], breaks: [brk - 0.6, brk, brk + 0.5, brk + 1.0] });
    form.deckStrip('deckPlate', 18.4, 44, 0.0); form.deckStrip('drift', 19, 41, 0.02, 0.2, 0.15);
    form.deckStrip('deckPlate', -38, -28, 0.0); form.deckStrip('drift', -36.6, -32.2, 0.02, 0.2, 0.12);
    // Hawse pipes and the anchors hove up in them.
    for (const s of [-1, 1]) { const y = 1.35, st = form.side(() => y); const p = st[8]; F.at(p[0], y, s * (p[2] + 0.05), 0, () => { F.turned(0, 0, 0, s * 0.16, s * -0.62, 0, () => { F.cyl('darkSteel', 0.42, 0.42, 0.2, 16, 0, 0.55, 0, PI / 2); F.at(0, -1.25, s * 0.16, 0, () => anchor(F, 0.95)); }); }); }
    F.at(29.5, top(29.5) + 0.06, 0, 0, () => windlass(F, 3.6));
    for (const s of [-1, 1]) { F.tube('rusted', [30.4, top(30) + 0.8, s * 0.62], [33.4, top(33) + 0.12, s * 1.5], 0.07, 6); F.at(26.4, top(26.4) + 0.05, s * 6.0, 0, () => bitts(F)); F.at(33.6, top(33.6) + 0.05, s * 3.4, s * 0.5, () => bitts(F)); F.at(24.0, top(24) + 0.05, s * 3.4, 0, () => cowl(F, 1.4, 0.32)); }
    // The breakwater across the forecastle, plated in a vee.
    for (const s of [-1, 1]) { F.beam('hullPlate', [28.0, top(28) + 0.45, 0], [25.6, top(26) + 0.45, s * 7.2], 0.08, 0.9); F.loft('drift', [0, 1, 2, 3].map(i => [[28.4 - i * 0.1, top(28) + [0, 0.45, 0.62, 0][i], 0], [27.0 - i * 0.1, top(27) + [0, 0.40, 0.55, 0][i], s * 3.6], [26.0 - i * 0.1, top(26) + [0, 0.3, 0.4, 0][i], s * 7.0]]), { flip: s < 0 }); }
    F.box('hatch', 2.2, 0.55, 2.2, 21.6, top(21) + 0.3, 0); F.snow(20.5, 22.7, -1.1, 1.1, top(21) + 0.57, 0.16);
    // Foremast and its rigging.
    F.at(24.6, top(24.6), 0, 0, () => { mast(F, 15, 0.32, 0.62); F.beam('darkSteel', [0.3, 1.4, 0], [5.6, 6.0, 0], 0.2, 0.2); });
    rigging(F, [[[24.6, top(24) + 14.2, 0], [39.6, top(39.6) + 0.9, 0]], ...[-1, 1].flatMap(s => [0, 1, 2].map(i => [[24.6, top(24) + 13.4, 0], [22.6 + i * 0.9, top(23) + 0.9, s * 9.6]]))]);
    // The jackstaff at the stem, the ice knuckle's shoe under it.
    F.tube('shipWhite', [39.6, top(39.6), 0], [39.9, top(39.6) + 3.0, 0], 0.045, 6);
  });
  // The forecastle's after end over the evaporator flat, and its break's bulkhead.
  F.span('deckPlate', -14.4, -11.6, FO - 0.02, FO + 0.12, -1.9, 14.35); F.span('shipWhite', -14.5, -14.3, D, FO + 0.02, 14.4, 17.9); F.snow(-14.3, -11.8, -1.7, 14.2, FO + 0.12, 0.14, { cell: 1 });
  F.railing('railWhite', [[-14.4, FO + 0.12, 17.7], [-14.4, FO + 0.12, 14.3], [-11.7, FO + 0.12, 14.3], [-11.7, FO + 0.12, -1.8]], { rails: 3 }); F.icicles([-11.6, FO - 0.02, -1.8], [-11.6, FO - 0.02, 7.8], 0.45, 2.5);
  // THE BRIDGE over the deckhouse: the officers' deck, the wheelhouse with its raked windows and open wings, the monkey island.
  const y0 = D + 5.65;
  house(F, 7.2, 18.8, 1.4, 12.6, y0, y0 + 2.6, { rows: [[y0 + 1.55, 'window', 1.8]], open: [[8.2, 16.8, -2, 16]] });
  const yb = y0 + 2.72;
  F.span('deckPlate', 8.0, 17.4, yb, yb + 0.14, -1.8, 15.8); F.span('shipWhite', 9.0, 17.0, yb + 0.14, yb + 1.15, 1.6, 12.4, 0.04);
  { // The wheelhouse's glass leans out over its sill, all the way round the front.
    const lo = yb + 1.15, hi = yb + 2.25, W = [[9.0, 1.6], [9.0, 12.4], [17.0, 12.4], [17.0, 1.6]], out = 0.28, cx = 13, cz = 7;
    for (let i = 0; i < 4; i++) {
      const a = W[i], b = W[(i + 1) % 4], n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.15)), push = p => [p[0] + Math.sign(p[0] - cx) * out, p[1] + Math.sign(p[1] - cz) * out], a2 = push(a), b2 = push(b);
      F.loft('pane', [[[a[0], lo, a[1]], [b[0], lo, b[1]]], [[a2[0], hi, a2[1]], [b2[0], hi, b2[1]]]], { flip: false }); F.loft('pane', [[[a[0], lo, a[1]], [b[0], lo, b[1]]], [[a2[0], hi, a2[1]], [b2[0], hi, b2[1]]]], { flip: true });
      for (let k = 0; k <= n; k++) { const p = lerp3([a[0], lo, a[1]], [b[0], lo, b[1]], k / n), q = lerp3([a2[0], hi, a2[1]], [b2[0], hi, b2[1]], k / n); F.beam('shipWhite', p, q, 0.10, 0.10); }
    }
    F.span('shipWhite', 8.4, 17.6, hi, hi + 0.42, 1.0, 13.0, 0.05); F.snow(8.6, 17.4, 1.2, 12.8, hi + 0.42, 0.18, { cell: 1 }); F.icicles([8.4, hi, 13.0], [17.6, hi, 13.0], 0.4, 3); F.icicles([8.4, hi, 1.0], [17.6, hi, 1.0], 0.4, 3);
    // The wings, plated to the elbow, a lamp and a compass on each.
    for (const s of [-1, 1]) { const zi = s < 0 ? 1.6 : 12.4, zo = s < 0 ? -1.7 : 15.7; F.beam('shipWhite', [8.1, yb + 0.7, zi], [8.1, yb + 0.7, zo], 0.06, 1.12); F.beam('shipWhite', [17.3, yb + 0.7, zi], [17.3, yb + 0.7, zo], 0.06, 1.12); F.beam('shipWhite', [8.1, yb + 0.7, zo], [17.3, yb + 0.7, zo], 0.06, 1.12); F.cyl('brass', 0.14, 0.18, 1.2, 12, 9.4, yb + 0.74, zo - s * 0.9); F.cyl('darkSteel', 0.24, 0.24, 0.34, 14, 15.8, yb + 1.7, zo - s * 0.7, 0, 0, PI / 2); F.tube('darkSteel', [15.8, yb + 0.14, zo - s * 0.7], [15.8, yb + 1.55, zo - s * 0.7], 0.05, 6); F.snow(8.3, 17.1, Math.min(zi, zo) + 0.2, Math.max(zi, zo) - 0.2, yb + 0.14, 0.10, { cell: 1 }); for (const x of [9, 13, 17]) F.beam('shipWhite', [x, y0 + 0.4, s < 0 ? 1.4 : 12.6], [x, yb, zo - s * 0.5], 0.08, 0.14); }
    F.railing('railWhite', [[8.6, hi + 0.42, 1.2], [17.4, hi + 0.42, 1.2], [17.4, hi + 0.42, 12.8], [8.6, hi + 0.42, 12.8], [8.6, hi + 0.42, 1.2]], { h: 0.9, rails: 2 });
    F.at(14.6, hi + 0.42, 7, 0, () => trussMast(F, 9.5, 1.3)); F.ball('shipWhite', 0.85, 10.4, hi + 1.7, 9.8, 1, 18); F.cyl('shipWhite', 0.4, 0.5, 0.6, 12, 10.4, hi + 0.72, 9.8);
    rigging(F, [[[14.6, hi + 9.6, 7], [27, D + 9.6, 7]], [[14.6, hi + 9.6, 6.6], [-20.6, FO + 14, 8]], [[14.6, hi + 8, 6], [9, hi + 0.5, 1.4]], [[14.6, hi + 8, 8], [9, hi + 0.5, 12.6]]], 0.013);
  }
  // THE ENGINE CASING aft, its funnel, the boats in their davits, the towing winch and the after crane.
  house(F, 20.9, 34.2, 0.8, 13.2, D, D + 3.2, { rows: [[D + 1.9, 'port', 1.4]], over: 0.5, open: [[23.6, 31, 3.6, 10.4]] });
  F.at(27.4, D + 3.32, 7, PI, () => funnel(F, 'funnelRed', 'shipWhite', 2.3, 1.55, 7.2, 0.9));
  F.span('shipWhite', 24.0, 30.8, D + 3.32, D + 4.5, 4.4, 9.6, 0.05); F.snow(31.0, 34, 4, 10, D + 3.32, 0.16);
  for (const x of [23.6, 31.6]) for (const s of [-1, 1]) F.at(x, D + 3.32, 7 + s * 1.9, s > 0 ? -0.6 : 0.6, () => cowl(F, 1.7, 0.34));
  for (const s of [-1, 1]) F.at(27.4, D + 3.32, 7 + s * 5.3, s > 0 ? 0 : PI, () => boatInDavits(F, 6.8, 2.0));
  F.at(35.6, D, 8, PI / 2, () => winch(F)); for (const z of [2.6, 13.6]) F.at(35.4, D, z, PI / 2, () => bitts(F));
  for (const s of [-1, 1]) piece(F, 'ring', 20.72, D + 1.35, 7 + s * 3.2, PI / 2, 0.95);
  // Mooring lines to the quay, a rat guard on each; tyres hung for fenders.
  for (const [a, b] of [[[-17.5, 3.4, 17.2], [-12, 0.62, 22.9]], [[-19, 3.6, 16.8], [-26, 0.5, 22.7]], [[34.6, 2.1, 17.0], [24, 0.62, 22.9]], [[8, 2.0, 18.1], [4, 0.62, 22.9]]]) { F.rope('rope', a, b, 0.5, 0.045, 6); fairlead(F, a); const m = lerp3(a, b, 0.32); F.turned(m[0], m[1] - 0.42, m[2], 0.7, Math.atan2(b[0] - a[0], b[2] - a[2]), 0, () => F.cyl('steel', 0.42, 0.42, 0.015, 14, 0, 0, 0, PI / 2, 0, 0, 0)); }
  for (let x = -18; x <= 31; x += 5.4) { F.lathe('rubber', [[0, -1.0], [0.34, -0.95], [0.48, -0.6], [0.48, 0.6], [0.34, 0.95], [0, 1.0]], x, WATER + 1.5, 18.62, 12); F.tube('rope', [x, WATER + 2.4, 18.6], [x, 2.2, 18.06], 0.02, 4); }
  return form;
}

export function tanker(F) {
  const h = spec('tanker'), D = h.deck;
  // Forward is north: local x = -20 - Z, local z = X - 65.
  const FO = D + 2.1, top = x => D + (FO - D) * sm(32.0, 33.4, x) + Math.pow(Math.max(0, x - 30) / 12, 1.7) * 0.8;
  F.at(65, 0, -20, PI / 2, () => {
    const f = hull(F, 'hullBlack', { half: 9, fwd: 28.6, aft: -31, stem: 38.4, stern: -35.4, rake: 1.6, hang: 3.4, deck: D, bottom: WATER - 1.6, top, full: 2.5, gaps: [[-12, -8, -1]], breaks: [32, 32.5, 33, 33.4] });
    f.deckStrip('deckPlate', 28.6, 32.0); f.deckStrip('drift', 28.8, 31.8, 0.02, 0.3, 0.12); f.deckStrip('deckPlate', 33.2, 42); f.deckStrip('drift', 33.6, 39.6, 0.02, 0.2, 0.14); f.deckStrip('deckPlate', -39, -31); f.deckStrip('drift', -38.5, -34.2, 0.02, 0.2, 0.12);
    F.span('hullPlate', 33.0, 33.2, D, top(33.2), -8.6, 8.6); for (const z of [-4, 4]) F.at(33.0, D, z, -PI / 2, () => { F.box('shipWhite', 0.9, 1.9, 0.08, 0, 1.05, 0); F.ring('brass', 0.16, 0.03, 0, 1.45, 0.05); });
    F.at(36.4, top(36) + 0.05, 0, 0, () => windlass(F, 3.2)); for (const s of [-1, 1]) { F.at(34.6, top(34.6) + 0.05, s * 6.0, 0, () => bitts(F)); const y = 1.0, p = f.side(() => y)[7]; F.at(p[0], y, s * (p[2] + 0.05), 0, () => F.turned(0, 0, 0, s * 0.10, s * -0.5, 0, () => { F.cyl('darkSteel', 0.4, 0.4, 0.2, 16, 0, 0.4, 0, PI / 2); F.at(0, -1.35, s * 0.15, 0, () => anchor(F, 0.95)); })); }
    F.at(34.0, top(34) + 0.02, 0, 0, () => mast(F, 9.5, 0.2, 0)); rigging(F, [[[34, top(34) + 9.2, 0], [39.6, top(39.6) + 0.8, 0]], [[34, top(34) + 9.2, 0], [-27, D + 18, 0]]], 0.014);
    F.tube('shipWhite', [39.8, top(40), 0], [40.0, top(40) + 2.4, 0], 0.04, 6);
  });
  // THE CARGO DECK: pipe racks down the middle with their valves, the flying gangway over them, tank hatches, vent masts.
  const rack = (z0, z1) => {
    F.span('deckPlate', 61.8, 68.2, D, D + 0.62, z0, z1, 0.04);
    [[62.6, 0.20, 'tankGreen'], [63.3, 0.16, 'steel'], [66.7, 0.22, 'shipRust'], [67.5, 0.16, 'tankGreen']].forEach(([x, r, k]) => { F.tube(k, [x, D + 0.98, z0 + 0.2], [x, D + 0.98, z1 - 0.2], r, 12); for (let z = z0 + 1.6; z < z1; z += 3.2) { F.cyl(k, r * 1.5, r * 1.5, 0.12, 14, x, D + 0.98, z, PI / 2); F.box('darkSteel', r * 3, 0.3, 0.14, x, D + 0.72, z + 0.4); } });
    for (let z = z0 + 0.4; z <= z1; z += 2.3) { for (const x of [64.35, 65.65]) F.box('darkSteel', 0.09, 1.96, 0.09, x, D + 1.6, z); F.box('darkSteel', 1.4, 0.1, 0.1, 65, D + 2.52, z); }
    F.span('grating', 64.3, 65.7, D + 2.57, D + 2.63, z0, z1); F.snow(64.4, 65.6, z0 + 0.1, z1 - 0.1, D + 2.63, 0.09, { cell: 0.8 }); for (const x of [64.32, 65.68]) F.railing('railWhite', [[x, D + 2.62, z0 + 0.05], [x, D + 2.62, z1 - 0.05]], { rails: 2, step: 2.3 });
    for (let z = z0 + 2.4; z < z1 - 1; z += 4.6) { F.cyl('tankGreen', 0.28, 0.28, 0.5, 14, 62.6, D + 1.15, z); F.cyl('brass', 0.03, 0.03, 0.6, 6, 62.6, D + 1.65, z); F.ring('paintRed', 0.26, 0.026, 62.6, D + 1.94, z, PI / 2, 0, 16, 5); }
  };
  rack(-47.8, -29.4);
  for (const [x, z] of [[59.4, -31], [70.8, -31], [59.4, -24.5], [70.8, -24.5], [59.4, -18], [70.8, -18]]) { F.cyl('worn', 0.85, 0.85, 0.6, 20, x, D + 0.3, z); F.cyl('worn', 0.92, 0.92, 0.14, 20, x, D + 0.66, z); for (let i = 0; i < 6; i++) F.cyl('brass', 0.035, 0.035, 0.18, 6, x + Math.cos(i * PI / 3) * 0.78, D + 0.78, z + Math.sin(i * PI / 3) * 0.78); F.lathe('drift', [[0.86, 0.72], [0.74, 0.86], [0.4, 0.93], [0, 0.94]], x, D, z, 14); }
  for (const [x, z] of [[58.2, -21.4], [71.8, -21.4]]) { F.cyl('darkSteel', 0.12, 0.16, 6.0, 10, x, D + 3, z); F.cyl('shipWhite', 0.22, 0.12, 0.5, 12, x, D + 6.1, z); F.lathe('drift', [[0.24, 0], [0.16, 0.12], [0, 0.16]], x, D + 6.35, z, 10); for (const s of [-1, 1]) F.tube('rope', [x, D + 5.4, z], [x + (x > 65 ? -1.6 : 1.6), D + 0.02, z + s * 1.8], 0.014, 4); }
  // Plain deck snow forward of the walk and over the pump room, blown off the hatches.
  F.snow(56.6, 61.6, -47.5, -34.5, 1.26, 0.13, { cell: 1.2 }); F.snow(68.4, 73.4, -47.5, -34.5, 1.26, 0.13, { cell: 1.2 }); F.snow(56.6, 58.4, -33, -15, D, 0.12, { cell: 1.2 }); F.snow(71.9, 73.4, -33, -15, D, 0.12, { cell: 1.2 });
  // THE HOUSE AFT: four decks of cabins stepping back, the bridge on top, the funnel behind.
  house(F, 57, 73, 2.6, 13.2, D, D + 2.9, { rows: [[D + 1.8, 'port', 1.5]], over: 0.5, open: [[57.6, 72.4, 3.0, 14]] });
  house(F, 58, 72, 3.2, 12.8, D + 3.02, D + 5.7, { rows: [[D + 4.5, 'window', 1.9]], over: 0.5, open: [[58.6, 71.4, 3.4, 14]] });
  house(F, 59, 71, 3.6, 11.4, D + 5.82, D + 8.5, { rows: [[D + 7.3, 'window', 1.9]], over: 0.5, open: [[60, 70, 3.5, 12]] });
  { const y = D + 8.62; F.span('deckPlate', 56.4, 73.6, y, y + 0.14, 3.2, 8.2); F.span('shipWhite', 60, 70, y + 0.14, y + 1.1, 3.8, 9.6, 0.04); F.span('pane', 60.05, 69.95, y + 1.1, y + 2.1, 3.85, 9.55, 0); for (let x = 60; x <= 70; x += 1.25) for (const z of [3.82, 9.58]) F.box('shipWhite', 0.1, 1.02, 0.1, x, y + 1.6, z); for (const x of [60.02, 69.98]) for (let z = 5; z < 9; z += 1.4) F.box('shipWhite', 0.1, 1.02, 0.1, x, y + 1.6, z); F.span('shipWhite', 59.6, 70.4, y + 2.1, y + 2.4, 3.4, 10, 0.04); F.snow(59.8, 70.2, 3.6, 9.8, y + 2.4, 0.18, { cell: 1 }); F.icicles([59.6, y + 2.1, 3.4], [70.4, y + 2.1, 3.4], 0.4, 3);
    for (const [a, b] of [[56.5, 60], [70, 73.5]]) { F.beam('shipWhite', [a, y + 0.7, 3.3], [b, y + 0.7, 3.3], 0.06, 1.12); F.beam('shipWhite', [a, y + 0.7, 8.1], [b, y + 0.7, 8.1], 0.06, 1.12); F.snow(a + 0.1, b - 0.1, 3.5, 7.9, y + 0.14, 0.1); } for (const x of [56.5, 73.5]) F.beam('shipWhite', [x, y + 0.7, 3.3], [x, y + 0.7, 8.1], 0.06, 1.12); F.at(65, y + 2.4, 7, PI / 2, () => trussMast(F, 8, 1.1)); }
  F.span('shipWhite', 62, 68, D + 5.82, D + 8.0, 11.9, 16.2, 0.05); F.at(65, D + 8.0, 14, PI / 2, () => funnel(F, 'hullPaintBlack', 'funnelRed', 1.9, 1.35, 5.2, 0.7)); F.span('shipWhite', 61, 69, D, D + 5.82, 13.3, 16.4, 0.05);
  for (const s of [-1, 1]) F.at(65 + s * 6.6, D + 5.82, 7.6, s * PI / 2, () => boatInDavits(F, 6.0, 1.6));
  for (const x of [58.6, 71.4]) F.at(x, D + 3.02, 14, 0, () => cowl(F, 1.5, 0.3));
  for (const [a, b] of [[[57.0, 2.9, -53.4], [51.1, 0.62, -30]], [[56.1, 2.1, -28], [51.1, 0.62, -18]], [[56.2, 2.1, 5], [51.1, 0.62, 2]]]) { F.rope('rope', a, b, 0.45, 0.045, 6); fairlead(F, a); }
  for (let z = -45; z <= 9; z += 6.1) { F.lathe('rubber', [[0, -1.0], [0.34, -0.95], [0.48, -0.6], [0.48, 0.6], [0.34, 0.95], [0, 1.0]], 55.4, WATER + 1.5, z, 12); F.tube('rope', [55.4, WATER + 2.4, z], [55.95, 2.0, z], 0.02, 4); }
}

export function freighter(F) {
  const h = spec('freighter'), D = h.deck;
  // Forward is west, in the ice: local x = -76 - X, local z = -49 - Z.
  const FO = D + 2.2, top = x => D + (FO - D) * sm(18.8, 20.2, x) + Math.pow(Math.max(0, x - 18) / 14, 1.7) * 0.9;
  F.at(-76, 0, -49, PI, () => {
    const f = hull(F, 'hullRust', { half: 9, fwd: 18.6, aft: -20, stem: 28.4, stern: -22.6, rake: 2.6, hang: 2.0, deck: D, bottom: ICE - 1.4, top, full: 2.3, gaps: [[-18, -14, 1]], breaks: [18.8, 19.5, 20.2] });
    f.deckStrip('deckPlate', 20, 33); f.deckStrip('drift', 20.4, 30.6, 0.02, 0.2, 0.2); f.deckStrip('deckPlate', -26, -20); f.deckStrip('drift', -25.5, -21.6, 0.02, 0.2, 0.18);
    F.span('hullPlate', 19.6, 19.9, D, top(20), -8.5, 8.5); F.at(24.6, top(24) + 0.05, 0, 0, () => windlass(F, 2.8)); for (const s of [-1, 1]) { F.at(22.4, top(22) + 0.05, s * 5.4, 0, () => bitts(F)); const y = 0.7, p = f.side(() => y)[8]; F.at(p[0], y, s * (p[2] + 0.05), 0, () => F.turned(0, 0, 0, s * 0.10, s * -0.55, 0, () => { F.cyl('darkSteel', 0.36, 0.36, 0.2, 16, 0, 0.35, 0, PI / 2); F.at(0, -1.2, s * 0.15, 0, () => anchor(F, 0.85)); })); }
  });
  // Hatch 2 behind the hold, its boards under snow; the coamings and the tarpaulin over the hold itself.
  F.span('hatch', -94.4, -79.6, 2.25, 2.72, -57.3, -42.7, 0.04); F.snow(-94.2, -79.8, -57.1, -42.9, 2.72, 0.26, { cell: 1.1 });
  F.span('hatch', -79.4, -69, D, D + 1.35, -48.8, -41.6, 0.04); F.snow(-79.2, -69.2, -48.6, -41.8, D + 1.35, 0.24, { cell: 1 }); for (let x = -78.4; x < -69.4; x += 1.3) F.box('rusted', 0.08, 1.1, 0.12, x, D + 0.6, -48.86);
  // THE KING POSTS and their derricks: one topped up over the hatch, one lowered into its crutch.
  for (const z of [-55.6, -42.2]) { F.cyl('mastPaint', 0.24, 0.34, 12, 14, -80.6 + 1.4, D + 7.4 - 1, z); F.ball('mastPaint', 0.3, -79.2, D + 12.4, z, 0.7); F.lathe('drift', [[0.3, 0], [0.2, 0.14], [0, 0.18]], -79.2, D + 12.55, z, 10); }
  F.beam('mastPaint', [-79.2, D + 11.2, -55.6], [-79.2, D + 11.2, -42.2], 0.3, 0.4); F.snow(-79.36, -79.04, -55.3, -42.5, D + 11.4, 0.12);
  { const heel = [-78.9, D + 2.0, -42.4], tip = [-70.4, D + 9.6, -46.4]; F.tube('mastPaint', heel, tip, 0.17, 10, 0.12); F.rope('rope', [-79.2, D + 12.2, -42.4], tip, 0.12, 0.022); F.rope('rope', tip, [-73.4, D + 3.2, -46.0], 0, 0.02); F.box('rusted', 0.3, 0.45, 0.2, -73.4 + 0, D + 3.0, -46.0); F.rope('rope', tip, [-69.4, D + 1.4, -41.8], 0.2, 0.02); }
  { const heel = [-79.6, D + 3.4, -55.2], tip = [-91.5, D + 6.2, -54.6]; F.tube('mastPaint', heel, tip, 0.17, 10, 0.12); F.rope('rope', [-79.2, D + 12.2, -55.4], tip, 0.3, 0.022); F.tube('mastPaint', [-91.5, 2.7, -54.6], [-91.5, D + 6.0, -54.6], 0.1, 8); F.icicles(heel, tip, 0.5, 2.6); }
  // The house aft, its boats, its rust-streaked funnel leaning with the ship.
  house(F, -68, -56.6, -45.2, -40.6, D, D + 2.7, { rows: [[D + 1.7, 'port', 1.5]], over: 0.3, open: [[-68, -56.8, -45, -41]] });
  house(F, -67, -57.4, -45.0, -40.9, D + 2.82, D + 5.4, { rows: [[D + 4.3, 'window', 1.8]], over: 0.4, open: [[-61.6, -57.8, -45, -41]] });
  F.at(-59.8, D + 5.52, -43, 0, () => funnel(F, 'hullPaintRust', 'soot', 1.15, 0.95, 4.0, 0.5)); F.span('shipWhite', -66.4, -62.6, D + 5.52, D + 7.6, -44.6, -41.2, 0.05); F.snow(-66.4, -62.6, -44.6, -41.2, D + 7.6, 0.2); F.at(-66.4, 0, -42.9, -PI / 2, () => { for (const x of [-1.1, 0, 1.1]) F.window(x, D + 6.8, 0.8, 0.7, { frame: 'darkSteel', sill: null, bars: [1, 1], deep: 0.05 }); });
  rigging(F, [[[-79.2, D + 12.2, -42.4], [-63, D + 7.6, -43]], [[-79.2, D + 12.2, -42.4], [-83, 2.8, -40.6]], [[-79.2, D + 12.2, -55.4], [-103, top(28) + 0.8, -49]], [[-79.2, D + 12.2, -42.4], [-103, top(28) + 0.8, -49]]], 0.015);
  // Ice the Fifth froze round it, broken and heaved up the plating in slabs.
  const r = F.r;
  for (const [z, s] of [[-58.2, -1], [-39.8, 1]]) for (let x = -97; x < -57; x += 1.15 + r() * 0.9) { const k = 0.7 + r() * 1.5; F.turned(x, ICE + k * 0.28, z + s * r() * 0.8, s * (0.55 + r() * 0.6), r() * 0.9 - 0.45, (r() - 0.5) * 0.5, () => F.chunk(r() < 0.5 ? 'ice' : 'iceDeep', 1.2 + r() * 1.4, 0.32 + r() * 0.2, k * 1.7, 0, 0, 0, 0, { round: 0.12, wear: 0.05, chip: 0.16, cell: 0.7 })); }
  for (let i = 0; i < 16; i++) { const a = PI * 0.5 + i / 15 * PI, x = -97 - Math.sin(a - PI / 2) * 9.6 * 0 + Math.cos(a) * 11, z = -49 + Math.sin(a) * 9.8, k = 0.7 + r() * 1.3; F.turned(x, ICE + 0.2 + k * 0.2, z, r() - 0.5, r() * 3, r() - 0.5, () => F.chunk(r() < 0.5 ? 'ice' : 'iceDeep', 1.6 * k, 0.4, 1.8 * k, 0, 0, 0, 0, { round: 0.12, wear: 0.05, chip: 0.2, cell: 0.7 })); }
}

/** The tug on its keel blocks in the dry dock: the whole of a hull, propeller and rudder and all, with stagings round it. */
export function dockedTug(F) {
  const t = TUG, cx = (t.minX + t.maxX) / 2, cz = (t.minZ + t.maxZ) / 2, D = t.deck, half = 3.35;
  F.at(cx, 0, cz, PI / 2, () => {
    // Lofted in the dock's own heights: her waterline would stand 3 m over her keel.
    const keel = t.keel, wl = keel + 2.9, R = [], rows = 14, N = 20;
    const sheer = x => D + 0.4 + Math.pow(Math.max(0, x) / 10, 2) * 1.0 + Math.pow(Math.max(0, -x) / 10, 2) * 0.25;
    for (let j = 0; j <= rows; j++) {
      const f = j / rows, row = [];
      for (const s of [1, -1]) for (let i = s > 0 ? 0 : 1; i <= (s > 0 ? N : N - 1); i++) {
        const q = s > 0 ? i / N : 1 - i / N, lx = 1 - 2 * q, y0 = keel + (lx < -0.45 ? Math.pow((-lx - 0.45) / 0.55, 1.5) * 2.3 : lx > 0.55 ? Math.pow((lx - 0.55) / 0.45, 2.2) * 1.6 : 0);
        const stemX = 8.7 + f * 1.2, sternX = -8.6 - f * 1.2, x = lx > 0 ? lx * stemX : -lx * sternX, y = y0 + (sheer(x) - y0) * f, e = Math.abs(lx);
        const plan = Math.pow(1 - Math.pow(e, lx > 0 ? 2.4 : 3.2 + f * 1.4), 0.75), sec = Math.pow(Math.sin(Math.min(1, f * (lx < 0 ? 1.15 - e * 0.35 : 1.5 - e * 0.75)) * PI / 2), lx < 0 ? 0.9 + e * 1.5 : 0.62 + e * 0.6);
        row.push([x, y, s * Math.max(0.04 * (e < 1 ? 1 : 0), half * plan * sec)]);
      }
      R.push(row);
    }
    F.loft('hullTug', R, { close: true });
    const rim = R[rows], n = rim.length; for (let i = 0; i < n; i++) { const a = rim[i], b = rim[(i + 1) % n]; F.tube('rubber', [a[0], a[1] - 0.25, a[2] * 1.02], [b[0], b[1] - 0.25, b[2] * 1.02], 0.17, 7); F.tube('darkSteel', [a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]], 0.05, 5); }
    { const half2 = rim.slice(0, N + 1), rowsD = half2.slice(1, -1).map(p => [-1, -0.5, 0, 0.5, 1].map(k => [p[0], D - 0.02 + (1 - k * k) * 0.05, k * Math.max(0.02, p[2] - 0.1)])); F.loft('deckPlate', rowsD, { toward: [0, 1, 0] }); F.loft('drift', rowsD.slice(1, -1).map((r, j, a) => r.map((p, i) => [p[0], p[1] + (i % 4 === 0 || j === 0 || j === a.length - 1 ? 0 : 0.13), p[2] * 0.95])), { toward: [0, 1, 0] }); }
    F.beam('hullTug', [-6.2, keel + 0.05, 0], [6.6, keel + 0.05, 0], 0.3, 0.3);
    // The screw in its aperture, four blades of bronze; the rudder behind it.
    F.tube('steel', [-5.4, keel + 1.35, 0], [-8.0, keel + 1.35, 0], 0.16, 12); F.turned(-7.9, keel + 1.35, 0, 0, 0, PI / 2, () => F.lathe('brass', [[0, -0.3], [0.2, -0.2], [0.26, 0.05], [0.18, 0.3], [0, 0.42]], 0, 0, 0, 14));
    for (let i = 0; i < 4; i++) { const g = new THREE.SphereGeometry(0.5, 12, 8); g.scale(0.36, 1.15, 0.05); g.translate(0, 0.62, 0); g.rotateY(0.65); g.rotateX(0); g.applyMatrix4(new THREE.Matrix4().makeRotationX(i * PI / 2 + 0.4)); g.translate(-7.9, keel + 1.35, 0); F.add('brass', g); }
    F.box('hullTug', 1.1, 2.6, 0.12, -9.1, keel + 1.55, 0); F.tube('steel', [-8.6, keel + 0.2, 0], [-8.6, D - 0.6, 0], 0.09, 10);
    // The house, the wheelhouse, the funnel, the towing hook.
    F.span('shipWhite', -3.2, 3.6, D, D + 2.2, -1.75, 1.75, 0.05); for (const s of [1, -1]) F.at(0, 0, s * 1.75, s > 0 ? 0 : PI, () => ports(F, -2.8, 2.8, D + 1.3, 1.25, 0.17)); F.span('deckPlate', -3.6, 4.0, D + 2.2, D + 2.3, -2.0, 2.0);
    F.span('siding', 1.0, 3.5, D + 2.3, D + 3.3, -1.3, 1.3, 0.04); F.span('pane', 1.03, 3.47, D + 3.3, D + 4.1, -1.27, 1.27, 0); for (const x of [1.02, 1.84, 2.66, 3.48]) for (const z of [-1.28, 1.28]) F.box('timber', 0.09, 0.82, 0.09, x, D + 3.7, z); for (const x of [1.02, 3.48]) for (const z of [-0.43, 0.43]) F.box('timber', 0.09, 0.82, 0.09, x, D + 3.7, z); F.span('timberDark', 0.8, 3.75, D + 4.1, D + 4.22, -1.55, 1.55); F.snow(0.85, 3.7, -1.5, 1.5, D + 4.22, 0.17);
    F.at(-1.2, D + 2.3, 0, 0, () => funnel(F, 'funnelRed', 'shipWhite', 0.78, 0.62, 3.2, 0.25)); F.snow(-3.5, -2.1, -1.8, 1.8, D + 2.3, 0.14); F.at(2.2, D + 4.2, 0, 0, () => mast(F, 4.6, 0.09, 0)); F.at(-6.2, D, 0, 0, () => { F.cyl('darkSteel', 0.4, 0.5, 0.7, 14, 0, 0.35, 0); F.ring('rusted', 0.3, 0.07, -0.55, 0.6, 0, 0, 0, 12, 6); }); F.at(6.6, D + 0.35, 0, 0, () => bitts(F));
    for (let x = -6; x <= 6; x += 3) for (const s of [-1, 1]) { const g = pieceGeometry('tyre'); g.rotateY(0); g.translate(x, D - 0.75, s * (half * 1.0 + 0.05)); F.add('rubber', g); }
  });
  // Keel blocks: oak on cast iron.
  for (let z = t.minZ + 2.6; z < t.maxZ - 2; z += 1.9) { F.span('concrete', cx - 0.75, cx + 0.75, DOCK, DOCK + 0.55, z - 0.42, z + 0.42, 0.04); F.span('timberDark', cx - 0.6, cx + 0.6, DOCK + 0.55, DOCK + 0.9, z - 0.34, z + 0.34); F.span('timber', cx - 0.5, cx + 0.5, DOCK + 0.9, t.keel - 0.08, z - 0.3, z + 0.3); }
  // Shores from her sides to the altars; stagings of poles and boards along both sides.
  for (let z = t.minZ + 5; z < t.maxZ - 3; z += 3.6) { F.beam('timber', [cx + 3.25, DOCK + 4.7, z], [29.72, DOCK + 5.2, z], 0.24, 0.24); F.box('timberDark', 0.1, 0.5, 0.5, 29.66, DOCK + 5.2, z); }
  for (const s of [-1, 1]) { const x0 = cx + s * 3.85, x1 = cx + s * 4.75; for (let z = t.minZ + 3.2; z <= t.maxZ - 2.6; z += 2.4) { for (const x of [x0, x1]) F.tube('worn', [x, DOCK, z], [x, DOCK + 6.6, z], 0.035, 6); for (const y of [2.55, 4.6]) F.tube('worn', [x0 - s * 0.1, DOCK + y, z], [x1 + s * 0.1, DOCK + y, z], 0.03, 5); } for (const y of [2.62, 4.67]) { F.span('grey', Math.min(x0, x1), Math.max(x0, x1), DOCK + y, DOCK + y + 0.05, t.minZ + 3, t.maxZ - 2.4); F.snow(Math.min(x0, x1) + 0.03, Math.max(x0, x1) - 0.03, t.minZ + 3.1, t.maxZ - 2.5, DOCK + y + 0.05, 0.07, { cell: 0.9 }); F.tube('worn', [x1, DOCK + y + 1.0, t.minZ + 3], [x1, DOCK + y + 1.0, t.maxZ - 2.4], 0.025, 5); } for (let z = t.minZ + 3.2; z < t.maxZ - 5; z += 4.8) F.tube('worn', [x1, DOCK + 0.1, z], [x1, DOCK + 4.6, z + 2.4], 0.028, 5); }
}

/* ================================================================== the windjammer */

/** A four-masted barque's little sister: three masts, steel hull, yards squared, her sails furled with snow on them. Bow toward +x, waterline at y = 0. */
export function windjammer(F, { L = 46, half = 4.7 } = {}) {
  const top = x => 2.7 + Math.pow(Math.abs(x) / (L / 2), 2) * (x > 0 ? 1.5 : 0.8) + (x > L * 0.33 ? 0.9 * sm(L * 0.33, L * 0.33 + 1, x) : 0) + (x < -L * 0.34 ? 0.9 * sm(-L * 0.34, -L * 0.34 - 1, x) : 0);
  // `hull` counts from the harbour's own water, so she is set down from there.
  F.at(0, -WATER, 0, 0, () => {
    const T = x => top(x) + WATER;
    const f = hull(F, 'hullJammer', { half, fwd: L * 0.12, aft: -L * 0.24, stem: L * 0.455, stern: -L * 0.43, rake: 3.0, hang: 2.2, deck: 2.7 + WATER, bottom: WATER - 1.3, top: T, full: 1.75, bulwark: 0.95, strakes: [[-0.1, 0.07]], breaks: [L * 0.33, -L * 0.34] });
    f.deckStrip('grey', -L * 0.48, L * 0.52); f.deckStrip('drift', -L * 0.47, L * 0.5, 0.0, 0.25, 0.15);
    // A white band down her side with painted ports.
    for (const s of [1, -1]) { const a = f.side(x => T(x) - 1.35).filter(p => p[0] < L * 0.40 && p[0] > -L * 0.40), b = f.side(x => T(x) - 0.62).filter(p => p[0] < L * 0.40 && p[0] > -L * 0.40), n = Math.min(a.length, b.length), o = p => [p[0], p[1], s * (p[2] + 0.03)]; F.loft('shipWhite', [a.slice(0, n).map(o), b.slice(0, n).map(o)], { flip: s < 0 }); for (let x = -L * 0.34; x < L * 0.3; x += 2.3) { const q = f.side(v => T(v) - 1.0).reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)); F.box('soot', 0.62, 0.62, 0.05, x, q[1], s * (q[2] + 0.05)); } }
  });
  const deck = 2.75;
  // Deckhouses, hatches, boats, the wheel, the companion.
  F.span('shipWhite', -2.6, 3.2, deck, deck + 2.0, -1.7, 1.7, 0.05); F.span('timberDark', -2.8, 3.4, deck + 2.0, deck + 2.12, -1.9, 1.9); F.snow(-2.7, 3.3, -1.8, 1.8, deck + 2.12, 0.16); for (const s of [1, -1]) { F.at(0.3, 0, s * 1.7, s > 0 ? 0 : PI, () => ports(F, -2.4, 2.4, deck + 1.2, 1.4, 0.17)); F.at(0.3, deck + 2.95, s * 1.15, 0, () => lifeboat(F, 4.8, 1.5)); }
  for (const x of [8.2, -8.4]) { F.span('timber', x - 1.5, x + 1.5, deck, deck + 0.6, -1.4, 1.4, 0.04); F.snow(x - 1.5, x + 1.5, -1.4, 1.4, deck + 0.6, 0.18); }
  F.at(-L * 0.40, top(-L * 0.40) + 0.05, 0, 0, () => { F.box('timberDark', 0.5, 0.8, 0.6, -0.4, 0.4, 0); F.ring('timberDark', 0.55, 0.04, 0, 0.95, 0, 0, PI / 2, 20, 6); for (let i = 0; i < 4; i++) { const a = i * PI / 4; F.tube('timberDark', [0, 0.95 - Math.sin(a) * 0.72, -Math.cos(a) * 0.72], [0, 0.95 + Math.sin(a) * 0.72, Math.cos(a) * 0.72], 0.022, 5); } });
  // Bowsprit and jib-boom, its stays and furled headsails.
  const bs = [L * 0.50, top(L * 0.5) + 0.5, 0], tip = [L * 0.50 + 9.5, top(L * 0.5) + 3.7, 0]; F.tube('spar', bs, tip, 0.26, 12, 0.12);
  // THE MASTS. Lower mast, topmast and topgallant in one taper, five yards on each; the shrouds rattled down.
  const masts = [[L * 0.27, 33], [-0.6 - 1.6, 36], [-L * 0.29, 30]];
  masts.forEach(([x, H], m) => {
    const foot = deck, rakeM = -0.035 * H, at = y => [x + rakeM * (y / H), foot + y, 0];
    F.tube('mastPaint', at(0), at(H * 0.42), 0.30, 14, 0.25); F.tube('spar', at(H * 0.40), at(H * 0.74), 0.20, 12, 0.15); F.tube('spar', at(H * 0.72), at(H), 0.13, 10, 0.05); F.ball('brass', 0.12, ...at(H + 0.08));
    for (const y of [0.40, 0.72]) { const p = at(H * y); F.box('timberDark', 1.5, 0.1, y < 0.5 ? 2.6 : 1.5, p[0], p[1], 0); F.snow(p[0] - 0.75, p[0] + 0.75, y < 0.5 ? -1.3 : -0.75, y < 0.5 ? 1.3 : 0.75, p[1] + 0.05, 0.1); }
    const yards = m === 2 ? [[0.36, 5.6], [0.50, 5.0], [0.64, 4.2], [0.80, 3.2]] : [[0.32, 7.6], [0.45, 6.9], [0.56, 6.3], [0.70, 5.2], [0.84, 3.9]];
    yards.forEach(([f, w], i) => {
      const p = at(H * f), X = p[0] + 0.42, y = p[1], turn = 0.10 * (m - 1) + 0.05;
      F.at(X, y, 0, turn, () => {
        for (const s of [-1, 1]) { F.tube('spar', [0, 0, 0], [0, 0, s * w], 0.13 - i * 0.013, 8, 0.06); }
        // The furled sail along the yard, in its gaskets, and the snow on it.
        const roll = [], cap = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * 2 - 1, r = (0.30 - i * 0.025) * Math.pow(1 - Math.pow(Math.abs(t), 3.5), 0.5) * (1 + 0.13 * Math.sin(k * 2.4)) + 0.02, z = t * w * 0.94, a = [], c = []; for (let q = 0; q < 8; q++) { const b = q / 8 * PI * 2; a.push([Math.cos(b) * r, 0.16 + r * 0.4 + Math.sin(b) * r, z]); } for (let q = 0; q <= 4; q++) { const b = 0.12 + q / 4 * (PI - 0.24); c.push([Math.cos(b) * r * 1.07, 0.16 + r * 0.4 + Math.sin(b) * r * (1.05 + (q > 0 && q < 4 ? 0.34 : 0)), z]); } roll.push(a); cap.push(c); }
        F.loft('sail', roll, { close: true }); F.loft('drift', cap, { toward: [0, 1, 0] }); for (let k = 1; k < 8; k++) { const z = (k / 8 * 2 - 1) * w * 0.9; F.ring('rope', 0.31 - i * 0.03, 0.018, 0, 0.26, z, 0, 0, 10, 4); }
        for (const s of [-1, 1]) F.rope('rope', [0, 0.1, s * 0.4], [0, 0.1, s * w * 0.96], 0.55, 0.012, 3, 5);
      });
      // Lifts from the yard's ends to the mast over it.
      const u = at(H * Math.min(0.985, f + 0.13)); for (const s of [-1, 1]) F.tube('rope', [X, y + 0.1, s * w * 0.95], [u[0], u[1], 0], 0.012, 3);
    });
    if (m === 2) { F.tube('spar', at(2.6), [at(2.6)[0] - 9.5, foot + 3.6, 0], 0.13, 8, 0.09); F.tube('spar', at(H * 0.36), [at(2)[0] - 6.5, foot + H * 0.36 + 3.6, 0], 0.10, 8, 0.06); F.loft('sail', [0, 1, 2, 3, 4, 5].map(k => { const b = k / 5 * PI * 2; return Array.from({ length: 8 }, (_, i) => { const p = lerp3(at(2.8), [at(2.6)[0] - 9.0, foot + 3.75, 0], 0.06 + i / 8), r = 0.22 + 0.04 * Math.sin(i * 2); return [p[0], p[1] + 0.22 + Math.sin(b) * r, Math.cos(b) * r]; }); }), {}); F.rope('rope', at(H * 0.7), [at(2.6)[0] - 9.3, foot + 3.7, 0], 0, 0.014); }
    // Shrouds and ratlines to the channels, backstays, the stays forward.
    const hw = half - 0.12;
    for (const s of [-1, 1]) {
      const feet = [0.9, 0.2, -0.5, -1.2, -1.9].map(d => [x + d - 0.3, foot + 0.95, s * hw]), head = at(H * 0.40);
      for (const p of feet) F.tube('rope', p, [head[0], head[1], s * 0.25], 0.022, 4);
      const nR = Math.round(H * 0.40 / 0.62); for (let k = 1; k < nR; k++) { const t = k / nR; F.tube('rope', lerp3(feet[0], [head[0], head[1], s * 0.25], t), lerp3(feet[4], [head[0], head[1], s * 0.25], t), 0.010, 3); }
      const h2 = at(H * 0.72), e = [head[0], head[1], s * 1.25]; for (const d of [0.5, -0.1, -0.7]) F.tube('rope', [e[0] + d, e[1], e[2]], [h2[0], h2[1], s * 0.14], 0.015, 3); for (let k = 1; k < 13; k++) F.tube('rope', lerp3([e[0] + 0.5, e[1], e[2]], [h2[0], h2[1], s * 0.14], k / 14), lerp3([e[0] - 0.7, e[1], e[2]], [h2[0], h2[1], s * 0.14], k / 14), 0.008, 3);
      for (const f of [0.72, 0.985]) F.tube('rope', at(H * f), [x - 3.2, foot + 0.95, s * hw], 0.015, 3);
    }
    const ahead = m === 0 ? null : masts[m - 1];
    for (const f of [0.40, 0.72, 0.98]) { const to = ahead ? [ahead[0] - 0.4, foot + (f < 0.5 ? 1.0 : ahead[1] * (f - 0.34)), 0] : f < 0.5 ? bs : lerp3(bs, tip, f < 0.9 ? 0.6 : 0.97); F.tube('rope', at(H * f), to, 0.018, 4); }
  });
  { const a = [L * 0.27 - 0.8, deck + 33 * 0.40, 0]; const r = lerp3(bs, tip, 0.5); F.loft('sail', [0, 1, 2, 3, 4, 5].map(k => { const b = k / 5 * PI * 2; return Array.from({ length: 6 }, (_, i) => { const p = lerp3(r, a, 0.03 + i * 0.045), w = 0.24 * (1 - i * 0.12); return [p[0] + Math.sin(b) * w * 0.4, p[1] + Math.sin(b) * w + 0.1, Math.cos(b) * w]; }); }), {}); F.tube('rope', tip, [L * 0.47, 0.6, 0], 0.03, 4); F.tube('rope', [tip[0] - 4, tip[1] - 1.4, 0], [L * 0.47, 0.6, 0], 0.03, 4); }
}

/** A small far ship, lying in the ice: hull, house, two masts. Bow toward +x, its waterline at y = 0. */
export function farShip(F, key, L = 60) {
  const half = L * 0.09;
  F.at(0, -WATER, 0, 0, () => { const f = hull(F, key, { half, fwd: L * 0.24, aft: -L * 0.36, stem: L * 0.46, stern: -L * 0.42, rake: L * 0.05, hang: L * 0.03, deck: WATER + L * 0.065, bottom: WATER - 0.6, top: x => WATER + L * 0.065 + Math.pow(Math.max(0, x) / (L / 2), 2) * L * 0.035 + (x > L * 0.3 ? 1.6 * sm(L * 0.3, L * 0.32, x) : 0), bulwark: 1, strakes: [[-0.3, 0.12]] }); f.deckStrip('drift', -L * 0.45, L * 0.5, 0.05); });
  const d = L * 0.065; F.span('shipWhite', -L * 0.36, -L * 0.18, d, d + 5, -half * 0.8, half * 0.8); F.span('shipWhite', -L * 0.33, -L * 0.22, d + 5, d + 8, -half * 0.6, half * 0.6); F.snow(-L * 0.33, -L * 0.22, -half * 0.6, half * 0.6, d + 8, 0.3); F.at(-L * 0.31, d + 6, 0, 0, () => funnel(F, 'funnelRed', 'soot', 1.5, 1.2, 6, 0.6));
  for (const x of [L * 0.1, L * 0.3]) { F.cyl('mastPaint', 0.12, 0.26, 13, 8, x, d + 6.5, 0); F.tube('mastPaint', [x, d + 2, 0], [x - 7, d + 8, 1], 0.12, 6); F.tube('rope', [x, d + 12, 0], [x - 7, d + 8, 1], 0.03, 4); } F.span('hatch', L * 0.12, L * 0.28, d, d + 1.2, -half * 0.55, half * 0.55); F.snow(L * 0.12, L * 0.28, -half * 0.55, half * 0.55, d + 1.2, 0.3); F.span('hatch', -L * 0.14, L * 0.07, d, d + 1.2, -half * 0.55, half * 0.55); F.snow(-L * 0.14, L * 0.07, -half * 0.55, half * 0.55, d + 1.2, 0.3);
}
