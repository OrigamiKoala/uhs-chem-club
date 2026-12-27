/**
 * surfaces.js — Ligar's weather, applied once to everything that was built.
 *
 * A quarry at the foot of a volcano is not a clean place. Four things happen
 * to every object that stands in it for forty years, and a surface that shows
 * none of them reads as a render:
 *
 *  - ASH settles on whatever faces up — ledges, lids, the tops of drums, the
 *    upper faces of a truss — patchily, thickest where the wind drops it.
 *  - The FOOT is dark: the splash line of every rain, damp for days after,
 *    with grit caked into it. It climbs higher on stone than on steel.
 *  - LICHEN grows on stone that has been left alone (never on steel): orange
 *    crusts and grey-green rosettes, on up-facing and shaded faces.
 *  - IRON WEEPS: water running down a face from every joint and bolt leaves a
 *    rust streak, narrow at the top and fanning below.
 *
 * `applyLigarWeather` patches a MeshStandardMaterial in place (stacked with
 * any other patch through `gpu/patch.js`). It reads the walking surface under every pixel
 * from a baked height texture, so the damp line follows the ground — the
 * plateau, the ramp and the quarry floor alike.
 */

import * as THREE from 'three';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { weatherNoise, weatherFbm, surfaceNormalWorld } from '../gpu/tsl-lib.js';
import {
  Fn, float, vec2, vec3, vec4, texture, uniform, positionWorld, normalize, smoothstep, mix, abs, dot,
  floor, fract, sin, step
} from 'three/tsl';

/** The extent of the ground-height texture the weather shader reads. */
export const GROUND_HALF = 140;

/**
 * The walking surface baked to a half-float texture, so a fragment shader can
 * ask how far above the ground it is. Half floats filter linearly on every
 * WebGL2 device, which an 8-bit encoding of a twenty-metre range would not
 * survive (eight centimetre steps in the damp line).
 */
export function createGroundHeightTexture(heightAt, { n = 320, half = GROUND_HALF } = {}) {
  const data = new Uint16Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) / n * half * 2;
      const z = -half + (j + 0.5) / n * half * 2;
      data[j * n + i] = THREE.DataUtils.toHalfFloat(heightAt(x, z));
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const wN = weatherNoise;
const wF = weatherFbm;

/**
 * Weather a material.
 *
 * @param {THREE.Material} mat a MeshStandardMaterial (anything else is left alone)
 * @param {object} o
 *   ground  — the height texture from `createGroundHeightTexture`
 *   ash     — how much settles on what faces up (0…1)
 *   damp    — how high the dark foot climbs (m)
 *   lichen  — stone only: how much grows (0…1)
 *   weep    — rust streaks down steep faces (0…1)
 */
export function applyLigarWeather(mat, { ground, ash = 0.5, damp = 0.35, lichen = 0, weep = 0.2 } = {}) {
  if (!mat || !mat.isMeshStandardMaterial || mat.userData.ligarWeather) return;
  if (mat.transparent || mat.userData.noWeather) return;
  mat.userData.ligarWeather = true;
  // The amounts are uniforms made once per set of amounts, so every material weathered alike shares one build.
  const { U, share } = sharedUniforms('ligar-weather', [ground || BLANK, ash, damp, lichen, weep], () => ({
    uWGround: texture(ground || BLANK),
    uWHalf: uniform(GROUND_HALF),
    uWAsh: uniform(ash),
    uWDamp: uniform(damp),
    uWLichen: uniform(lichen),
    uWWeep: uniform(weep)
  }));
  let st = null;
  // Worked out once per fragment and read by the colour, roughness and metalness steps.
  const fields = () => st || (st = (() => {
    const vWW = positionWorld;
    const gUv = vWW.xz.add(U.uWHalf).div(U.uWHalf.mul(2.0));
    const g = U.uWGround.sample(gUv).r;
    const above = vWW.y.sub(g).toVar('wAbove');
    const N = normalize(surfaceNormalWorld()).toVar('wNrm');
    const n1 = wF(vWW.xz.mul(1.9).add(vWW.y.mul(1.3))).toVar('wN1');
    const n2 = wF(vec2(vWW.x.add(vWW.z), vWW.y).mul(0.6)).toVar('wN2');
    // Ash on what faces up.
    const up = smoothstep(0.55, 0.92, N.y);
    const wAsh = up.mul(U.uWAsh).mul(smoothstep(0.3, 0.7, n1.add(n2.sub(0.5).mul(0.5)))).toVar('wAsh');
    // The dark foot: the splash line of every rain, with grit caked in.
    const line = U.uWDamp.mul(n2.mul(0.8).add(0.55)).toVar();
    const wDampK = float(1.0).sub(smoothstep(line.mul(0.4), line, above.add(n1.sub(0.5).mul(0.1))))
      .mul(smoothstep(-1.5, -0.1, above.add(1.2))).toVar('wDampK');
    return { vWW, above, N, n1, n2, wAsh, wDampK };
  })());
  addPatch(mat, {
    key: 'ligar-weather',
    share,
    setup() { st = null; },
    color(c) {
      const { vWW, above, N, n1, n2, wAsh, wDampK } = fields();
      const d = c.rgb.toVar('wCol');
      // Iron weep: streaks down steep faces, narrow above, fanning below.
      const steep = float(1.0).sub(abs(N.y));
      const along = dot(vWW.xz, normalize(vec2(N.z.negate(), N.x).add(1e-4)));
      const streak = wN(vec2(along.mul(5.0), vWW.y.mul(0.25).add(n2))).mul(wN(vec2(along.mul(1.7), vWW.y.mul(0.1))));
      const wp = smoothstep(0.42, 0.62, streak).mul(steep).mul(U.uWWeep);
      d.assign(mix(d, d.mul(vec3(1.35, 0.8, 0.55)).add(vec3(0.03, 0.01, 0.0)), wp.mul(0.6)));
      // Lichen: stone only, up-facing and shaded faces, never at the foot.
      const lich = smoothstep(0.64, 0.8, wF(vWW.xz.mul(0.8).add(vWW.y.mul(0.9)).add(3.3))).mul(U.uWLichen)
        .mul(smoothstep(-0.3, 0.3, N.y.add(0.2))).mul(smoothstep(0.3, 0.9, above));
      const lichC = mix(vec3(0.36, 0.14, 0.04), vec3(0.2, 0.21, 0.15), step(0.55, wN(vWW.xz.mul(0.3).add(vWW.y))));
      d.assign(mix(d, lichC, lich.mul(0.7)));
      const ashC = vec3(0.14, 0.118, 0.095).mul(n1.mul(0.3).add(0.85));
      d.assign(mix(d, ashC, wAsh.mul(0.85)));
      d.mulAssign(float(1.0).sub(wDampK.mul(0.45)));
      d.assign(mix(d, vec3(0.05, 0.042, 0.035), wDampK.mul(smoothstep(0.08, 0.0, above)).mul(0.6)));
      return vec4(d, c.a);
    },
    roughness(r) {
      const { wAsh, wDampK } = fields();
      const rr = mix(r, 0.97, wAsh);
      return mix(rr, rr.mul(0.7), wDampK.mul(0.6));
    },
    metalness: m => mix(m, 0.0, fields().wAsh)
  });
  mat.needsUpdate = true;
}

const BLANK = new THREE.Texture();
