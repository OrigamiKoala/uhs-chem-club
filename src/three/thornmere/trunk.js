/**
 * thornmere/trunk.js — The shapes of wood in Thornmere (the realism pass): a hollow stump's wall, a standing trunk, a root, a
 * fallen trunk's bark. Pure geometry; every function is seeded and deterministic, so the Node checks and the game build the same
 * thing.
 *
 * WHAT REAL BARK DOES AT THIS SIZE. A trunk as wide as a house is not a cylinder: its bark is cut by furrows a hand deep running up
 * the stem, its foot spreads into buttresses where the roots leave it, and a broken top is ragged. Each shape here carries:
 *   - furrows: broad folds and narrower ridges up the stem, no two alike, a few centimetres to ~15 cm deep;
 *   - buttress flare: the radius grows toward the ground over the lowest metre or two, more where a root leaves;
 *   - a ragged top where the stem is broken, a level one where it was cut;
 *   - vertex colour, baked: the foot darker where pitch has soaked up into the wood, the furrows darker than the ridges, the inner
 *     face of a hollow stump darker again (shade and soot). Materials that draw these geometries set `vertexColors`.
 * Uvs are in metres (u round the stem by arc length, v up it), so the photographed bark lies at its real size on every shape.
 */

import * as THREE from 'three';
import { noise3 } from '../ember/kit.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/**
 * Furrow depth at angle `a` (radians round the stem) and height `y`, 0 (groove) to 1 (ridge). Continuous in a and y. No two ridges are one
 * width: the stem is fluted in broad folds, a metre or so across, where the roots' pull runs up it, and each fold carries narrower ridges that
 * run up, lean, join and part. (A cosine round the stem, which this was, reads as corrugated iron.) The bark's own plates are the photograph's.
 */
export function furrow(a, y, r, seed) {
  const c = Math.cos(a) * r, s = Math.sin(a) * r;
  const lean = (noise3(c * 0.5, y * 0.22, s * 0.5, seed ^ 0x19) - 0.5) * 0.9;
  const fold = noise3((c + lean) * 1.15 + 9, y * 0.06, (s - lean) * 1.15, seed);
  const n = noise3((c + lean) * 3.4, y * 0.28, (s - lean) * 3.4 + 5, seed ^ 0x5a);
  const ridge = 1 - Math.abs(2 * n - 1);
  return Math.max(0, Math.min(1, smooth(0.2, 0.8, fold) * 0.6 + Math.pow(ridge, 0.8) * 0.4));
}

function finish(pos, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** A grid of rows × cols vertices, `at(i, j)` → { p:[x,y,z], uv:[u,v], c:number }, stitched into quads. `flip` turns the winding. */
function grid(out, cols, rows, at, flip = false) {
  const base = out.pos.length / 3;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const v = at(i, j);
    out.pos.push(...v.p); out.uv.push(...v.uv); out.col.push(v.c, v.c * 0.97, v.c * 0.93);
  }
  const W = cols + 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1;
    if (flip) out.idx.push(a, b, c, b, d, c); else out.idx.push(a, c, b, b, c, d);
  }
}

/**
 * One piece of a hollow stump's wall: the bark between angles `a0` and `a1` (radians; 0 points along +z, as the stations' `ringAt`
 * measures from the door), in the frame of the room's centre. The wall is `thick` through, centred on `r`, standing from `y0` to
 * `top(a)`. `rows`: how finely it is cut up its height. `flare` (a number, or a function of the angle) is how far the buttresses spread. `capStart`/`capEnd` close the wall's cut ends (the door's jambs). Neighbouring pieces built with the same `seed`, `r`
 * and `top` meet without a step.
 */
export function stumpWall({ r, thick, a0, a1, y0 = -0.3, top, seed = 1, capStart = false, capEnd = false, flare = 0.7, flareH = 1.6, fine = 0.09, rows = 14 }) {
  const out = { pos: [], uv: [], col: [], idx: [] };
  const cols = Math.max(4, Math.ceil(((a1 - a0) * r) / fine));
  const ro = r + thick / 2, ri = r - thick / 2;
  const flareAt = typeof flare === 'function' ? flare : () => flare;
  const A = i => a0 + ((a1 - a0) * i) / cols;
  const H = (a, j) => y0 + ((top(a) - y0) * j) / rows;
  const outer = (a, y) => {
    const f = furrow(a, y, ro, seed);
    const foot = 1 - smooth(0, flareH, y - y0);
    const buttress = noise3(Math.cos(a) * 3.1, 0.5, Math.sin(a) * 3.1, seed ^ 0x77);
    return ro + (f - 0.5) * 0.16 + foot * foot * flareAt(a) * (0.45 + buttress);
  };
  const shade = (a, y, f) => {
    const soak = smooth(y0 + 0.2, y0 + 1.2, y) * 0.45 + 0.55;     // pitch soaked up into the foot
    return Math.min(1, (0.72 + f * 0.28) * soak);
  };
  // Outside face.
  grid(out, cols, rows, (i, j) => {
    const a = A(i), y = H(a, j), rr = outer(a, y), f = furrow(a, y, ro, seed);
    return { p: [Math.sin(a) * rr, y, Math.cos(a) * rr], uv: [a * ro, y], c: shade(a, y, f) };
  }, true);
  // Inside face: smoother (no bark on the heartwood), darker.
  const inner = (a, y) => ri + (noise3(Math.cos(a) * 2, y * 0.6, Math.sin(a) * 2, seed ^ 0x33) - 0.5) * 0.12;
  grid(out, cols, rows, (i, j) => {
    const a = A(i), y = H(a, j), rr = inner(a, y);
    return { p: [Math.sin(a) * rr, y, Math.cos(a) * rr], uv: [a * ri, y], c: 0.5 + smooth(y0, y0 + 3, y) * 0.15 };
  });
  // The broken top: across the wall from outside to inside, a little ragged.
  grid(out, cols, 2, (i, j) => {
    const a = A(i), y = top(a);
    const rr = j === 0 ? outer(a, y) : j === 2 ? inner(a, y) : r + (noise3(a * 7, y, 1, seed) - 0.5) * 0.2;
    const dy = j === 1 ? (noise3(a * 9, 2, y, seed ^ 9) - 0.3) * 0.25 : 0;
    return { p: [Math.sin(a) * rr, y + dy, Math.cos(a) * rr], uv: [a * r, rr], c: 0.8 };
  }, true);
  // The cut ends.
  const cap = (a, flip) => grid(out, 1, rows, (i, j) => {
    const y = H(a, j), rr = i === 0 ? outer(a, y) : inner(a, y);
    return { p: [Math.sin(a) * rr, y, Math.cos(a) * rr], uv: [rr, y], c: 0.62 };
  }, flip);
  if (capStart) cap(a0, false);
  if (capEnd) cap(a1, true);
  return finish(out.pos, out.uv, out.col, out.idx);
}

/**
 * A standing trunk: radius `rb` at the foot to `rt` at height `h`, origin at the middle of its height (as a stock cylinder), so it
 * drops into the place a `CylinderGeometry(rt, rb, h)` stood. Furrowed, flared at the foot, and either cut level (`broken` 0) or
 * broken off raggedly (`broken` = how deep the splinters run, in metres). The top is closed.
 */
export function trunkGeometry(rt, rb, h, { seed = 1, broken = 0, flare = 0.35, flareH = null, rows = null, cols = null, depth = 0.14, bottom = false } = {}) {
  const out = { pos: [], uv: [], col: [], idx: [] };
  const rm = (rt + rb) / 2;
  cols = cols ?? Math.max(24, Math.min(64, Math.round((Math.PI * 2 * rm) / 0.35)));
  if (rm > 0.3) cols = Math.max(18, cols); // fewer, and a thick log's cut end shows its corners
  const R = rows ?? Math.max(6, Math.min(40, Math.round(h / 0.45)));
  const fh = flareH ?? Math.min(h * 0.3, Math.max(0.8, rb * 0.9));
  const y0 = -h / 2;
  const topAt = a => h / 2 - (broken > 0 ? broken * Math.pow(noise3(Math.cos(a) * 2.4, 7, Math.sin(a) * 2.4, seed ^ 0x2b), 1.6) * 1.4 : 0);
  const radius = (a, y) => {
    const t = (y - y0) / h;
    const base = rb + (rt - rb) * t;
    const f = furrow(a, y, base, seed);
    const foot = 1 - smooth(0, fh, y - y0);
    const buttress = noise3(Math.cos(a) * 2.6, 0.5, Math.sin(a) * 2.6, seed ^ 0x77);
    return base * (1 + foot * foot * flare * (0.4 + buttress)) + (f - 0.5) * Math.min(depth, base * 0.12) * 2;
  };
  const W = cols + 1;
  const ring0 = out.pos.length / 3;
  grid(out, cols, R, (i, j) => {
    const a = (i / cols) * Math.PI * 2;
    const ya = y0 + ((topAt(a) - y0) * j) / R;
    const rr = radius(a, ya);
    const f = furrow(a, ya, rr, seed);
    const soak = smooth(y0 + 0.1, y0 + 1.4, ya) * 0.4 + 0.6;
    return { p: [Math.sin(a) * rr, ya, Math.cos(a) * rr], uv: [a * rm, ya - y0], c: Math.min(1, (0.72 + f * 0.28) * soak) };
  }, true);
  // The top: a fan from the rim to a centre a little below the highest splinter (heartwood, paler where cut, dark where rotted).
  const centre = out.pos.length / 3;
  const cy = h / 2 - broken * 0.8;
  out.pos.push(0, cy, 0); out.uv.push(0, 0); out.col.push(broken ? 0.42 : 0.86, broken ? 0.4 : 0.8, broken ? 0.38 : 0.7);
  const rimStart = out.pos.length / 3;
  for (let i = 0; i <= cols; i++) {
    const k = ring0 + R * W + i;
    const x = out.pos[k * 3], y = out.pos[k * 3 + 1], z = out.pos[k * 3 + 2];
    out.pos.push(x, y, z); out.uv.push(x, z); out.col.push(0.7, 0.66, 0.6);
  }
  for (let i = 0; i < cols; i++) out.idx.push(centre, rimStart + i, rimStart + i + 1);
  // The underside (`bottom`), for a stem whose foot is seen from below: the crown over a room, the tree over the root vault.
  if (bottom) {
    const c0 = out.pos.length / 3;
    out.pos.push(0, y0, 0); out.uv.push(0, 0); out.col.push(0.34, 0.32, 0.3);
    const s0 = out.pos.length / 3;
    for (let i = 0; i <= cols; i++) {
      const k = ring0 + i;
      const x = out.pos[k * 3], z = out.pos[k * 3 + 2];
      out.pos.push(x, y0, z); out.uv.push(x, z); out.col.push(0.4, 0.38, 0.35);
    }
    for (let i = 0; i < cols; i++) out.idx.push(c0, s0 + i + 1, s0 + i);
  }
  return finish(out.pos, out.uv, out.col, out.idx);
}

/**
 * A root: a furrowed tube along `points` (host-frame [x,y,z], top first), radius `r0` at the first point to `r1` at the last, the
 * last metre spreading where it enters the ground. Uvs in metres along and round it.
 */
export function rootGeometry(points, r0, r1, { seed = 1, seg = 14, steps = 24 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(steps, false);
  const len = curve.getLength();
  const out = { pos: [], uv: [], col: [], idx: [] };
  const P = new THREE.Vector3(), N = new THREE.Vector3();
  grid(out, seg, steps, (i, j) => {
    const t = j / steps;
    curve.getPointAt(t, P);
    const a = (i / seg) * Math.PI * 2;
    const rr0 = r0 + (r1 - r0) * t;
    const f = furrow(a, t * len, rr0, seed);
    const spread = 1 + Math.pow(smooth(0.8, 1, t), 2) * 0.45;
    const rr = rr0 * spread + (f - 0.5) * Math.min(0.12, rr0 * 0.14);
    N.copy(frames.normals[j]).multiplyScalar(Math.cos(a) * rr).addScaledVector(frames.binormals[j], Math.sin(a) * rr);
    const soak = 1 - smooth(0.82, 1, t) * 0.4;
    return { p: [P.x + N.x, P.y + N.y, P.z + N.z], uv: [a * rr0, t * len], c: Math.min(1, (0.7 + f * 0.3) * soak) };
  }, true);
  return finish(out.pos, out.uv, out.col, out.idx);
}

/**
 * Furrow an open cylinder's bark in place (the fallen trunk's shell): each vertex pushed out along its radius by the furrow at its
 * angle and length, and a colour baked. `axis` is the cylinder's own axis ('y' for a stock CylinderGeometry). `sign` +1 pushes
 * outward (bark), -1 roughens the inside (heartwood, shallower); `inward` keeps every point within the old radius. Adds a colour attribute; uvs are re-laid in metres.
 */
export function furrowCylinder(geo, { seed = 1, sign = 1, depth = 0.14, shade = 1, inward = false, fadeFoot = false } = {}) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.01) { col.set([shade, shade, shade], i * 3); continue; }
    const a = Math.atan2(x, z);
    const f = sign > 0 ? furrow(a, y, r, seed) : noise3(Math.cos(a) * 3, y * 0.5, Math.sin(a) * 3, seed);
    // `inward`: the grooves are cut into the stem and the ridges stand at its old radius, so nothing reaches past the shape it replaces.
    // `fadeFoot` (a shell lying on its side, local +z up): the furrows die out where the shell meets the ground, so its foot
    // stands exactly where the plain shell's did.
    const dd = depth * (fadeFoot ? smooth(2.3, 3.6, z) : 1);
    const k = (r + (inward ? (f - 1) * dd * 2 : (f - 0.5) * dd * 2 * sign)) / r;
    p.setXYZ(i, x * k, y, z * k);
    uv.setXY(i, a * r, y);
    const c = Math.min(1, (0.72 + f * 0.28) * shade);
    col.set([c, c * 0.97, c * 0.93], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * The torn end of a hollow trunk lying along z: from the shell's edge (radius `r` inside, `r + thick` outside, the upper half of a ring) splinters
 * run on by up to `reach` metres, thinning to nothing. Laid with its root at z 0, pointing along +z.
 */
export function tornEnd({ r, thick = 0.8, reach = 2.4, seed = 1, cols = 170, rows = 7 }) {
  const pos = [], uv = [], col = [], idx = [];
  const far = a => { const u = a * r; return 0.25 + reach * (0.55 * noise3(u * 0.35, 1.3, 0, seed) ** 1.6 + 0.45 * noise3(u * 1.5, 7.1, 0, seed + 1) ** 2 + 0.28 * noise3(u * 5.5, 3.7, 0, seed + 2) ** 3); };
  for (let side = 0; side < 2; side++) for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
    const a = Math.PI * i / cols, t = j / rows, L = far(a), z = L * t, ridge = noise3(a * r * 2.2, z * 0.25, side * 5, seed + 3) - 0.5;
    const mid = r + thick * 0.62, half = thick / 2 * (1 - t) ** 0.7 + 0.015, R = mid - thick * 0.12 * (1 - t) + (side ? half : -half) + ridge * 0.16 * (1 - t * 0.6);
    pos.push(-Math.cos(a) * R, Math.sin(a) * R, z); uv.push(a * r, z); const c = 0.55 + 0.4 * (ridge + 0.5); col.push(c, c, c);
  }
  const W = rows + 1, S = (cols + 1) * W;
  for (let side = 0; side < 2; side++) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = side * S + i * W + j, b = a + W; if (side) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  for (let i = 0; i < cols; i++) { const a = i * W + rows, b = a + W; idx.push(a, b, S + a, b, S + b, S + a); }
  return finish(pos, uv, col, idx);
}
