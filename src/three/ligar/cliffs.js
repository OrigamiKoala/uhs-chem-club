/**
 * ligar/cliffs.js — The colonnade at full height: the three arches, the faces of the two hills, and the cliff to the north with its fall.
 *
 * ALL OF IT IS ONE ROCK. A flow cooled from its top and its floor and cracked into columns that stand upright, shoulder to shoulder, with nothing between
 * them. So an arch here is not a ring of blocks: it is a wall of standing columns the sea or a river has holed, and its roof is their broken undersides.
 * Every column is a real prism (`basalt.js`), broken into drums, its head at its own height, with the rank in front always the more ruined.
 *
 * `cliffRise` is the plateau behind the northern cliff, added to the height field (`terrain.js`): past the walk only, so nothing a player stands on moves.
 */

import * as THREE from 'three';
import { noise2, rng, smoothstep, clamp } from '../erebus/noise.js';
import { RockBuilder, columnCells, prism, rubbleField } from './basalt.js';
import { hillDistance } from './mine-plan.js';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';
import { ligarSkyUniforms, skyLight, lgAir } from './atmosphere.js';
import { Fn, float, vec2, vec3, vec4, uv, positionWorld, cameraPosition, normalize, smoothstep as sstep, mix, max, reflect, clamp as tclamp } from 'three/tsl';

const drums = (c0, c1, rand, a = 1.1, b = 1.5) => { const out = []; let c = c0 + a + rand() * b; while (c < c1 - 0.3) { out.push(c); c += a + rand() * b; } return out; };

/* ================================================================== an arch */

/**
 * A natural arch: a fin of standing columns with a hole worn through it. `R` is where each leg's middle stands, either side of the centre, as the layout
 * and the colliders have it; `ground(x, z)` is the ground's height in its own frame.
 * @returns {{ legHalfX, legHalfZ, crownY }}
 */
export function columnArch(rb, { R = 14, scale = 1, seed = 1, ground = null, t4 = true, pitch = 1.0 } = {}) {
  const rand = rng(seed ^ 0x2f1d), legHalfX = 2.9 * scale, legHalfZ = 4.3 * scale, xi = R - legHalfX, xo = R + legHalfX, H = R * 1.02;
  const under = x => { const t = clamp(Math.abs(x) / xi, 0, 1); return H * Math.pow(1 - Math.pow(t, 2.3), 0.62); };
  const wide = x => { const t = clamp(Math.abs(x) / xi, 0, 1); return (2.7 + 1.6 * t * t) * scale + 0.55 * noise2(x * 0.33 + seed % 97, 2.2); };
  const over = x => { const t = Math.abs(x) / xo; return (H + 5.6 * scale) * (1 - 0.30 * Math.pow(t, 2.6)) + 1.1 * scale * noise2(x * 0.21 + seed % 31, 7.7); };
  const cells = columnCells({ minX: -xo, maxX: xo, minZ: -legHalfZ, maxZ: legHalfZ, pitch: pitch * Math.min(1.1, 0.75 + scale * 0.25), seed: seed ^ 0x99, keep: (x, z) => Math.abs(z) < wide(x) && Math.abs(x) < xo - 0.15 });
  const map = (a, b, c) => [a, c, b];
  for (const cell of cells) {
    const x = cell.cx, z = cell.cz, rim = Math.abs(z) / wide(x), g = ground ? ground(x, z) : 0, leg = Math.abs(x) > xi;
    // The roof: each column has lost its foot at its own height, the outer ones more.
    let c0 = leg ? g - 0.5 : under(x) + (rand() - 0.5) * 0.9 * scale + rim * rim * 0.9 * scale;
    let c1 = over(x) + (rand() - 0.5) * 0.9 * scale - Math.max(0, rim - 0.55) * 3.4 * scale * (0.4 + noise2(x * 0.5, z * 0.5 + seed % 13) + 0.5);
    // The ends step down to the ground: what the weather has already had.
    const end = smoothstep(xo - 2.3 * scale, xo, Math.abs(x)); c1 = c1 * (1 - 0.55 * end * (0.6 + 0.4 * rand()));
    if (!leg && c0 < g + 0.3) c0 = g - 0.5;
    if (c1 < c0 + 0.8 * scale) c1 = c0 + 0.8 * scale;
    const broken = rand() < 0.35, ang = rand() * Math.PI * 2, sl = broken ? 0.15 + rand() * 0.35 : 0;
    prism(rb, cell.poly, c0, c1, map, {
      gap: 0.016, chamfer: 0.04, joints: t4 ? drums(c0, c1, rand, 1.0, 1.7) : [], shift: t4 ? () => [(rand() - 0.5) * 0.05, (rand() - 0.5) * 0.05] : null,
      foot: !leg || c0 > g, crown: broken ? 0 : (rand() - 0.5) * 0.08, tilt: broken ? [Math.cos(ang) * sl, Math.sin(ang) * sl] : null, tone: 0.78 + rand() * 0.36,
      shade: leg ? c => 0.88 + 0.12 * smoothstep(g, g + 1.8, c) : c => 0.86 + 0.14 * smoothstep(c0, c0 + 1.4, c), uvScale: 0.5
    });
  }
  return { legHalfX, legHalfZ, crownY: H + 5.6 * scale };
}

/* ================================================================== the hills' faces */

/**
 * The two flows of a hill as cliffs: ranks of columns round its edge and round its upper step, standing over the sloping ground the height field makes there.
 * `holes` are the cuttings; nothing stands in one or in the lane before it. Inside the hill's ring of colliders, so nobody walks among them.
 */
export function cladHill(rb, hill, { heightAt, holes = [], t4 = true, seed = 1 }) {
  const r = hill.rect, H1 = hill.H * (hill.bench ?? 0.5), rand = rng(seed ^ 0x71c3);
  const clear = (x, z, lane) => holes.every(h => x < h.minX - lane || x > h.maxX + lane || z < h.minZ - 0.55 || z > h.maxZ + 0.55);
  const map = (a, b, c) => [a, c, b];
  const plain = Math.min(heightAt(r.minX - 6, (r.minZ + r.maxZ) / 2), heightAt(r.maxX + 6, (r.minZ + r.maxZ) / 2));
  for (const [lo, hi, pitch, foot, top] of [[-1.6, 3.7, 1.15, 0, H1], [-9.2, -3.7, 1.25, H1, hill.H]]) {
    const cells = columnCells({ minX: r.minX - 5, maxX: r.maxX + 5, minZ: r.minZ - 5, maxZ: r.maxZ + 5, pitch, seed: seed ^ (hi * 1000 | 0), keep: (x, z) => { const d = hillDistance(hill, x, z); return d > lo && d < hi && clear(x, z, foot ? 0.6 : 7); } });
    for (const cell of cells) {
      const x = cell.cx, z = cell.cz, d = hillDistance(hill, x, z), t = (d - lo) / (hi - lo), g = heightAt(x, z);
      const run = noise2(x * 0.16 + seed, z * 0.16 - 3) + 0.5, base = plain + foot;
      // Whole at the back, broken off at the front, in runs.
      let c1 = base + (top - foot) * clamp(1.04 - Math.max(0, t - 0.42 - run * 0.30) * 1.9, 0.1, 1.06) + (rand() - 0.5) * 0.7 + noise2(x * 0.3, z * 0.3) * 0.8;
      c1 = Math.max(c1, g + 0.25 + rand() * 0.5);
      const c0 = Math.min(g, base) - 0.6, broken = rand() < 0.3, ang = rand() * 6.283, sl = broken ? 0.12 + rand() * 0.3 : 0;
      prism(rb, cell.poly, c0, c1, map, {
        gap: 0.016, chamfer: 0.045, joints: t4 && t > 0.25 ? drums(Math.max(c0, g - 0.2), c1, rand, 1.1, 1.9) : [], shift: t4 ? () => [(rand() - 0.5) * 0.05, (rand() - 0.5) * 0.05] : null,
        crown: broken ? 0 : (rand() - 0.5) * 0.08, tilt: broken ? [Math.cos(ang) * sl, Math.sin(ang) * sl] : null, tone: 0.76 + rand() * 0.38, shade: c => 0.88 + 0.12 * smoothstep(g, g + 1.8, c), uvScale: 0.5
      });
    }
  }
}

/* ================================================================== the northern cliff */

/** The cliff's plan, by bearing from the middle of the yard (radians): from `A0` to `A1`, its fall at `FALL`. */
const A0 = -2.66, A1 = -0.98;
export const FALL = { az: -1.655, half: 3.3 };
const RUN = 114;
const wrap = a => (a > Math.PI ? a - 2 * Math.PI : a);
/** How far out the face stands: headlands and a cove, deepest behind the fall. */
export function cliffFront(az) { return 113 + 5.5 * noise2(az * 5.2 + 3, 1.3) + 2.2 * noise2(az * 17, 8.1) + 7.5 * Math.exp(-(((az - FALL.az) / 0.16) ** 2)); }
/** How high it stands there: a wall in the middle, falling away to broken ground at each end. */
export function cliffHeight(az) { const k = smoothstep(A0, A0 + 0.42, az) * smoothstep(A1, A1 - 0.34, az); return k * (27 + 7 * noise2(az * 3.1 + 9, 4.4) + 2.5 * noise2(az * 12, 2)); }
/** What the plateau behind it adds to the ground at (x, z). Nothing inside 104 m. */
export function cliffRise(x, z, r = Math.hypot(x, z)) {
  if (r < 104 || z > 0) return 0;
  const az = Math.atan2(z, x); if (az < A0 || az > A1) return 0;
  const f = cliffFront(az), notch = Math.exp(-(((az - FALL.az) * RUN / 4.2) ** 4)) * 2.4;
  return Math.max(0, cliffHeight(az) - notch) * smoothstep(f + 0.6, f + 4.2, r) + 9 * smoothstep(f + 15, f + 21, r) * smoothstep(A0 + 0.3, A0 + 0.6, az) * smoothstep(A1 - 0.25, A1 - 0.5, az) - cliffHeight(az) * 0.55 * smoothstep(200, 330, r);
}

/** What stops a player at the cliff's foot, short of its broken steps: a chain of circles that leaves no gap. */
export function cliffColliders() {
  const out = [];
  for (let az = A0 - 0.02; az <= A1 + 0.02; az += 2.6 / RUN) { const f = cliffFront(az) - 7.4; out.push({ x: Math.cos(az) * f, z: Math.sin(az) * f, radius: 2.0 }); }
  for (const az of [A0 - 0.02, A1 + 0.02]) for (let f = cliffFront(az) - 5; f < 144; f += 2.6) out.push({ x: Math.cos(az) * f, z: Math.sin(az) * f, radius: 2.0 });
  return out;
}

/** The face, in ranks, and a second, lower one set back behind it. `plain(x, z)` is the ground without the cliff. */
export function buildCliff(rb, { plain, t4 = true }) {
  const rand = rng(0x5cad1), L = (A1 - A0) * RUN;
  const place = (u, v, back) => { const az = A0 + u / RUN, f = cliffFront(az) + v + back; return [Math.cos(az) * f, Math.sin(az) * f, az]; };
  for (const [back, v0, v1, pitch, rise] of [[0, -5.2, 5.4, t4 ? 1.7 : 2.4, 0], [17, -1.2, 4.6, t4 ? 2.3 : 3.2, 1]]) {
    const cells = columnCells({ minX: 0, maxX: L, minZ: v0, maxZ: v1, pitch, seed: 0x77a1 + back });
    for (const cell of cells) {
      const [x, z, az] = place(cell.cx, cell.cz, back), H = cliffHeight(az); if (H < 1.5) continue;
      if (rise && (az < A0 + 0.36 || az > A1 - 0.3)) continue;
      const near = Math.abs((az - FALL.az) * RUN), fr = cliffFront(az) - 7, g = plain(Math.cos(az) * fr, Math.sin(az) * fr), v = cell.cz;
      const run = noise2(cell.cx * 0.085, 5.5 + back) + 0.5, frag = noise2(cell.cx * 0.31, 9.1) * 0.5 + 0.5;
      const foot = rise ? g + H - 3 : g - 1.6; let c1;
      if (rise) c1 = g + H + 9 + (rand() - 0.5) * 1.2 - Math.max(0, -v) * (1.5 + run * 3);
      else if (v > 0.4) c1 = g + H + (rand() - 0.4) * 1.1 + noise2(cell.cx * 0.2, 2) * 1.6;
      else {
        // In front of the face: buttresses a third or two thirds as high, and steps down to the plain.
        const k = -v / 5.2; if (rand() > 1.05 - k * 0.75 + run * 0.3) continue;
        c1 = g + H * clamp((1 - k * 1.35) * (0.55 + run * 0.62), 0.02, 0.96) * (0.72 + 0.4 * frag) + rand() * 1.4;
        if (k > 0.72) c1 = g + 0.6 + rand() * 4 * run;
      }
      // Behind the water the face is hollowed and the lip is cut down.
      if (!rise && near < FALL.half + 1.6) { if (v < 1.4) continue; c1 = g + H - 2.6 - rand() * 0.5; }
      if (c1 < foot + 0.8) c1 = foot + 0.8;
      // The columns lean and bend together, as the cooling front did.
      const lean = 3.4 * noise2(cell.cx * 0.02 + 4, 1.1 + back) + 1.0 * noise2(cell.cx * 0.07, 6), Ht = Math.max(H, 6);
      const map = (a, b, c) => { const t = clamp((c - g) / Ht, 0, 1.2), [px, pz] = place(a + lean * t * t, b, back); return [px, c, pz]; };
      const broken = rand() < 0.4, ang = rand() * 6.283, sl = broken ? 0.12 + rand() * 0.4 : 0, long = c1 - foot;
      prism(rb, cell.poly, foot, c1, map, {
        gap: 0.03, chamfer: 0.07, joints: long > 5 ? drums(foot, c1, rand, t4 ? 2.2 : 5, t4 ? 3.8 : 5) : [], shift: () => [(rand() - 0.5) * 0.11, (rand() - 0.5) * 0.11],
        crown: broken ? 0 : (rand() - 0.5) * 0.14, tilt: broken ? [Math.cos(ang) * sl, Math.sin(ang) * sl] : null, tone: 0.72 + rand() * 0.44, shade: c => 0.86 + 0.14 * smoothstep(g, g + 5, c), uvScale: 0.5
      });
    }
  }
  // What has come down, along the foot.
  for (let i = 0; i < 9; i++) {
    const az = A0 + 0.3 + (A1 - A0 - 0.6) * (i + 0.5) / 9; if (Math.abs(az - FALL.az) * RUN < 10) continue;
    const f = cliffFront(az) - 8, x = Math.cos(az) * f, z = Math.sin(az) * f;
    rubbleField(rb, { count: t4 ? 34 : 12, minX: x - 8, maxX: x + 8, minZ: z - 3.5, maxZ: z + 3.5, avoid: [], y: -0.3, seed: 0x33 + i * 7, scale: 1.9, mound: 0.8, ground: plain, t4 });
  }
}

/* ================================================================== the fall */

/** Falling water, over a mesh whose uv runs in metres: across, and down from the lip. White where it has broken, thin at its edges, always moving. */
function fallingWater() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.name = 'lg-fall';
  addPatch(m, {
    key: 'lg-fall', share: '',
    color: () => Fn(() => {
      const q = uv(), t = ligarSkyUniforms.uLTime, x = q.x, y = q.y;
      const drop = y.mul(0.16).add(1).pow(0.5);        // it stretches as it gains speed
      const a = weatherNoise(vec2(x.mul(2.3), drop.mul(9).sub(t.mul(1.9)))), b = weatherNoise(vec2(x.mul(6.1).add(4), drop.mul(17).sub(t.mul(3.1)))), c = weatherNoise(vec2(x.mul(0.9).add(9), drop.mul(3.5).sub(t.mul(0.9))));
      const body = a.mul(0.45).add(b.mul(0.25)).add(c.mul(0.45));
      const side = sstep(0, 0.9, x.add(c.sub(0.5).mul(1.2))).mul(sstep(6.6, 5.7, x.add(a.sub(0.5).mul(1.2))));
      const alpha = sstep(0.30, 0.72, body.add(sstep(6, 0, y).mul(0.25))).mul(side).mul(0.92).toVar();
      return vec4(mix(vec3(0.42, 0.47, 0.49), vec3(0.86, 0.88, 0.88), sstep(0.35, 0.8, body)), alpha);
    })()
  });
  return m;
}
/** Still water with a light wind on it, showing the sky by how flat the eye looks along it; `foam(P)` is where it is broken white. */
export function poolWater({ deep = [0.010, 0.024, 0.022], foam = null, key = 'lg-pool' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0 });
  m.name = key; m.userData.noWeather = true;
  const P = positionWorld, t = ligarSkyUniforms.uLTime, white = foam ? foam(P, t) : float(0);
  addPatch(m, {
    key,
    color: () => vec4(mix(vec3(...deep), vec3(0.55, 0.58, 0.58), white), 1),
    roughness: () => mix(float(0.08), float(0.7), white),
    indirect: () => ({ specular: float(0) }),
    emissive: () => Fn(() => {
      const V = normalize(cameraPosition.sub(P)), w = P.xz;
      const n = normalize(vec3(weatherNoise(w.mul(3.1).add(t.mul(0.5))).add(weatherNoise(w.mul(8.3).sub(t.mul(0.9))).mul(0.5)).sub(0.75).mul(0.05), 1, weatherNoise(w.mul(3.3).sub(t.mul(0.45)).add(9)).add(weatherNoise(w.mul(7.7).add(t)).mul(0.5)).sub(0.75).mul(0.05)));
      const f = float(0.021).add(float(0.979).mul(float(1).sub(tclamp(V.y, 0, 1)).pow(5))), r = reflect(V.negate(), n), up = normalize(vec3(r.x, max(r.y, 0.03), r.z));
      return mix(lgAir(up).mul(0.35), skyLight(up, 2), sstep(0.10, 0.35, up.y)).mul(f).mul(float(1).sub(white));
    })()
  });
  return m;
}

/** The water over the cliff, the pool it drops into, and where its mist rises. */
export function buildFall(w) {
  const g = new THREE.Group(); g.name = 'the-fall'; g.userData.phys = 'ambient'; g.userData.noMerge = true;
  const az = FALL.az, dir = [Math.cos(az), Math.sin(az)], side = [-dir[1], dir[0]], f = cliffFront(az);
  const at = (a, r) => [dir[0] * r + side[0] * a, dir[1] * r + side[1] * a];
  const [px, pz] = at(0, f - 4), poolY = Math.min(w.surfaceHeight(px, pz), w.surfaceHeight(...at(0, f - 9))) + 0.25, over = back => Math.max(w.surfaceHeight(...at(0, f + back)), w.field.plain(...at(0, f - 7)) + cliffHeight(az) - 2.6) + 0.16, lip = over(1.6);
  // The ribbon: along the top, over the lip, then the curve a thing thrown gently outward falls in. Two sheets, one behind the other.
  const water = w.own(fallingWater()), foot = lip - poolY;
  for (const [push, wide, shift] of [[1, 6.6, 0], [0.55, 5.2, 0.4]]) {
    const pts = [9, 6.5, 5, 4, 3, 2.2].map(b => [b, lip - over(b)]), n = 22; pts.push([1.6, 0]);
    for (let i = 1; i <= n; i++) { const s = i / n; pts.push([1.6 - 2.3 * push * Math.sqrt(s) - 0.4 * s, 0.08 + (foot - 0.05) * s * s * 0.55 + (foot - 0.05) * s * 0.45]); }
    const pos = [], uvs = [], idx = [], cols = 9; let run = 0;
    pts.forEach(([back, down], j) => {
      if (j) run += Math.hypot(back - pts[j - 1][0], down - pts[j - 1][1]);
      for (let i = 0; i < cols; i++) {
        const k = i / (cols - 1), spread = 1 + 0.22 * smoothstep(0, foot, down), a = (k - 0.5) * wide * spread + shift, bulge = Math.sin(k * Math.PI) * 0.45 + noise2(k * 5 + push * 9, down * 0.12) * 0.7 * smoothstep(0, 3, down);
        const [x, z] = at(a, f + back - bulge); pos.push(x, lip - down, z); uvs.push(k * 6.6, run);
      }
    });
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(w.own(geo), water); m.name = 'fall'; m.renderOrder = 2; m.receiveShadow = false; m.userData.noWeather = true; g.add(m);
  }
  // The pool, its edge as uneven as the stones round it.
  const shape = new THREE.Shape(), N = 40;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = 9.5 + 2.6 * noise2(Math.cos(a) * 1.4 + 3, Math.sin(a) * 1.4); const x = Math.cos(a) * r * 1.35, y = Math.sin(a) * r * 0.8; i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
  const pg = new THREE.ShapeGeometry(shape, 1); pg.rotateX(-Math.PI / 2); pg.computeVertexNormals();
  const [cx, cz] = at(0, f - 5.5), hit = at(0, f - 0.9);
  const pool = new THREE.Mesh(w.own(pg), w.own(poolWater({ key: 'lg-plunge', foam: (P, t) => { const d = P.xz.sub(vec2(...hit)).length(); return sstep(6.5, 1.5, d.add(weatherNoise(P.xz.mul(1.3).add(t.mul(0.6))).mul(3))).mul(sstep(0.25, 0.7, weatherNoise(P.xz.mul(4).sub(t.mul(1.3))).add(sstep(4, 1, d)))); } })));
  pool.position.set(cx, poolY, cz); pool.rotation.y = -az - Math.PI / 2; pool.name = 'plunge-pool'; pool.userData.noWeather = true; g.add(pool);
  (w.vents = w.vents || []).push({ x: hit[0], y: poolY + 0.4, z: hit[1], rate: 0.8, size: 0.75, mist: true });
  return g;
}

/* ================================================================== causeways: a field of stepped columns */

/** Low stepped columns, highest in the middle, as the sea leaves them: where nobody has quarried. Every head is a hexagon to look down on. */
export function causeway(rb, { x0, z0, rx, rz, top = 2.6, seed = 1, heightAt, pitch = 0.62, t4 = true, keep = null }) {
  const rand = rng(seed ^ 0x3ab1), map = (a, b, c) => [a, c, b];
  for (const cell of columnCells({ minX: x0 - rx, maxX: x0 + rx, minZ: z0 - rz, maxZ: z0 + rz, pitch: t4 ? pitch : pitch * 1.6, seed, keep: (x, z) => ((x - x0) / rx) ** 2 + ((z - z0) / rz) ** 2 < 1 - 0.18 * noise2(x * 0.4, z * 0.4) && (!keep || keep(x, z)) })) {
    const x = cell.cx, z = cell.cz, d = Math.sqrt(((x - x0) / rx) ** 2 + ((z - z0) / rz) ** 2), g = heightAt(x, z);
    const h = top * Math.pow(Math.max(0, 1 - d), 0.8) * (0.7 + 0.8 * (noise2(x * 0.32 + seed, z * 0.32) + 0.4)), step = Math.max(0.05, Math.round(h / 0.22) * 0.22 + (rand() - 0.5) * 0.05);
    prism(rb, cell.poly, g - 0.35, g + step, map, { gap: 0.014, chamfer: 0.035, joints: step > 0.9 && t4 ? [g + step * (0.4 + rand() * 0.2)] : [], crown: (rand() - 0.6) * 0.06, tone: 0.74 + rand() * 0.42, shade: c => 0.6 + 0.4 * smoothstep(g, g + 0.5, c), uvScale: 0.5 });
  }
}
