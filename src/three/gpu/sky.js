/**
 * gpu/sky.js — the pieces every world's sky dome shares, in TSL.
 *
 * Each world's sky was a `ShaderMaterial` on a back-faced sphere: the vertex shader passed the position on as a
 * direction and pinned the dome to the far plane (`gl_Position.z = gl_Position.w * 0.999999`); the fragment
 * shader evaluated the world's sky function and ended with three's tone mapping and colour-space chunks. This
 * is that material as nodes. The world supplies `sky(dir)`: a vec3 node of the sky colour along the normalised
 * view direction. Tone mapping and sRGB are added by the renderer (gpu/renderer.js) exactly as the chunks did.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, vec4, positionLocal, varying, normalize, cameraProjectionMatrix, modelViewMatrix, uniform, renderGroup, float, vec2,
  vec3, fract, dot, floor, mix
} from 'three/tsl';

/** The direction a sky fragment looks along (the dome's local position, normalised per fragment). */
export const skyDirection = () => normalize(varying(positionLocal, 'vSkyDir'));

/** The dome's vertex position, pinned to the far plane as the GLSL did. */
export const farPlaneVertex = () => Fn(() => {
  const p = cameraProjectionMatrix.mul(modelViewMatrix).mul(vec4(positionLocal, 1.0));
  return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
})();

/**
 * A sky material. `sky` maps a direction node to a vec3 colour node. `opts.toneMapped` (default true) and
 * `opts.raw` (no tone mapping and no sRGB, for a shader that wrote its colour straight out) follow the old
 * material's output chunks. `farPlane` (default true) pins the dome to the far plane.
 */
export function skyMaterial(sky, { side = THREE.BackSide, depthWrite = false, toneMapped = true, raw = false, farPlane = true, transparent = false, alpha = null, name = 'sky' } = {}) {
  const mat = new NodeMaterial();
  mat.name = name;
  mat.side = side;
  mat.depthWrite = depthWrite;
  mat.fog = false;
  mat.lights = false;
  mat.toneMapped = toneMapped;
  mat.transparent = transparent;
  if (raw) mat.userData.rawOutput = true;
  if (farPlane) mat.vertexNode = farPlaneVertex();
  const dir = skyDirection();
  mat.fragmentNode = vec4(sky(dir), alpha === null ? float(1.0) : alpha(dir));
  return mat;
}

/**
 * A set of uniforms as TSL nodes, from `{ name: initialValue }`. Each node has `.value`, so code that set
 * `uniforms.uX.value = ...` on the old `ShaderMaterial` uniforms keeps working unchanged.
 */
export function uniforms(spec) {
  const out = {};
  for (const [k, v] of Object.entries(spec)) out[k] = uniform(v).setGroup(renderGroup);
  return out;
}

/** `p = fract(p * (123.34, 456.21)); p += dot(p, p + 45.32); fract(p.x * p.y)`: the sky files' 2D hash. */
export const skyHash = Fn(([p_immutable]) => {
  const p = vec2(fract(vec2(p_immutable).mul(vec2(123.34, 456.21)))).toVar();
  p.addAssign(dot(p, p.add(45.32)));
  return fract(p.x.mul(p.y));
}).setLayout({ name: 'skyHash', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

/** Smooth value noise on skyHash. */
export const skyNoise = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f = fract(p);
  const u = f.mul(f).mul(f.mul(-2.0).add(3.0));
  return mix(mix(skyHash(i), skyHash(i.add(vec2(1, 0))), u.x), mix(skyHash(i.add(vec2(0, 1))), skyHash(i.add(vec2(1, 1))), u.x), u.y);
}).setLayout({ name: 'skyNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

/**
 * fbm over `noise` with `octaves` octaves: `s += a * noise(p); p = mat2(r0, r1, -r1, r0) * p + shift; a *= 0.5`.
 * GLSL `mat2(a, b, c, d) * p` is column-major: (a*p.x + c*p.y, b*p.x + d*p.y).
 */
export function fbm(noise, p0, { octaves = 4, rot = [1.6, 1.2, -1.2, 1.6], shift = 7.3, gain = 0.5, amp = 0.5 } = {}) {
  let s = float(0.0);
  let p = vec2(p0).toVar();
  let a = amp;
  const [m0, m1, m2, m3] = rot;
  for (let i = 0; i < octaves; i++) {
    s = s.add(noise(p).mul(a));
    p = vec2(p.x.mul(m0).add(p.y.mul(m2)), p.x.mul(m1).add(p.y.mul(m3))).add(shift).toVar();
    a *= gain;
  }
  return s;
}

export { vec3 };
