/**
 * surfaces.js — what Tallow is made of: the crust, the piled salt, the rock of
 * the islands, and the salt that has crept up everything standing on the flat.
 *
 * THE CRUST IS POLYGONS, NOT CRACKS. A salt pan that floods and dries does not
 * crack open like mud; it grows. Brine wicks up along the joints between
 * polygons and evaporates there, so the borders stand PROUD as ridges of white
 * crystal a few centimetres high, and the plates between them are lower,
 * greyer, finer-grained and a little damp. `saltCrust` draws exactly that, and
 * every map (colour, height, roughness, occlusion) comes off one height field.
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
  clamp
} from 'three/tsl';
import {
  heightField, readHeight, writeField, heightToAO, canvas2d, worley, fbm, hashStr, blur
} from '../materials/pbr-kit.js';
import { STRATA_Y0, STRATA_SPAN } from '../erebus/rocks.js';
import { rng } from '../erebus/noise.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

/**
 * The salt-polygon crust. One tile carries `cells` polygons across; the
 * terrain shader samples it at two scales so the repeat is never the thing the
 * eye finds.
 */
export function saltCrust({ size = 512, seed = 3, cells = 5 } = {}) {
  const S = size;
  const sd = hashStr(`crust${seed}`);
  const border = new Float32Array(S * S);

  const cellTone = new Float32Array(S * S);
  const height = heightField(S, (u, v, x, y) => {
    // Domain warp (periodic over the tile): real polygons are not one size, and their sides bow. Without it
    // every plate is the same convex cell and the pan reads as laid paving.
    const wu = u + (fbm(u * 3, v * 3, { octaves: 3, period: 3, seed: sd ^ 0x4a }) - 0.5) * 0.16;
    const wv = v + (fbm(u * 3, v * 3, { octaves: 3, period: 3, seed: sd ^ 0x4b }) - 0.5) * 0.16;
    const big = worley(wu * cells, wv * cells, cells, sd);
    const sub = worley(u * cells * 3, v * cells * 3, cells * 3, sd ^ 0x71);
    cellTone[y * S + x] = big.id;
    // Jitter the ridge line so it is hand-grown, not ruled.
    const wob = (fbm(u * 40, v * 40, { octaves: 3, period: 40, seed: sd ^ 0x13 }) - 0.5) * 0.05;
    const b = big.border + wob;
    border[y * S + x] = b;
    // The ridge: a crystal wall standing proud of the plates on either side, thick and tall in places, thin and
    // nearly gone in others (`grow`), as the brine fed it unevenly.
    const grow = 0.55 + 0.9 * fbm(u * 9, v * 9, { octaves: 2, period: 9, seed: sd ^ 0x2c });
    const ridge = Math.exp(-Math.pow(b / (0.045 * grow), 2)) * 0.34 * grow + Math.exp(-Math.pow(b / 0.11, 2)) * 0.12;
    // The plate: dishes very slightly toward its middle, as it sags drying.
    let h = 0.42 - Math.min(big.f1, 0.6) * 0.06 + ridge;
    // Faint second-generation ridges inside the big plates.
    h += Math.exp(-Math.pow(sub.border / 0.03, 2)) * 0.05;
    // Crystal grain: one coarse octave only. At 512 px over a 6 m tile the fine octave (150 per tile) was below the
    // map's resolution and was magnified into a combed fuzz at the player's feet; at 3D On the photographed grain
    // in the ground shader carries the fine scale instead (realism pass, 2026-11-26).
    h += (fbm(u * 38, v * 38, { octaves: 2, period: 38, seed: sd ^ 0x77 }) - 0.5) * 0.035;
    return h;
  });

  const hf = readHeight(height);
  const alb = canvas2d(S, S);
  const actx = alb.getContext('2d');
  const img = actx.createImageData(S, S);
  const rough = new Float32Array(S * S);

  const plate = hex(0xbdb4a2);     // the grey, finer plate between ridges
  const plateDamp = hex(0xa39a88);
  const ridgeC = hex(0xf1ece2);    // the crystal walls: the whitest thing here
  const grit = hex(0xb0a38a);      // blown grit caught along the ridge's foot

  for (let i = 0; i < S * S; i++) {
    const x = i % S, y = (i / S) | 0;
    const u = x / S, v = y / S;
    const b = border[i];
    const h = hf.data[i];
    const ridge = Math.exp(-Math.pow(b / 0.06, 2));
    const foot = Math.exp(-Math.pow((b - 0.08) / 0.03, 2));
    const damp = clamp01((fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: sd ^ 0x21 }) - 0.45) * 2.2);
    // Each plate dried at its own time: a slightly different grey from its neighbours.
    let c = mix3(plate, plateDamp, clamp01(damp * 0.7 + (cellTone[i] - 0.5) * 0.35));
    c = mix3(c, grit, foot * 0.35);
    c = mix3(c, ridgeC, clamp01(ridge * 1.15));
    const k = 0.93 + (h - 0.45) * 0.35;
    img.data[i * 4] = Math.min(255, c[0] * k);
    img.data[i * 4 + 1] = Math.min(255, c[1] * k);
    img.data[i * 4 + 2] = Math.min(255, c[2] * k);
    img.data[i * 4 + 3] = 255;
    // Crystal is chalk-rough; a damp plate has a faint sheen.
    rough[i] = clamp01(0.9 - damp * 0.28 + ridge * 0.1);
  }
  actx.putImageData(img, 0, 0);

  return {
    albedo: alb,
    // The normal is taken from the height smoothed by a pixel: the ridge's jittered flanks are one or two pixels
    // wide here, and taken raw they became a field of hairs round every ridge at the player's feet.
    height: blur(height, 1),
    roughness: writeField({ data: rough, w: S, h: S }),
    ao: heightToAO(height, { radius: Math.max(3, S >> 7), strength: 1.1 }),
    normalStrength: 2.8
  };
}

/** Piled, granular salt: stockpiles and the drifts against things. */
export function saltGrain({ size = 256, seed = 5 } = {}) {
  const S = size;
  const sd = hashStr(`grain${seed}`);
  const height = heightField(S, (u, v) => {
    const clod = worley(u * 14, v * 14, 14, sd);
    let h = 0.5 + (0.25 - Math.min(clod.f1, 0.5)) * 0.35;
    h += (fbm(u * 90, v * 90, { octaves: 2, period: 90, seed: sd ^ 0x3 }) - 0.5) * 0.3;
    h += (fbm(u * 8, v * 8, { octaves: 3, period: 8, seed: sd ^ 0x9 }) - 0.5) * 0.2;
    return h;
  });
  const hf = readHeight(height);
  const alb = canvas2d(S, S);
  const actx = alb.getContext('2d');
  const img = actx.createImageData(S, S);
  const rough = new Float32Array(S * S);
  const a = hex(0xe6e0d4), b = hex(0xc9bfac);
  for (let i = 0; i < S * S; i++) {
    const h = hf.data[i];
    const c = mix3(b, a, clamp01((h - 0.3) * 1.6));
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
    rough[i] = 0.92;
  }
  actx.putImageData(img, 0, 0);
  return {
    albedo: alb, height,
    roughness: writeField({ data: rough, w: S, h: S }),
    ao: heightToAO(height, { radius: 3, strength: 0.9 }),
    normalStrength: 1.8
  };
}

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
 * eight metres is three centimetres, finer than the salt line it draws.
 */
export function createGroundHeightTexture(heightAt, { n = 256, half = GROUND_HALF } = {}) {
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) / n * half * 2;
      const z = -half + (j + 0.5) / n * half * 2;
      const h = heightAt(x, z);
      const e = Math.round(clamp01((h + 6) / 8) * 255);
      const k = (j * n + i) * 4;
      data[k] = e; data[k + 1] = e; data[k + 2] = e; data[k + 3] = 255;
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
    uSHalf: uniform(GROUND_HALF),
    uSCreep: uniform(creep),
    uSTop: uniform(top),
    uSTide: uniform(tide)
  }));
  let salt = null;
  const sSalt = () => salt || (salt = (() => {
    const vSW = positionWorld;
    const gUv = vSW.xz.add(U.uSHalf).div(U.uSHalf.mul(2.0));
    const g = U.uSGround.sample(gUv).r.mul(8.0).sub(6.0);
    const above = vSW.y.sub(g).toVar('sAbove');
    const N = normalize(surfaceNormalWorld()).toVar('sNrm');
    const n1 = sF(vSW.xz.mul(2.7).add(vSW.y.mul(1.9))).toVar('sN1');
    const n2 = sF(vec2(vSW.x.add(vSW.z), vSW.y.mul(0.4)).mul(0.8)).toVar('sN2');
    // The crust climbs higher on the windward side and in sheltered corners.
    const line = U.uSCreep.mul(n2.mul(0.9).add(0.35)).toVar('sLine');
    const creepK = float(1.0).sub(smoothstep(line.mul(0.45), line, above.add(n1.sub(0.5).mul(0.14))))
      .mul(smoothstep(-2.5, -0.2, above.add(2.0)));
    // Salt settles on whatever faces up, patchily.
    const up = smoothstep(0.62, 0.95, N.y).mul(U.uSTop).mul(smoothstep(0.35, 0.75, n1.add(n2.sub(0.5).mul(0.4))));
    // Dried brine lines: thin horizontal bands just above the crust.
    const tidePh = above.mul(19.0).add(n2.mul(2.5));
    const tideL = smoothstep(0.86, 0.98, sin(tidePh)).mul(float(1.0).sub(smoothstep(line, line.add(1.1), above)))
      .mul(U.uSTide).mul(smoothstep(0.0, 0.15, above)).mul(float(1.0).sub(abs(N.y)));
    return { k: clamp(max(creepK, up).add(tideL), 0.0, 1.0).toVar('sSalt'), above, n1 };
  })());
  addPatch(mat, {
    key: 'tallow-salt',
    share,
    setup() { salt = null; },
    color(c) {
      const { k, above, n1 } = sSalt();
      const saltC = vec3(0.68, 0.65, 0.59).mul(n1.mul(0.16).add(0.9)).toVar();   // linear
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
