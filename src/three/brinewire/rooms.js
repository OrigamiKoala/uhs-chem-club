/**
 * brinewire/rooms.js — WHAT ELSE STANDS IN THE BENCHES' ROOMS AND THE GALLERY. The hosts (`stations.js`) bring each room its bench and the thing
 * the bench is about; this brings the works round it: tiled walls, pipes and cable trays under the roofs, pump sets, switch cubicles, lockers.
 *
 * It keeps to the wall the door is in, to the corners beside it, and to over 2.9 m: the floor before a plate, and the bay round it, stay the bench's.
 */

import * as THREE from 'three';
import { ROOMS, GALLERY_RECT, GALLERY, ADIT } from './barrage-plan.js';
import { bucketer, flush, dial, dome, insulator, standPieces } from './build.js';

const doorOf = (w, r) => w.plan.roomById.get(r.id).door.rect;

/** Glazed tile to `h`, a green course over it, a coved skirting: on every wall of a room, round its door. */
function dado(B, r, L, door, h, key = 'glazed') {
  const t = 0.022, run = (x0, x1, z0, z1) => { B.span(key, x0, x1, L, L + h, z0, z1); const o = 0.012; B.span('enamel', x0 - o, x1 + o, L + h, L + h + 0.1, z0 - o, z1 + o); B.span('slate', x0 - o, x1 + o, L, L + 0.14, z0 - o, z1 + o); };
  run(r.minX, r.maxX, r.minZ, r.minZ + t); run(r.minX, r.maxX, r.maxZ - t, r.maxZ); run(r.minX, r.minX + t, r.minZ + t, r.maxZ - t);
  run(r.maxX - t, r.maxX, r.minZ + t, door.minZ - 0.2); run(r.maxX - t, r.maxX, door.maxZ + 0.2, r.maxZ - t);
}

/** A cable tray from a to b (along x or z) hung on rods from `roof`, `n` cables lying in it. */
function tray(B, a, b, roof, n = 6, wide = 0.45) {
  const x = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]), L = Math.hypot(b[0] - a[0], b[2] - a[2]), at = (t, o, h) => (x ? [a[0] + (b[0] - a[0]) * t, a[1] + h, a[2] + o] : [a[0] + o, a[1] + h, a[2] + (b[2] - a[2]) * t]);
  for (const s of [-1, 1]) B.beam('machined', at(0, s * wide / 2, 0.04), at(1, s * wide / 2, 0.04), ...(x ? [0.02, 0.1] : [0.02, 0.1]));
  for (let i = 0; i <= L / 0.4; i++) { const t = i * 0.4 / L; B.beam('machined', at(t, -wide / 2, 0), at(t, wide / 2, 0), 0.04, 0.012); }
  for (let i = 0; i <= Math.round(L / 2.4); i++) { const t = Math.min(0.985, Math.max(0.015, i / Math.round(L / 2.4))); for (const s of [-1, 1]) B.rod('darkSteel', at(t, s * wide / 2, 0), [at(t, s * wide / 2, 0)[0], roof, at(t, s * wide / 2, 0)[2]], 0.008, 5); }
  for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * wide * 0.82 / n, p = []; for (let i = 0; i <= 16; i++) { const q = at(i / 16, o + Math.sin(i * 1.7 + k * 2) * 0.012, 0.035 + (k % 2) * 0.012); p.push(new THREE.Vector3(...q)); } B.geo(k % 3 ? 'rubber' : 'paintRed', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 24, 0.021, 6, false)); }
}

/** A pipe run along a wall near the roof: flanged joints, hangers up to `roof`, a gate valve at `v` of the way. */
function main(B, key, a, b, r, roof, v = null) {
  const L = Math.hypot(...b.map((q, i) => q - a[i])), d = b.map((q, i) => (q - a[i]) / L), at = t => a.map((q, i) => q + (b[i] - q) * t), n = Math.max(1, Math.round(L / 3));
  B.rod(key, a, b, r, 20);
  for (let i = 0; i <= n; i++) { const p = at(Math.min(0.99, Math.max(0.01, i / n))); B.flange(key, p, d, r, { t: 0.028 }); }
  for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); B.rod('darkSteel', [p[0], p[1] + r, p[2]], [p[0], roof, p[2]], 0.011, 6); B.cyl('darkSteel', r + 0.012, r + 0.012, 0.05, 20, ...p, ...(Math.abs(d[0]) > 0.5 ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0])); }
  if (v !== null) { const p = at(v); valve(B, p, d, r); }
}
/** A gate valve in a pipe at p, its wheel hanging below. */
function valve(B, p, d, r) {
  for (const s of [-1, 1]) B.flange('castIron', p.map((q, i) => q + d[i] * s * r * 1.5), d, r, { t: 0.03 });
  B.cyl('castIron', r * 1.35, r * 1.35, r * 2.6, 20, ...p, ...(Math.abs(d[0]) > 0.5 ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0])); B.turn('castIron', [[r * 1.1, 0], [r * 1.1, r * 1.8], [r * 0.4, r * 2.3], [r * 0.35, r * 3.2]].map(([a, b]) => [a, -b]).reverse(), ...p, { seg: 18 });
  const y = p[1] - r * 4.4; B.rod('machined', [p[0], p[1] - r * 3, p[2]], [p[0], y, p[2]], 0.014); B.ring('paintRed', r * 1.7, 0.014, p[0], y, p[2], { seg: 24, tubeSeg: 6 }); for (const a of [0, 1.05, 2.1]) B.rod('paintRed', [p[0] - Math.cos(a) * r * 1.7, y, p[2] - Math.sin(a) * r * 1.7], [p[0] + Math.cos(a) * r * 1.7, y, p[2] + Math.sin(a) * r * 1.7], 0.009, 5);
}

/** A motor and a centrifugal pump on one cast bed, lengthways along z; its suction out of the floor, its delivery up to `up`. */
function pumpSet(B, x, y, z, up) {
  B.box('concrete', 0.8, 0.16, 1.7, x, y + 0.08, z); B.box('castIron', 0.55, 0.1, 1.5, x, y + 0.2, z);
  B.cyl('enamel', 0.23, 0.23, 0.62, 26, x, y + 0.52, z - 0.4, Math.PI / 2, 0, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; B.box('enamel', 0.012, 0.045, 0.56, x + Math.sin(a) * 0.245, y + 0.52 + Math.cos(a) * 0.245, z - 0.4, 0, 0, -a); } B.cyl('enamelDark', 0.21, 0.24, 0.12, 26, x, y + 0.52, z - 0.77, -Math.PI / 2, 0, 0); B.box('enamelDark', 0.2, 0.16, 0.22, x + 0.0, y + 0.82, z - 0.4); for (const s of [-1, 1]) B.box('castIron', 0.08, 0.16, 0.5, x + s * 0.17, y + 0.3, z - 0.4);
  B.cyl('machined', 0.03, 0.03, 0.5, 12, x, y + 0.52, z + 0.1, Math.PI / 2, 0, 0); for (const s of [0.0, 0.08]) B.cyl('castIron', 0.11, 0.11, 0.06, 20, x, y + 0.52, z + 0.02 + s, Math.PI / 2, 0, 0);
  B.turn('paintBlue', [[0.1, -0.14], [0.3, -0.12], [0.36, -0.05], [0.36, 0.05], [0.3, 0.12], [0.16, 0.16], [0.13, 0.3]], x, y + 0.52, z + 0.45, { axis: 'z', seg: 30 }); B.box('castIron', 0.4, 0.2, 0.16, x, y + 0.3, z + 0.45);
  B.flange('paintBlue', [x, y + 0.52, z + 0.76], [0, 0, 1], 0.12, { t: 0.03 }); B.pipe('steel', [[x, y + 0.52, z + 0.76], [x, y + 0.52, z + 1.12], [x, y - 0.02, z + 1.12]], 0.1, { bend: 1.6 });
  B.pipe('steel', [[x + 0.24, y + 0.66, z + 0.45], [x + 0.24, up, z + 0.45]], 0.075); B.flange('paintBlue', [x + 0.24, y + 0.95, z + 0.45], [0, 1, 0], 0.075, { t: 0.025 }); valve(B, [x + 0.24, y + 1.75, z + 0.45], [0, 1, 0], 0.08);
}

/** A row of switch cubicles against the wall at x, facing -x: steel doors with a lamp of a window, a dial, a turned handle; bars over them. */
function cubicles(B, x, y, z0, n, w = 0.82, h = 2.3, d = 0.55) {
  for (let i = 0; i < n; i++) {
    const z = z0 + w * (i + 0.5), f = x - d;
    B.box('enamelGrey', d, h, w - 0.01, x - d / 2, y + h / 2 + 0.08, z); B.box('slate', d - 0.04, 0.08, w, x - d / 2, y + 0.04, z); B.box('enamelGrey', 0.025, h - 0.3, w - 0.1, f - 0.01, y + h / 2 + 0.08, z);
    dial(B, f - 0.022, y + 1.85, z, 0.12, '-x', ((i * 5 + 2) % 7) / 7); B.box('glassDark', 0.02, 0.22, 0.34, f - 0.024, y + 1.5, z); B.box('brass', 0.022, 0.035, 0.4, f - 0.024, y + 1.36, z); B.cyl('rubber', 0.05, 0.05, 0.05, 14, f - 0.04, y + 1.12, z + 0.2, 0, 0, Math.PI / 2); B.box('rubber', 0.03, 0.17, 0.035, f - 0.07, y + 1.12, z + 0.2, i % 3 ? 0 : 0.8, 0, 0);
    for (let k = 0; k < 6; k++) B.box('enamelDark', 0.02, 0.018, 0.5, f - 0.02, y + 0.4 + k * 0.05, z);
    for (let k = 0; k < 3; k++) insulator(B, x - 0.14 - k * 0.14, y + h + 0.08, z, 0.2, 0.05, { cap: 'copper', seg: 10, pitch: 0.06 });
  }
  for (let k = 0; k < 3; k++) B.span('copper', x - 0.15 - k * 0.14, x - 0.13 - k * 0.14, y + h + 0.33, y + h + 0.41, z0 + 0.1, z0 + w * n - 0.1);
}

const BUILD = {
  /** The hoist house: a bench with the hoist's spare gear, lockers, a second chain fall on the beam, oil. */
  'room-1'(B, r, L, d, cols, things) {
    const x = r.maxX;
    B.box('timber', 0.8, 0.09, 2.6, x - 0.62, L + 0.88, r.minZ + 2.0); for (const s of [-1.2, 1.2]) for (const q of [-0.32, 0.32]) B.box('timberDark', 0.1, 0.84, 0.1, x - 0.62 + q, L + 0.42, r.minZ + 2.0 + s); B.box('timberDark', 0.7, 0.05, 2.4, x - 0.62, L + 0.25, r.minZ + 2.0);
    B.cyl('castIron', 0.24, 0.24, 0.12, 24, x - 0.6, L + 0.99, r.minZ + 1.5); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; B.box('castIron', 0.045, 0.12, 0.05, x - 0.6 + Math.sin(a) * 0.255, L + 0.99, r.minZ + 1.5 + Math.cos(a) * 0.255, 0, a, 0); } B.cyl('machined', 0.055, 0.055, 0.9, 18, x - 0.55, L + 0.98, r.minZ + 2.5, Math.PI / 2, 0.3, 0);
    cols.push({ minX: x - 1.1, maxX: x, minZ: r.minZ, maxZ: r.minZ + 3.4 });
    things.push(['bellows:vice', x - 0.85, L + 0.925, r.minZ + 3.0, -Math.PI / 2, { low: true }], ['bellows:toolbox', x - 0.75, L + 0.3, r.minZ + 1.7, 1.4, { low: true }], ['bellows:locker', x - 0.26, L, r.maxZ - 0.5, -Math.PI / 2], ['bellows:locker', x - 0.26, L, r.maxZ - 1.05, -Math.PI / 2], ['bellows:drum', x - 0.6, L, r.maxZ - 1.9, 0.4], ['bellows:lifebuoy', x - 0.1, L + 1.4, r.maxZ - 1.9, -Math.PI / 2, { low: true }], ['jacket', x - 0.12, L + 1.2, d.maxZ + 0.75, -Math.PI / 2, { low: true }]);
    for (const [k, z] of [[0, r.minZ + 1.1], [1, r.maxZ - 1.0]]) main(B, k ? 'copper' : 'steel', [r.minX + 0.2, L + 4.6, z], [r.maxX - 0.1, L + 4.6, z], k ? 0.07 : 0.11, L + 5.95, 0.3);
  },
  /** The anode store: a platform scale with its beam, crates of new blocks, a hand truck. */
  'room-2'(B, r, L, d, cols, things) {
    const x = r.maxX - 0.95, z = r.minZ + 1.15; B.box('castIron', 1.0, 0.16, 1.1, x, L + 0.08, z); B.box('tread', 0.92, 0.03, 0.9, x, L + 0.17, z); B.box('castIron', 0.2, 1.25, 0.2, x + 0.42, L + 0.75, z); B.cyl('enamelDark', 0.32, 0.32, 0.14, 30, x + 0.38, L + 1.62, z, 0, 0, Math.PI / 2); dial(B, x + 0.3, L + 1.62, z, 0.26, '-x', 0.35);
    for (let i = 0; i < 6; i++) B.box('zinc', 0.42, 0.13, 0.2, x - 0.1 + (i % 2) * 0.03, L + 0.25 + Math.floor(i / 2) * 0.135, z - 0.12 + (i % 2) * 0.22); cols.push({ minX: x - 0.55, maxX: r.maxX, minZ: r.minZ, maxZ: z + 0.6 });
    things.push(['bellows:crate', x + 0.3, L, r.maxZ - 0.9, 0.05], ['bellows:crate', x + 0.32, L + 0.464, r.maxZ - 0.95, 0.12], ['bellows:crate', x - 0.4, L, r.maxZ - 0.85, -0.1], ['bellows:truck', r.maxX - 0.45, L, d.maxZ + 0.7, -1.2], ['bellows:extinguisher', r.maxX - 0.2, L + 0.9, d.minZ - 0.5, -Math.PI / 2, { low: true }]);
    main(B, 'steel', [r.minX + 0.2, L + 3.9, r.minZ + 0.7], [r.maxX - 0.1, L + 3.9, r.minZ + 0.7], 0.1, L + 4.85, 0.35);
  },
  /** The bridge chamber: the brine pump, a copper filter, the mains round under the vault's springing. */
  'room-3'(B, r, L, d, cols, things) {
    dado(B, r, L, d, 2.2); const y = L + 3.25;
    pumpSet(B, r.maxX - 0.62, L, r.minZ + 1.35, y); cols.push({ minX: r.maxX - 1.1, maxX: r.maxX, minZ: r.minZ, maxZ: r.minZ + 2.7 });
    B.pipe('steel', [[r.maxX - 0.38, y, r.minZ + 1.8], [r.maxX - 0.38, y, r.minZ + 0.4], [r.minX + 0.4, y, r.minZ + 0.4], [r.minX + 0.4, y - 0.8, r.minZ + 0.4]], 0.075);
    const fx = r.maxX - 0.8, fz = r.maxZ - 1.0; for (let i = 0; i < 3; i++) { const a = i * 2.094; B.rod('castIron', [fx + Math.sin(a) * 0.42, L, fz + Math.cos(a) * 0.42], [fx + Math.sin(a) * 0.4, L + 0.6, fz + Math.cos(a) * 0.4], 0.035); }
    B.turn('copperClad', [[0.001, 0.42], [0.3, 0.5], [0.5, 0.7], [0.5, 1.75], ...dome(0.5, 1.75, 0.3, 6).slice(1)], fx, L, fz, { seg: 36 }); for (const h of [0.75, 1.7]) B.ring('brass', 0.51, 0.022, fx, L + h, fz, { seg: 36 }); dial(B, fx - 0.5, L + 1.35, fz, 0.11, '-x', 0.55); B.pipe('copper', [[fx, L + 2.0, fz], [fx, y + 0.15, fz], [r.minX + 1.4, y + 0.15, fz]], 0.05); cols.push({ x: fx, z: fz, r: 0.62 });
    things.push(['bellows:lifebuoy', r.maxX - 0.12, L + 1.2, d.maxZ + 0.85, -Math.PI / 2, { low: true }], ['bellows:extinguisher', r.maxX - 0.22, L + 0.8, d.minZ - 0.45, -Math.PI / 2, { low: true }]);
  },
  /** The meter room: relay cubicles, the clerk's desk under the clock. */
  'room-4'(B, r, L, d, cols, things) {
    dado(B, r, L, d, 1.5); cubicles(B, r.maxX - 0.03, L, d.maxZ + 0.45, 4, 0.8, 2.25); cols.push({ minX: r.maxX - 0.7, maxX: r.maxX, minZ: d.maxZ + 0.4, maxZ: r.maxZ });
    tray(B, [r.maxX - 0.9, L + 3.35, r.minZ + 0.5], [r.maxX - 0.9, L + 3.35, r.maxZ - 0.2], L + 4.6, 8); things.push(['ember:desk', r.maxX - 0.75, L, r.minZ + 1.35, -Math.PI / 2], ['chair', r.maxX - 1.55, L, r.minZ + 1.5, 1.4], ['radio', r.maxX - 0.6, L + 0.79, r.minZ + 0.9, -1.3, { low: true }], ['clock', r.maxX - 0.04, L + 2.6, r.minZ + 1.6, -Math.PI / 2, { low: true }]);
    B.box('paper', 0.32, 0.03, 0.24, r.maxX - 0.95, L + 0.81, r.minZ + 1.7, 0, 0.2, 0);
  },
  /** The battery hall: the exhaust fan and its duct, carboys, the main switch. */
  'room-5'(B, r, L, d, cols, things) {
    dado(B, r, L, d, 2.2); const fz = r.minZ + 1.2, fx = r.maxX - 0.75;
    B.box('castIron', 0.8, 0.14, 0.9, fx, L + 0.07, fz); B.turn('enamelGrey', [[0.001, -0.2], [0.5, -0.2], [0.56, -0.14], [0.56, 0.14], [0.5, 0.2], [0.22, 0.2], [0.2, 0.32]], fx, L + 0.78, fz, { axis: 'x', seg: 36 }); B.box('enamelGrey', 0.36, 0.6, 0.42, fx, L + 1.45, fz + 0.3); B.cyl('enamel', 0.17, 0.17, 0.42, 22, fx + 0.42, L + 0.78, fz, 0, 0, Math.PI / 2); for (const s of [-0.3, 0.3]) B.box('castIron', 0.3, 0.3, 0.08, fx, L + 0.28, fz + s);
    const dy = L + 4.0; B.span('enamelGrey', fx - 0.18, fx + 0.18, L + 1.75, dy + 0.25, fz + 0.09, fz + 0.51); B.span('enamelGrey', r.minX + 0.5, fx + 0.18, dy - 0.25, dy + 0.25, fz + 0.05, fz + 0.6); for (let x = r.minX + 1.2; x < fx - 0.5; x += 1.5) { B.span('darkSteel', x - 0.03, x + 0.03, dy - 0.28, dy + 0.28, fz + 0.02, fz + 0.63); for (let k = 0; k < 5; k++) B.box('enamelDark', 0.6, 0.02, 0.09, x + 0.75, dy - 0.27, fz + 0.12 + k * 0.1, 0.5, 0, 0); for (const s of [0.05, 0.6]) B.rod('darkSteel', [x, dy + 0.25, fz + s], [x, L + 5.98, fz + s], 0.01, 5); }
    cols.push({ minX: r.maxX - 1.35, maxX: r.maxX, minZ: r.minZ, maxZ: fz + 0.65 }); cubicles(B, r.maxX - 0.03, L, r.maxZ - 1.75, 2, 0.8, 2.1); cols.push({ minX: r.maxX - 0.7, maxX: r.maxX, minZ: r.maxZ - 1.8, maxZ: r.maxZ });
    tray(B, [r.maxX - 0.7, L + 3.4, r.maxZ - 1.0], [r.minX + 0.4, L + 3.4, r.maxZ - 1.0], L + 5.98, 6); things.push(['bellows:bottle', r.maxX - 0.4, L, d.minZ - 0.6, 0.3], ['bellows:bottle', r.maxX - 0.42, L, d.minZ - 1.0, 1.3], ['bellows:can', r.maxX - 0.4, L, d.maxZ + 0.6, 0.6]);
  },
  /** The test house and the battery house: a main and a cable tray under the roof, a locker and an extinguisher by the door. */
  'room-7'(B, r, L, d, cols, things) {
    main(B, 'steel', [r.minX + 0.2, L + 4.0, r.minZ + 0.6], [r.maxX - 0.1, L + 4.0, r.minZ + 0.6], 0.09, L + 5.2, 0.35); tray(B, [r.maxX - 0.7, L + 4.1, r.minZ + 1.2], [r.maxX - 0.7, L + 4.1, r.maxZ - 0.5], L + 5.2, 4, 0.35);
    things.push(['bellows:locker', r.maxX - 0.26, L, r.maxZ - 0.5, -Math.PI / 2], ['bellows:extinguisher', r.maxX - 0.18, L, d.maxZ + 0.7, -Math.PI / 2]);
  },
  'room-8'(B, r, L, d, cols, things) {
    tray(B, [r.maxX - 0.7, L + 4.0, r.minZ + 0.5], [r.maxX - 0.7, L + 4.0, r.maxZ - 0.5], L + 4.9, 8, 0.45); main(B, 'copper', [r.minX + 0.2, L + 4.1, r.minZ + 0.5], [r.maxX - 0.1, L + 4.1, r.minZ + 0.5], 0.06, L + 4.9, 0.6);
    things.push(['bellows:locker', r.maxX - 0.26, L, r.minZ + 0.5, -Math.PI / 2], ['bellows:extinguisher', r.maxX - 0.18, L, d.minZ - 0.7, -Math.PI / 2]);
  },
  /** The cage: oil-break cubicles by the door, drums of oil, a compressor. */
  'room-6'(B, r, L, d, cols, things) {
    things.push(['bellows:drum', r.maxX - 0.55, L, r.minZ + 0.6, 0.3], ['bellows:drum', r.maxX - 0.55, L, r.minZ + 1.3, 1.7], ['bellows:compressor', r.maxX - 0.6, L, r.maxZ - 1.3, 0], ['bellows:cabinet', r.maxX - 0.4, L, d.minZ - 0.9, -Math.PI / 2], ['bellows:extinguisher', r.maxX - 0.35, L, d.maxZ + 0.5, -Math.PI / 2]);
    void B; void cols;
  },
  /** The states house: lockers, a pile of new discs in crates, the brine main under the eaves. */
  'room-9'(B, r, L, d, cols, things) {
    const x = r.maxX; things.push(['bellows:locker', x - 0.26, L, r.maxZ - 0.5, -Math.PI / 2], ['bellows:locker', x - 0.26, L, r.maxZ - 1.02, -Math.PI / 2], ['bellows:crate', x - 0.5, L, r.minZ + 0.8, 0.08], ['bellows:crate', x - 0.52, L + 0.464, r.minZ + 0.78, -0.1], ['bellows:extinguisher', x - 0.22, L + 0.8, d.minZ - 0.45, -Math.PI / 2, { low: true }]);
    main(B, 'copper', [r.minX + 0.2, L + 4.1, r.minZ + 0.45], [x - 0.1, L + 4.1, r.minZ + 0.45], 0.075, L + 4.75, 0.4); tray(B, [x - 0.9, L + 3.9, r.minZ + 0.4], [x - 0.9, L + 3.9, r.maxZ - 0.3], L + 4.72, 6);
  },
  /** The standards house: the relay cubicles by the door, the clerk's desk and its chair. */
  'room-10'(B, r, L, d, cols, things) {
    cubicles(B, r.maxX - 0.03, L, d.minZ - 3.1, 3, 0.8, 2.1); cols.push({ minX: r.maxX - 0.7, maxX: r.maxX, minZ: d.minZ - 3.15, maxZ: d.minZ - 0.6 });
    things.push(['ember:desk', r.maxX - 0.75, L, r.maxZ - 1.5, -Math.PI / 2], ['chair', r.maxX - 1.55, L, r.maxZ - 1.35, 1.7], ['bellows:extinguisher', r.maxX - 0.22, L + 0.8, d.maxZ + 0.45, -Math.PI / 2, { low: true }]);
    B.box('paper', 0.32, 0.03, 0.24, r.maxX - 0.95, L + 0.81, r.maxZ - 1.2, 0, 0.2, 0); main(B, 'steel', [r.minX + 0.2, L + 4.0, r.minZ + 0.5], [r.maxX - 0.1, L + 4.0, r.minZ + 0.5], 0.09, L + 4.62, 0.6);
  }
};

/** THE GALLERY: cables on racks down its east wall, the brine and oil mains under its roof, a grated drain, ribs cast across it. */
function gallery(B) {
  const g = GALLERY_RECT, L = GALLERY, top = L + 4.4, e = g.maxX, w = g.minX;
  const clear = (z, m = 0.5) => z < ADIT.minZ - m || z > ADIT.maxZ + m, runs = [[g.minZ + 0.2, ADIT.minZ - 0.35], [ADIT.maxZ + 0.35, g.maxZ - 0.2]];
  for (const [a, b] of runs) {
    for (let z = a + 0.4; z < b; z += 1.5) { B.box('darkSteel', 0.05, 1.35, 0.06, e - 0.03, L + 2.75, z); for (const y of [2.2, 2.7, 3.2]) B.box('darkSteel', 0.36, 0.035, 0.045, e - 0.2, L + y, z); }
    [2.2, 2.7, 3.2].forEach((y, j) => { for (let k = 0; k < 4; k++) { const p = [], n = Math.round((b - a) / 0.75); for (let i = 0; i <= n; i++) p.push(new THREE.Vector3(e - 0.09 - k * 0.075, L + y + 0.055 - (i % 2 ? 0.035 + ((k * 3 + j) % 4) * 0.008 : 0), a + (b - a) * i / n)); B.geo((k + j) % 4 === 1 ? 'lead' : 'rubber', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n * 2, 0.03, 7, false)); } });
  }
  main(B, 'steel', [w + 0.42, L + 3.95, g.minZ + 0.1], [w + 0.42, L + 3.95, g.maxZ - 0.1], 0.15, top, 0.27); main(B, 'copper', [w + 0.85, L + 4.05, g.minZ + 0.1], [w + 0.85, L + 4.05, g.maxZ - 0.1], 0.06, top); main(B, 'copper', [w + 1.06, L + 4.05, g.minZ + 0.1], [w + 1.06, L + 4.05, g.maxZ - 0.1], 0.045, top);
  for (const [a, b] of runs) for (let z = a; z < b - 0.3; z += 0.98) B.span('tread', e - 0.75, e - 0.4, L - 0.02, L + 0.006, z, z + 0.96);
  const doors = ROOMS.filter(r => r.onto === 'gallery').map(r => (r.rect.minZ + r.rect.maxZ) / 2);
  for (let z = g.minZ + 7; z < g.maxZ - 2; z += 8) { if (clear(z, 0.7)) { B.span('cast', e - 0.14, e, L, L + 1.9, z - 0.25, z + 0.25); B.span('cast', e - 0.06, e, L + 1.9, top, z - 0.25, z + 0.25); } if (doors.every(q => Math.abs(q - z) > 2.6)) B.span('cast', w, w + 0.14, L, L + 3.6, z - 0.25, z + 0.25); B.span('cast', w, e, top - 0.16, top, z - 0.25, z + 0.25); }
}

/** Each room's works in a group of their own (`zone`), put away when nobody can see in (`brinewire.js`, `showRooms`). */
export function buildRooms(w) {
  const g = new THREE.Group(); g.name = 'room-works'; g.userData.noMerge = true;
  const all = [], put = (id, build) => {
    const z = new THREE.Group(), B = bucketer(), cols = [], things = [];
    z.name = `${id}-works`; z.userData.zone = id;
    build(B, cols, things);
    // What is under a roof the sun does not reach casts nothing.
    flush(w.ctx, B.buckets, z, z.name, { cell: 1000, shadow: false });
    cols.push(...standPieces(w, z, things, { name: `${id}-things`, phys: 'ground', shadow: id === 'room-6' }));
    all.push(...cols); g.add(z);
  };
  for (const r of ROOMS) put(r.id, (B, cols, things) => BUILD[r.id](B, r.rect, r.floor, doorOf(w, r), cols, things));
  put('gallery', B => gallery(B));
  g.userData.colliders = all;
  return g;
}
