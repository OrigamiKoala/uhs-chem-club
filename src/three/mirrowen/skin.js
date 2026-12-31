/**
 * mirrowen/skin.js — Mirrowen's scanned surfaces (`scan/skin.js` says how one is worn), and what one night of frost has put on them.
 *
 *   SNOW     lies on whatever faces up out of doors: a hand deep on a roof, a skin of it on a rail. Nothing under a roof has any (`setShelter`).
 *   RIME     feathers the weather side of what stands up in it.
 *   A HULL   is plate on frames: strakes and butts, the plating dished in between its frames, rust run down from the scuppers, a red foot to the
 *            waterline and a collar of ice where the harbour froze to it.
 *   THE ICE  the Fifth froze is clear and deep: one sees cracks at two depths in it, it goes pale where one looks along it, and the sun comes through.
 */

import * as THREE from 'three';
import {
  Fn, If, Loop, float, vec2, vec3, vec4, uniform, uniformArray, renderGroup, texture, positionWorld, cameraPosition, cameraViewMatrix, normalize, dot, max, abs, pow,
  smoothstep, mix, clamp, fract, sin, select, all, greaterThanEqual, lessThanEqual
} from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { sharedUniforms, addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherFbm, weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { MIRROWEN_SUN, mwAir } from './atmosphere.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  setts: 2, snow: 3, slush: 2, ice: 4, ashlar: 2.5, conc: 2.7, forms: 2, floor: 3, plaster: 2, brick: 2, paint: 2.2, worn: 2.2, rust: 2.2, plate: 2, sheet: 2.7,
  deck: 2, siding: 1.57, grey: 1.5, slate: 3, rock: 2.7, props: 1
};
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  setts: 0x787877, snow: 0xe1e2e6, slush: 0x8a8c8f, ice: 0x415f66, ashlar: 0x757573, conc: 0x868584, forms: 0x6d6e6d, floor: 0x6e6f6d, plaster: 0xc6c5c5,
  brick: 0x62433a, paint: 0xc3c1c0, worn: 0x8d7f78, rust: 0x5f473a, plate: 0x5d5e5f, sheet: 0x7f8080, deck: 0x69645e, siding: 0x5a5149, grey: 0x706c68,
  slate: 0x4e5257, rock: 0x616161, props: 0x5a524a
};

export const wearSkin = wardrobe({ key: 'mw-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/* ---------------------------------------------------------------- under a roof */

const SHELTERS = 24;
const shelter = Array.from({ length: SHELTERS * 2 }, (_, i) => (i < SHELTERS ? new THREE.Vector4(1e6, 1e6, 1e6, 0) : new THREE.Vector4(-1e6, -1e6, -1e6, 0)));
const shelterU = uniformArray(shelter, 'vec4').setGroup(renderGroup);
/**
 * The air under every roof, as boxes `{ min, max, pitch? }`: no snow falls in them. A room open to its rafters gives its roof's `pitch` (metres down for
 * each metre out from the ridge, which runs along x over the box's middle), and its lid slopes with the slates.
 */
export function setShelter(boxes) {
  if (boxes.length > SHELTERS) throw new Error(`${boxes.length} shelters; the snow knows ${SHELTERS}`);
  boxes.forEach((b, i) => { shelter[i].set(...b.min, 0); shelter[SHELTERS + i].set(...b.max, b.pitch ?? 0); });
}
/** 1 in the open, 0 under a roof. */
const openSky = Fn(([p]) => {
  const k = float(1.0).toVar();
  Loop(SHELTERS, ({ i }) => {
    const lo = shelterU.element(i), hi = shelterU.element(i.add(SHELTERS));
    const lid = hi.y.sub(abs(p.z.sub(lo.z.add(hi.z).mul(0.5))).mul(hi.w));
    If(all(greaterThanEqual(p, lo.xyz)).and(all(lessThanEqual(p, hi.xyz))).and(p.y.lessThanEqual(lid)), () => { k.assign(0.0); });
  });
  return k;
});

/* ---------------------------------------------------------------- weather */

/** What rain and years have done to a wall: it drifts lighter and darker over metres (`drift`), and water has run down what stands up (`runs`). */
export function applyWeather(mat, { drift = 0.12, runs = 0 } = {}) {
  if (!mat || mat.userData.weathered) return mat;
  mat.userData.weathered = true;
  const { U: { ud, ur }, share } = sharedUniforms('mw-weather', [drift, runs], () => ({ ud: uniform(drift), ur: uniform(runs) }));
  return addPatch(mat, {
    key: `mw-weather:${runs > 0 ? 1 : 0}`, share,
    color: c => {
      const P = positionWorld, N = abs(surfaceNormalWorld()).toVar('wtN'), a = select(N.x.greaterThan(N.z), P.z, P.x).toVar('wtA');
      const at = select(N.y.greaterThan(0.7), P.xz, vec2(a, P.y));
      const k = weatherNoise(at.mul(0.19).add(3.1)).mul(0.6).add(weatherNoise(at.mul(0.61).add(8.4)).mul(0.4)).sub(0.5).mul(1.7).mul(ud).add(1.0).toVar();
      if (runs > 0) k.mulAssign(float(1.0).sub(smoothstep(0.50, 0.92, weatherNoise(vec2(a.mul(3.1), P.y.mul(0.16).add(4.0))).mul(0.65).add(weatherNoise(vec2(a.mul(8.7), P.y.mul(0.3))).mul(0.35))).mul(ur).mul(smoothstep(0.55, 0.3, N.y))));
      return vec4(c.rgb.mul(k), c.a);
    }
  });
}

/* ---------------------------------------------------------------- snow */

/** New snow's own light: white, very slightly blue in the hollows. */
const SNOW = vec3(0.78, 0.815, 0.86);
/** The relief of wind-packed snow at `p` (metres): the slopes along x and z. */
const snowSlope = p => {
  const t = texture(picture('snow_n'));
  return t.sample(p.div(3.1)).xy.add(t.sample(vec2(p.y, p.x.negate()).div(0.87).add(0.31)).xy).sub(1.0).mul(vec2(0.9, -0.9));
};

/** Where to read a noise on a face: along it and up it, so nothing leans across a wall. */
const across = (p, n, k) => { const a = abs(n); return select(a.y.greaterThan(0.6), p.xz, select(a.x.greaterThan(a.z), vec2(p.z, p.y), vec2(p.x, p.y))).mul(k); };

/** Snow and rime on a material: `amount` 0..1 of cover on what faces up, `rime` on what does not. */
export function applySnow(mat, amount = 1, rime = 0.16) {
  if (!mat || mat.userData.snowed !== undefined) return mat;
  mat.userData.snowed = amount;
  const { U: { uk, ur }, share } = sharedUniforms('mw-snow', [amount, rime], () => ({ uk: uniform(amount), ur: uniform(rime) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, N = surfaceNormalWorld().toVar('snN');
    const n = weatherFbm(across(P, N, 1.9)).toVar('snF');
    const lie = smoothstep(0.52, 0.80, N.y.add(n.sub(0.5).mul(0.42))).mul(uk).toVar('snK');
    const wind = smoothstep(0.35, 0.95, dot(N, vec3(-0.7, 0.15, -0.7)).add(n.sub(0.45))).mul(ur).toVar('snR');
    If(max(lie, wind).greaterThan(0.004), () => { const o = openSky(P).toVar(); lie.mulAssign(o); wind.mulAssign(o); });
    return { P, n, lie, k: max(lie, wind).toVar('snA') };
  })());
  return addPatch(mat, {
    key: 'mw-snow', share,
    setup() { S = null; },
    color: c => { const s = at(); return vec4(mix(c.rgb, SNOW.mul(s.n.mul(0.12).add(0.92)), s.k), c.a); },
    metalness: m => m.mul(float(1.0).sub(at().k)),
    roughness: r => mix(r, 0.92, at().k),
    normal: n => { const s = at(), g = snowSlope(s.P.xz); return normalize(n.add(cameraViewMatrix.mul(vec4(vec3(g.x, 0.0, g.y).mul(s.lie.mul(0.55)), 0.0)).xyz)); }
  });
}

/** Plain deep snow: a drift, a cap on a roof, what the plough has heaped. `dirt` 0..1 greys it, as by a road. */
export function snowMaterial({ dirt = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.92, metalness: 0 });
  let S = null;
  const at = () => S || (S = (() => { const P = positionWorld; return { P, n: weatherFbm(P.xz.mul(1.3).add(P.y.mul(2.1))).toVar('sdF'), g: snowSlope(P.xz.add(P.y.mul(0.6))).toVar('sdG') }; })());
  return addPatch(m, {
    key: 'mw-drift', share: String(dirt),
    setup() { S = null; },
    color: c => { const s = at(); const w = SNOW.mul(s.n.mul(0.14).add(0.92)); return vec4(dirt ? mix(w, vec3(0.20, 0.205, 0.21), smoothstep(0.42, 0.78, s.n).mul(dirt)) : w, c.a); },
    normal: n => { const s = at(); return normalize(n.add(cameraViewMatrix.mul(vec4(vec3(s.g.x, 0.0, s.g.y).mul(0.6), 0.0)).xyz)); }
  });
}

/* ---------------------------------------------------------------- a ship's side */

/**
 * Plate over frames. `foot` the colour under the waterline, `water` its height, `along` the axis the ship lies along ('x' or 'z'), `ice` how thick the
 * collar is, `dock` a ship out of the water (the foot is weeded and dry, there is no collar).
 */
export function applyHull(mat, { foot = 0x5a2a22, water = -2.6, along = 'x', ice = 1, dock = false, rust = 0.6 } = {}) {
  const f = new THREE.Color(foot), { U: { uf, uw, ui, ur }, share } = sharedUniforms('mw-hull', [foot, water, along, ice, dock, rust], () => ({ uf: uniform(new THREE.Vector3(f.r, f.g, f.b)), uw: uniform(water), ui: uniform(ice), ur: uniform(rust) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, a = along === 'x' ? P.x : P.z, y = P.y.sub(uw).toVar('huY');
    const wave = weatherNoise(vec2(a.mul(0.55), P.y.mul(0.3))).toVar('huW');
    const strake = P.y.div(1.62).toVar(), row = strake.floor(), butt = a.div(5.4).add(fract(row.mul(0.5)).mul(1.0));
    const line = (t, w) => { const d = abs(fract(t).sub(0.5)).sub(0.5).negate(); return float(1.0).sub(smoothstep(0.0, w, d)); };
    const seam = max(line(strake, 0.012), line(butt, 0.0035)).toVar('huS');
    // Each plate took the paint a little differently.
    const plate = fract(sin(row.mul(12.99).add(butt.floor().mul(78.23))).mul(43758.5)).toVar('huP');
    const run = weatherNoise(vec2(a.mul(2.6), P.y.mul(0.11).add(3.0))).mul(0.62).add(weatherNoise(vec2(a.mul(9.0), P.y.mul(0.23))).mul(0.38));
    const streak = smoothstep(0.56, 0.86, run).mul(ur).toVar('huR');
    const under = float(1.0).sub(smoothstep(-0.03, 0.03, y.sub(0.62))).toVar('huU');
    const crust = dock ? float(0.0) : float(1.0).sub(smoothstep(0.0, 0.34, y.sub(wave.mul(0.62)).sub(0.10))).mul(ui).toVar('huI');
    const scum = smoothstep(0.55, 0.0, abs(y.sub(0.72))).mul(wave.mul(0.7).add(0.3)).toVar('huM');
    return { a, y, seam, plate, streak, under, crust, scum, wave };
  })());
  return addPatch(mat, {
    key: 'mw-hull', share,
    setup() { S = null; },
    color: c => {
      const s = at(), L = dot(c.rgb, vec3(0.333));
      const side = mix(c.rgb.mul(s.plate.mul(0.16).add(0.92)), vec3(0.17, 0.082, 0.042), s.streak.mul(0.75)).toVar();
      const foot2 = uf.mul(L.mul(1.2).add(0.72)).mul(s.plate.mul(0.2).add(0.86));
      side.assign(mix(side, foot2, s.under));
      side.assign(mix(side, vec3(0.105, 0.10, 0.075), s.scum.mul(0.62)));
      side.mulAssign(float(1.0).sub(s.seam.mul(0.42)));
      return vec4(mix(side, vec3(0.62, 0.72, 0.78), s.crust), c.a);
    },
    roughness: r => { const s = at(); return mix(max(r, s.streak.mul(0.85)), 0.42, s.crust); },
    metalness: m => m.mul(float(1.0).sub(at().crust)),
    normal: n => {
      const s = at(), dish = sin(s.a.mul(8.378)).mul(0.030).add(weatherNoise(vec2(s.a.mul(0.9), s.y.mul(0.8))).sub(0.5).mul(0.05));
      const t = along === 'x' ? vec3(dish, s.seam.mul(-0.12), 0.0) : vec3(0.0, s.seam.mul(-0.12), dish);
      return normalize(n.add(cameraViewMatrix.mul(vec4(t, 0.0)).xyz));
    }
  });
}

/* ---------------------------------------------------------------- the ice the Fifth froze */

const SUN_U = uniform(MIRROWEN_SUN);
/** Clear ice standing in the air. `deep` 0..1 how blue and dark the heart of it is; `snow` how much lies on it. */
export function crystalMaterial({ deep = 0.5, snow = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.28, 0.42, 0.48), roughness: 0.1, metalness: 0 });
  m.envMapIntensity = 1.35;
  const map = texture(picture('ice_c')), nor = texture(picture('ice_n'));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, N = surfaceNormalWorld().toVar('icN'), V = normalize(cameraPosition.sub(P)).toVar('icV');
    const A = abs(N), lay = p => select(A.y.greaterThan(0.72), p.xz, select(A.x.greaterThan(A.z), p.zy, p.xy)).div(3.1);
    const face = clamp(dot(N, V), 0.0, 1.0).toVar('icF');
    const lum = v => dot(v, vec3(0.3, 0.4, 0.3));
    const near = lum(map.sample(lay(P)).rgb).toVar(), in1 = lum(map.sample(lay(P.sub(V.mul(0.42))).mul(0.83).add(0.37)).rgb).toVar(), in2 = lum(map.sample(lay(P.sub(V.mul(1.25))).mul(0.46).add(0.71)).level(1).rgb).toVar();
    const cracks = smoothstep(0.16, 0.42, near).mul(0.55).add(smoothstep(0.15, 0.40, in1).mul(0.36)).add(smoothstep(0.14, 0.36, in2).mul(0.24)).toVar('icC');
    const n = weatherFbm(across(P, N, 1.4)).toVar('icW');
    const open = openSky(P).toVar('icO');
    const lie = smoothstep(0.50, 0.74, N.y.add(n.sub(0.5).mul(0.5))).mul(open).mul(snow).toVar('icS');
    // Frost feathers up from the foot and where the wind has scoured it.
    const frost = smoothstep(0.50, 0.80, n.add(near.mul(0.35))).mul(0.55).toVar('icR');
    return { P, N, V, face, cracks, lie, frost, open, uv: lay(P) };
  })());
  return addPatch(m, {
    key: 'mw-crystal', share: `${deep},${snow}`,
    setup() { S = null; },
    color: c => {
      const s = at(), heart = mix(vec3(0.135, 0.245, 0.29), vec3(0.036, 0.105, 0.145), deep), edge = vec3(0.45, 0.58, 0.64);
      const body = mix(heart, edge, pow(float(1.0).sub(s.face), 1.7).mul(0.8)).add(vec3(0.50, 0.60, 0.65).mul(s.cracks).mul(0.62));
      return vec4(mix(mix(body, vec3(0.62, 0.71, 0.76), s.frost), SNOW, s.lie), c.a);
    },
    roughness: () => { const s = at(); return mix(mix(float(0.075).add(s.cracks.mul(0.22)), float(0.62), s.frost), float(0.92), s.lie); },
    normal: n => {
      const s = at(), t = nor.sample(s.uv).xy.sub(0.5).mul(0.5), A = abs(s.N);
      const along = select(A.y.greaterThan(0.72), vec3(t.x, 0.0, t.y), select(A.x.greaterThan(A.z), vec3(0.0, t.y, t.x), vec3(t.x, t.y, 0.0)));
      return normalize(n.add(cameraViewMatrix.mul(vec4(along, 0.0)).xyz));
    },
    // The sun and the bright sky come through it from behind.
    emissive: () => {
      const s = at(), sun = SUN_U, through = pow(clamp(dot(s.V.negate(), sun), 0.0, 1.0), 3.0).mul(0.55).add(0.10);
      const lit = mwAir(vec3(s.V.x.negate(), 0.12, s.V.z.negate())).mul(vec3(0.16, 0.50, 0.62));
      return lit.mul(through).mul(s.open).mul(float(1.0).sub(s.lie)).mul(float(1.0).sub(s.frost.mul(0.6))).mul(s.cracks.mul(0.5).add(0.6));
    }
  });
}
