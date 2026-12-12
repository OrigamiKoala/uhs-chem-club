/**
 * gpu/tsl-lib.js — small TSL functions shared by the ported shaders.
 *
 * Each one is the GLSL function it replaces, line for line, so a ported shader
 * draws what it drew. Names keep the GLSL ones where a file used them.
 */

import {
  Fn, float, vec2, vec3, fract, sin, dot, floor, mix, cross, normalize, max, inverseSqrt,
  dFdx, dFdy, positionView, select, abs, modelWorldMatrix, vec4, normalViewGeometry, cameraViewMatrix, attribute
} from 'three/tsl';

/** fract(sin(dot(p, (17.13, 61.7, 31.9))) * 24634.6345): pbr-kit's world-variation hash. */
export const wvH = Fn(([p]) => fract(sin(dot(p, vec3(17.13, 61.7, 31.9))).mul(24634.6345)));

/** Trilinear value noise on wvH (pbr-kit `wvN`). */
export const wvN = Fn(([p_immutable]) => {
  const p = vec3(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  const a = mix(mix(wvH(i), wvH(i.add(vec3(1, 0, 0))), f.x), mix(wvH(i.add(vec3(0, 1, 0))), wvH(i.add(vec3(1, 1, 0))), f.x), f.y);
  const b = mix(mix(wvH(i.add(vec3(0, 0, 1))), wvH(i.add(vec3(1, 0, 1))), f.x), mix(wvH(i.add(vec3(0, 1, 1))), wvH(i.add(vec3(1, 1, 1))), f.x), f.y);
  return mix(a, b, f.z);
});

/** fract(sin(dot(p, (12.9898, 78.233))) * 43758.5453): the common 2D hash. */
export const hash12 = Fn(([p]) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453)));

/** Smooth 2D value noise on hash12. */
export const noise12 = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(hash12(i), hash12(i.add(vec2(1, 0))), f.x), mix(hash12(i.add(vec2(0, 1))), hash12(i.add(vec2(1, 1))), f.x), f.y);
});

/** A direction in the object's frame carried into the world by the model matrix (GLSL `mat3(modelMatrix) * n`). */
export const transformNormalToWorld = n => modelWorldMatrix.mul(vec4(n, 0.0)).xyz;

/**
 * three's `perturbNormal2Arb` with a uv of our own: a tangent-space normal `mapN` (-1..1, before scale) put on
 * the surface, its frame taken from the screen-space derivatives of `uvNode`. `surfNormal` is the view-space
 * geometry normal; `face` is -1 on a double-sided material's back face (`faceDirection`), as in three's.
 */
export const perturbNormalFromUv = (mapN, normalScale, uvNode, surfNormal, face = float(1.0)) => Fn(() => {
  const N = normalize(surfNormal);
  const q0 = dFdx(positionView);
  const q1 = dFdy(positionView);
  const st0 = dFdx(uvNode);
  const st1 = dFdy(uvNode);
  const q1perp = cross(q1, N);
  const q0perp = cross(N, q0);
  const T = q1perp.mul(st0.x).add(q0perp.mul(st1.x));
  const B = q1perp.mul(st0.y).add(q0perp.mul(st1.y));
  const det = max(dot(T, T), dot(B, B));
  const scale = select(det.equal(0.0), float(0.0), inverseSqrt(det).mul(face));
  const m = vec3(mapN.xy.mul(normalScale), mapN.z);
  return normalize(T.mul(m.x.mul(scale)).add(B.mul(m.y.mul(scale))).add(N.mul(m.z)));
})();

/** The weathering noise Ligar's and Tallow's weather patches share: a hash, its value noise, and three octaves. */
export const weatherHash = Fn(([p]) => fract(sin(dot(p, vec2(41.3, 289.1))).mul(17853.231)))
  .setLayout({ name: 'weatherHash', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const weatherNoise = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(weatherHash(i), weatherHash(i.add(vec2(1.0, 0.0))), f.x),
    mix(weatherHash(i.add(vec2(0.0, 1.0))), weatherHash(i.add(vec2(1.0, 1.0))), f.x), f.y);
}).setLayout({ name: 'weatherNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const weatherFbm = Fn(([p]) => weatherNoise(p).mul(0.55).add(weatherNoise(p.mul(2.3).add(7.1)).mul(0.3)).add(weatherNoise(p.mul(5.1).sub(3.7)).mul(0.15)))
  .setLayout({ name: 'weatherFbm', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

/** `fract(sin(dot(p, (127.1, 311.7))) * 43758.5453)` and its smoothstep value noise: the grime patches' noise. */
export const hash127 = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)))
  .setLayout({ name: 'hash127', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
export const noise127 = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(hash127(i), hash127(i.add(vec2(1.0, 0.0))), f.x), mix(hash127(i.add(vec2(0.0, 1.0))), hash127(i.add(vec2(1.0, 1.0))), f.x), f.y);
}).setLayout({ name: 'noise127', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

/**
 * The surface's world normal (before normal maps), worked out in the fragment stage, as the patches have always
 * read it. (Under r174 `normalWorld` was a varying that broke flat-shaded materials; since r187 `normalWorld` is the
 * normal AFTER the normal map, and the geometry's is `normalViewGeometry`/`normalWorldGeometry`.)
 */
export const surfaceNormalWorld = () => normalize(vec4(normalViewGeometry, 0.0).mul(cameraViewMatrix).xyz);

export { abs };

/**
 * A geometry attribute that may be missing: zero (or `fallback`) where the drawn geometry has none, as a GLSL
 * attribute with no buffer read (0, 0, 0, 1), without three's "attribute not found" warning for each one.
 */
export const optionalAttribute = (name, type, fallback = null) =>
  Fn(builder => (builder.hasGeometryAttribute(name) ? attribute(name, type) : (fallback ?? (type === 'float' ? float(0.0) : type === 'vec2' ? vec2(0.0) : vec3(0.0)))))();
