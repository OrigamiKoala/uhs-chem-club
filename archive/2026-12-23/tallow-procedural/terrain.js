/**
 * terrain.js — the ground of Tallow, from the player's boots to the horizon.
 *
 * ONE HEIGHT FUNCTION, ONE MESH. The pan is analytic, so the walk, the benches,
 * the landing solver and the Node checks all stand on exactly the ground that
 * is drawn. The mesh is one rectilinear grid: 1.25 m across the walked square,
 * each step a little longer than the last out to an 880 m disc whose rim tips
 * down under the haze, so the ground has no edge anywhere a player can see.
 * The excavation's outline is written INTO the grid as extra grid lines, so the
 * hole the pit sits in is cut along the pit's own walls rather than along
 * whatever triangles happened to straddle them.
 *
 * WHAT A SALT PAN ACTUALLY LOOKS LIKE, and what the ground shader draws:
 *  - Dead flat. The relief across the whole walk is a few decimetres.
 *  - Polygons of crystal ridges (surfaces.js), sampled at two scales so the
 *    tile never repeats where the eye can find it.
 *  - Damp patches where brine sits just under the crust: darker, finer, with a
 *    faint sheen toward the sun.
 *  - Mirror flats further out: a centimetre of standing brine that reflects the
 *    sky and the ranges exactly. They are dead level by construction.
 *  - Vehicle ruts that have broken the white skin and show the rust-red mud
 *    beneath, and the trodden paths between the benches. Both are drawn per
 *    pixel from the polylines in `tallow.json`, so they are as sharp at the
 *    player's feet as they are faithful at a hundred metres.
 *  - A mirage on the far pan: past a few hundred metres, at grazing angles,
 *    the ground gives back the sky above the horizon, trembling.
 */

import * as THREE from 'three';
import { noise2, fbm2, ridged2, smoothstep, clamp } from '../erebus/noise.js';
import { tallowSkyUniforms, tallowFogNode, tlSky } from './atmosphere.js';
import { addPatch, liveTexture, slotUv } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { perturbNormalFromUv } from '../gpu/tsl-lib.js';
import {
  Fn, If, Loop, int, float, vec2, vec3, vec4, texture, uniform, uniformArray, varying, attribute,
  materialReference, modelWorldMatrix, positionLocal, normalLocal, normalViewGeometry, cameraPosition, distance, normalize,
  smoothstep as sstep, mix, max, min, abs, dot, floor, fract, sin, length, pow, exp, reflect, clamp as tclamp
} from 'three/tsl';

export const HORIZON_R = 880;
/** The brine that stands on the mirror flats sits at exactly this height. */
export const WATER_Y = -0.12;

/**
 * The height field. `height(x, z)` is the surface of the pan (the pit is the
 * world's business, not the field's); `sample` also reports the paint masks.
 */
export function makeTallowField() {
  const tmp = { height: 0, rock: 0, wet: 0, damp: 0, tone: 0 };

  function sample(x, z, s = tmp) {
    const r = Math.hypot(x, z);

    // The flat: a long, faint swell and the lightest grain. A salt pan is as
    // level as water because, every wet season, it WAS water.
    let h = Math.sin(x * 0.0135) * Math.cos(z * 0.0119) * 0.16
      + Math.sin(x * 0.031 + 1.7) * 0.06
      + Math.cos(z * 0.027 - 0.6) * 0.05
      + fbm2(x * 0.045, z * 0.045, 3) * 0.12;

    // Far out the pan rises into an eroded shore: a bajada in some bearings,
    // open salt running to the sky in others.
    const az = Math.atan2(z, x);
    const sector = smoothstep(-0.02, 0.18, noise2(Math.cos(az) * 1.6 + 4.1, Math.sin(az) * 1.6 - 2.3));
    const shore = smoothstep(380, 720, r) * sector;
    if (shore > 0) {
      const ridge = ridged2(x / 150 + 3.3, z / 150 - 1.9, 5);
      h += shore * (6 + 42 * Math.pow(ridge, 1.8) + 10 * fbm2(x / 60, z / 60, 3));
    }

    // Mirror flats: standing brine, only beyond the plant. Dead level.
    const wetN = fbm2(x / 95 + 3.1, z / 95 - 7.3, 4);
    let wet = smoothstep(0.08, 0.16, wetN) * smoothstep(135, 185, r) * (1 - smoothstep(0.05, 0.3, shore));
    wet = clamp(wet, 0, 1);
    h = h + (Math.min(h, WATER_Y) - h) * wet;

    // Damp crust inside the walk: brine just below the skin.
    const damp = smoothstep(0.1, 0.22, fbm2(x / 22 - 5.5, z / 22 + 2.2, 3)) * (1 - wet);

    // Rim of the world, tipped down under the haze.
    h -= 40 * smoothstep(HORIZON_R * 0.86, HORIZON_R, r);

    s.height = h;
    s.rock = shore > 0 ? smoothstep(0.1, 0.5, shore) : 0;
    s.wet = wet;
    s.damp = damp;
    s.tone = 0.5 + fbm2(x / 40 + 9.1, z / 40, 3);
    return s;
  }

  return {
    sample,
    height: (x, z) => sample(x, z, tmp).height
  };
}

/** A grid axis: uniform across the walk, growing to the horizon, with `extra` lines forced in. */
function axis(inner, step, growth, outer, extra = []) {
  const pos = [];
  for (let v = -inner; v <= inner + 1e-6; v += step) pos.push(+v.toFixed(4));
  for (const e of extra) if (Math.abs(e) < inner) pos.push(e);
  pos.sort((a, b) => a - b);
  const core = pos.filter((v, i) => i === 0 || v - pos[i - 1] > 0.05);
  let d = step, v = inner;
  const tail = [];
  while (v < outer) {
    d *= growth;
    v += d;
    tail.push(Math.min(v, outer * 1.45));
  }
  return [...tail.map(x => -x).reverse(), ...core, ...tail];
}

/**
 * The ground mesh, with the excavation cut out along its own outline.
 * `holes` is a list of { minX, maxX, minZ, maxZ } rectangles.
 */
export function buildTallowTerrainGeometry(field, { step = 1.25, growth = 1.07, holes = [], tile = 6 } = {}) {
  const ex = [], ez = [];
  for (const h of holes) { ex.push(h.minX, h.maxX); ez.push(h.minZ, h.maxZ); }
  const ax = axis(112, step, growth, HORIZON_R, ex);
  const az = axis(112, step, growth, HORIZON_R, ez);
  const nx = ax.length, nz = az.length;
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const mask = new Float32Array(nx * nz * 4);
  const s = { height: 0, rock: 0, wet: 0, damp: 0, tone: 0 };
  let k = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      let x = ax[i], z = az[j];
      const r = Math.hypot(x, z);
      if (r > HORIZON_R) { x *= HORIZON_R / r; z *= HORIZON_R / r; }
      field.sample(x, z, s);
      pos[k * 3] = x; pos[k * 3 + 1] = s.height; pos[k * 3 + 2] = z;
      uv[k * 2] = x / tile; uv[k * 2 + 1] = z / tile;
      mask[k * 4] = s.rock; mask[k * 4 + 1] = s.wet; mask[k * 4 + 2] = s.damp; mask[k * 4 + 3] = s.tone;
      k++;
    }
  }
  const inHole = (x, z) => holes.some(h => x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ);
  const idx = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const cx = (ax[i] + ax[i + 1]) / 2, cz = (az[j] + az[j + 1]) / 2;
      if (inHole(cx, cz)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aMask', new THREE.BufferAttribute(mask, 4));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const MAX_RUTS = 24;
/** Footprints that darken the ground round their foot (`setTallowContacts`): boxes and circles. */
export const MAX_CONTACT_BOXES = 12;
export const MAX_CONTACT_CIRCLES = 16;
/** Metres one tile of the procedural grit normal covers; the photographed grain replaces it (`setTallowGrain`). */
const GRIT_TILE = 6 / 7.3;
const MAX_PATHS = 16;
/** Polylines per kind: each gets a bounding box the shader tests before its segments. */
export const MAX_TRACK_LINES = 8;

/**
 * Polylines to segments: [ax, az, bx, bz] each, plus one box and one segment
 * span per polyline. The box is the line's extent grown by `reach`, the widest
 * a mark on it is ever drawn: a pixel outside every box skips every segment,
 * which is almost every pixel of the pan.
 */
function segments(lines, max, reach) {
  const out = [];
  const boxes = [];
  const spans = [];
  for (const line of (lines || []).slice(0, MAX_TRACK_LINES)) {
    const first = out.length;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < line.length - 1 && out.length < max; i++) {
      out.push(new THREE.Vector4(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
      for (const [x, z] of [line[i], line[i + 1]]) {
        x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);
      }
    }
    if (out.length === first) continue;
    boxes.push(new THREE.Vector4(x0 - reach, z0 - reach, x1 + reach, z1 + reach));
    spans.push(new THREE.Vector2(first, out.length));
  }
  const n = out.length;
  const lineN = boxes.length;
  while (out.length < max) out.push(new THREE.Vector4(1e5, 1e5, 1e5 + 1, 1e5));
  while (boxes.length < MAX_TRACK_LINES) boxes.push(new THREE.Vector4(1e5, 1e5, -1e5, -1e5));
  while (spans.length < MAX_TRACK_LINES) spans.push(new THREE.Vector2(0, 0));
  return { list: out, n, boxes, spans, lineN };
}

/**
 * The ground's surface.
 *
 * @param {object} o
 *   crust  — buildMaterial-style set { map, normalMap, roughnessMap, aoMap }
 *   grit   — a fine detail normal map
 *   macro  — a non-repeating variation map
 *   strata — rock bed colours by altitude (for the shore)
 *   tracks — { ruts: [[[x,z],...],...], paths: [...] }
 */
export function createTallowTerrainMaterial({ crust, grit, macro, strata, tracks }) {
  const mat = new THREE.MeshStandardMaterial({
    map: crust.map,
    normalMap: crust.normalMap,
    roughnessMap: crust.roughnessMap,
    aoMap: crust.aoMap,
    aoMapIntensity: 0.85,
    roughness: 1.0,
    metalness: 0.0,
    normalScale: new THREE.Vector2(1.0, 1.0)
  });
  // It finishes itself in the same air as everything else; never patch it twice.
  mat.userData.tallowAir = true;
  mat.userData.surfaceMaps = [crust.map, crust.normalMap, crust.roughnessMap, crust.aoMap, grit, macro, strata].filter(Boolean);

  // Reach: a rut and its thrown-up edges are drawn within 3.2 m of the line,
  // a trodden path within 1.1 m (its half-width and its wobble).
  const ruts = segments(tracks?.ruts, MAX_RUTS, 3.3);
  const paths = segments(tracks?.paths, MAX_PATHS, 1.2);
  const tex = t => texture(t || BLANK);
  // Pack all 8 vec4 arrays (ruts, paths, contacts) into one uniformArray (1 WebGPU uniform buffer instead of 8,
  // staying well within WebGPU's 12 maxUniformBuffersPerShaderStage limit alongside cover + frame uniforms).
  const OFF_RUTS = 0;
  const OFF_RUT_BOX = OFF_RUTS + MAX_RUTS;
  const OFF_RUT_SPAN = OFF_RUT_BOX + MAX_TRACK_LINES;
  const OFF_PATHS = OFF_RUT_SPAN + MAX_TRACK_LINES;
  const OFF_PATH_BOX = OFF_PATHS + MAX_PATHS;
  const OFF_PATH_SPAN = OFF_PATH_BOX + MAX_TRACK_LINES;
  const OFF_CONTACT_BOX = OFF_PATH_SPAN + MAX_TRACK_LINES;
  const OFF_CONTACT_CIRC = OFF_CONTACT_BOX + MAX_CONTACT_BOXES;
  const spanV4 = list => list.map(v => new THREE.Vector4(v.x, v.y, 0, 0));
  const contactBoxes = Array.from({ length: MAX_CONTACT_BOXES }, () => new THREE.Vector4());
  const contactCircs = Array.from({ length: MAX_CONTACT_CIRCLES }, () => new THREE.Vector4());
  const packed = [
    ...ruts.list,
    ...ruts.boxes,
    ...spanV4(ruts.spans),
    ...paths.list,
    ...paths.boxes,
    ...spanV4(paths.spans),
    ...contactBoxes,
    ...contactCircs
  ];
  // TSL nodes, `.value` as before (`setTallowGrain` and `setTallowContacts` write them).
  const uniforms = {
    uGrit: tex(grit),
    uMacro: tex(macro),
    uStrata: tex(strata),
    uTerrainData: uniformArray(packed, 'vec4'),
    uRutLines: uniform(ruts.lineN, 'int'),
    uPathLines: uniform(paths.lineN, 'int'),
    // The crystal grain at the player's feet: the procedural grit normal and a neutral grey until the
    // photographed pack lands, then the photo's normal and its high-passed luminance (`setTallowGrain`).
    uGrainAlb: texture(neutralGrey()),
    uGritTile: uniform(GRIT_TILE),
    uGrainK: uniform(0.0),
    uGritK: uniform(0.35),
    // Contact occlusion: the ground darkens toward the foot of every building and round structure.
    uContactBox: { array: contactBoxes },
    uContactN: uniform(0, 'int'),
    uContactCirc: { array: contactCircs },
    uContactCN: uniform(0, 'int')
  };
  mat.userData.terrainUniforms = uniforms;
  mat.userData.surfaceMaps.push(uniforms.uGrainAlb.value);

  // The fields the ground works out once per fragment and the later steps read (GLSL globals).
  const F = {};
  const vTW = varying(modelWorldMatrix.mul(vec4(positionLocal, 1.0)).xyz, 'vTW');
  const vTN = varying(normalize(modelWorldMatrix.mul(vec4(normalLocal, 0.0)).xyz), 'vTN');
  const U = uniforms;
  // mat2(a, b, -b, a) * p, column-major
  const rot = (p, c, sn) => vec2(p.x.mul(c).sub(p.y.mul(sn)), p.x.mul(sn).add(p.y.mul(c)));
  const grainUv = () => rot(vTW.xz, 0.96, 0.28).div(U.uGritTile);

  const ground = m => Fn(() => {
    const vMask = attribute('aMask', 'vec4');
    const gCamD = distance(cameraPosition, vTW).toVar('gCamD');
    const gWet = vMask.y.toVar('gWet');
    const gDamp = vMask.z.toVar('gDamp');
    const gRock = vMask.x.toVar('gRock');
    const m1 = U.uMacro.sample(vTW.xz.div(310.0)).r.toVar('gM1');
    const m2 = U.uMacro.sample(vTW.xz.div(47.0).add(0.37)).r.toVar('gM2');
    // Two scales of one crust, rotated against each other.
    const mapUv = slotUv(m, 'map');
    const uvB = rot(mapUv, 0.8, 0.6).mul(0.37).add(vec2(0.31, 0.57));
    const cA = liveTexture(m, 'map', mapUv).rgb;
    const cB = liveTexture(m, 'map', uvB).rgb;
    const col = mix(cA, cB, sstep(0.35, 0.7, m2).mul(0.35).add(0.25)).toVar('gGround');
    // Far off, the crust is its average: the ridges merge into a white field.
    const avg = vec3(0.60, 0.575, 0.52);   // linear: the crust's mean
    col.assign(mix(col, avg.mul(m2.mul(0.1).add(0.95)), sstep(60.0, 260.0, gCamD).mul(0.7)));
    col.mulAssign(m1.mul(0.2).add(0.9));
    col.assign(mix(col, col.mul(vec3(1.03, 0.99, 0.93)), sstep(0.55, 0.8, m2).mul(0.5)));

    // Crystal grain, photographed: a high-passed detail layer that fades out by 25 m.
    const gl = U.uGrainAlb.sample(grainUv()).r;
    col.mulAssign(float(1.0).add(gl.sub(0.5).mul(0.55).mul(U.uGrainK).mul(float(1.0).sub(sstep(6.0, 25.0, gCamD)))));

    // Contact occlusion round every footprint: darker at the foot, gone by about two metres.
    const occ = float(0.0).toVar('gOcc');
    Loop(MAX_CONTACT_BOXES, ({ i }) => {
      If(i.lessThan(U.uContactN), () => {
        const bx = U.uTerrainData.element(i.add(OFF_CONTACT_BOX)).toVar();
        const q = abs(vTW.xz.sub(bx.xy)).sub(bx.zw).toVar();
        const d = max(length(max(q, 0.0)).add(min(max(q.x, q.y), 0.0)), 0.0).toVar();
        occ.assign(max(occ, max(exp(d.negate().div(0.3)), exp(d.negate().div(1.6)).mul(0.6))));
      });
    });
    Loop(MAX_CONTACT_CIRCLES, ({ i }) => {
      If(i.lessThan(U.uContactCN), () => {
        const c = U.uTerrainData.element(i.add(OFF_CONTACT_CIRC)).toVar();
        const d = max(distance(vTW.xz, c.xy).sub(c.z), 0.0).toVar();
        occ.assign(max(occ, max(exp(d.negate().div(0.3)), exp(d.negate().div(c.z.mul(0.15).add(0.6))).mul(0.6)).mul(c.w)));
      });
    });
    col.mulAssign(float(1.0).sub(occ.mul(0.45)));

    // Damp: greyer and darker where brine sits under the skin.
    col.assign(mix(col, col.mul(vec3(0.78, 0.77, 0.76)), gDamp.mul(0.7)));

    // Tracks and paths. Each polyline is tested by its box first, so a
    // pixel away from every track (nearly all of them) pays for eleven
    // box tests rather than thirty-five segments and their noise.
    const gRut = float(0.0).toVar('gRut');
    const gRutEdge = float(0.0).toVar('gRutEdge');
    const gPath = float(0.0).toVar('gPath');
    const inBox = bb => vTW.x.greaterThanEqual(bb.x).and(vTW.z.greaterThanEqual(bb.y)).and(vTW.x.lessThanEqual(bb.z)).and(vTW.z.lessThanEqual(bb.w));
    Loop(MAX_TRACK_LINES, ({ i: l }) => {
      If(l.lessThan(U.uRutLines).and(inBox(U.uTerrainData.element(l.add(OFF_RUT_BOX)))), () => {
        const span = U.uTerrainData.element(l.add(OFF_RUT_SPAN)).toVar();
        const s0 = int(span.x).toVar();
        const s1 = int(span.y).toVar();
        Loop({ start: s0, end: s1, type: 'int', name: 'ri' }, ({ ri }) => {
          const sg = gSeg(vTW.xz, U.uTerrainData.element(ri));
          If(sg.d.lessThanEqual(3.2), () => {
            // Wheels wander; so do the ruts they leave.
            const wob = gN(vec2(sg.along.mul(0.07), float(ri).mul(3.1))).sub(0.5).mul(0.9).toVar();
            const a1 = abs(abs(sg.side.add(wob)).sub(1.2)).toVar();
            const a2 = abs(abs(sg.side.add(wob.mul(0.6)).add(0.45)).sub(1.25));
            const rut = max(float(1.0).sub(sstep(0.12, 0.34, a1)), float(1.0).sub(sstep(0.1, 0.26, a2)).mul(0.55)).toVar();
            const brk = sstep(0.25, 0.6, gN(vec2(sg.along.mul(0.6), sg.side.mul(3.0).add(float(ri)))));
            gRut.assign(max(gRut, rut.mul(brk.mul(0.45).add(0.55))));
            gRutEdge.assign(max(gRutEdge, float(1.0).sub(sstep(0.34, 0.6, a1)).mul(float(1.0).sub(rut))));
          });
        });
      });
    });
    Loop(MAX_TRACK_LINES, ({ i: l }) => {
      If(l.lessThan(U.uPathLines).and(inBox(U.uTerrainData.element(l.add(OFF_PATH_BOX)))), () => {
        const span = U.uTerrainData.element(l.add(OFF_PATH_SPAN)).toVar();
        const s0 = int(span.x).toVar();
        const s1 = int(span.y).toVar();
        Loop({ start: s0, end: s1, type: 'int', name: 'pi' }, ({ pi }) => {
          const sg = gSeg(vTW.xz, U.uTerrainData.element(pi.add(OFF_PATHS)));
          // A path is its segment, not the whole line it lies on: past 1.1 m
          // (half-width and wobble) nothing is drawn.
          If(sg.d.lessThanEqual(1.1), () => {
            const wob = gN(vec2(sg.along.mul(0.11), float(pi).mul(1.7))).sub(0.5).mul(0.5);
            gPath.assign(max(gPath, float(1.0).sub(sstep(0.35, 0.8, abs(sg.side.add(wob))))));
          });
        });
      });
    });
    // The skin broken: rust-red mud under the salt, wet and dark in the rut bottom.
    const mud = vec3(0.19, 0.082, 0.048).mul(gN(vTW.xz.mul(3.0)).mul(0.3).add(0.8));
    col.assign(mix(col, mud, gRut.mul(0.85)));
    // Crushed crust thrown up either side of a rut: whiter, chalkier.
    col.assign(mix(col, vec3(0.70, 0.67, 0.61), gRutEdge.mul(0.35)));
    // Trodden: the ridges flattened into a grey, faintly pink track.
    col.assign(mix(col, col.mul(vec3(0.84, 0.8, 0.78)), gPath.mul(0.55)));

    // Mirror flats: under the brine the crust is dark and drowned.
    col.assign(mix(col, vec3(0.15, 0.14, 0.125), gWet.mul(0.8)));

    // The shore: bedded rock by altitude, salt drifted over its flats.
    If(gRock.greaterThan(0.002), () => {
      const bed = U.uStrata.sample(vec2(0.5, vTW.y.add(40.0).div(256.0).add(m1.mul(0.02)))).rgb.mul(m2.mul(0.3).add(0.8));
      const steep = float(1.0).sub(tclamp(normalize(vTN).y, 0.0, 1.0));
      col.assign(mix(col, bed, gRock.mul(sstep(0.02, 0.2, steep.add(gRock.mul(0.08))))));
    });
    Object.assign(F, { gCamD, gWet, gDamp, gRock, gRut, gPath });
    return col;
  })();

  addPatch(mat, {
    key: 'tallow-terrain-v3',
    setup() { for (const k in F) delete F[k]; },
    color: (c, m) => vec4(materialReference('color', 'color').mul(ground(m)), 1.0),
    // The steps after the colour read the fields it worked out, so they are built lazily (inside Fn), after it;
    // a pass that builds them without it gets the material's own value.
    roughness: r => Fn(() => {
      if (!F.gCamD) return r;
      const rr = mix(r, 0.5, F.gDamp.mul(0.6)).toVar();
      rr.assign(mix(rr, 0.62, F.gRut.mul(0.7)));
      return mix(rr, 0.4, F.gWet);
    })(),
    normal: (n, m) => {
      if (!m.normalMap) return n;
      const nu = slotUv(m, 'normalMap');
      return Fn(() => {
        if (!F.gCamD) return n;
        const mapN = liveTexture(m, 'normalMap', nu).xyz.mul(2.0).sub(1.0).toVar();
        const mapN2 = liveTexture(m, 'normalMap', rot(nu, 0.8, 0.6).mul(0.37).add(vec2(0.31, 0.57))).xyz.mul(2.0).sub(1.0);
        mapN.xy.assign(mix(mapN.xy, mapN2.xy, 0.3));
        const gritN = U.uGrit.sample(grainUv()).xyz.mul(2.0).sub(1.0);
        mapN.xy.addAssign(gritN.xy.mul(U.uGritK).mul(float(1.0).sub(sstep(3.0, 12.0, F.gCamD))));
        const flatK = max(F.gWet, max(F.gPath.mul(0.7), F.gRut.mul(0.5)));
        mapN.xy.mulAssign(materialReference('normalScale', 'vec2').mul(float(1.0).sub(flatK)).mul(float(1.0).sub(sstep(30.0, 180.0, F.gCamD).mul(0.8))));
        return perturbNormalFromUv(mapN, vec2(1.0), nu, normalViewGeometry);
      })();
    },
    fog: builder => tallowFogNode(builder, rgb => {
      if (!F.gCamD) return;
      const gV = normalize(vTW.sub(cameraPosition)).toVar();
      const T = tallowSkyUniforms.uTTime;
      // Standing brine is a mirror: the sky and the ranges, given back.
      If(F.gWet.greaterThan(0.01), () => {
        const rd = reflect(gV, vec3(0.0, 1.0, 0.0)).toVar();
        rd.y.assign(max(rd.y, 0.0005));
        const fres = pow(float(1.0).sub(max(gV.y.negate(), 0.0)), 5.0).mul(0.95).add(0.05);
        rd.y.addAssign(gN(vTW.xz.mul(0.8).add(T.mul(0.4))).sub(0.5).mul(0.004));
        const refl = tlSky(normalize(rd)).mul(vec3(0.93, 0.92, 0.9));
        rgb.assign(mix(rgb, outputTransform(refl), F.gWet.mul(tclamp(fres.mul(1.1).add(0.25), 0.0, 0.92))));
      });
      // Mirage over the far pan: the low sky, trembling on the ground.
      const grazing = float(1.0).sub(sstep(0.004, 0.035, gV.y.negate()));
      const mir = sstep(240.0, 620.0, F.gCamD).mul(grazing).mul(float(1.0).sub(F.gRock)).mul(0.75).toVar();
      If(mir.greaterThan(0.001), () => {
        const md = vec3(gV.x, abs(gV.y).add(0.002).add(gN(vec2(vTW.x.mul(0.05), T.mul(1.3))).sub(0.5).mul(0.004)), gV.z);
        rgb.assign(mix(rgb, outputTransform(tlSky(normalize(md))), mir));
      });
    })
  });
  return mat;
}

const BLANK = new THREE.Texture();

const gH = Fn(([p]) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453)))
  .setLayout({ name: 'tgH', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
const gN = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(gH(i), gH(i.add(vec2(1.0, 0.0))), f.x), mix(gH(i.add(vec2(0.0, 1.0))), gH(i.add(vec2(1.0, 1.0))), f.x), f.y);
}).setLayout({ name: 'tgN', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

function gSeg(p, s) {
  const a = s.xy;
  const ab = s.zw.sub(a).toVar();
  const L = max(length(ab), 1e-3).toVar();
  const t = ab.div(L).toVar();
  const ap = p.sub(a).toVar();
  const along = tclamp(dot(ap, t), 0.0, L).toVar();
  const side = dot(ap, vec2(t.y.negate(), t.x)).toVar();
  return { d: length(ap.sub(t.mul(along))), along, side };
}

/** A 1x1 mid-grey: the grain layer's neutral value, so the program is the same before and after the photo lands. */
function neutralGrey() {
  const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; // filtered like the photo that replaces it
  t.needsUpdate = true;
  return t;
}

/**
 * Hand the ground the photographed grain (`texture-pack.js` pack `grain`): its normal replaces the procedural grit
 * and its luminance is laid over the crust as detail. `tile` is the photo's size in metres.
 */
export function setTallowGrain(mat, { alb, nor, tile }) {
  const u = mat?.userData.terrainUniforms;
  if (!u) return;
  // The photo's normal is fine enough to alias into a combed sheen at grazing angles: kept light, faded early.
  if (nor) { u.uGrit.value = nor; u.uGritK.value = 0.12; }
  if (alb) { u.uGrainAlb.value = alb; u.uGrainK.value = 1.6; }
  if (nor || alb) u.uGritTile.value = tile;
}

/**
 * The footprints the ground darkens round. `boxes` are world rectangles [cx, cz, halfX, halfZ] (a building's
 * outside faces); `circles` are [x, z, r, strength] (an evaporator's shell, a tower's foot).
 */
export function setTallowContacts(mat, { boxes = [], circles = [] }) {
  const u = mat?.userData.terrainUniforms;
  if (!u) return;
  const nb = Math.min(boxes.length, MAX_CONTACT_BOXES), nc = Math.min(circles.length, MAX_CONTACT_CIRCLES);
  for (let i = 0; i < nb; i++) u.uContactBox.array[i].set(...boxes[i]);
  for (let i = 0; i < nc; i++) u.uContactCirc.array[i].set(...circles[i]);
  u.uContactN.value = nb;
  u.uContactCN.value = nc;
}
