/**
 * lodestone/rock.js — The banded iron the canyon is cut through, drawn per pixel by where it lies in the world.
 *
 * WHAT THE ROCK IS. Banded iron formation: beds laid down flat, a few centimetres to a metre thick, of red jasper and
 * pale chert alternating with dark iron oxide (steel-grey hematite that catches the light, black magnetite that does
 * not). The beds are flat over the whole site, with a gentle warp, so a band seen on one wall is at the same height on
 * the wall opposite and round the next bend. That is how the rock is drawn: the colour of a rock face is a function of
 * its HEIGHT IN THE WORLD (and a little of x and z, for the warp), never of its texture coordinates, so the bands run
 * level and unbroken across the ground mesh, the canyon's faces and the alcoves' roofs, however they were built.
 *
 * WHAT THE FLOOR IS. Where a surface faces up it is the dry wash's floor: the canyon's own gravel (the texture map), with
 * black iron sand gathered along the runnel down the middle of a run, where water last ran.
 *
 * `bandRock(material)` adds this to a MeshStandardMaterial (its map supplies grain); it stacks with any other patch, and
 * the cover mask (`lib/cover.js`) chains after it. `bandAt(y)` is the same banding in plain JS, for the hosts to colour
 * a seam or a core box the colour of the band it was cut from.
 */

import * as THREE from 'three';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, optionalAttribute } from '../gpu/tsl-lib.js';
import {
  Fn, float, vec2, vec3, vec4, uniform, attribute, positionWorld, fract, floor, mix, dot, max, min, clamp, step, smoothstep, fwidth, select
} from 'three/tsl';

/**
 * What stains or crosses a face, by index (the second number of a geometry's `lsStain` attribute; the first is how
 * much): 0 copper's blue-green, 1 iron's ochre, 2 the black of manganese and magnetite; 3 on the ground is where people
 * walk (trodden flat and paler). A geometry with no `lsStain` reads 0 for both, so it is unstained.
 */
export const STAIN = [[0.07, 0.2, 0.17], [0.42, 0.22, 0.06], [0.022, 0.021, 0.024]];

/** The four rocks of the formation, in linear colour. */
export const ROCK = {
  jasper: [0.42, 0.13, 0.085],
  chert: [0.5, 0.37, 0.31],
  hematite: [0.2, 0.19, 0.2],
  magnetite: [0.055, 0.053, 0.058]
};

// A hash with no sin(): the same on every GPU and in plain JS (`h1` below), so the ledges the faces are built with
// (`terrain.js`) stand exactly at the iron-rich beds drawn here.
const lsH1 = Fn(([n0]) => {
  const n = fract(float(n0).mul(0.1031)).toVar();
  n.mulAssign(n.add(33.33));
  n.mulAssign(n.add(n));
  return fract(n);
}).setLayout({ name: 'lsH1', type: 'float', inputs: [{ name: 'n', type: 'float' }] });
const lsN1 = Fn(([x]) => {
  const i = floor(x);
  const f0 = fract(x);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(lsH1(i), lsH1(i.add(1.0)), f);
}).setLayout({ name: 'lsN1', type: 'float', inputs: [{ name: 'x', type: 'float' }] });
const lsH2 = Fn(([p0]) => {
  const p = fract(vec2(p0).mul(vec2(233.34, 851.73))).toVar();
  p.addAssign(dot(p, p.add(23.45)));
  return fract(p.x.mul(p.y));
}).setLayout({ name: 'lsH2', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
const lsN2 = Fn(([p]) => {
  const i = floor(p);
  const f = fract(p);
  const u = f.mul(f).mul(f.mul(-2.0).add(3.0));
  return mix(mix(lsH2(i), lsH2(i.add(vec2(1, 0))), u.x), mix(lsH2(i.add(vec2(0, 1))), lsH2(i.add(vec2(1, 1))), u.x), u.y);
}).setLayout({ name: 'lsN2', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
// The beds: x is how much iron oxide (0 jasper or chert, 1 iron), y is 1 for magnetite and 0 for hematite, z is chert.
const lsBeds = Fn(([p]) => {
  const y = p.y.add(lsN2(p.xz.mul(0.035)).sub(0.5).mul(1.1)).add(lsN2(p.xz.mul(0.19)).sub(0.5).mul(0.08)).toVar();
  const meso = lsN1(y.mul(1.25).add(3.0));
  // The thin beds (about 11 cm): a pulse train, box-filtered over the pixel's footprint so that, far off, they
  // blend to their mix instead of aliasing into hairlines.
  // Each thin bed pinches and swells a few centimetres along the wall, as real ones do: never a ruled line.
  const t = y.add(lsN2(p.xz.mul(0.7).add(p.y.mul(0.3))).sub(0.5).mul(0.06)).mul(9.0).add(lsN1(y.mul(2.7)).mul(1.7)).toVar();
  const thr = mix(0.18, 0.62, smoothstep(0.35, 0.8, meso)).toVar();
  const fw = max(fwidth(t), 1e-3).toVar();
  const ta = t.add(fw.mul(0.5));
  const tb = t.sub(fw.mul(0.5));
  const i1 = floor(ta).mul(thr).add(min(fract(ta), thr));
  const i0 = floor(tb).mul(thr).add(min(fract(tb), thr));
  const iron = clamp(i1.sub(i0).div(fw), 0.0, 1.0);
  const mag = step(0.58, lsN1(y.mul(0.9).add(11.0)));
  const chert = smoothstep(0.45, 0.75, lsN1(y.mul(3.1).add(7.0)));
  return vec3(iron, mag, chert);
}).setLayout({ name: 'lsBeds', type: 'vec3', inputs: [{ name: 'p', type: 'vec3' }] });

/**
 * Put the banded rock on a material. `floorTint` colours the map where a surface faces up; `faceGrain` how much of the
 * map's grain shows on a face; `grainMean` the map's mean luminance (linear), so the grain is centred on 1 and the beds
 * keep their colour over whatever map is underneath. All three are uniforms (`material.userData.lsRock`): a photo
 * dressed on later (`lodestone.js` `initPacks`) changes them without a new program. The defaults are the procedural
 * gravel's.
 *
 * WHERE ROCK MEETS FLOOR. A geometry may carry `lsFoot` (1 + metres from the crease where a wall meets the floor; 0 or
 * absent for none): on a face it is the height over the floor, and the rock is darker and smoother below a ragged flood
 * line about 0.85 m up, with a thin line of pale silt at its top; on the ground it is the distance from the wall's foot,
 * and the floor is darker there with iron sand gathered in the crease.
 */
export function bandRock(material, { floorTint = [0.86, 0.72, 0.66], faceGrain = 0.55, grainMean = 1 / 2.6 } = {}) {
  const U = {
    uLsGrainMean: uniform(grainMean),
    uLsFaceGrain: uniform(faceGrain),
    uLsFloorTint: uniform(new THREE.Vector3(...floorTint))
  };
  material.userData.lsRock = U;
  const J = vec3(...ROCK.jasper), C = vec3(...ROCK.chert), H = vec3(...ROCK.hematite), M = vec3(...ROCK.magnetite);
  const F = {};
  addPatch(material, {
    key: 'lodestone-rock',
    setup() { for (const k of Object.keys(F)) delete F[k]; },
    color: c => Fn(() => {
      const w = positionWorld;
      const n = surfaceNormalWorld();
      const stain = optionalAttribute('lsStain', 'vec2');
      const foot = optionalAttribute('lsFoot', 'float');
      const face = float(1.0).sub(smoothstep(0.55, 0.82, n.y)).toVar('lsFace');
      // An overhang's underside is a bedding plane, one bed: drawn without the warp, so a flat roof is one band and
      // only its scars, where a slab fell out, show the bed above.
      const down = smoothstep(-0.45, -0.7, n.y);
      const B = lsBeds(vec3(w.xz.mul(float(1.0).sub(down)), w.y).xzy).toVar('lsB');
      const grain = dot(c.rgb, vec3(0.3, 0.5, 0.2)).toVar();
      const stone = mix(J, C, B.z.mul(0.8));
      const iron = mix(H, M, B.y);
      const rock = mix(stone, iron, B.x).mul(max(0.0, float(1.0).sub(U.uLsFaceGrain).add(U.uLsFaceGrain.mul(grain).div(U.uLsGrainMean)))).toVar();
      // What has seeped down or crosses a face: a stain or a seam (`lsStain`: how much, and which).
      const stainW = select(stain.y.greaterThan(2.5), float(0.0), stain.x);
      const stainC = select(stain.y.lessThan(0.5), vec3(...STAIN[0]), select(stain.y.lessThan(1.5), vec3(...STAIN[1]), vec3(...STAIN[2])));
      rock.assign(mix(rock, stainC.mul(grain.div(U.uLsGrainMean).mul(0.35).add(0.75)), clamp(stainW, 0.0, 1.0)));
      // The flood line: below it the rock is darker and polished, at it a thin line of pale silt.
      const footH = select(foot.greaterThan(0.5), foot.sub(1.0), float(99.0)).toVar();
      const fl = float(0.85).add(lsN2(w.xz.mul(0.9).add(w.y.mul(0.1))).sub(0.5).mul(0.35)).toVar();
      const below = float(1.0).sub(smoothstep(fl.sub(0.08), fl.add(0.04), footH)).toVar('lsBelow');
      const silt = smoothstep(fl.sub(0.02), fl.add(0.03), footH).mul(float(1.0).sub(smoothstep(fl.add(0.05), fl.add(0.14), footH)));
      rock.mulAssign(float(1.0).sub(below.mul(0.3)));
      rock.assign(mix(rock, vec3(0.30, 0.17, 0.11), silt.mul(0.45)));
      // The dry wash's floor: its gravel, darker with iron sand where a surface lies lowest in its run.
      const flo = c.rgb.mul(U.uLsFloorTint).toVar();
      const sand = smoothstep(0.55, 0.85, lsN2(w.xz.mul(0.45))).mul(0.35);
      const open = float(1.0).sub(face);
      flo.assign(mix(flo, M.mul(2.2), sand.mul(open)));
      // Where people walk (a ground vertex's `lsStain` with 3 for its second number): the gravel trodden flat and paler.
      const worn = select(stain.y.greaterThan(2.5), clamp(stain.x, 0.0, 1.0), float(0.0)).toVar('lsWorn');
      flo.assign(mix(flo, mix(flo, C.mul(1.25), 0.45), worn.mul(open)));
      // The crease at a wall's foot: in its shade, and dark with the iron sand the last flood left there.
      const crease = float(1.0).sub(smoothstep(0.0, 1.2, footH));
      flo.assign(mix(flo, flo.mul(0.5).add(M.mul(0.8)), crease.mul(0.75).mul(open)));
      Object.assign(F, { face, B, below, worn });
      return vec4(mix(flo, rock, face), c.a);
    })(),
    // Read at build time, after the colour has filled F.
    metalness: m => Fn(() => (F.face ? mix(m, 0.55, F.face.mul(F.B.x).mul(float(1.0).sub(F.B.y))) : m))(),
    roughness: r => Fn(() => {
      if (!F.face) return r;
      const a = mix(r, 0.48, F.face.mul(F.B.x).mul(float(1.0).sub(F.B.y)));
      const b = a.mul(float(1.0).sub(F.below.mul(0.22).mul(F.face)));
      return mix(b, b.mul(0.82), F.worn.mul(float(1.0).sub(F.face)));
    })()
  });
  material.userData.bandedRock = true;
  material.needsUpdate = true;
  return material;
}

/* The banding's noise in plain JS, the same functions as the GLSL above (the hashes use no sin(), so they agree). */
const fr = v => v - Math.floor(v);
const h1 = n => { n = fr(n * 0.1031); n *= n + 33.33; n *= n + n; return fr(n); };
const n1 = x => { const i = Math.floor(x); let f = x - i; f = f * f * (3 - 2 * f); return h1(i) + (h1(i + 1) - h1(i)) * f; };
const h2 = (x, z) => {
  let px = fr(x * 233.34), pz = fr(z * 851.73);
  const d = px * (px + 23.45) + pz * (pz + 23.45);
  px += d; pz += d;
  return fr(px * pz);
};
const n2 = (x, z) => {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fz;
};

/** The height a point's bed was laid at: `y` with the formation's gentle warp taken out (as `lsBeds`). */
export const bedY = (x, y, z) => y + (n2(x * 0.035, z * 0.035) - 0.5) * 1.1 + (n2(x * 0.19, z * 0.19) - 0.5) * 0.08;

/**
 * How iron-rich (so how hard) the beds are at a point, 0..1: the share of the thin beds that are iron oxide there. The
 * iron-rich beds resist the water and stand proud as ledges; `terrain.js` builds the faces from this.
 */
export function bedHardness(x, y, z) {
  const meso = n1(bedY(x, y, z) * 1.25 + 3);
  const t = Math.min(1, Math.max(0, (meso - 0.35) / 0.45));
  return t * t * (3 - 2 * t);
}

/** The band at height `y` (no warp), in plain JS: 'jasper' | 'chert' | 'hematite' | 'magnetite'. */
export function bandAt(y) {
  const meso = n1(y * 1.25 + 3);
  const micro = ((y * 9 + n1(y * 2.7) * 1.7) % 1 + 1) % 1;
  const t = Math.min(1, Math.max(0, (meso - 0.35) / 0.45));
  const iron = micro < 0.18 + (0.62 - 0.18) * t * t * (3 - 2 * t);
  if (iron) return n1(y * 0.9 + 11) > 0.58 ? 'magnetite' : 'hematite';
  return n1(y * 3.1 + 7) > 0.6 ? 'chert' : 'jasper';
}

/** A colour for a band, as a THREE.Color (linear). */
export const bandColor = name => new THREE.Color(...ROCK[name]);
