/**
 * surfaces.js — the rock of Tallow's islands, and the salt that has crept up everything standing on the flat. (The crust, the piled salt
 * and the plant's own surfaces are scans: pictures.js, skin.js.)
 *
 * NOTHING STANDS ON A SALT PAN FOR FORTY YEARS AND STAYS CLEAN. `applySaltWeather`
 * patches a prop's material so salt crusts its foot (reading the real ground
 * height under every pixel from a small height texture), settles on whatever
 * faces up, and leaves horizontal tide lines where brine stood and dried. It is
 * the single change that most makes the plant look like it belongs to the
 * ground it is standing on rather than having been set down on it.
 */

import * as THREE from 'three';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { weatherFbm, surfaceNormalWorld } from '../gpu/tsl-lib.js';
import {
  float, vec2, vec3, vec4, texture, uniform, positionWorld, normalize, smoothstep, mix, max, abs, sin,
  clamp, select, dFdx, dFdy
} from 'three/tsl';
import { picture } from './pictures.js';
import { STRATA_Y0, STRATA_SPAN } from '../erebus/rocks.js';
import { rng } from '../erebus/noise.js';

const clamp01 = v => Math.max(0, Math.min(1, v));

/**
 * Tallow's beds, on the same altitude axis as `rocks.js` so its rock shader can
 * read them: pale limestone and grey tuff, a rust marker, a dark basalt sill.
 */
export function createTallowStrataTexture() {
  const N = 1024;
  const data = new Uint8Array(N * 4);
  const r = rng(0x5a17);
  const PAL = [
    [0.66, 0.62, 0.56], [0.72, 0.68, 0.61], [0.61, 0.57, 0.52], [0.69, 0.63, 0.54],
    [0.78, 0.74, 0.67],             // pale limestone marker
    [0.60, 0.44, 0.34],             // rust marker
    [0.36, 0.34, 0.33]              // basalt sill
  ];
  let y = 0;
  const beds = [];
  while (y < N) {
    const thick = Math.round(4 + Math.pow(r(), 1.3) * 28);
    const roll = r();
    const idx = roll < 0.8 ? Math.floor(r() * 4) : roll < 0.9 ? 4 : roll < 0.96 ? 5 : 6;
    const j = 0.94 + r() * 0.1;
    beds.push({ y0: y, y1: y + thick, c: PAL[idx].map(v => v * j) });
    y += thick;
  }
  for (let i = 0; i < N; i++) {
    const b = beds.find(bb => i < bb.y1);
    const t = (i - b.y0) / (b.y1 - b.y0);
    const k = 0.9 + 0.12 * t;
    data[i * 4] = Math.min(255, b.c[0] * k * 255);
    data[i * 4 + 1] = Math.min(255, b.c[1] * k * 255);
    data[i * 4 + 2] = Math.min(255, b.c[2] * k * 255);
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 1, N, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  tex.userData.strataY0 = STRATA_Y0;
  tex.userData.strataSpan = STRATA_SPAN;
  return tex;
}

/** The extent of the ground-height texture the salt shader reads. */
export const GROUND_HALF = 130;

/**
 * The walking surface under every point of the plant, baked to a small texture
 * so a fragment shader can ask how far above the ground it is. Eight bits over
 * eight metres is three centimetres, finer than the salt line it draws. Green says how far under a roof the point is (`covered(x, z)`, 0..1):
 * the wind that brings the salt does not get far in at a door.
 */
export function createGroundHeightTexture(heightAt, { covered = () => 0, n = 256, half = GROUND_HALF } = {}) {
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) / n * half * 2;
      const z = -half + (j + 0.5) / n * half * 2;
      const h = heightAt(x, z);
      const e = Math.round(clamp01((h + 6) / 8) * 255);
      const k = (j * n + i) * 4;
      data[k] = e; data[k + 1] = Math.round(covered(x, z) * 255); data[k + 2] = 0; data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const sF = weatherFbm;

/**
 * Crust a prop's material with salt.
 *
 * @param {THREE.Material} mat a MeshStandardMaterial (anything else is left alone)
 * @param {{ ground: THREE.Texture, creep?: number, top?: number, tide?: number }} o
 *   creep — how high the crust climbs (metres at full noise); top — salt on
 *   up-facing surfaces; tide — the dried brine lines above the crust.
 */
export function applySaltWeather(mat, { ground, creep = 0.55, top = 0.45, tide = 0.3 } = {}) {
  if (!mat || !mat.isMeshStandardMaterial || mat.userData.tallowSalt) return;
  if (mat.transparent || mat.userData.noSalt) return;
  mat.userData.tallowSalt = true;
  // The amounts are uniforms made once per set of amounts, so every material salted alike shares one build.
  const { U, share } = sharedUniforms('tallow-salt', [ground || BLANK, creep, top, tide], () => ({
    uSGround: texture(ground || BLANK),
    uSSalt: texture(picture('salt_c')),
    uSHalf: uniform(GROUND_HALF),
    uSCreep: uniform(creep),
    uSTop: uniform(top),
    uSTide: uniform(tide)
  }));
  let salt = null;
  const sSalt = () => salt || (salt = (() => {
    const vSW = positionWorld;
    const gUv = vSW.xz.add(U.uSHalf).div(U.uSHalf.mul(2.0));
    const gT = U.uSGround.sample(gUv).rg;
    const g = gT.r.mul(8.0).sub(6.0);
    const above = vSW.y.sub(g).toVar('sAbove');
    // Under a roof only below it: the roof itself stands out in the weather.
    const out = float(1.0).sub(gT.g.mul(float(1.0).sub(smoothstep(4.5, 4.8, above)))).toVar('sOut');
    const N = normalize(surfaceNormalWorld()).toVar('sNrm');
    const n1 = sF(vSW.xz.mul(2.7).add(vSW.y.mul(1.9))).toVar('sN1');
    const n2 = sF(vec2(vSW.x.add(vSW.z), vSW.y.mul(0.4)).mul(0.8)).toVar('sN2');
    // The salt itself, from its scan, laid along the axis the face looks down: its grain breaks the edge of the crust.
    const an = abs(N), sx = dFdx(vSW), sy = dFdy(vSW);
    const lay = p => select(an.y.greaterThan(0.7), p.xz, select(an.x.greaterThan(an.z), p.zy, p.xy)).div(1.7);
    const sal = U.uSSalt.sample(lay(vSW)).grad(lay(sx), lay(sy)).rgb.toVar('sSaltC');
    const grit = sal.g.sub(0.62).mul(1.5).toVar('sGrit');
    // The crust climbs higher on the windward side and in sheltered corners.
    const line = U.uSCreep.mul(n2.mul(0.9).add(0.35)).mul(out).toVar('sLine');
    const creepK = float(1.0).sub(smoothstep(line.mul(0.62), line, above.add(n1.sub(0.5).mul(0.24)).sub(grit.mul(0.22).mul(out))))
      .mul(smoothstep(-2.5, -0.2, above.add(2.0))).mul(clamp(out.mul(6.0), 0.0, 1.0));
    // Salt settles on whatever faces up, patchily.
    const up = smoothstep(0.62, 0.95, N.y).mul(U.uSTop).mul(smoothstep(0.42, 0.66, n1.add(n2.sub(0.5).mul(0.4)).add(grit.mul(0.45)))).mul(out);
    // Dried brine lines: thin horizontal bands just above the crust.
    const tidePh = above.mul(19.0).add(n2.mul(2.5));
    const tideL = smoothstep(0.86, 0.98, sin(tidePh)).mul(float(1.0).sub(smoothstep(line, line.add(1.1), above)))
      .mul(U.uSTide).mul(out).mul(clamp(grit.mul(1.6).add(0.45), 0.0, 1.0)).mul(smoothstep(0.0, 0.15, above)).mul(float(1.0).sub(abs(N.y)));
    return { k: clamp(max(creepK, up).add(tideL), 0.0, 1.0).toVar('sSalt'), above, sal };
  })());
  addPatch(mat, {
    key: 'tallow-salt',
    share,
    setup() { salt = null; },
    color(c) {
      const { k, above, sal } = sSalt();
      const saltC = sal.toVar();
      // A dirty grey band at the very foot, where the crust holds grit.
      saltC.assign(mix(saltC.mul(vec3(0.8, 0.77, 0.72)), saltC, smoothstep(0.0, 0.12, above)));
      return vec4(mix(c.rgb, saltC, k), c.a);
    },
    roughness: r => mix(r, 0.96, sSalt().k),
    metalness: m => mix(m, 0.0, sSalt().k)
  });
  mat.needsUpdate = true;
}

const BLANK = new THREE.Texture();
