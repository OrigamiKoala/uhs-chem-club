/**
 * surfaces.js — Ligar's weather, applied once to everything that was built.
 *
 * An hour after rain, forty years into the work, four things show on every object:
 *
 *  - WATER lies on what faces the sky and darkens it, and runs have dried down the steep faces under it.
 *  - The FOOT is dark: the splash line of every rain, climbing higher on stone than on steel.
 *  - MOSS and pale crusts grow on stone that is left alone, on ledges and tops and in the clefts. Never on steel, never under a hill.
 *  - GRIT, black and fine, has settled in what holds still.
 *
 * `applyLigarWeather` patches a MeshStandardMaterial in place (stacked with
 * any other patch through `gpu/patch.js`). It reads the walking surface under every pixel
 * from a baked height texture, so the damp line follows the ground — the
 * plateau, the ramp and the quarry floor alike.
 */

import * as THREE from 'three';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { weatherNoise, weatherFbm, surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { float, vec2, vec3, vec4, texture, uniform, positionWorld, normalize, smoothstep, mix, abs, max, select } from 'three/tsl';
import { picture } from './pictures.js';
import { ligarCover } from './atmosphere.js';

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
 * Weather a material: what an hour of rain and forty years of Ligar have done to it.
 *
 * @param {THREE.Material} mat a MeshStandardMaterial (anything else is left alone)
 * @param {object} o
 *   ground  — the height texture from `createGroundHeightTexture`
 *   ash     — how much grit lies on what faces up (0…1)
 *   damp    — how high the dark, splashed foot climbs (m)
 *   lichen  — stone only: how much moss and lichen grows (0…1)
 *   weep    — dark runs down steep faces, rust-coloured on metal (0…1)
 *   wet     — how wet what faces the sky is (0…1); nothing under a hill is
 */
export function applyLigarWeather(mat, { ground, ash = 0.15, damp = 0.35, lichen = 0, weep = 0.2, wet = 0.8 } = {}) {
  if (!mat || !mat.isMeshStandardMaterial || mat.userData.ligarWeather) return;
  if (mat.transparent || mat.userData.noWeather) return;
  mat.userData.ligarWeather = true;
  const grown = lichen > 0;
  // The amounts are uniforms made once per set of amounts, so every material weathered alike shares one build.
  const { U, share } = sharedUniforms('ligar-weather', [ground || BLANK, ash, damp, lichen, weep, wet], () => ({
    ground: texture(ground || BLANK), half: uniform(GROUND_HALF),
    ash: uniform(ash), damp: uniform(damp), lichen: uniform(lichen), weep: uniform(weep), wet: uniform(wet),
    ...(grown ? { moss: texture(picture('moss_c')) } : {})
  }));
  let S = null;
  // Worked out once per fragment and read by the colour, roughness and metalness steps.
  const fields = () => S || (S = (() => {
    const P = positionWorld, N = normalize(surfaceNormalWorld()).toVar('wNrm'), A = abs(N).toVar('wAbs');
    const above = P.y.sub(U.ground.sample(P.xz.add(U.half).div(U.half.mul(2.0))).r).toVar('wAbove');
    const flat = select(A.y.greaterThan(0.7), P.xz, vec2(select(A.x.greaterThan(A.z), P.z, P.x), P.y)).toVar('wFlat');
    const n1 = wF(flat.mul(1.9)).toVar('wN1'), n2 = wN(flat.mul(0.47).add(8.4)).toVar('wN2');
    const open = float(1).sub(ligarCover(P)).toVar('wOpen');
    const up = smoothstep(0.30, 0.80, N.y);
    const grit = smoothstep(0.62, 0.95, N.y).mul(U.ash).mul(smoothstep(0.42, 0.66, n1.mul(0.6).add(n2.mul(0.4)))).toVar('wGrit');
    const water = up.mul(smoothstep(0.25, 0.65, n2.mul(0.7).add(n1.mul(0.3)))).mul(U.wet).mul(open).toVar('wWater');
    // The dark foot: the splash line of every rain.
    const line = U.damp.mul(n2.mul(0.8).add(0.55)).toVar();
    const foot = float(1.0).sub(smoothstep(line.mul(0.35), line, above.add(n1.sub(0.5).mul(0.12)))).mul(smoothstep(-1.5, -0.1, above.add(1.2))).toVar('wFoot');
    const moss = float(0).toVar('wMoss');
    if (grown) {
      // On what faces up, in the clefts, and down the sides that keep their water. Never underground, never at a boot's height by the walk.
      const lie = smoothstep(-0.15, 0.75, N.y).mul(0.42).add(wF(P.xz.mul(0.31).add(P.y.mul(0.21))).mul(0.58)).add(n1.mul(0.24)).add(smoothstep(0.5, 6.0, above).mul(0.04));
      moss.assign(smoothstep(0.63, 0.77, lie.add(U.lichen.mul(0.16))).mul(smoothstep(0.02, 0.35, U.lichen)).mul(open));
    }
    return { P, N, A, above, flat, n1, n2, grit, water, foot, moss, open };
  })());
  addPatch(mat, {
    key: grown ? 'ligar-weather' : 'ligar-weather:plain',
    share,
    setup() { S = null; },
    color(c) {
      const { A, flat, n1, n2, grit, water, foot, moss, P, above } = fields();
      const d = c.rgb.toVar('wCol');
      d.mulAssign(n2.mul(0.30).add(0.86));
      // Runs: narrow, long, down steep faces.
      const run = smoothstep(0.50, 0.90, wN(vec2(flat.x.mul(3.1), P.y.mul(0.16).add(4.0))).mul(0.65).add(wN(vec2(flat.x.mul(8.7), P.y.mul(0.3))).mul(0.35))).mul(smoothstep(0.55, 0.3, A.y)).mul(U.weep);
      d.mulAssign(mix(vec3(1.0), grown ? vec3(0.38, 0.40, 0.42) : vec3(0.62, 0.50, 0.42), run));
      d.assign(mix(d, vec3(0.062, 0.058, 0.052).mul(n1.mul(0.6).add(0.7)), grit.mul(0.8)));
      if (grown) {
        const m = U.moss.sample(flat.div(1.7)).rgb.mul(mix(vec3(0.66, 0.80, 0.60), vec3(0.96, 0.89, 0.66), wN(P.xz.mul(0.31).add(P.y.mul(0.4))))).mul(n1.mul(0.5).add(0.72));
        d.assign(mix(d, m, moss));
        // The crusts: pale grey-green rosettes a hand across, on dry faces.
        d.assign(mix(d, vec3(0.145, 0.150, 0.125), smoothstep(0.66, 0.78, wF(flat.mul(2.6).add(31))).mul(smoothstep(0.42, 0.6, n2)).mul(smoothstep(0.4, 1.2, above)).mul(U.lichen).mul(0.65)));
      }
      d.mulAssign(float(1.0).sub(water.mul(0.36).mul(float(1).sub(moss))));
      d.mulAssign(float(1.0).sub(foot.mul(0.42)));
      return vec4(d, c.a);
    },
    roughness(r) {
      const { grit, water, foot, moss } = fields();
      const rr = mix(mix(r, 0.95, grit), 0.95, moss);
      return rr.mul(float(1.0).sub(water.mul(0.62).mul(float(1).sub(moss)))).mul(float(1.0).sub(foot.mul(0.25)));
    },
    metalness: m => m.mul(float(1).sub(max(fields().grit, fields().moss)))
  });
  mat.needsUpdate = true;
}

const BLANK = new THREE.Texture();
