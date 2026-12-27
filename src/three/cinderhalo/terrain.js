/**
 * cinderhalo/terrain.js — Cinder Halo's ground, its loose stone and the landing pad, from the one height field in `site-plan.js`: the walk, the landing
 * solver and every Node check stand on exactly the ground that is drawn.
 *
 * The ground is one mesh to the horizon, half a metre fine on the crater walls beside the walk and thirty-two metres coarse at the far rim. It carries `lay`,
 * four numbers a point that say what lies there (`skin.js` groundMaterial). The stones are scanned ones: talus at the walls' feet, blocks the impacts threw
 * out over the rims and the plain, shards round the wrecked reactor. All of it is GROUND (`phys: 'ground'`): what is built stands in it.
 */

import * as THREE from 'three';
import { kit } from '../lib/lite.js';
import { quadGround } from '../lib/quad-ground.js';
import { height, PARTS, CUT_SEGS, PAD, PAD_R, PAD_RISE, ARENA, HOST_PLAN, CELL, PLOTS, hostToWorld, walkDistance } from './site-plan.js';
import { Plant } from './build.js';
import { rng } from '../mirrowen/kit.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };

export function makeCinderField() { return { height, PAD_TOP: PARTS.L.floor + PAD_RISE, PAD_R }; }

/** Where people walk: every guide's way, the overlook, from the pad to the spawn, and round the reactor. */
function trodden(data) {
  const legs = []; const line = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) legs.push([pts[i], pts[i + 1], w]); };
  for (const s of data.sites) line(s.route, 1.2);
  line(data.arenaRoute, 1.2); line([[0, 80], [0, 60], [0, 36]], 1.8); line([[0, 80], [18, 74], [8, 58]], 0.9); line([[0, 72], [-17, 66], [-20, 56]], 1.0);
  line([[19, 4], [0, 4], [-13, -4], [-15, -20], [-12, -27]], 1.1); line([[0, 4], [0, -13]], 1.4); line([[0, -8], [14, -12], [16, -24]], 0.9);
  const seen = new Set(); return legs.filter(([a, b]) => { const k = [...a, ...b].map(v => v.toFixed(1)).join(); if (seen.has(k)) return false; seen.add(k); return true; });
}

/** What stands on the ground and shuts the sky out beside it: [x, z, half width, half depth], and [x, z, r]. */
function footprints(blocks) {
  const boxes = [...blocks], { inner: I, wall: W, vest: V } = CELL;
  for (const plan of Object.values(HOST_PLAN)) for (const [x0, x1, z0, z1] of [[I.x0 - W, I.x1 + W, I.z0 - W, I.z1 + W], [(V.x0 - W) * plan.mirror, V.x1 * plan.mirror, I.z1 + W, V.z1 + W]]) { const a = hostToWorld(plan, x0, z0), b = hostToWorld(plan, x1, z1); boxes.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) / 2, Math.abs(a[1] - b[1]) / 2]); }
  return boxes;
}

/** The ground to the horizon, with what the shader needs to know of each point. */
export function buildGroundGeometry(data, blocks = []) {
  const lite = kit.lite, G = PARTS.G;
  const { pts, index } = quadGround({ R: 1024, least: lite ? 1 : 0.5, want: (x, z, s) => {
    const d = Math.max(0, walkDistance(x + s / 2, z + s / 2).d - s * 0.71) * (lite ? 1.5 : 1), far = d > 2 || [[-0.8, -0.8], [s + 0.8, -0.8], [-0.8, s + 0.8], [s + 0.8, s + 0.8]].every(([a, b]) => walkDistance(x + a, z + b).d === 0);
    // A flat floor needs no fine cells; its edge does, or the wall's foot is a saw.
    return d === 0 && far ? 1 : d < 11 ? 0.5 : d < 26 ? 1 : d < 46 ? 2 : Math.max(4, Math.min(32, d / 20));
  } });
  const n = pts.length, P = new Float32Array(n * 3), T = new Float32Array(n * 2), lay = new Uint8Array(n * 4), legs = trodden(data), boxes = footprints(blocks);
  for (let k = 0; k < n; k++) {
    const [x, z] = pts[k], y = height(x, z), w = walkDistance(x, z), near = w.d < 14;
    P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; T[k * 2] = x / 3.2; T[k * 2 + 1] = z / 3.2;
    let way = 0, shut = 0;
    if (w.d < 1) { for (const [a, b, hw] of legs) { const q = segDist(x, z, a, b); if (q < hw + 1.3) way = Math.max(way, 1 - smooth(hw * 0.4, hw + 1.3, q)); } way *= 0.55 + 0.6 * noise(x * 0.35, z * 0.35); }
    if (near) for (const [bx, bz, hw, hd] of boxes) { const q = Math.hypot(Math.max(0, Math.abs(x - bx) - hw), Math.max(0, Math.abs(z - bz) - hd)); if (q < 3) shut = Math.max(shut, 0.9 * (1 - smooth(0, 3, q))); }
    const dc = Math.hypot(x - ARENA.dome[0], z - ARENA.dome[1]); if (dc < 13) shut = Math.max(shut, 0.9 * (1 - smooth(8.8, 12.5, dc)));
    // The foot of a crater's wall sees half the sky.
    if (w.d > 0 && near) shut = Math.max(shut, 0.30 * smooth(0, 1.2, w.d) * (1 - smooth(3, 11, w.d))); else if (w.d === 0 && w.floor < -1) shut = Math.max(shut, 0.12);
    // Ash: deep on the floors, thin on the walls, thrown out in pale rays from the great crater.
    const r = Math.hypot(x - G.x, z - G.z), ray = smooth(0.62, 0.82, noise(Math.atan2(z - G.z, x - G.x) * 5.1 + 9, r * 0.012)) * smooth(26, 40, r) * (1 - smooth(120, 420, r));
    const ash = w.d === 0 ? 0.74 : 0.30 + 0.34 * noise(x * 0.021 + 7, z * 0.021) + 0.5 * ray + 0.22 * smooth(3, 0, w.d);
    const dg = Math.hypot(x - G.x, z - G.z) - G.r, glass = dg > 9 ? 0 : (1 - smooth(-1.5, 7.5, dg + (noise(x * 0.4, z * 0.4) - 0.5) * 5)) * (y < G.floor + 4.5 ? 1 : 0);
    lay[k * 4] = Math.min(1, way) * 255; lay[k * 4 + 1] = Math.min(1, shut) * 255; lay[k * 4 + 2] = Math.min(1, ash) * 255; lay[k * 4 + 3] = glass * 255;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('uv1', g.attributes.uv); g.setAttribute('lay', new THREE.BufferAttribute(lay, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/* ------------------------------------------------------------------ loose stone */

const STONES = { ra: 1, rb: 1, rc: 1, rd: 1 }, KEYS = ['stone', 'stone', 'stoneDark', 'stonePale'];
/** Scanned stones. `keepOff`: [x, z, r] where nothing may lie. */
export function buildStones(ctx, sizeOf, keepOff) {
  const r = rng(73), cells = new Map(), names = Object.keys(STONES), few = kit.lite ? 0.5 : 1;
  const into = (x, z) => { const k = `${Math.floor((x + 400) / 50)},${Math.floor((z + 400) / 50)}`; if (!cells.has(k)) cells.set(k, new Plant(ctx, 5)); return cells.get(k); };
  const stone = (x, z, size, { sink = 0.12, key = KEYS[Math.floor(r() * KEYS.length)], tilt = null } = {}) => {
    // A face steeper than a stone will rest on holds none.
    const e = 0.5, sx = height(x + e, z) - height(x - e, z), sz = height(x, z + e) - height(x, z - e); if (Math.hypot(sx, sz) > (size > 0.35 ? 0.75 : 1.1)) return;
    const big = size > 0.9, n = big ? (r() < 0.5 ? 're' : 'rf') : names[Math.floor(r() * 4)], base = Math.max(...sizeOf(n)), s = size / base;
    into(x, z).put(n, x, height(x, z) - size * sink, z, r() * 6.3, { key, tilt, scale: [s * (0.85 + r() * 0.3), s * (0.8 + r() * 0.4), s * (0.85 + r() * 0.3)], cell: base * (size < 0.18 ? 0.30 : size < 0.4 ? 0.19 : size < 0.9 ? 0.11 : size < 2 ? 0.05 : 0.03) });
  };
  const clear = (x, z, m) => !keepOff.some(k => (k.length === 4 ? Math.abs(x - k[0]) < k[2] + m && Math.abs(z - k[1]) < k[3] + m : Math.hypot(x - k[0], z - k[1]) < k[2] + m)) && !PLOTS.some(([px, pz, hw, hd]) => Math.abs(x - px) < hw + 1 + m && Math.abs(z - pz) < hd + 1 + m);
  // Talus: along the foot of every wall, thicker in places, a block in it now and then; it climbs the wall and hardly spills on the walk.
  const foot = (x0, z0, nx, nz) => {
    const much = noise(x0 * 0.14 + 3, z0 * 0.14); if (r() > much * 1.6 - 0.28) return;
    const size = r() < 0.05 ? 0.5 + r() * 0.7 : 0.08 + r() * r() * 0.36, off = -0.45 + r() * r() * (2.6 + much * 3), x = x0 + nx * off, z = z0 + nz * off;
    if (off < 0 && size > 0.2) return; if (walkDistance(x, z).d < size * 0.5 - 0.25 || !clear(x, z, size)) return; stone(x, z, size);
  };
  for (const [name, C] of Object.entries(PARTS)) for (let i = 0; i < C.r * 26 * few * (name === 'L' ? 0.6 : 1); i++) { const a = r() * 6.2832, c = Math.cos(a), s = Math.sin(a), x = C.x + c * C.r, z = C.z + s * C.r; if (walkDistance(x + c * 0.6, z + s * 0.6).d === 0) continue; foot(x, z, c, s); }
  for (const s of CUT_SEGS) { const L = Math.hypot(s.bx - s.ax, s.bz - s.az), ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L; for (let i = 0; i < L * 6 * few; i++) { const t = r() * L, k = r() < 0.5 ? 1 : -1, x = s.ax + ux * t - uz * k * s.half, z = s.az + uz * t + ux * k * s.half; if (walkDistance(x - uz * k * 0.6, z + ux * k * 0.6).d === 0) continue; foot(x, z, -uz * k, ux * k); } }
  // What the impacts threw out: over the walls and rims, thinning over the plain; the biggest half sunk.
  for (let i = 0; i < 2300 * few; i++) { const x = -130 + r() * 260, z = -140 + r() * 265, d = walkDistance(x, z).d; if (d < 2.2 || noise(x * 0.055 + 11, z * 0.055) < 0.46 || !clear(x, z, 1.5)) continue; const size = d < 5 ? 0.12 + r() * r() * 0.5 : 0.16 + r() ** 5 * 3.4; stone(x, z, size, { sink: size > 1 ? 0.24 : 0.12 }); }
  for (let i = 0; i < 260 * few; i++) { const a = r() * 6.28, q = 130 + r() * 190, x = Math.cos(a) * q, z = Math.sin(a) * q; if (!clear(x, z, 3)) continue; stone(x, z, 0.8 + r() ** 3 * 5.5, { sink: 0.26 }); }
  // Pebbles over the floors, small enough to step on.
  for (let i = 0; i < 1500 * few; i++) { const C = Object.values(PARTS)[Math.floor(r() * 8)], a = r() * 6.28, q = Math.sqrt(r()) * C.r, x = C.x + Math.cos(a) * q, z = C.z + Math.sin(a) * q; if (noise(x * 0.22, z * 0.22) < 0.5 || Math.hypot(x - PAD[0], z - PAD[1]) < PAD_R + 0.8 || !clear(x, z, 0.3)) continue; stone(x, z, 0.04 + r() * r() * 0.10); }
  const g = new THREE.Group(); g.name = 'stones'; g.userData.phys = 'ground';
  for (const [k, F] of cells) F.finish(g, `stones@${k}`, { phys: 'ground' });
  return g;
}

/* ------------------------------------------------------------------ the pad */

/** The landing pad: an eight-sided slab of cast concrete in a steel kerb, blast-scoured, its tie-downs and its flush lamps. Origin at its middle, on the world's y. */
export function buildPad(ctx, field) {
  const g = new THREE.Group(), F = new Plant(ctx, 9), R = field.PAD_R, top = field.PAD_TOP + 0.06, oct = r => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  F.prism('pad', oct(R - 0.32), 0.3, q => { q.rotateX(Math.PI / 2); q.translate(0, top, 0); });
  const o = oct(R); for (let i = 0; i < 8; i++) { const a = o[i], b = o[(i + 1) % 8]; F.beam('girder', [a[0] * 0.985, top - 0.06, a[1] * 0.985], [b[0] * 0.985, top - 0.06, b[1] * 0.985], 0.24, 0.17); F.box('darkSteel', 0.34, 0.2, 0.34, a[0] * 0.985, top - 0.075, a[1] * 0.985, 0, -(i + 0.5) / 8 * Math.PI * 2, 0); }
  // Saw cuts between the bays, and a blast grating round the middle.
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; F.box('caseDark', R - 3.2, 0.006, 0.03, Math.cos(a) * (R + 1.9) / 2, top + 0.001, Math.sin(a) * (R + 1.9) / 2, 0, -a, 0, 0); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, x = Math.cos(a) * (R - 1.7), z = Math.sin(a) * (R - 1.7); F.cyl('darkSteel', 0.16, 0.16, 0.02, 12, x, top + 0.008, z); F.ring('rusted', 0.07, 0.016, x, top + 0.03, z, Math.PI / 2 - 0.2, a, 12, 5); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * (R - 0.8), z = Math.sin(a) * (R - 0.8); F.cyl('darkSteel', 0.2, 0.22, 0.05, 14, x, top + 0.025, z); F.lamp(g, x, top + 0.075, z, { intensity: 3, distance: 9, w: 0.2, h: 0.06 }); const m = g.children.at(-1); m.position.y += 0.35; }
  F.finish(g, 'landing-pad', { phys: 'ground' }); g.userData.phys = 'ground'; g.userData.noMerge = true; g.userData.colliders = [];
  return g;
}
