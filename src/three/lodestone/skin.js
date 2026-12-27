/**
 * lodestone/skin.js — Lodestone's surfaces: the banded iron, the floor of the wash, and the scanned skins its works are built in (`scan/skin.js`).
 *
 *   THE ROCK    is two photographs (bedded shale, jointed iron) laid from the world, and which of them a face shows is a matter of its BED: the beds the
 *               carving was cut by (`world-data/lodestone-beds.json`, tools/scans/gen_lodestone_rock.py) each have a colour, so a red bed is red on
 *               both walls of the canyon and the iron stands out as the ledges. Varnish has run down it, dust lies on its ledges, and in the alcoves it
 *               is stained by what is in it.
 *   THE FLOOR   is red grit, sorted gravel where the water last ran, a paler trodden way, and scree at the foot of the walls.
 *   THE WORKS   are painted iron: rusted where the paint is off, run with it below, red dust on whatever faces up.
 */

import * as THREE from 'three';
import {
  If, float, vec2, vec3, vec4, uniform, texture, attribute, positionWorld, cameraViewMatrix, normalize, dot, max, min, abs, smoothstep, mix, clamp, select,
  dFdx, dFdy, cameraPosition, length, step
} from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { sharedUniforms, addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, optionalAttribute } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import BEDS from '../world-data/lodestone-beds.json' with { type: 'json' };

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = { cliff: 4, iron: 2.6, slab: 3, grit: 2.4, gravel: 2, trail: 3.1, paint: 2.2, worn: 2.2, rust: 2.2, sheet: 2.7, deck: 2.4, grey: 1.5, conc: 2.7, props: 1, wild: 1 };
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  cliff: 0x806857, iron: 0x595555, slab: 0x67584e, grit: 0x684c3c, gravel: 0x5f5149, trail: 0x776254, paint: 0xc5c2c0, worn: 0xbcb7b5, rust: 0x624739, sheet: 0x827e7b,
  deck: 0x6f6258, grey: 0x746c66, conc: 0x92877f, props: 0x5d534c, wild: 0x635348
};
export const wearSkin = wardrobe({ key: 'ls-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/* ---------------------------------------------------------------- the beds */

const BED_LO = -22, BED_HI = 30, BED_N = 2048;
const hash = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
/** The colour a bed gives its photograph (a multiplier), and how much of it is iron: [r, g, b, iron 0..1]. */
function bedTone(k) {
  const cut = BEDS.cut[k], h = hash(k), g = hash(k + 400);
  if (cut < 0.12) return [0.90 + h * 0.16, 0.87 + h * 0.14, 0.90 + g * 0.14, 0.9];                        // hard: iron, blue-grey
  if (cut < 0.3) return [1.02 + h * 0.16, 0.84 + g * 0.08, 0.76 + g * 0.08, 0.30];                        // hard: jasper, deep red
  if (h < 0.34) return [1.26 + g * 0.2, 1.24 + g * 0.2, 1.18 + g * 0.2, 0];                               // soft: pale chert
  if (h < 0.60) return [1.18 + g * 0.12, 1.05 + g * 0.08, 0.86, 0];                                       // soft: ochre
  return [1.0 + g * 0.14, 0.80, 0.70, 0.05];                                                               // soft: red shale
}
/** Every bed in a column of texels, thin partings between and fine banding inside them, so that far off they blend to their mix. */
function bedPicture() {
  const data = new Uint8Array(BED_N * 4); let k = 0;
  for (let i = 0; i < BED_N; i++) {
    const w = BED_LO + (BED_HI - BED_LO) * (i + 0.5) / BED_N; while (k < BEDS.tops.length - 1 && BEDS.tops[k] < w) k++;
    const t = bedTone(k), edge = Math.min(BEDS.tops[k] - w, k ? w - BEDS.tops[k - 1] : 1);
    // Bands of a hand's breadth and less: every fourth or so is iron in a red bed, or red in an iron one.
    const n = Math.floor(w * 11 + hash(Math.floor(w * 2.3)) * 3), b = hash(n + 900), line = b > 0.76 ? 1 : 0, lum = 0.86 + 0.28 * hash(n + 1700), part = edge < 0.035 ? 0.62 : 1;
    const iron = Math.min(1, Math.max(0, t[3] + (line ? (t[3] > 0.5 ? -0.55 : 0.5) : 0)));
    // Not every part of the pile is striped alike: metres of it are nearly one stone.
    const v = w * 0.31, a = Math.floor(v), f = v - a, much = 0.30 + 0.70 * (hash(a + 50) + (hash(a + 51) - hash(a + 50)) * f * f * (3 - 2 * f)), M0 = [1.03, 0.92, 0.85];
    for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, Math.round((M0[c] + (t[c] * lum - M0[c]) * much) * (1 - (1 - part) * much) * 127));
    data[i * 4 + 3] = Math.round((0.28 + (iron - 0.28) * much) * 255);
  }
  const x = new THREE.DataTexture(data, 1, BED_N, THREE.RGBAFormat); x.wrapT = THREE.ClampToEdgeWrapping; x.wrapS = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true;
  return x;
}
let beds = null;

/** Dust: what the wind leaves on whatever faces up. */
const DUST = vec3(0.285, 0.158, 0.098);

/** A picture's colour and relief at `p` (world metres) on a face looking along `n`: read down the two axes it faces most, so there is no seam where a wall turns. */
function laid(name, P, n, per, dx, dy) {
  const C = texture(picture(`${name}_c`)), N = texture(picture(`${name}_n`)), A = abs(n);
  const w3 = A.mul(A).mul(A).mul(A).toVar(), least = min(w3.x, min(w3.y, w3.z)); w3.assign(max(w3.sub(least).sub(0.02), 0.0)); w3.divAssign(w3.x.add(w3.y).add(w3.z).max(1e-4));
  const c = vec3(0.0).toVar(), t = vec3(0.0).toVar(), b = float(0.0).toVar();
  const take = (w, uvOf, along) => If(w.greaterThan(0.01), () => {
    const u = uvOf(P).mul(per), gx = uvOf(dx).mul(per), gy = uvOf(dy).mul(per), q = N.sample(u).grad(gx, gy).rgb.toVar(), s = q.xy.mul(2.0).sub(1.0);
    c.addAssign(C.sample(u).grad(gx, gy).rgb.mul(w)); t.addAssign(along(s).mul(w)); b.addAssign(q.b.mul(w));
  });
  take(w3.x, p => p.zy, s => vec3(0.0, s.y, s.x));
  take(w3.y, p => p.xz, s => vec3(s.x, 0.0, s.y.negate()));
  take(w3.z, p => p.xy, s => vec3(s.x, s.y, 0.0));
  return { c, t, b };
}

/**
 * The canyon's rock. A mesh of it carries `tone` (near shade, open sky, stain, its kind over 8) and `wave` (how the beds roll there). `loose`: a block that has
 * fallen has neither; its beds lie as it lies.
 */
export function rockMaterial({ loose = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  // Asked for now, not when the shader is built: `fetchSkins` fetches what has been asked for.
  for (const k of ['cliff', 'iron']) { picture(`${k}_c`); picture(`${k}_n`); }
  m.userData.skin = 'cliff'; m.userData.skinMean = 0x74503f; beds = beds || bedPicture();
  const bedMap = texture(beds);
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, n = surfaceNormalWorld().toVar('rkN'), dx = dFdx(P).toVar('rkX'), dy = dFdy(P).toVar('rkY');
    const tone = loose ? vec4(1.0, 0.6, 0.0, 0.0) : attribute('tone', 'vec4'), wave = loose ? float(0.0) : attribute('wave', 'float');
    const small = weatherNoise(vec2(P.x.add(P.y.mul(0.6)), P.z.sub(P.y.mul(0.5))).mul(0.9)).toVar('rkS');
    const w = P.y.add(P.x.mul(0.05)).sub(P.z.mul(0.02)).add(wave.mul(0.8)).add(small.sub(0.5).mul(0.10)).toVar('rkW');
    const bed = bedMap.sample(vec2(0.5, w.sub(BED_LO).div(BED_HI - BED_LO))).toVar('rkB'), tint = bed.rgb.mul(255 / 127);
    const cliff = laid('cliff', P, n, 1 / SKIN_METRES.cliff, dx, dy), iron = laid('iron', P, n, 1 / SKIN_METRES.iron, dx, dy);
    const k = clamp(bed.a.add(small.sub(0.5).mul(0.35)), 0.0, 1.0).mul(smoothstep(0.80, 0.5, abs(n.y))).toVar('rkI');
    const c = mix(cliff.c, iron.c, k).mul(tint).toVar('rkC'), rough = mix(cliff.b, iron.b, k).toVar('rkR'), t = mix(cliff.t, iron.t.mul(1.15), k).toVar('rkT');
    // It drifts lighter and darker over many metres.
    c.mulAssign(weatherNoise(vec2(P.x.add(P.y).mul(0.11), P.z.sub(P.y.mul(0.7)).mul(0.11))).mul(0.34).add(0.83));
    // Desert varnish: black-brown, run down from the ledges where water comes over them, polished.
    const side = select(abs(n.x).greaterThan(abs(n.z)), P.z, P.x), wall = smoothstep(0.62, 0.30, abs(n.y)).toVar('rkF');
    // The runs wander as they come down, and gather and part.
    const sway = weatherNoise(vec2(P.y.mul(0.42), side.mul(0.21))).sub(0.5).mul(1.5).add(weatherNoise(vec2(P.y.mul(1.7), side.mul(0.9))).sub(0.5).mul(0.32)).toVar('rkY2'), sd = side.add(sway).toVar('rkA');
    const run = weatherNoise(vec2(sd.mul(0.62), P.y.mul(0.11).add(3.0))).mul(0.52).add(weatherNoise(vec2(sd.mul(2.3), P.y.mul(0.19))).mul(0.30)).add(weatherNoise(vec2(sd.mul(7.1), P.y.mul(0.5))).mul(0.18)).toVar('rkV');
    const varnish = smoothstep(0.50, 0.74, run).mul(wall).mul(smoothstep(0.02, 0.35, tone.y)).mul(0.60).toVar('rkU');
    c.assign(mix(c, c.mul(vec3(0.38, 0.33, 0.34)), varnish)); rough.assign(mix(rough, 0.50, varnish.mul(0.6)));
    // Dust on what faces up.
    const lie = smoothstep(0.38, 0.72, n.y.add(small.sub(0.5).mul(0.3))).mul(0.80).toVar('rkD'); c.assign(mix(c, DUST.mul(small.mul(0.5).add(0.72)).mul(dot(cliff.c, vec3(1.6)).add(0.32)), lie)); rough.assign(mix(rough, 0.95, lie));
    // What the alcoves' rock is stained by: 1 copper, 2 iron, 3 manganese, 4 magnetite, 5 water.
    if (!loose) If(tone.z.greaterThan(0.02), () => {
      const kd = tone.w.mul(8.0), g = dot(c, vec3(1.9)).add(0.25), patchy = weatherNoise(vec2(sd.mul(1.6), P.y.mul(0.34).add(7.0))).mul(0.6).add(weatherNoise(vec2(sd.mul(5.3), P.y.mul(1.4))).mul(0.4)).toVar('rkQ');
      const col = select(kd.lessThan(1.5), vec3(0.085, 0.185, 0.155), select(kd.lessThan(2.5), vec3(0.27, 0.135, 0.052), select(kd.lessThan(3.5), vec3(0.030, 0.027, 0.030), vec3(0.036, 0.037, 0.042)))).mul(g);
      const wet = step(4.5, kd), s = select(kd.lessThan(2.5), smoothstep(0.30, 0.72, tone.z.mul(patchy.add(0.42))).mul(0.62), clamp(tone.z.mul(1.15).sub(small.mul(0.15)), 0.0, 1.0));
      c.assign(mix(c, mix(col, c.mul(0.36), wet), s.mul(0.86))); rough.assign(mix(rough, mix(select(kd.greaterThan(2.5), float(0.42), float(0.8)), float(0.10), wet), s));
    });
    return { c, rough: clamp(rough, 0.08, 1.0), t, tone, iron: k.mul(float(1.0).sub(varnish)).mul(float(1.0).sub(lie)) };
  })());
  return addPatch(m, {
    key: loose ? 'ls-rock:loose' : 'ls-rock', share: '',
    setup() { S = null; },
    color: c => vec4(at().c.mul(c.rgb), c.a),
    roughness: () => at().rough,
    metalness: () => at().iron.mul(0.28),
    normal: n => normalize(n.add(cameraViewMatrix.mul(vec4(at().t.mul(0.95), 0.0)).xyz)),
    ...(loose ? {} : { indirect: () => { const k = at().tone.x; return { diffuse: k.mul(k).mul(0.8).add(k.mul(0.2)), specular: k.mul(k) }; } })
  });
}

/* ---------------------------------------------------------------- the floor */

/**
 * The floor of the wash and the tableland. The mesh carries `lay`: how trodden (x), how near the foot of the rock (y), how wet (z), how shut in from the sky by the
 * wall beside it (w).
 */
export function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  for (const k of ['cliff', 'grit', 'gravel', 'trail']) { picture(`${k}_c`); if (k !== 'trail') picture(`${k}_n`); }
  m.userData.skin = 'grit'; m.userData.skinMean = SKIN_MEAN.grit; beds = beds || bedPicture(); const bedMap = texture(beds);
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, lay = optionalAttribute('lay', 'vec4', vec4(0.0)).toVar('gdL'), q = P.xz, dx = dFdx(q).toVar(), dy = dFdy(q).toVar();
    const far = smoothstep(30.0, 90.0, length(P.sub(cameraPosition))).toVar('gdF');
    const big = weatherNoise(q.mul(0.085).add(2.7)).toVar('gdB'), mid = weatherNoise(q.mul(0.37).add(9.1)).toVar('gdM'), fine = weatherNoise(q.mul(1.7).add(4.3)).toVar('gdS');
    // `flat`: a picture read without its relief, its height taken from its lightness (sixteen pictures is all a WebGPU shader may read).
    const read = (name, per, flat = false) => {
      const C = texture(picture(`${name}_c`)), N = flat ? null : texture(picture(`${name}_n`)), u = q.mul(per), v = vec2(q.x.mul(0.8).add(q.y.mul(0.6)), q.x.mul(-0.6).add(q.y.mul(0.8))).mul(per * 0.43).add(vec2(0.37, 0.11));
      const vx = vec2(dx.x.mul(0.8).add(dx.y.mul(0.6)), dx.x.mul(-0.6).add(dx.y.mul(0.8))).mul(per * 0.43), vy = vec2(dy.x.mul(0.8).add(dy.y.mul(0.6)), dy.x.mul(-0.6).add(dy.y.mul(0.8))).mul(per * 0.43);
      // Read twice, turned, so the tile does not show: more of the wide reading far off.
      const w = mix(smoothstep(0.38, 0.62, mid).mul(0.6), 0.7, far);
      const c = mix(C.sample(u).grad(dx.mul(per), dy.mul(per)).rgb, C.sample(v).grad(vx, vy).rgb, w).toVar(); if (flat) return { c, n: vec3(0.5, 0.5, clamp(c.g.mul(3.2), 0.0, 1.0)).toVar() };
      return { c, n: mix(N.sample(u).grad(dx.mul(per), dy.mul(per)).rgb, N.sample(v).grad(vx, vy).rgb, w).toVar() };
    };
    const a = read('grit', 1 / SKIN_METRES.grit), b = read('gravel', 1 / SKIN_METRES.gravel); b.c.mulAssign(vec3(1.22, 0.98, 0.84));
    const t = read('trail', 1 / SKIN_METRES.trail, true);
    // One lies in the other's hollows: a heap of gravel ends stone by stone.
    const over = (k, h0, h1) => smoothstep(-0.12, 0.12, k.sub(0.5).mul(1.6).add(h1.sub(h0).mul(0.5)));
    const kb = over(clamp(big.mul(0.9).add(mid.mul(0.4)).sub(0.22).add(lay.y.mul(0.55)).sub(lay.x.mul(0.5)), 0.0, 1.0), a.n.b, b.n.b).toVar('gdG');
    const kt = over(clamp(lay.x.mul(0.62).add(big.mul(0.7)).add(mid.mul(0.5)).sub(0.70), 0.0, 1.0), a.n.b, t.n.b).toVar('gdT');
    // Trodden: the grit ground finer and paler, the bedrock showing through it in patches.
    a.c.assign(mix(a.c, a.c.mul(vec3(1.34, 1.38, 1.42)), smoothstep(0.1, 0.7, lay.x).mul(0.75)));
    // By the canyon's rim the wind has the red dust off the rock.
    a.c.assign(mix(a.c, a.c.mul(vec3(1.42, 1.50, 1.52)), clamp(lay.w.mul(1.45).sub(mid.mul(0.3)).sub(big.mul(0.3)), 0.0, 1.0)));
    const c = mix(mix(a.c, b.c, kb), t.c, kt).toVar('gdC'), n = mix(mix(a.n.xy, b.n.xy, kb), t.n.xy, kt).mul(2.0).sub(1.0).toVar('gdN');
    c.mulAssign(big.mul(0.30).add(mid.mul(0.16)).add(0.78));
    // Black iron sand, where the last water dropped it.
    const sand = smoothstep(0.60, 0.80, weatherNoise(vec2(q.x.mul(0.31), q.y.mul(0.27)).add(17.0)).mul(0.7).add(fine.mul(0.3))).mul(0.55).mul(float(1.0).sub(kt)); c.assign(mix(c, vec3(0.055, 0.050, 0.052), sand));
    // Pale spinifex and dry scrub far out over the plain.
    const scrub = smoothstep(0.42, 0.66, weatherNoise(q.mul(0.021).add(5.0)).mul(0.6).add(weatherNoise(q.mul(0.11)).mul(0.4))).mul(smoothstep(90.0, 190.0, length(q))); c.assign(mix(c, vec3(0.200, 0.165, 0.095).mul(fine.mul(0.5).add(0.75)), scrub.mul(0.6)));
    const wet = smoothstep(0.35, 0.75, lay.z.add(fine.sub(0.5).mul(0.35)).sub(mix(a.n.b, b.n.b, kb).sub(0.5).mul(0.35))).toVar('gdW'), damp = smoothstep(0.05, 0.5, lay.z).toVar();
    c.mulAssign(float(1.0).sub(damp.mul(0.45))); c.assign(mix(c, vec3(0.030, 0.024, 0.020), wet.mul(0.7)));
    c.mulAssign(float(1.0).sub(lay.y.mul(0.22)));
    // Where it breaks into a scarp it is the banded rock, as the canyon's walls are.
    const nw = surfaceNormalWorld().toVar('gdU'), steep = smoothstep(0.86, 0.66, nw.y.add(mid.sub(0.5).mul(0.12))).toVar('gdP');
    If(steep.greaterThan(0.01), () => {
      const along = select(abs(nw.x).greaterThan(abs(nw.z)), P.zy, P.xy), g = texture(picture('cliff_c')).sample(along.div(23.0)).rgb, w = P.y.add(P.x.mul(0.05)).sub(P.z.mul(0.02)).add(big.mul(1.6)).mul(0.42);
      c.assign(mix(c, g.mul(bedMap.sample(vec2(0.5, w.sub(BED_LO).div(BED_HI - BED_LO))).rgb).mul(255 / 127).mul(0.92), steep));
    });
    // Down in the slot what still water shows is the wall across it, but where one looks steeply down and sees the sky.
    const V = normalize(P.sub(cameraPosition)), low = smoothstep(-1.0, -4.0, P.y), glint = mix(vec3(1.0), mix(vec3(0.20, 0.115, 0.075), vec3(0.8), smoothstep(0.45, 0.85, V.y.negate())), low);
    return { c, glint, n: n.mul(mix(float(1.0), 0.45, far)).mul(float(1.0).sub(wet.mul(0.95))), rough: mix(mix(float(0.93), 0.62, damp), 0.05, wet) };
  })());
  return addPatch(m, {
    key: 'ls-ground', share: '',
    setup() { S = null; },
    color: c => vec4(at().c.mul(c.rgb), c.a),
    roughness: () => at().rough,
    indirect: () => ({ diffuse: float(1.0), specular: at().glint }),
    normal: n => { const g = at().n; return normalize(n.add(cameraViewMatrix.mul(vec4(vec3(g.x, 0.0, g.y.negate()).mul(0.9), 0.0)).xyz)); }
  });
}

/** The pad's concrete: its painted rings and arrow half scoured off by the ships that have stood on it, and the burn under them. */
export function applyPadPaint(mat, [cx, cz]) {
  const wear = P => weatherNoise(P.mul(1.9)).mul(0.6).add(weatherNoise(P.mul(7.3)).mul(0.4));
  return addPatch(mat, {
    key: 'ls-pad', share: `${cx},${cz}`,
    color: c => {
      const q = positionWorld.xz.sub(vec2(cx, cz)).toVar(), r = length(q).toVar(), ring = (R, w) => smoothstep(w, w * 0.8, abs(r.sub(R)));
      // The arrow points down the canyon's cleft, west.
      const a = q.x.negate().sub(1.2), arrow = smoothstep(0.03, -0.03, max(abs(q.y).sub(float(2.2).sub(a).mul(0.45)), max(a.sub(2.2), float(-1.6).sub(a).add(abs(q.y).mul(-0.9)))));
      const paint = max(max(ring(7.2, 0.17), ring(4.6, 0.09)), arrow).mul(smoothstep(0.30, 0.62, wear(q))), burn = smoothstep(4.4, 0.6, r.add(wear(q).sub(0.5).mul(2.4))).mul(0.55);
      return vec4(mix(mix(c.rgb, vec3(0.50, 0.40, 0.22), paint.mul(0.8)), vec3(0.055, 0.047, 0.042), burn), c.a);
    }
  });
}

/* ---------------------------------------------------------------- weather */

/** What years out here do to a made thing: it drifts lighter and darker, rust and water run down what stands up (`runs`), red dust lies on what faces up (`dust`). */
export function applyWear(mat, { drift = 0.12, runs = 0, dust = 0.6 } = {}) {
  if (!mat || mat.userData.weathered) return mat;
  mat.userData.weathered = true;
  const { U: { ud, ur, uk }, share } = sharedUniforms('ls-wear', [drift, runs, dust], () => ({ ud: uniform(drift), ur: uniform(runs), uk: uniform(dust) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, n = surfaceNormalWorld().toVar('weN'), N = abs(n), a = select(N.x.greaterThan(N.z), P.z, P.x).toVar('weA');
    const uvw = select(N.y.greaterThan(0.7), P.xz, vec2(a, P.y)), slow = weatherNoise(uvw.mul(0.21).add(3.1)).toVar(), quick = weatherNoise(uvw.mul(1.3).add(8.4)).toVar();
    const k = slow.mul(0.6).add(quick.mul(0.4)).sub(0.5).mul(1.7).mul(ud).add(1.0).toVar('weK');
    if (runs > 0) k.mulAssign(float(1.0).sub(smoothstep(0.50, 0.92, weatherNoise(vec2(a.mul(3.1), P.y.mul(0.16).add(4.0))).mul(0.65).add(weatherNoise(vec2(a.mul(8.7), P.y.mul(0.3))).mul(0.35))).mul(ur).mul(smoothstep(0.55, 0.3, N.y))));
    const lie = smoothstep(0.50, 0.92, n.y.add(quick.sub(0.5).mul(0.35))).mul(0.85).add(smoothstep(0.55, 0.9, slow).mul(0.16)).mul(uk).toVar('weD');
    return { k, lie, quick };
  })());
  return addPatch(mat, {
    key: `ls-wear:${runs > 0 ? 1 : 0}`, share,
    setup() { S = null; },
    color: c => { const s = at(); return vec4(mix(c.rgb.mul(s.k), DUST.mul(s.quick.mul(0.4).add(0.8)), s.lie), c.a); },
    roughness: r => mix(r, 0.93, at().lie),
    metalness: q => q.mul(float(1.0).sub(at().lie))
  });
}

/** Loose ore and spoil: the gravel's own shape in the ore's colour. */
export function oreMaterial(hex, { rough = 0.85, metal = 0, scale = 0.8 } = {}) {
  const c = new THREE.Color(hex), mean = new THREE.Color(SKIN_MEAN.gravel), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(c.r / mean.r, c.g / mean.g, c.b / mean.b), roughness: 1, metalness: metal });
  return wearSkin(m, 'gravel', { scale, bump: 1.4, soft: 0.25, rough: [0, rough], drift: 0.2 });
}
