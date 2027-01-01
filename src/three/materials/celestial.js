/**
 * celestial.js — Physically lit planets, moons, rings and atmospheres for the canopy vista.
 *
 * Surfaces are generated per-pixel from 3D simplex fbm sampled on the object-space
 * normal, so there is no texture seam, no pole pinch and no resolution ceiling. Every
 * body is lit by one distant sun (`SUN_DIRECTION`) and ignores the cabin lights:
 * night sides are genuinely dark, terminators are soft, and atmospheres only scatter
 * on the day side. Nothing here blooms — the limb glow is a thin exponential falloff.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, If, Discard, uniform, varying, float, vec2, vec3, vec4, normalize, dot, max, mix, smoothstep, pow, abs, sin,
  atan, mod, length, exp, fract, floor, select, positionLocal, normalLocal, modelWorldMatrix, cameraPosition
} from 'three/tsl';
import { snoise, fbm3, ridged3 } from '../gpu/simplex.js';

/** World-space direction toward the system's star (upper right, slightly behind the camera). */
export const SUN_DIRECTION = new THREE.Vector3(1.0, 0.42, 0.3).normalize();
const SUN_COLOR = new THREE.Color('#fff1dc');

// Surface albedo functions. Each receives the unit object-space normal `n` (a vec3 node) and returns
// `{ col, emit }`: linear albedo, plus an emissive term for the rare body that has one (lava).
const SURFACES = {
  desert(n, U, OCT) {
    const p = n.mul(2.1).add(U.uSeed).toVar();
    const warp = fbm3(p.mul(1.3), 4).toVar();
    const land = fbm3(p.add(warp.mul(0.6)), OCT).toVar();
    const detail = fbm3(p.mul(7.0), 4).toVar();
    const lat = n.y;
    // Wind-sorted sand: bands that follow latitude but are bent by the terrain.
    const dunes = sin(lat.mul(26.0).add(warp.mul(7.0)).add(detail.mul(2.0))).mul(0.5).add(0.5);
    const col = mix(U.uColorA, U.uColorB, smoothstep(-0.2, 0.5, land).mul(0.7).add(dunes.mul(0.18))).toVar();
    // Exposed rock plateaus and escarpments.
    const rock = smoothstep(0.12, 0.34, land.add(detail.mul(0.12)));
    const scarp = ridged3(p.mul(3.0), 5);
    col.assign(mix(col, U.uColorC.mul(scarp.mul(0.35).add(0.75)), rock.mul(0.85)));
    // Dry basins and pale salt pans.
    const basin = float(1.0).sub(smoothstep(-0.42, -0.2, land)).toVar();
    const salt = smoothstep(0.1, 0.35, detail).mul(basin);
    col.assign(mix(col, U.uColorD, basin.mul(0.55)));
    col.assign(mix(col, vec3(0.62, 0.58, 0.52), salt.mul(0.45)));
    // Thin polar frost.
    const cap = smoothstep(0.84, 0.93, abs(lat).add(detail.mul(0.06)));
    col.assign(mix(col, vec3(0.72, 0.7, 0.68), cap.mul(0.75)));
    return { col: col.mul(detail.mul(0.2).add(0.9)), emit: vec3(0.0) };
  },
  gas(n, U, OCT) {
    const lat = n.y;
    const lon = atan(n.z, n.x);
    // Zonal flow: noise stretched along longitude, then used to shear the bands.
    const q = vec3(n.x.mul(2.2), n.y.mul(11.0), n.z.mul(2.2)).add(U.uSeed).toVar();
    const shear = fbm3(q.add(fbm3(q.mul(1.7), 3).mul(1.2)), OCT);
    const b = lat.mul(13.0).add(shear.mul(2.2)).toVar();
    const bands = sin(b).mul(0.5).add(0.5);
    const bands2 = sin(b.mul(2.3).add(1.7)).mul(0.5).add(0.5);
    const col = mix(U.uColorA, U.uColorB, bands).toVar();
    col.assign(mix(col, U.uColorC, smoothstep(0.55, 0.95, bands2).mul(0.55)));
    const fine = fbm3(vec3(n.x.mul(9.0), n.y.mul(70.0), n.z.mul(9.0)).add(U.uSeed), 4);
    col.mulAssign(fine.mul(0.2).add(0.9));
    // One long-lived storm, elongated east-west, with a curled collar.
    const dl = mod(lon.sub(0.9).add(3.14159265), 6.2831853).sub(3.14159265);
    const sd = vec2(dl.mul(0.55), lat.add(0.32).mul(1.6)).toVar();
    const r = length(sd).toVar();
    const swirl = snoise(vec3(sd.mul(18.0).add(r.mul(12.0)), 1.3));
    const storm = float(1.0).sub(smoothstep(0.05, swirl.mul(0.01).add(0.11), r));
    const collar = smoothstep(0.08, 0.11, r).mul(float(1.0).sub(smoothstep(0.11, 0.16, r)));
    col.assign(mix(col, U.uColorD, storm.mul(0.85)));
    col.assign(mix(col, U.uColorA.mul(1.1), collar.mul(0.4)));
    // Hazy, darker poles.
    col.mulAssign(mix(1.0, 0.6, smoothstep(0.62, 0.96, abs(lat))));
    return { col, emit: vec3(0.0) };
  },
  ice(n, U, OCT) {
    const p = n.mul(2.4).add(U.uSeed).toVar();
    const base = fbm3(p, OCT).toVar();
    const col = mix(U.uColorA, U.uColorB, smoothstep(-0.3, 0.4, base)).toVar();
    // Tidal fracture lines.
    const crack = float(1.0).sub(smoothstep(0.0, 0.035, abs(snoise(p.mul(3.2).add(base)))));
    const crack2 = float(1.0).sub(smoothstep(0.0, 0.02, abs(snoise(p.mul(7.5)))));
    col.assign(mix(col, U.uColorC, max(crack.mul(0.7), crack2.mul(0.4))));
    return { col, emit: vec3(0.0) };
  },
  volcanic(n, U, OCT) {
    const p = n.mul(2.6).add(U.uSeed).toVar();
    const base = fbm3(p, OCT).toVar();
    const ridge = ridged3(p.mul(2.0), 5).toVar();
    const col = mix(U.uColorA, U.uColorB, smoothstep(-0.3, 0.3, base)).toVar();
    // Sulphur deposits.
    const sulphur = smoothstep(0.25, 0.5, fbm3(p.mul(1.6).add(4.0), 4));
    col.assign(mix(col, U.uColorC, sulphur.mul(0.5)));
    col.mulAssign(ridge.mul(0.3).add(0.75));
    // Active vents: tiny, dim, only really visible on the night side.
    const vent = smoothstep(0.78, 0.9, ridge.add(base.mul(0.2)));
    return { col, emit: U.uColorD.mul(vent).mul(0.6) };
  },
  // Green country under broken cloud: A woodland, B grass, C bare high ground, D cloud.
  temperate(n, U, OCT) {
    const p = n.mul(2.3).add(U.uSeed).toVar();
    const land = fbm3(p, OCT).toVar();
    const detail = fbm3(p.mul(6.5), 4).toVar();
    // Woods stand in the low ground and thin out into grass.
    const col = mix(U.uColorA, U.uColorB, smoothstep(-0.25, 0.25, land.add(detail.mul(0.25)))).toVar();
    const ridge = ridged3(p.mul(2.6), 5);
    col.assign(mix(col, U.uColorC.mul(ridge.mul(0.3).add(0.75)), smoothstep(0.2, 0.45, land.add(detail.mul(0.1))).mul(0.8)));
    col.mulAssign(detail.mul(0.25).add(0.9));
    // Cloud drawn out along the latitudes and curled by the weather.
    const q = vec3(n.x.mul(2.4), n.y.mul(4.6), n.z.mul(2.4)).add(U.uSeed.yzx).toVar();
    const cloud = fbm3(q.add(fbm3(q.mul(1.6), 3).mul(0.7)), OCT);
    col.assign(mix(col, U.uColorD, smoothstep(0.08, 0.42, cloud).mul(0.8)));
    return { col, emit: vec3(0.0) };
  }
};

/** The surfaces a planet can have. */
export const PLANET_KINDS = Object.freeze(Object.keys(SURFACES));

const toLinear = (hex) => new THREE.Color(hex);

/**
 * A celestial material's final colour can be put behind a world's air: `veilCelestial(mat, (color, worldPos) =>
 * color)` replaces what the fragment writes with what the function returns (the GLSL versions edited the
 * shader text where it wrote `gl_FragColor`). The alpha is kept.
 */
export function veilCelestial(mat, fn) {
  const c = mat.userData.__celestial;
  if (!c) throw new Error('veilCelestial: not a celestial material');
  mat.fragmentNode = vec4(fn(c.color, c.worldPos), c.alpha);
  mat.needsUpdate = true;
  return mat;
}

function celestialMaterial({ color, alpha, worldPos, uniforms: U, ...params }) {
  const mat = new NodeMaterial();
  Object.assign(mat, { fog: false, lights: false }, params);
  mat.uniforms = U;
  // Kept off userData's JSON copy: a clone is a fresh call, never Material.clone.
  Object.defineProperty(mat.userData, '__celestial', { value: { color, alpha, worldPos }, enumerable: false });
  mat.fragmentNode = vec4(color, alpha);
  return mat;
}

/**
 * @param {'desert'|'gas'|'ice'|'volcanic'|'temperate'} kind
 * @param {object} opts colors: [a,b,c,d] sRGB hex; atmo: sRGB hex; atmoStrength 0–1; seed; octaves
 */
export function createPlanetMaterial(kind, opts = {}) {
  // Said here, by name: inside the shader it is only logged, and the planet is drawn with no surface.
  if (!SURFACES[kind]) throw new Error(`createPlanetMaterial: no surface called "${kind}" (${PLANET_KINDS.join(', ')})`);
  const [a, b, c, d] = opts.colors;
  const OCT = opts.octaves ?? 6;
  const U = {
    uSunDir: uniform(SUN_DIRECTION),
    uSunColor: uniform(SUN_COLOR),
    uSeed: uniform(new THREE.Vector3(...(opts.seed ?? [0, 0, 0]))),
    uColorA: uniform(toLinear(a)),
    uColorB: uniform(toLinear(b)),
    uColorC: uniform(toLinear(c)),
    uColorD: uniform(toLinear(d)),
    uAtmoColor: uniform(toLinear(opts.atmo ?? '#000000')),
    uAtmoStrength: uniform(opts.atmoStrength ?? 0)
  };
  const vObjNormal = varying(normalize(positionLocal), 'vObjNormal');
  const vWorldNormal = varying(normalize(modelWorldMatrix.mul(vec4(normalLocal, 0.0)).xyz), 'vWorldNormal');
  const vWorldPos = varying(modelWorldMatrix.mul(vec4(positionLocal, 1.0)).xyz, 'vWorldPos');
  const color = Fn(() => {
    const n = normalize(vObjNormal);
    const N = normalize(vWorldNormal);
    const V = normalize(cameraPosition.sub(vWorldPos));
    const { col: albedo, emit } = SURFACES[kind](n, U, OCT);
    const ndl = dot(N, U.uSunDir).toVar();
    // Lambert with a slightly softened terminator (penumbra of a real star + atmosphere).
    const soft = smoothstep(-0.04, 0.12, ndl);
    const diffuse = soft.mul(max(ndl, 0.0)).add(soft.mul(0.02));
    const col = albedo.mul(U.uSunColor).mul(diffuse).mul(1.6).toVar();
    // Limb: atmosphere thickens toward the edge of the disk, day side only.
    const ndv = max(dot(N, V), 0.0);
    const limb = pow(float(1.0).sub(ndv), 3.0);
    const dayside = smoothstep(-0.25, 0.35, ndl);
    col.assign(mix(col, U.uAtmoColor.mul(dayside).mul(1.4), limb.mul(U.uAtmoStrength)));
    // Faint twilight scatter just past the terminator.
    col.addAssign(U.uAtmoColor.mul(U.uAtmoStrength).mul(0.05).mul(float(1.0).sub(smoothstep(0.0, 0.2, abs(ndl.add(0.05))))));
    // Emissive only reads where the sun isn't.
    col.addAssign(emit.mul(float(1.0).sub(smoothstep(-0.1, 0.2, ndl))));
    return col;
  })();
  return celestialMaterial({ color, alpha: float(1.0), worldPos: vWorldPos, uniforms: U });
}

/**
 * A thin scattering shell outside the planet. Brightness follows the column density of
 * an exponential atmosphere along the view ray, and only where that ray grazes the day side.
 */
export function createAtmosphereShell(radius, center, { color, strength = 1, scaleHeight = 0.018 } = {}) {
  const outer = radius * 1.07;
  const U = {
    uCenter: uniform(center.clone()),
    uRadius: uniform(radius),
    uScaleHeight: uniform(radius * scaleHeight),
    uSunDir: uniform(SUN_DIRECTION),
    uColor: uniform(toLinear(color)),
    uStrength: uniform(strength)
  };
  const vWorldPos = varying(modelWorldMatrix.mul(vec4(positionLocal, 1.0)).xyz, 'vWorldPos');
  const out = Fn(() => {
    const rd = normalize(vWorldPos.sub(cameraPosition));
    const t = dot(U.uCenter.sub(cameraPosition), rd);
    const closest = cameraPosition.add(rd.mul(t)).toVar();
    const h = length(closest.sub(U.uCenter)).toVar();
    If(h.lessThan(U.uRadius), () => { Discard(); }); // the planet itself covers this pixel
    const density = exp(h.sub(U.uRadius).negate().div(U.uScaleHeight));
    const sun = smoothstep(-0.35, 0.45, dot(normalize(closest.sub(U.uCenter)), U.uSunDir));
    return U.uColor.mul(density.mul(sun).mul(U.uStrength));
  })();
  const mat = celestialMaterial({
    color: out, alpha: float(1.0), worldPos: vWorldPos, uniforms: U,
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(outer, 64, 32), mat);
  mesh.position.copy(center);
  return mesh;
}

const ringHash = x => fract(sin(x.mul(127.1)).mul(43758.5453));
const ringNoise = Fn(([x]) => {
  const i = floor(x);
  const f = fract(x);
  return mix(ringHash(i), ringHash(i.add(1.0)), f.mul(f).mul(f.mul(-2.0).add(3.0)));
}).setLayout({ name: 'ringNoise', type: 'float', inputs: [{ name: 'x', type: 'float' }] });

/**
 * Ring system in the XY plane of the mesh. Density is built from layered 1D noise with a
 * clear main gap; the planet casts a hard-edged shadow across it.
 */
export function createRingMaterial({ inner, outer, planetCenter, planetRadius, colors }) {
  const U = {
    uInner: uniform(inner),
    uOuter: uniform(outer),
    uPlanetCenter: uniform(planetCenter.clone()),
    uPlanetRadius: uniform(planetRadius),
    uSunDir: uniform(SUN_DIRECTION),
    uSunColor: uniform(SUN_COLOR),
    uColorA: uniform(toLinear(colors[0])),
    uColorB: uniform(toLinear(colors[1]))
  };
  const vLocal = varying(positionLocal.xy, 'vLocal');
  const vWorldPos = varying(modelWorldMatrix.mul(vec4(positionLocal, 1.0)).xyz, 'vWorldPos');
  const vWorldNormal = varying(normalize(modelWorldMatrix.mul(vec4(0.0, 0.0, 1.0, 0.0)).xyz), 'vWorldNormal');
  const r = float(0).toVar('ringR');
  const density = float(0).toVar('ringDensity');
  const color = Fn(() => {
    r.assign(length(vLocal).sub(U.uInner).div(U.uOuter.sub(U.uInner)));
    If(r.lessThan(0.0).or(r.greaterThan(1.0)), () => { Discard(); });
    const d = ringNoise(r.mul(40.0)).mul(0.45).add(ringNoise(r.mul(160.0)).mul(0.3)).add(ringNoise(r.mul(600.0)).mul(0.25));
    density.assign(smoothstep(0.2, 0.75, d));
    density.mulAssign(smoothstep(0.0, 0.06, r).mul(float(1.0).sub(smoothstep(0.88, 1.0, r))));
    density.mulAssign(float(1.0).sub(float(1.0).sub(smoothstep(0.0, 0.025, abs(r.sub(0.6)))).mul(0.95))); // main gap
    density.mulAssign(mix(0.45, 1.0, smoothstep(0.1, 0.5, r)));                                      // sparse inner ring
    const col = mix(U.uColorA, U.uColorB, ringNoise(r.mul(25.0).add(3.0)));
    // Rings are lit through as well as on: forward-scatter keeps the unlit face from going black.
    const face = abs(dot(normalize(vWorldNormal), U.uSunDir));
    const light = face.mul(0.75).add(0.25);
    // Planet shadow.
    const toC = U.uPlanetCenter.sub(vWorldPos).toVar();
    const along = dot(toC, U.uSunDir).toVar();
    const perp = length(toC.sub(U.uSunDir.mul(along)));
    const shadow = select(along.greaterThan(0.0), smoothstep(U.uPlanetRadius.mul(0.97), U.uPlanetRadius.mul(1.02), perp), float(1.0));
    return col.mul(U.uSunColor).mul(light).mul(shadow).mul(1.3);
  })();
  return celestialMaterial({
    color, alpha: density.mul(0.9), worldPos: vWorldPos, uniforms: U,
    side: THREE.DoubleSide, transparent: true, depthWrite: false
  });
}

/**
 * Irregular rock: a subdivided icosahedron pushed around by a few random sine fields,
 * then squashed. No two are alike.
 */
export function createAsteroidGeometry(size, rand = Math.random) {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  const waves = Array.from({ length: 6 }, (_, k) => ({
    dir: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
    freq: 1.5 + rand() * 2.5 * (k + 1),
    amp: 0.22 / (k + 1),
    phase: rand() * Math.PI * 2
  }));
  const stretch = new THREE.Vector3(0.8 + rand() * 0.6, 0.55 + rand() * 0.35, 0.7 + rand() * 0.4);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let d = 1;
    for (const w of waves) d += w.amp * Math.sin(v.dot(w.dir) * w.freq + w.phase);
    v.multiplyScalar(d).multiply(stretch).multiplyScalar(size);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
