/**
 * mirrowen/water.js — What lies level at Mirrowen: the black water of the basin, the ice of the canal and the sea, the snow on the setts.
 *
 *   THE WATER     nearly still and very cold. It shows the ships and the quays upside down, drawn again from under it (`gpu/mirror.js`); where there
 *                 is no mirror (a phone) the photographed sky alone. Skim ice, grey and dull, has begun to close it from the quay walls outward.
 *   THE ICE       clear black plates with white fractures in it at two depths, blown bare in lanes, wind-packed snow lying across the rest.
 *   THE PAVING    granite setts under last night's snow. It lies first in the joints; where people and wagons go it is trodden to slush and the
 *                 stones show, wet. Which is where is one small picture of the whole site, worked out from the plan (`siteMap`).
 *   THE DOCK      a wet concrete floor, its puddles frozen.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, attribute, texture, positionWorld, cameraPosition, cameraViewMatrix, normalize, dot, max, mix, smoothstep, clamp, length, reflect, abs
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { mwSkyUniforms, skyLight, mwAir } from './atmosphere.js';

const N = 128;
let rippleTex = null;
/** The ripple: a patch of short-crested waves that tiles, its slopes in R and G (0.5 is level). */
function ripples() {
  if (rippleTex) return rippleTex;
  let s = 29;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const waves = [];
  for (let i = 0; i < 44; i++) {
    const k = 2 + rnd() * 14, a = 0.75 + (rnd() + rnd() + rnd() - 1.5) * 1.3, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), l = Math.hypot(kx, ky);
    if (l) waves.push([kx / l, ky / l, kx, ky, rnd() * 6.283, l ** -0.4]);
  }
  const g = new Float32Array(N * N * 2);
  let m = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let gx = 0, gy = 0;
    for (const [ux, uy, kx, ky, p, w] of waves) { const c = Math.cos((kx * x + ky * y) * 6.28319 / N + p) * w; gx += c * ux; gy += c * uy; }
    g[(y * N + x) * 2] = gx; g[(y * N + x) * 2 + 1] = gy; m = Math.max(m, Math.abs(gx), Math.abs(gy));
  }
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = 128 + g[i * 2] / m * 127; d[i * 4 + 1] = 128 + g[i * 2 + 1] / m * 127; d[i * 4 + 2] = 128; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return (rippleTex = t);
}

const lum = v => dot(v, vec3(0.3, 0.4, 0.3));

/** The basin. The site's picture says in A how near a wall or a hull a place is: 1 at its foot, 0 out in the open. */
export function harbourWater({ mirror = null, site } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0 });
  m.envMapIntensity = 0;
  const wave = texture(ripples()), ice = texture(picture('ice_c')), map = texture(site);
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld.xz, t = mwSkyUniforms.uMwTime;
    const V = cameraPosition.sub(positionWorld).toVar(), far = length(V).toVar('hwFar');
    V.divAssign(far);
    const n0 = weatherNoise(w.mul(0.045).add(5)).toVar(), n1 = weatherNoise(w.mul(0.21).add(31)).toVar(), n2 = weatherNoise(w.mul(0.9).add(vec2(n1, n0).mul(2.0))).toVar();
    // Skim ice: from the walls outward, and in rafts of its own that have drifted together.
    const near = map.sample(w.div(SITE).add(0.5)).a.toVar(), crack = lum(ice.sample(w.div(3.3)).rgb).toVar();
    const cover = near.mul(0.85).add(n0.mul(0.42)).add(n1.mul(0.30)).add(n2.mul(0.13)).toVar();
    const skim = smoothstep(0.86, 0.90, cover).toVar('hwSkim'), rim = smoothstep(0.84, 0.875, cover).mul(float(1).sub(smoothstep(0.885, 0.93, cover))).toVar('hwRim');
    const calm = smoothstep(0.35, 0.75, n0.mul(0.6).add(n1.mul(0.4))).toVar();
    const a = wave.sample(w.div(4.3).add(vec2(t.mul(0.013), t.mul(0.012)))).xy.mul(2).sub(1);
    const b = wave.sample(vec2(w.y.mul(0.8).add(w.x.mul(0.6)), w.y.mul(0.6).sub(w.x.mul(0.8))).div(1.27).add(vec2(t.mul(-0.026), t.mul(0.02)))).xy.mul(2).sub(1);
    const g = a.mul(0.6).add(b.mul(0.4)).mul(mix(float(0.085), float(0.022), calm)).mul(float(1).div(far.mul(0.03).add(1))).mul(float(1).sub(skim.mul(0.96))).add(vec2(crack.sub(0.12), crack.sub(0.12)).mul(skim).mul(0.05)).toVar('hwG');
    const n = normalize(vec3(g.x, 1, g.y)).toVar('hwN');
    const F = float(0.021).add(float(0.979).mul(float(1).sub(clamp(dot(V, n), 0, 1)).pow(5))).toVar('hwF');
    return { w, V, far, g, n, F, skim, rim, crack, n1 };
  })());
  addPatch(m, {
    key: 'mw-water',
    setup() { made = null; },
    color: () => {
      const k = look();
      const deep = mix(vec3(0.0075, 0.021, 0.026), vec3(0.012, 0.034, 0.038), k.n1);
      const sheet = vec3(0.10, 0.145, 0.165).mul(k.n1.mul(0.5).add(0.75)).add(vec3(0.42, 0.50, 0.54).mul(smoothstep(0.14, 0.42, k.crack)).mul(0.5));
      return vec4(mix(mix(deep, sheet, k.skim.mul(0.86)), vec3(0.46, 0.54, 0.58), k.rim.mul(0.55)), 1.0);
    },
    roughness: () => { const k = look(); return mix(float(0.05), float(0.36), k.skim); },
    normal: () => normalize(cameraViewMatrix.mul(vec4(look().n, 0)).xyz),
    // What the water shows is `emissive` below, the ships and the quays in it, and not the sky's plain reflection.
    indirect: () => ({ specular: look().skim.mul(0.3) }),
    emissive: () => {
      const k = look();
      let seen;
      if (mirror) seen = mirror.light(vec2(k.g.x.mul(0.35), k.g.y.mul(0.75)), mix(float(0.3), float(3.4), k.skim).add(smoothstep(20, 90, k.far)));
      else { const r = reflect(k.V.negate(), k.n), up = normalize(vec3(r.x, max(r.y, 0.03), r.z)); seen = mix(mwAir(up), skyLight(up, 3), smoothstep(0.02, 0.2, up.y)); }
      return seen.mul(k.F).mul(float(1).sub(k.skim.mul(0.45)));
    }
  });
  return m;
}

/* ---------------------------------------------------------------- the site's snow, as a picture */

export const SITE = 200;   // metres a side, about the origin
const RES = 400;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** R how trodden a place is, G how much the wheels have cut it, B how shut in by walls (the sky's light it loses), A how near a wall or a hull the water is. */
export function siteMap(plan, { paths = [], ruts = [], shade = () => 1 } = {}) {
  const d = new Uint8Array(RES * RES * 4);
  const near = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const feet = [...plan.groundVols.map(v => v.rect), ...plan.hulls.map(h => h.rect), ...plan.roofedVols.filter(v => v.room).map(v => v.rect)];
  for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) {
    const x = ((i + 0.5) / RES - 0.5) * SITE, z = ((j + 0.5) / RES - 0.5) * SITE, k = (j * RES + i) * 4;
    let tread = 0, rut = 0;
    if (plan.volumeAt(x, z)) {
      for (const p of paths) tread = Math.max(tread, 1 - smooth(p.w * 0.35, p.w * 1.15, near(x, z, p.a, p.b)));
      for (const r of ruts) for (const o of [-r.gauge / 2, r.gauge / 2]) {
        const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), nx = -(r.b[1] - r.a[1]) / L * o, nz = (r.b[0] - r.a[0]) / L * o;
        rut = Math.max(rut, 1 - smooth(0.12, 0.55, near(x, z, [r.a[0] + nx, r.a[1] + nz], [r.b[0] + nx, r.b[1] + nz])));
      }
    }
    d[k] = tread * 255; d[k + 1] = rut * 255; d[k + 2] = shade(x, z) * 255; let off = 99; for (const r of feet) off = Math.min(off, Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ)));
    d[k + 3] = (1 - smooth(0, 9, off)) * 255;
  }
  const t = new THREE.DataTexture(d, RES, RES, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const SNOW = vec3(0.78, 0.815, 0.86);
const snowRelief = (p, k = 1) => { const t = texture(picture('snow_n')); return t.sample(p.div(3.1)).xy.add(t.sample(vec2(p.y, p.x.negate()).div(0.87).add(0.31)).xy).sub(1.0).mul(vec2(0.9, -0.9)).mul(k); };

/** Setts under snow. */
export function pavingMaterial(site) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.userData.skinMean = 0xb4b9be;
  const sc = texture(picture('setts_c')), sn = texture(picture('setts_n')), lc = texture(picture('slush_c')), ln = texture(picture('slush_n')), map = texture(site);
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, w = P.xz;
    const M = map.sample(w.div(SITE).add(0.5)).toVar('pvM');
    const f = weatherFbm(w.mul(0.42)).toVar('pvF'), g = weatherFbm(w.mul(2.7).add(9)).toVar('pvG');
    const c = sc.sample(w.div(2)).rgb.toVar('pvC'), n = sn.sample(w.div(2)).toVar('pvN');
    const slush = lc.sample(w.div(2.3).add(0.4)).rgb.toVar('pvL'), sl = ln.sample(w.div(2.3).add(0.4)).toVar('pvLn');
    // The snow's depth over the stones: a hand deep in the lee, blown thin in lanes, trodden away on the ways.
    const depth = f.mul(1.25).add(0.22).sub(M.r.mul(0.95)).sub(M.g.mul(0.9)).add(g.sub(0.5).mul(0.42)).toVar('pvD');
    const lie = smoothstep(-0.10, 0.16, depth.sub(n.b.mul(0.42))).toVar('pvS');
    const muck = smoothstep(0.60, 0.20, depth).mul(smoothstep(-0.55, 0.05, depth)).toVar('pvK');
    const wet = float(1).sub(smoothstep(-0.1, 0.5, depth)).toVar('pvW');
    const icy = smoothstep(0.62, 0.72, weatherNoise(w.mul(0.6).add(17))).mul(wet).mul(float(1).sub(n.b.mul(0.8))).toVar('pvI');
    return { P, w, M, f, g, c, n, slush, sl, depth, lie, muck, wet, icy };
  })());
  return addPatch(m, {
    key: 'mw-paving',
    setup() { S = null; },
    color: c => {
      const s = at(), stone = s.c.mul(mix(float(1.05), float(0.55), s.wet.mul(0.8)));
      const trod = mix(stone, s.slush.mul(vec3(0.80, 0.83, 0.88)), smoothstep(0.24, 0.42, lum(s.slush).add(s.depth.mul(0.35))).mul(s.muck));
      const snow = SNOW.mul(s.g.mul(0.10).add(0.93)).mul(mix(vec3(0.80, 0.80, 0.80), vec3(1), smoothstep(0.1, 0.5, s.depth)));
      return vec4(mix(mix(trod, vec3(0.20, 0.25, 0.28), s.icy.mul(0.7)), snow, s.lie).mul(s.M.b), c.a);
    },
    roughness: () => { const s = at(); return mix(mix(mix(float(0.88), float(0.42), s.wet.mul(0.7)), float(0.09), s.icy), float(0.92), s.lie); },
    normal: n => {
      const s = at(), a = s.n.xy.mul(2).sub(1).mul(vec2(1.0, -1.0)).mul(1.15), b = s.sl.xy.mul(2).sub(1).mul(vec2(0.9, -0.9)), r = snowRelief(s.w, 0.7);
      const t = mix(mix(a.mul(float(1).sub(s.icy)), b, s.muck.mul(0.7)), r, s.lie);
      return normalize(n.add(cameraViewMatrix.mul(vec4(t.x, 0.0, t.y, 0.0)).xyz));
    }
  });
}

/** The open land and the ice. The mesh's `ice` attribute is 1 on the canal and the sea. */
export function landMaterial(site) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.userData.skinMean = 0xd2dade;
  const ic = texture(picture('ice_c')), rc = texture(picture('rock_c')), rn = texture(picture('rock_n')), map = texture(site);
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, w = P.xz, N = surfaceNormalWorld().toVar('ldN');
    const V = normalize(cameraPosition.sub(P)).toVar('ldV'), far = length(cameraPosition.sub(P)).toVar('ldFar');
    const ice = smoothstep(0.4, 0.6, attribute('ice', 'float')).toVar('ldI');
    const f = weatherFbm(vec2(w.x.mul(0.8).add(w.y.mul(0.6)).mul(0.055), w.y.mul(0.8).sub(w.x.mul(0.6)).mul(0.021)).add(3)).toVar('ldF'), g = weatherFbm(w.mul(0.33)).toVar('ldG'), h = weatherFbm(w.mul(2.2).add(5)).toVar('ldH');
    const M = select01(map.sample(w.div(SITE).add(0.5)).b, w).toVar('ldM');
    // Snow in long drifts across the ice, bare lanes between; on the land it is thin only where the ground is too steep to hold it.
    const drift = smoothstep(0.40, 0.56, f.mul(0.62).add(g.mul(0.34)).add(h.mul(0.10))).toVar();
    // Snow lies on all but the steep, and down the gullies of that; the gullies run with the fall of the slope.
    const gully = weatherFbm(vec2(w.x.add(w.y).mul(0.034), P.y.mul(0.012).add(w.x.sub(w.y).mul(0.013)))).toVar();
    const rock = smoothstep(0.70, 0.52, N.y.add(gully.sub(0.5).mul(0.55)).add(g.sub(0.5).mul(0.22)).add(h.sub(0.5).mul(0.08))).toVar('ldR');
    const lie = mix(float(1).sub(rock), drift, ice).toVar('ldS');
    const top = lum(ic.sample(w.div(4)).rgb).toVar(), in1 = lum(ic.sample(w.sub(V.xz.div(max(V.y, 0.12)).mul(0.22)).mul(0.19).add(0.4)).rgb).toVar();
    const wide = lum(ic.sample(w.div(27)).rgb).toVar();
    const cracks = smoothstep(0.17, 0.44, top).mul(0.5).add(smoothstep(0.16, 0.42, in1).mul(0.35)).add(smoothstep(0.17, 0.40, wide).mul(0.5)).toVar('ldC');
    const face = max(dot(V, N), 0.0);
    const flat = abs(N.y).greaterThan(0.6);
    const q = flat.select(w, P.xy.add(vec2(P.z, 0))).div(6.5);
    return { P, w, N, V, far, ice, rock, lie, cracks, f, g, h, M, F: float(1).sub(face).pow(4).toVar('ldFr'), rc: mix(rc.sample(q).rgb, rc.sample(q.div(11.3).add(0.37)).rgb, smoothstep(40, 170, far)).toVar('ldRc'), rn: rn.sample(q).xy.mul(2).sub(1).toVar('ldRn') };
  })());
  return addPatch(m, {
    key: 'mw-land',
    setup() { S = null; },
    color: c => {
      const s = at();
      const clear = mix(vec3(0.030, 0.085, 0.108), vec3(0.085, 0.19, 0.225), s.g).add(vec3(0.42, 0.56, 0.62).mul(s.cracks).mul(0.6)).add(vec3(0.10, 0.15, 0.17).mul(s.F));
      const stone = s.rc.mul(vec3(0.66, 0.66, 0.68));
      return vec4(mix(mix(stone, clear, s.ice), SNOW.mul(s.h.mul(0.10).add(0.93)), s.lie).mul(s.M), c.a);
    },
    roughness: () => { const s = at(); return mix(mix(float(0.92), float(0.10).add(s.cracks.mul(0.35)).add(smoothstep(30, 160, s.far).mul(0.25)), s.ice), float(0.92), s.lie); },
    normal: n => {
      const s = at(), r = snowRelief(s.w, 0.8), near = float(1).sub(smoothstep(60, 180, s.far).mul(0.8));
      const t = mix(mix(s.rn.mul(1.1), vec2(s.cracks.sub(0.2)).mul(0.05), s.ice), r, s.lie).mul(near);
      return normalize(n.add(cameraViewMatrix.mul(vec4(t.x, 0.0, t.y, 0.0)).xyz));
    }
  });
}
/** Outside the picture there are no walls. */
const select01 = (v, w) => mix(v, float(1), smoothstep(SITE / 2 - 4, SITE / 2 - 1, max(abs(w.x), abs(w.y))));

/** The dry dock's floor: concrete, wet along its drains, the puddles frozen and snow blown into its corners. */
export function dockMaterial(site) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.userData.skinMean = 0x7e8284;
  const fc = texture(picture('floor_c')), fn = texture(picture('floor_n')), lc = texture(picture('slush_c')), map = texture(site);
  let S = null;
  const at = () => S || (S = (() => {
    const w = positionWorld.xz, M = map.sample(w.div(SITE).add(0.5)).toVar('dkM');
    const f = weatherFbm(w.mul(0.31).add(4)).toVar('dkF'), g = weatherFbm(w.mul(2.1)).toVar('dkG');
    const wet = smoothstep(0.42, 0.52, f.add(g.sub(0.5).mul(0.12))).toVar('dkW'), pool = smoothstep(0.55, 0.575, f.add(g.sub(0.5).mul(0.05))).toVar('dkP');
    const snow = smoothstep(0.50, 0.66, float(1).sub(M.b).mul(1.1).add(g.mul(0.35)).add(f.mul(0.15)).sub(M.r.mul(0.3))).mul(float(1).sub(pool)).toVar('dkS');
    return { w, M, g, wet, pool, snow, c: fc.sample(w.div(3)).rgb.toVar('dkC'), n: fn.sample(w.div(3)).toVar('dkN'), l: lum(lc.sample(w.div(2.1)).rgb).toVar('dkL') };
  })());
  return addPatch(m, {
    key: 'mw-dock',
    setup() { S = null; },
    color: c => {
      const s = at(), dry = s.c.mul(vec3(0.95, 0.97, 0.98)).mul(mix(float(1), float(0.5), s.wet));
      const ice = vec3(0.075, 0.105, 0.12).add(vec3(0.30, 0.35, 0.38).mul(smoothstep(0.45, 0.8, s.g)));
      return vec4(mix(mix(dry, ice, s.pool), SNOW.mul(0.94), max(s.snow, smoothstep(0.35, 0.55, s.l).mul(s.wet).mul(0.35).mul(float(1).sub(s.pool)))).mul(s.M.b.mul(0.7).add(0.3)), c.a);
    },
    roughness: () => { const s = at(); return mix(mix(mix(s.n.b, float(0.35), s.wet), float(0.08), s.pool), float(0.92), s.snow); },
    normal: n => { const s = at(), t = mix(s.n.xy.mul(2).sub(1).mul(vec2(1, -1)).mul(float(1).sub(s.pool)), snowRelief(s.w, 0.7), s.snow); return normalize(n.add(cameraViewMatrix.mul(vec4(t.x, 0.0, t.y, 0.0)).xyz)); }
  });
}
