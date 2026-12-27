/**
 * quicklight/parts.js — What a refinery is put together from, as verbs over a Forge (`mirrowen/forge.js`): jacketed vessels with dished heads, bent pipe with
 * its flanges and valves, caged ladders, ring platforms, stairs, frames of rolled steel, pump sets, exchangers.
 *
 * Every shell and pipe is laid by its own uvs in metres, round it and along it, so the jacket's courses and the paint run on without a stretch. A bent pipe
 * is made leg by leg and elbow by elbow, so the overlap check measures the pipe and not the box round it.
 *
 * WHICH WAY. A `turn` is an angle about y whose outward direction is (sin t, cos t), the way `F.at(x, y, z, t)` faces its +z.
 *
 * HOW FINE. `F.lod` 0 is what a player walks past, 1 what stands behind it, 2 what is only a skyline: bolts, rungs and segments go with it.
 */

import { kit } from '../lib/lite.js';
import * as THREE from 'three';

const PI = Math.PI, TAU = PI * 2;
export const out = (t, r) => [Math.sin(t) * r, Math.cos(t) * r];
const segs = (F, n) => (kit.lite ? Math.max(6, Math.round(n * 0.42)) : Math.max(6, F.lod === 2 ? Math.round(n * 0.45) : F.lod === 1 ? Math.round(n * 0.7) : n));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const len = a => Math.hypot(...a);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ------------------------------------------------------------------ turned shells */

/** A surface of revolution about y from a profile [[r, h], ...], bottom to top, its skin laid in metres round it and along the profile. */
export function shell(F, key, pts, x, y, z, seg = 24, { arc = TAU, from = 0, flat = false } = {}) {
  const s = Math.max(5, Math.round(segs(F, seg) * arc / TAU)), g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(r, 0.0005), h)), s, from, arc);
  const R = Math.max(...pts.map(p => p[0])), round = arc * R, u = g.attributes.uv, m = pts.length; let along = y + pts[0][1];
  const L = pts.map((p, i) => (i ? (along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : along));
  for (let i = 0; i < u.count; i++) u.setXY(i, Math.floor(i / m) / s * round, L[i % m]);
  if (flat) { const f = g.toNonIndexed(); f.computeVertexNormals(); f.translate(x, y, z); return F.add(key, f); }
  g.translate(x, y, z); g.userData.grid = [s + 1, m, 0];
  return F.add(key, g);
}
const headUp = (r, h0, k, n = 6) => Array.from({ length: n }, (_, i) => { const a = (i + 1) / n * PI / 2; return [r * Math.cos(a), h0 + r * k * Math.sin(a)]; });
const headDown = (r, h0, k, n = 6) => headUp(r, 0, k, n).map(([a, b]) => [a, h0 - b]).reverse();

/** An upright vessel: foot at y, straight shell `h` tall, a dished head on top (and below, `bot`). */
export function vessel(F, key, x, y, z, r, h, { seg = 28, top = 0.5, bot = 0 } = {}) {
  const pts = [...(bot ? headDown(r, 0, bot) : []), [r, 0], [r, h], ...(top ? headUp(r, h, top) : [])];
  return shell(F, key, pts, x, y, z, seg);
}
/** One on its side along x, its middle at (x, y, z), `l` between the seams. */
export function hvessel(F, key, x, y, z, r, l, { seg = 24, head = 0.5 } = {}) {
  return F.turned(x, y, z, 0, 0, PI / 2, () => shell(F, key, [...headDown(r, -l / 2, head), [r, -l / 2], [r, l / 2], ...headUp(r, l / 2, head)], 0, 0, 0, seg));
}
/** A band round a vessel: a stiffener, a lap, a ring beam. */
export function band(F, key, x, y, z, r, h, t = 0.05, seg = 28) { return shell(F, key, [[r, 0], [r + t, 0], [r + t, h], [r, h]], x, y, z, seg, { flat: true }); }
/** A disc or a short drum along any direction from p. */
export const disc = (F, key, p, d, r, t, seg = 16) => F.tube(key, p, add(p, unit(d), t), Math.max(r, 0.071), segs(F, seg));

/* ------------------------------------------------------------------ pipe */

function legGeometry(a, b, r, s, v0) {
  const l = len(sub(b, a)), g = new THREE.CylinderGeometry(r, r, l, s, 1, true), u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * TAU * r, v0 + u.getY(i) * l);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...unit(sub(b, a)))));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
function elbowGeometry(a, p, b, r, s, v0, n) {
  const at = t => a.map((v, i) => (1 - t) * (1 - t) * v + 2 * t * (1 - t) * p[i] + t * t * b[i]), dir = t => unit(a.map((v, i) => 2 * (1 - t) * (p[i] - v) + 2 * t * (b[i] - p[i])));
  const A = new THREE.Vector3(...dir(0)), B = new THREE.Vector3(...dir(1)), N = new THREE.Vector3().crossVectors(A, B).normalize(), pos = [], nor = [], uv = [], idx = [], C = new THREE.Vector3();
  const arc = len(sub(b, a)) * 1.1;
  for (let j = 0; j <= n; j++) {
    const t = j / n, c = at(t), d = new THREE.Vector3(...dir(t)); C.crossVectors(d, N).normalize();
    for (let i = 0; i <= s; i++) { const q = i / s * TAU, cs = Math.cos(q), sn = Math.sin(q), v = [N.x * cs + C.x * sn, N.y * cs + C.y * sn, N.z * cs + C.z * sn]; pos.push(c[0] + v[0] * r, c[1] + v[1] * r, c[2] + v[2] * r); nor.push(...v); uv.push(i / s * TAU * r, v0 + t * arc); }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < s; i++) { const k = j * (s + 1) + i, m = k + s + 1; idx.push(k, k + 1, m, k + 1, m + 1, m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // Wound to agree with its normals, whichever way it bends.
  const q = i => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), f = q(idx[1]).sub(q(idx[0])).cross(q(idx[2]).sub(q(idx[0])));
  if (f.dot(new THREE.Vector3(nor[0], nor[1], nor[2])) < 0) for (let i = 0; i < idx.length; i += 3) { const w = g.index.array; [w[i + 1], w[i + 2]] = [w[i + 2], w[i + 1]]; }
  return g;
}
/** A pipe through points, its corners bent on a radius. `ends` closes it with flanges; `laps` puts a band every so many metres, as a jacket has. */
export function pipe(F, key, pts, r, { seg = 12, bend = r * 3, ends = false, laps = 0, lapKey = 'galv' } = {}) {
  const s = segs(F, seg), n = F.lod === 2 ? 2 : F.lod === 1 ? 3 : 5; let a = pts[0], v = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], d0 = unit(sub(p, pts[i - 1])), next = pts[i + 1]; let stop = p, start = null;
    if (next) {
      const d1 = unit(sub(next, p)), cos = Math.max(-1, Math.min(1, d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2]));
      if (cos < 0.999) { const t = Math.min(bend * Math.tan(Math.acos(cos) / 2), len(sub(p, a)) * 0.98, len(sub(next, p)) * 0.49); stop = add(p, d0, -t); start = add(p, d1, t); }
    }
    const l = len(sub(stop, a));
    if (l > 0.004) {
      F.add(key, legGeometry(a, stop, r, s, v), [a, stop, r]); v += l;
      if (laps && !F.lod) for (let k = laps / 2; k < l; k += laps) { const c = add(a, d0, k); F.tube(lapKey, add(c, d0, -0.02), add(c, d0, 0.02), r + 0.008, s); }
    }
    if (start) { const e = elbowGeometry(stop, p, start, r, s, v, n); e.userData.grid = [n + 1, s + 1, 1]; F.add(key, e); v += len(sub(start, stop)); a = start; } else a = stop;
  }
  // Shut ends: a blind plate in the pipe's own coat, its raised middle, and its bolts wherever they could be seen.
  if (ends) for (const [p, q] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) {
    const u = unit(sub(q, p)); flange(F, p, u, r, { key: 'darkSteel' }); F.tube('darkSteel', add(p, u, -0.012 - r * 0.05), p, r * 0.8, s);
    if (F.lod === 1 && r > 0.14) { const f = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...u)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, v = new THREE.Vector3(Math.cos(a) * r * 1.27, 0, Math.sin(a) * r * 1.27).applyQuaternion(f), c = [p[0] + v.x, p[1] + v.y, p[2] + v.z]; F.tube('steel', add(c, u, -0.025), c, 0.014 + r * 0.03, 5); } }
  }
  return F;
}
/** A flange at p, its thickness running along d; bolted when it is near. `blind` shuts it. */
export function flange(F, p, d, r, { key = 'darkSteel', pair = false, bolts = true } = {}) {
  const u = unit(d), R = r * 1.45 + 0.035, t = 0.03 + r * 0.12, s = segs(F, 16);
  F.tube(key, p, add(p, u, t), Math.max(R, 0.071), s);
  if (pair) F.tube(key, add(p, u, t + 0.012), add(p, u, 2 * t + 0.012), Math.max(R, 0.071), s);
  if (bolts && !F.lod && r > 0.05) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...u)), n = r > 0.25 ? 12 : 8, L = (pair ? 2 * t + 0.012 : t);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, v = new THREE.Vector3(Math.cos(a) * (r + (R - r) * 0.58), 0, Math.sin(a) * (r + (R - r) * 0.58)).applyQuaternion(q), c = [p[0] + v.x, p[1] + v.y, p[2] + v.z]; F.tube('steel', add(c, u, -0.022), add(c, u, L + 0.022), 0.012 + r * 0.02, 5); }
  }
  return F;
}
/** A gate valve on a line at p running along d; its wheel stands off along `up`. */
export function valve(F, p, d, r, { key = 'pipeGrey', up = [0, 1, 0], wheel = 'paintRed' } = {}) {
  const u = unit(d), w = unit(up), L = r * 2.3 + 0.05, s = segs(F, 12);
  F.tube(key, add(p, u, -L), add(p, u, L), r * 1.12 + 0.01, s);
  for (const k of [-1, 1]) flange(F, add(p, u, k * L), [u[0] * k, u[1] * k, u[2] * k], r, { pair: true, bolts: F.lod === 0 });
  const top = r * 2.1 + 0.08; F.tube(key, p, add(p, w, top), Math.max(0.072, r * 0.95), s); disc(F, 'darkSteel', add(p, w, top), w, r * 1.25 + 0.03, 0.04, 12);
  const st = top + r * 2 + 0.16; F.tube('steel', add(p, w, top), add(p, w, st + 0.08), 0.014 + r * 0.05, 6);
  if (F.lod < 2) {
    for (const k of [-1, 1]) F.tube('darkSteel', add(add(p, w, top), u, k * r * 0.5), add(add(p, w, st - 0.02), u, k * 0.03), 0.014, 4);
    const R = r * 1.35 + 0.08, g = new THREE.TorusGeometry(R, 0.013 + r * 0.03, 5, segs(F, 18)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...w)), c = add(p, w, st);
    g.applyQuaternion(q); g.translate(...c); F.add(wheel, g);
    for (let i = 0; i < 2; i++) { const v = new THREE.Vector3(Math.cos(i * PI / 2) * R, Math.sin(i * PI / 2) * R, 0).applyQuaternion(q); F.tube(wheel, [c[0] - v.x, c[1] - v.y, c[2] - v.z], [c[0] + v.x, c[1] + v.y, c[2] + v.z], 0.011, 4); }
  }
  return F;
}
/** A stub on a vessel at p looking along d, with its flange and a blind or a pipe to follow. */
export function nozzle(F, key, p, d, r, l = 0.35) { const u = unit(d), q = add(p, u, l); F.tube(key, p, q, r, segs(F, 12)); flange(F, q, u, r, { pair: true }); return add(q, u, 0.075 + r * 0.24); }
/** A pressure gauge on a stem at p, its face looking along d. */
export function gauge(F, p, d = [0, 0, 1], h = 0.18) { if (F.lod) return F; const q = [p[0], p[1] + h, p[2]]; F.tube('steel', p, q, 0.012, 5); F.tube('stainless', add(q, unit(d), -0.03), add(q, unit(d), 0.03), 0.072, 14); F.tube('paint', add(q, unit(d), 0.03), add(q, unit(d), 0.034), 0.071 * 0.9, 14); return F; }

/* ------------------------------------------------------------------ getting up it */

/** A ladder up the outside of a round (or flat, r = 0) thing at `turn`, caged above the first two metres. */
export function cagedLadder(F, x, z, r, turn, y0, y1, { key = 'rail', cage = true, off = 0.2 } = {}) {
  if (F.lod === 2) { const [a, b] = out(turn, r + off); return F.box(key, 0.44, y1 - y0, 0.05, x + a, (y0 + y1) / 2, z + b, 0, turn, 0, 0); }
  return F.at(x, 0, z, turn, () => {
    const Z = r + off; for (const s of [-1, 1]) F.beam('steel', [s * 0.23, y0, Z], [s * 0.23, y1, Z], 0.014, 0.06);
    const step = F.lod ? 0.6 : 0.3; for (let y = y0 + 0.25; y < y1 - 0.05; y += step) F.tube('steel', [-0.23, y, Z], [0.23, y, Z], 0.011, 4);
    if (r > 0) for (let y = y0 + 0.6; y < y1; y += 2.4) for (const s of [-1, 1]) F.beam('steel', [s * 0.23, y, r - 0.02], [s * 0.23, y, Z], 0.05, 0.012);
    if (!cage || y1 - y0 < 3.2) return;
    const c0 = y0 + 2.3; for (let y = c0; y <= y1; y += F.lod ? 1.8 : 0.9) { const g = new THREE.TorusGeometry(0.36, 0.014, 4, F.lod ? 7 : 10, PI); g.rotateX(PI / 2); g.translate(0, y, Z + 0.02); F.add(key, g); for (const s of [-1, 1]) F.tube(key, [s * 0.23, y, Z], [s * 0.36, y, Z + 0.02], 0.012, 4); }
    for (const a of [0.35, 1.1, PI / 2, PI - 1.1, PI - 0.35]) F.beam(key, [Math.cos(a) * 0.36, c0, Z + 0.02 + Math.sin(a) * 0.36], [Math.cos(a) * 0.36, y1, Z + 0.02 + Math.sin(a) * 0.36], 0.03, 0.006);
  });
}
/** A sheet of floor grating or plate, seen from both sides. */
export function deck(F, key, x0, x1, z0, z1, y) {
  if (key !== 'grating') return F.span(key, x0, x1, y - 0.02, y, z0, z1, 0);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * (x1 - x0), u.getY(i) * (z1 - z0)); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return F.add(key, g);
}
/** A platform round a vessel from angle t0 to t1: grating on brackets, a toe plate, a railing. */
export function ringPlatform(F, x, y, z, r, w, t0, t1, { rail = 'rail', lamp = true } = {}) {
  const R = r + w, arc = t1 - t0, n = Math.max(3, Math.round(arc * R / (F.lod === 2 ? 2.6 : F.lod ? 1.5 : 1.05))), P = (t, q, h = 0) => { const [a, b] = out(t, q); return [x + a, y + h, z + b]; }, T = i => t0 + arc * i / n, full = arc > TAU - 0.01;
  const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (const q of [r + 0.05, R]) { const p = P(T(i), q); pos.push(...p); uv.push(p[0], p[2]); } for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); F.add('grating', g);
  for (let i = 0; i < n; i++) { F.beam('steel', P(T(i), R, -0.02), P(T(i + 1), R, -0.02), 0.012, 0.16); if (F.lod < 2) F.tube(rail, P(T(i), R, 0.55), P(T(i + 1), R, 0.55), 0.017, 4); F.tube(rail, P(T(i), R, 1.08), P(T(i + 1), R, 1.08), 0.021, F.lod ? 4 : 6); }
  for (let i = 0; i <= n - (full ? 1 : 0); i++) { F.tube(rail, P(T(i), R, -0.08), P(T(i), R, 1.08), 0.02, F.lod ? 4 : 5); if (i % 2 === 0 || !F.lod) { F.beam('steel', P(T(i), r - 0.02, -0.06), P(T(i), R, -0.06), 0.05, 0.09); if (F.lod < 2) F.beam('steel', P(T(i), r - 0.02, -0.75), P(T(i), r + w * 0.85, -0.1), 0.045, 0.045); } }
  if (!full && F.lod < 2) for (const t of [t0, t1]) for (const h of [0.55, 1.08]) F.tube(rail, P(t, r + 0.12, h), P(t, R, h), 0.02, 4);
  if (lamp) bulkhead(F, ...P(t0 + arc * 0.5, r + 0.05, 2.05), t0 + arc * 0.5);
  return F;
}
/** A caged bulkhead light on a wall at (x, y, z) facing `turn`: glass that glows at dusk, too small to light the walk. */
export function bulkhead(F, x, y, z, turn = 0) {
  return F.at(x, y, z, turn, () => { F.box('darkSteel', 0.17, 0.24, 0.05, 0, 0, 0.025, 0, 0, 0, 0); F.box('lantern', 0.11, 0.17, 0.08, 0, 0, 0.09, 0, 0, 0, F.lod ? 0 : 0.02); if (!F.lod) { for (const s of [-1, 1]) F.box('darkSteel', 0.008, 0.19, 0.1, s * 0.03, 0, 0.09, 0, 0, 0, 0); F.box('darkSteel', 0.13, 0.008, 0.1, 0, 0, 0.09, 0, 0, 0, 0); } });
}
/** A flight of steel stairs from a up to b, `w` wide. */
export function stair(F, a, b, w = 0.9, { rail = 'rail', sides = [-1, 1] } = {}) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), t = Math.atan2(dx, dz), H = b[1] - a[1], n = Math.max(2, Math.round(H / 0.2));
  return F.at(a[0], a[1], a[2], t, () => {
    for (const s of [-1, 1]) F.beam('steel', [s * w / 2, 0, 0], [s * w / 2, H, L], 0.05, 0.24);
    if (F.lod === 2) F.beam('grating', [0, 0.1, 0], [0, H, L], w, 0.03); else for (let i = 1; i <= n; i++) F.box('grating', w - 0.05, 0.03, 0.26, 0, H * i / n - 0.03, L * (i - 0.5) / n, 0, 0, 0, 0);
    for (const s of sides) { for (const h of F.lod === 2 ? [1.0] : [0.55, 1.0]) F.tube(rail, [s * w / 2, h, 0], [s * w / 2, H + h, L], 0.02, 5); const m = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= m; i++) F.tube(rail, [s * w / 2, H * i / m, L * i / m], [s * w / 2, H * i / m + 1.0, L * i / m], 0.019, 5); }
  });
}

/* ------------------------------------------------------------------ rolled steel */

/** An H section from a to b, `d` deep and `b` broad. An upright's web runs along z, or along x when `turned`. */
export function hsec(F, key, a, b, d = 0.3, w = 0.24, { turned = false } = {}) {
  if (F.lod === 2) return F.beam(key, a, b, turned ? d : w, turned ? w : d);
  const dir = new THREE.Vector3(...unit(sub(b, a))), side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); const up = new THREE.Vector3().crossVectors(dir, side), t = 0.022;
  const q = turned ? side : up, o = [q.x, q.y, q.z], k = d / 2 - t / 2;
  for (const s of [-1, 1]) F.beam(key, add(a, o, s * k), add(b, o, s * k), turned ? t : w, turned ? w : t);
  return F.beam(key, a, b, turned ? d - 2 * t : t, turned ? t : d - 2 * t);
}
/**
 * A frame of columns, beams and floors over [x0, x1] x [z0, z1] from y, floors at `levels` over it; `nx`, `nz` bays; `floors` which levels are decked;
 * `brace` crosses in the end bays; `rails` round the decked floors.
 */
export function frame(F, x0, x1, z0, z1, y, levels, { nx = 1, nz = 1, key = 'frame', floors = null, brace = true, rails = true, d = 0.28, base = true, lamps = true } = {}) {
  const top = y + levels[levels.length - 1], X = i => x0 + (x1 - x0) * i / nx, Z = j => z0 + (z1 - z0) * j / nz;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    if (i > 0 && i < nx && j > 0 && j < nz) continue;
    if (base) { F.box('concrete', 0.62, 0.34, 0.62, X(i), y + 0.13, Z(j)); F.box('steel', 0.42, 0.03, 0.42, X(i), y + 0.315, Z(j), 0, 0, 0, 0); if (!F.lod) for (const a of [-1, 1]) for (const b of [-1, 1]) F.cyl('steel', 0.018, 0.018, 0.09, 5, X(i) + a * 0.16, y + 0.36, Z(j) + b * 0.16); }
    hsec(F, key, [X(i), y + (base ? 0.33 : 0), Z(j)], [X(i), top, Z(j)], d, d * 0.9, { turned: j > 0 && j < nz });
  }
  let was = 0;
  levels.forEach((h, k) => {
    const Y = y + h - d * 0.45, on = !floors || floors.includes(k);
    for (let j = 0; j <= nz; j++) hsec(F, key, [x0, Y, Z(j)], [x1, Y, Z(j)], d, d * 0.6);
    for (let i = 0; i <= nx; i++) hsec(F, key, [X(i), Y, z0], [X(i), Y, z1], d, d * 0.6);
    if (on) {
      deck(F, 'grating', x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, y + h + d * 0.08);
      if (F.lod < 2) for (let x = x0 + 1.1; x < x1 - 0.5; x += 1.2) F.beam(key, [x, y + h - 0.06, z0], [x, y + h - 0.06, z1], 0.07, 0.12);
      if (rails) F.railing('rail', [[x0, y + h, z0], [x1, y + h, z0], [x1, y + h, z1], [x0, y + h, z1], [x0, y + h, z0]], { h: 1.08, step: 1.6, r: 0.018, toe: F.lod === 0 });
      if (lamps) bulkhead(F, x0 + 0.12, y + h - 0.7, (z0 + z1) / 2, -PI / 2);
    }
    if (brace) {
      const lo = y + was + (k ? 0 : 0.4), hi = Y - d * 0.4, c = k % 2;
      for (const z of [z0, z1]) F.beam(key, [c ? X(1) : x0, lo, z], [c ? x0 : X(1), hi, z], 0.09, 0.09);
      for (const x of [x0, x1]) F.beam(key, [x, lo, c ? Z(1) : z0], [x, hi, c ? z0 : Z(1)], 0.09, 0.09);
    }
    was = h;
  });
  return F;
}
/** A stair tower: flights that go back and forth in a frame, `w` lanes wide, up to `h`. Its frame is `run + 2.2` along z, `2 w + 0.3` along x, middle at (x, z). */
export function stairTower(F, x, y, z, turn, h, { w = 0.95, run = 3.2, rise = 2.6, key = 'frame' } = {}) {
  return F.at(x, y, z, turn, () => {
    const X = w + 0.15, Zz = run / 2 + 1.1, n = Math.max(1, Math.round(h / rise)), dh = h / n, L = Array.from({ length: n }, (_, i) => dh * (i + 1));
    for (const a of [-X, X]) for (const b of [-Zz, Zz]) { F.box('concrete', 0.5, 0.3, 0.5, a, 0.12, b); hsec(F, key, [a, 0.27, b], [a, h + 1.1, b], 0.2, 0.18); }
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, y0 = dh * i, y1 = dh * (i + 1); stair(F, [s * (w / 2 + 0.05), y0, -s * -run / 2], [s * (w / 2 + 0.05), y1, s * -run / 2], w - 0.08);
      const e = s * -1, a = e > 0 ? run / 2 : -Zz, b = e > 0 ? Zz : -run / 2; deck(F, 'grating', -X, X, a, b, y1); for (const q of [a, b]) F.beam(key, [-X, y1 - 0.08, q], [X, y1 - 0.08, q], 0.08, 0.14); for (const q of [-X, X]) F.beam(key, [q, y1 - 0.08, a], [q, y1 - 0.08, b], 0.08, 0.14);
      F.railing('rail', [[-X, y1, e > 0 ? a : b], [-X, y1, e > 0 ? b : a], [X, y1, e > 0 ? b : a], [X, y1, e > 0 ? a : b]], { h: 1.08, step: 1.3, r: 0.018 });
      for (const q of [-X, X]) F.beam(key, [q, y0 + 0.2, i % 2 ? Zz : -Zz], [q, y1 - 0.1, i % 2 ? -Zz : Zz], 0.06, 0.06);
      bulkhead(F, X - 0.02, y1 + 2.0, e * Zz * 0.98, e > 0 ? PI : 0);
    }
  });
}

/* ------------------------------------------------------------------ machines */

/** An electric motor along x, its shaft end at +x, the axis at height y. */
export function motor(F, x, y, z, r, l, key = 'motorGreen') {
  return F.at(x, y, z, 0, () => {
    F.turned(0, 0, 0, 0, 0, -PI / 2, () => shell(F, key, [[0, l / 2], [r * 0.7, l / 2], [r * 0.9, l / 2 - 0.05], [r * 0.9, -l * 0.28], [r, -l * 0.3], [r, -l / 2 + 0.03], [r * 0.85, -l / 2], [0, -l / 2]].reverse(), 0, 0, 0, 18));
    if (F.lod < 2) for (let i = 0; i < (F.lod ? 8 : 18); i++) { const a = i / (F.lod ? 8 : 18) * TAU; F.turned(0, 0, 0, a, 0, 0, () => F.box(key, l * 0.68, 0.012, r * 0.17, l * 0.07, 0, r * 0.96, 0, 0, 0, 0)); }
    F.box(key, l * 0.3, r * 0.55, r * 0.6, l * 0.05, r * 1.05, 0); for (const s of [-1, 1]) F.box(key, l * 0.5, r * 0.35, 0.07, l * 0.05, -r * 1.05, s * r * 0.62);
    if (!F.lod) for (let k = -2; k <= 2; k++) F.box('darkSteel', 0.008, r * 1.5, 0.02, -l / 2 - 0.004, 0, k * r * 0.24, 0, 0, 0, 0);
  });
}
/**
 * A pump set on its plinth: a finned motor, a guarded coupling, a volute whose discharge goes up, the suction coming in at its nose. Along x, 2.3 m long at s = 1.
 * @returns {{ up: number[], nose: number[] }} the two flanges' faces, in the frame it was built in
 */
export function pumpSet(F, x, y, z, turn = 0, s = 1, { body = 'pumpBlue' } = {}) {
  const r = 0.3 * s, ax = 0.34 + 0.52 * s;
  F.at(x, y, z, turn, () => {
    F.box('concrete', 2.5 * s, 0.3, 1.0 * s, 0, 0.13, 0); F.box('darkSteel', 2.3 * s, 0.1, 0.76 * s, 0, 0.33, 0); if (!F.lod) for (const a of [-1, 1]) for (const b of [-1, 1]) F.cyl('steel', 0.02, 0.02, 0.08, 6, a * 1.05 * s, 0.4, b * 0.32 * s);
    motor(F, -0.62 * s, ax, 0, r * 0.95, 0.95 * s);
    // The coupling's guard, yellow, and the bearing housing on its pedestal.
    F.tube('steel', [-0.15 * s, ax, 0], [0.62 * s, ax, 0], 0.04 * s, 8); F.turned(0.02 * s, ax, 0, 0, 0, PI / 2, () => shell(F, 'rail', [[r * 0.5, -0.13 * s], [r * 0.5, 0.13 * s]], 0, 0, 0, 14)); F.box('rail', 0.26 * s, ax - 0.4 - r * 0.3, 0.02, 0.02 * s, (ax - r * 0.3 + 0.38) / 2, r * 0.42, 0, 0, 0, 0);
    F.tube(body, [0.2 * s, ax, 0], [0.5 * s, ax, 0], r * 0.55, segs(F, 14)); F.box(body, 0.16 * s, ax - 0.38, 0.3 * s, 0.35 * s, (ax + 0.38) / 2, 0);
    // The volute: a flat snail, its throat rising to the discharge.
    F.turned(0.66 * s, ax, 0, 0, 0, PI / 2, () => shell(F, body, [[0.02, 0.17 * s], [r * 0.7, 0.16 * s], [r * 1.15, 0.09 * s], [r * 1.25, 0], [r * 1.15, -0.09 * s], [r * 0.7, -0.16 * s], [0.02, -0.17 * s]].reverse(), 0, 0, 0, 20));
    F.tube(body, [0.66 * s, ax, r * 0.72], [0.66 * s, ax + 0.52 * s, r * 0.4], 0.11 * s, segs(F, 12)); F.tube(body, [0.8 * s, ax, 0], [1.0 * s, ax, 0], 0.13 * s, segs(F, 12));
    for (const q of [-1, 1]) F.box(body, 0.2 * s, ax - r * 0.9 - 0.36, 0.09, 0.66 * s, (ax - r * 0.9 + 0.38) / 2, q * r * 0.8);
  });
  const at = (a, b, c) => { const o = out(turn, c), p = out(turn + PI / 2, a); return [x + o[0] + p[0], y + b, z + o[1] + p[1]]; };
  return { up: at(0.66 * s, ax + 0.52 * s, r * 0.4), nose: at(1.0 * s, ax, 0) };
}
/** A shell-and-tube exchanger along x on two saddles, its axis at height y over `floor`: a bolted channel at one end, a dished cover at the other. */
export function exchanger(F, x, y, z, r, l, { key = 'cladding', floor = null, turn = 0 } = {}) {
  return F.at(x, y, z, turn, () => {
    F.turned(0, 0, 0, 0, 0, -PI / 2, () => { shell(F, key, [[r, -l / 2], [r, l / 2 - 0.02], ...headUp(r, l / 2 - 0.02, 0.5)], 0, 0, 0, 22); shell(F, 'pipeGrey', [[0.01, 0], [r * 0.95, 0], [r * 0.95, 0.8]], 0, l / 2 - l - 0.86, 0, 22); });
    for (const q of [-l / 2 - 0.08, -l / 2 - 0.84]) flange(F, [q, 0, 0], [1, 0, 0], r * 0.92, { pair: q > -l / 2 - 0.2 }); flange(F, [l / 2 - 0.16, 0, 0], [1, 0, 0], r * 0.92, { pair: false });
    for (const [q, s] of [[-l / 2 - 0.45, 1], [-l / 2 - 0.45, -1], [l * 0.28, 1], [-l * 0.3, -1]]) nozzle(F, key, [q, s * r * 0.9, 0], [0, s, 0], r * 0.28, 0.22);
    if (floor !== null) for (const q of [-l * 0.27, l * 0.27]) { const h = y - floor - r * 0.72; F.box('steel', 0.03, h, r * 1.7, q, -r * 0.72 - h / 2, 0, 0, 0, 0, 0); for (const s of [-1, 0, 1]) F.box('steel', 0.2, h, 0.02, q, -r * 0.72 - h / 2, s * r * 0.8, 0, 0, 0, 0); F.box('steel', 0.3, 0.03, r * 1.8, q, floor - y + 0.015, 0, 0, 0, 0, 0); }
  });
}
/** A length of cable tray along x with its cables. */
export function tray(F, x0, x1, y, z, w = 0.4) { for (const s of [-1, 1]) F.box('galv', x1 - x0, 0.09, 0.012, (x0 + x1) / 2, y, z + s * w / 2, 0, 0, 0, 0); if (!F.lod) for (let x = x0 + 0.2; x < x1; x += 0.5) F.box('galv', 0.03, 0.012, w, x, y - 0.035, z, 0, 0, 0, 0); for (let i = 0; i < 5; i++) F.tube('rubber', [x0, y - 0.01 + (i % 2) * 0.014, z - w * 0.36 + i * w * 0.18], [x1, y - 0.01, z - w * 0.36 + i * w * 0.18], 0.02, 4); return F; }
