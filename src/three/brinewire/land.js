/**
 * brinewire/land.js — the country round the barrage: one mesh from the walls' feet to the hills, its shader, and the two sheets of water.
 *
 * Its height is the plan's (`barrage-plan.js`) at the walls and the weathered one (`land-grid.js`) beyond. `land.jpg` carries what the mesh is too
 * coarse for (the slope of every bed and rill, how much sky a spot sees) and what lies where: grass and marsh plants, creeks and wet mud, bare
 * rock. The shader lays three photographed surfaces by it. The copper marsh is ochre grass and red samphire over grey mud; round the lagoon
 * the brine has left a white and green rim.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, positionWorld, cameraPosition, cameraViewMatrix, normalize, cross, dFdx, dFdy, abs, smoothstep, mix, max, clamp, select, length
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { weathered } from './land-grid.js';
import { SKIN_METRES } from './skin.js';
import { kit, landLines } from '../lib/lite.js';
import { LAGOON, BASIN, WALL, WALL_T, YARD_N, YARD_S, APRON, RAMP, OUTFALLS, SPILLWAY } from './barrage-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** The drawn land at (x, z), walls and walks left out: what anything standing in the country stands on. */
export function landAt(plan, x, z) {
  const near = plan.land(x, z), far = Math.max(Math.abs(x), Math.abs(z));
  if (far < 420) return weathered(x, z, near);
  // Out where the mesh is coarse its height is taken over the width of a cell, or the far shore comes out in scallops.
  const w = Math.min(28, (far - 420) * 0.12);
  let s = 0;
  for (const [a, b] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) s += weathered(x + a, z + b, near);
  return s / 5;
}

/** Grid lines along one axis: `fine` apart in the walk, `mid` out to `held`, then widening to the horizon, with every one of `breaks`. */
function lines(lo, hi, a, b, ha, hb, fine, mid, breaks) {
  const s = new Set(breaks.map(v => Math.round(v * 100) / 100)), near = v => { for (const k of s) if (Math.abs(k - v) < 0.2) return true; return false; };
  const more = [];
  for (let v = a; v <= b; v += fine) more.push(v);
  for (let v = b; v <= hb; v += mid) more.push(v);
  for (let v = a; v >= ha; v -= mid) more.push(v);
  for (let v = hb, st = mid; v < hi; st = Math.min(st * 1.1, 40), v += st) more.push(v);
  for (let v = ha, st = mid; v > lo; st = Math.min(st * 1.1, 40), v -= st) more.push(v);
  const out = [...s, ...more.filter(v => !near(v)), lo, hi].filter(v => v >= lo && v <= hi).sort((p, q) => p - q);
  return out.filter((v, i) => !i || v - out[i - 1] > 0.005);
}

/** Is the cell centred at (x, z) drawn by the barrage rather than the ground mesh? */
const built = (plan, x, z) => (x >= WALL.west && x <= WALL.east && z >= WALL.north && z <= WALL.south) || Boolean(plan.volumeAt(x, z) && plan.volumeAt(x, z).kind !== 'pier');

export function buildLandGeometry(field, plan) {
  const br = plan.breaks(), [fine, mid] = kit.lite ? [4, 11] : [2.5, 7];
  // The light grid is coarser but fine for further out: the headlands' cliffs start beside the walk, and what stands on them must not float.
  const [w, e, n, so] = kit.lite ? [-100, 100, -130, 120] : [-60, 60, -110, 100];
  const xs = lines(-900, 900, w, e, -330, 440, fine, mid, br.xs), zs = lines(-900, 900, n, so, -380, 380, fine, mid, br.zs);
  const cut = new Set([...br.xs, ...br.zs].map(v => Math.round(v * 100) / 100)), at = kit.lite ? landLines(xs, zs, { minX: -100, maxX: 100, minZ: -106, maxZ: 100 }, v => !cut.has(v)) : null;
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  const roofedAt = (x, z) => plan.roofed.some(v => x >= v.rect.minX - 1e-6 && x <= v.rect.maxX + 1e-6 && z >= v.rect.minZ - 1e-6 && z <= v.rect.maxZ + 1e-6);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = xs[i], z = zs[j];
    const y = plan.onWalk(x, z) && !roofedAt(x, z) ? field.height(x, z) : landAt(plan, x, z);
    pos.set([x, y, z], k * 3); uv.set([x, z], k * 2);
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (built(plan, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1, H = q => pos[q * 3 + 1];
    if (at) { const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]; for (const [e, f, h] of [[p, r, q], [q, r, s]]) if (e !== f && f !== h && e !== h) idx.push(e, f, h); continue; }
    if (Math.abs(H(a) - H(d)) < Math.abs(H(b) - H(c))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** What land.jpg covers (prep_brinewire_land.py): metres, from X0, Z0. */
const P = 800, X0 = -340, Z0 = -400;

/** The country's shader, on a stock material whose own colour is the mean of what it shows (the light bake and the 3D Off map read it). */
export function landMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x6b6350, roughness: 1, metalness: 0 });
  m.envMapIntensity = 0.9;
  const land = texture(picture('land')), T = Object.fromEntries(['rock', 'turf', 'mud', 'ember:rock'].map(n => [n, { c: texture(picture(`${n}_c`)), n: ['turf', 'ember:rock'].includes(n) ? texture(picture(`${n}_n`)) : null, per: 1 / SKIN_METRES[n] }]));
  let S = null;
  const at = () => S || (S = (() => {
    const W = positionWorld, px = dFdx(W).toVar(), py = dFdy(W).toVar(), gn = normalize(cross(px, py)).toVar('lnG');
    gn.assign(select(gn.y.lessThan(0), gn.negate(), gn));
    const u = W.x.sub(X0).div(P), v = W.z.sub(Z0).div(P);
    const inside = smoothstep(0.0, 0.03, u).mul(smoothstep(1.0, 0.97, u)).mul(smoothstep(0.0, 0.03, v)).mul(smoothstep(1.0, 0.97, v)).toVar();
    const cu = clamp(u, 0.001, 0.999), cv = clamp(v, 0.001, 0.999);
    const hi = land.sample(vec2(cu, float(1).sub(cv.mul(2 / 3)))).rgb.toVar(), lo = land.sample(vec2(cu, float(1 / 3).sub(cv.div(3)))).rgb.toVar();
    const nx = hi.x.mul(2).sub(1), nz = hi.y.mul(2).sub(1), ny = max(float(1).sub(nx.mul(nx)).sub(nz.mul(nz)), 0.02).sqrt();
    const n = normalize(mix(gn, vec3(nx, ny, nz), inside.mul(0.92))).toVar('lnN');
    const n0 = weatherNoise(W.xz.mul(0.045)).toVar(), n1 = weatherNoise(W.xz.mul(0.31).add(5)).toVar(), n2 = weatherNoise(W.xz.mul(1.7).add(9)).toVar();
    const lagoon = smoothstep(WALL.west + 1, WALL.west - 1, W.x), water = mix(float(BASIN.water), float(LAGOON.water), lagoon);
    const over = W.y.sub(water).toVar();
    const farRock = smoothstep(0.80, 0.62, gn.y), farPlant = smoothstep(0.5, 2.5, over).mul(farRock.oneMinus());
    const rock = mix(farRock, lo.z, inside).toVar(), wet = mix(float(0), lo.y, inside).toVar();
    const plant = mix(farPlant, lo.x, inside).mul(smoothstep(0.12, 0.6, over.add(n1.mul(0.4)))).toVar();
    const dist = length(W.sub(cameraPosition)).toVar();
    const near = smoothstep(260, 90, dist), away = smoothstep(120, 420, dist).toVar();
    // Rock is read from the side it faces; what lies flat, from above. A second, larger reading takes over with distance.
    const side = abs(gn.x).greaterThan(abs(gn.z));
    const sideOf = p => select(side, p.zy, p.xy);
    const pick = (t, f, k) => { const a = f(W).mul(t.per * k), dx = f(px).mul(t.per * k), dy = f(py).mul(t.per * k); return [t.c.sample(a).grad(dx, dy).rgb, t.n ? t.n.sample(a).grad(dx, dy).rgb : null]; };
    const top = p => p.xz;
    // (One stage may hold sixteen pictures, shadows and light tables included: the mud wears the turf's relief, the lichen the bare rock's.)
    const [rc] = pick(T.rock, sideOf, 0.5), [rc2, rn2] = pick(T['ember:rock'], sideOf, 0.42), [tc, tn] = pick(T.turf, top, 0.8), [tc2] = pick(T.turf, top, 0.13), [mc] = pick(T.mud, top, 0.7);
    const bed = weatherNoise(vec2(W.y.mul(0.9).add(W.x.mul(0.09)), n0.mul(3))).toVar();
    const [rc0] = pick(T.rock, sideOf, 1.3), [, rn0] = pick(T['ember:rock'], sideOf, 1.9);
    const rockC = mix(mix(rc, rc2.mul(vec3(1.55, 1.62, 1.66)), 0.62), vec3(0.150, 0.138, 0.122), away.mul(0.6)).mul(mix(vec3(1), rc0.mul(6.6), smoothstep(50, 14, dist).mul(0.6))).mul(mix(vec3(0.78, 0.80, 0.86), vec3(1.35, 1.20, 1.0), bed)).toVar();
    // The marsh in its own colours: ochre cord grass, red samphire on the lower ground, grey-green purslane along the creeks.
    const marsh = smoothstep(3.2, 1.4, W.y).mul(lagoon.oneMinus());
    // Far off a picture is only its repeat: its mean, and the drift of the ground, take over.
    const n3 = weatherNoise(W.xz.mul(0.013).add(40)).toVar();
    const turfC = mix(mix(tc, tc2, 0.45), vec3(0.108, 0.098, 0.052).mul(n3.mul(0.7).add(n0.mul(0.4)).add(0.45)), away).toVar();
    const lum = dot3(turfC).toVar();
    const red = smoothstep(0.42, 0.66, n0.mul(0.75).add(n1.mul(0.35)).add(over.mul(-0.10)));
    const marshC = mix(vec3(1.55, 1.18, 0.52), vec3(1.50, 0.52, 0.36), red).toVar();
    marshC.assign(mix(marshC, vec3(0.82, 0.98, 0.62), smoothstep(0.05, 0.4, wet.add(n2.mul(0.1))).mul(0.8)));
    const hillC = mix(vec3(1, 1, 1), vec3(1.12, 0.92, 0.72), smoothstep(0.45, 0.75, n0));
    const plantC = mix(turfC.mul(hillC), marshC.mul(lum.mul(1.25)), marsh).toVar();
    const damp = smoothstep(0.75, 0.1, over).toVar();
    const mudC = mc.mul(mix(vec3(1.15, 1.10, 1.0), vec3(0.52, 0.53, 0.54), max(damp, wet))).toVar();
    // The brine's rim on the lagoon's shore: green where it stands, white where it has dried.
    const rim = lagoon.mul(smoothstep(1.7, 1.1, over.add(n1.mul(0.7)))).toVar();
    // Turf holds on every ledge and in every crack that will take it.
    const k = smoothstep(0.28, 0.72, rock.add(n1.sub(0.5).mul(0.7)).add(n2.sub(0.5).mul(0.35)).sub(smoothstep(0.66, 0.86, gn.y).mul(0.85))).toVar();
    plant.assign(max(plant, smoothstep(2.4, 4.2, over)));      // over the tide's reach everything that is not rock is turf
    const c = mix(mudC, plantC, smoothstep(0.25, 0.6, plant.add(n2.sub(0.5).mul(0.35)))).toVar();
    c.assign(mix(c, rockC, k));
    c.assign(mix(c, mix(vec3(0.62, 0.62, 0.55), vec3(0.16, 0.36, 0.30), smoothstep(1.0, 0.45, over.add(n1.mul(0.4)))), rim.mul(0.72)));
    // How little sky a hollow sees.
    c.mulAssign(mix(float(1), smoothstep(-0.1, 0.95, hi.z), inside.mul(0.85)));
    const t = mix(mix(vec3(0.5, 0.5, 0.9), tn, plant.mul(0.75).add(0.25)), mix(rn2, rn0, smoothstep(40, 10, dist).mul(0.45)), k).toVar();
    return { n, c, t, k, plant, damp, wet, side, near };
  })());
  addPatch(m, {
    key: 'bw-land', share: '',
    setup() { S = null; },
    color: c => vec4(at().c, c.a),
    roughness: () => { const s = at(); return mix(mix(float(0.92), s.t.z, 0.5), 0.32, max(s.damp, s.wet).mul(s.plant.oneMinus()).mul(s.k.oneMinus()).mul(0.8)); },
    normal: () => {
      const s = at(), t = s.t.xy.mul(2).sub(1).mul(s.near.mul(1.6).add(0.15));
      const along = mix(vec3(t.x, 0, t.y), select(s.side, vec3(0, t.y, t.x), vec3(t.x, t.y, 0)), s.k);
      return normalize(cameraViewMatrix.mul(vec4(s.n.add(along), 0)).xyz);
    }
  });
  return m;
}
const dot3 = c => c.r.mul(0.2126).add(c.g.mul(0.7152)).add(c.b.mul(0.0722));

/* ================================================================== water */

/** How white the tideway is worked at (x, z): under each outfall's jet and down its trail, and at the spillway's foot. */
function worked(x, z) {
  let k = 0;
  for (const o of [...OUTFALLS.map(at => ({ x: RAMP.maxX + 3, z: at, w: 3.4, run: 30 })), { x: SPILLWAY.maxX, z: (SPILLWAY.minZ + SPILLWAY.maxZ) / 2, w: 7.5, run: 26 }]) {
    const d = x - o.x;
    if (d < -3) continue;
    const spread = o.w + Math.max(0, d) * 0.20;
    k = Math.max(k, Math.exp(-(((z - o.z) / spread) ** 2)) * (d < 0 ? 1 + d / 3 : Math.exp(-d / o.run)) * 1.05);
  }
  // A little always works along the wall's foot and the quay.
  const wall = Math.min(Math.abs(x - RAMP.maxX - 0.9), z < APRON.maxZ + 6 && x < APRON.maxX + 2 ? Math.abs(z - APRON.maxZ - 0.9) : 99);
  return Math.min(1, Math.max(k, 0.30 * Math.exp(-wall / 1.1), x > 10 && x < 70 && z > -46 && z < 80 ? 0.10 : 0));
}

/**
 * The lagoon's brine and the tideway, two sheets cut so neither lies over a walk, with `aDeep` and `aFoam` at every point: close-meshed by the
 * barrage and along the shores, coarse out in the open.
 */
export function buildWaterGeometry(plan) {
  const sheet = (rects, y, tide) => {
    const pos = [], deep = [], foam = [], idx = [];
    for (const [x0, x1, z0, z1, sx, sz] of rects) {
      const steps = (a, b, s) => { const out = [a]; let v = a; while (v < b - 1e-6) { const d = Math.min(Math.abs(v), 900), st = Math.max(s, s * (1 + Math.max(0, d - 130) / 60)); v = Math.min(b, v + st); if (b - v < st * 0.3) v = b; out.push(v); } return out; };
      const xs = steps(x0, x1, sx), zs = steps(z0, z1, sz), b0 = pos.length / 3;
      for (const z of zs) for (const x of xs) {
        pos.push(x, y, z);
        deep.push(Math.max(0, y - landAt(plan, x, z)));
        foam.push(tide ? worked(x, z) : 0.16 * Math.exp(-Math.max(0, WALL.west - 0.3 - x) / 0.9));
      }
      for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
        const a = b0 + j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1;
        // Where the land stands well over it on every side there is no water to draw.
        if (Math.max(deep[a], deep[b], deep[c], deep[d]) <= 0 && landAt(plan, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2) > y + 0.3) continue;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(deep.flatMap((_, i) => [pos[i * 3] / 14, pos[i * 3 + 2] / 14]), 2));
    g.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1));
    g.setAttribute('aFoam', new THREE.Float32BufferAttribute(foam, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  };
  const wN = YARD_N.minX - WALL_T - 0.3, wS = YARD_S.maxZ + 0.3, xr = RAMP.maxX + 0.9;
  return {
    lagoon: sheet([[-900, wN, -900, 900, 5, 5], [wN, WALL.west - 0.3, YARD_N.maxZ + 0.3, wS + 60, 2.5, 3]], LAGOON.water, false),
    tail: sheet([[APRON.maxX + WALL_T + 0.3, 900, -900, 900, 3, 3], [xr, APRON.maxX + WALL_T + 0.3, APRON.maxZ + 0.9, 200, 1.6, 1.6]], BASIN.water, true)
  };
}
