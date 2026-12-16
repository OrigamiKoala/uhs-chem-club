/**
 * terrain.js — the ground of Ligar, from the player's boots to the horizon.
 *
 * ONE HEIGHT FUNCTION, ONE MESH, as on Tallow and Erebus. The walk, the
 * benches, the landing solver and the Node checks all stand on exactly the
 * ground that is drawn. The mesh is one rectilinear grid, fine across the
 * walk and growing geometrically to an 880 m disc, with the excavation's
 * outline written into it as grid lines so the hole is cut along the pit's
 * own walls.
 *
 * THE SHAPE. Inside a hundred metres the quarried plateau is exactly what it
 * was — every site stands where it stood. Beyond it the ground does what a
 * flood-basalt province does: it climbs in TRAP BENCHES. Each flow that
 * poured out and cooled left a flat top and a cliff front, and erosion walked
 * the fronts back, so the country rises in steps, each cliff with a talus
 * apron at its foot, each bench cut back into embayments. In some bearings
 * the benches fall away and the plain runs out to the far country the sky
 * draws.
 *
 * WHAT THE GROUND SHADER DRAWS (per pixel, so it never repeats):
 *  - The column tops the plateau IS: an irregular polygon field a metre
 *    across, each stone at its own tone and its own slight tilt, bevelled at
 *    the rim, with dust packed into the joints — joints LIGHTER than the
 *    stone, which is what a dusty pavement looks like.
 *  - Rain standing in the hollows and in the joints, dead black and giving
 *    back the burning sky. Nothing sells dusk like water on dark stone.
 *  - Ash drifted into the low places, soft over the joints.
 *  - The scoria yard where the plant is, and the haul road's ruts through it.
 *  - On every steep face beyond the walk, the colonnade in section: vertical
 *    column ribs with the flow banding across them.
 */

import * as THREE from 'three';
import { noise2, fbm2, smoothstep, clamp } from '../erebus/noise.js';
import { ligarSkyUniforms, ligarFogNode, lgSky } from './atmosphere.js';
import { addPatch, liveTexture, slotUv } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { perturbNormalFromUv } from '../gpu/tsl-lib.js';
import {
  Fn, If, Loop, int, float, vec2, vec3, vec4, texture, uniform, uniformArray, varying, attribute, output,
  materialReference, modelWorldMatrix, positionLocal, normalLocal, normalViewGeometry, cameraPosition, distance, normalize,
  smoothstep as sstep, step, mix, max, abs, dot, floor, fract, sin, length, pow, reflect, clamp as tclamp
} from 'three/tsl';
import { hillsHeight } from './mine-plan.js';

export const HORIZON_R = 880;

/** The bearing (atan(z, x)) of the gap in the benches the volcano is seen through. */
const WINDOW_AZ = -0.62;

/** The working yard: loose scoria over the pavement where the plant stands. */
const YARD = { cx: 10, cz: 2, hx: 33, hz: 35 };

/**
 * The height field. `height(x, z)` is the surface before the cut (the pit is
 * the world's business, not the field's); `sample` also reports paint masks.
 *
 * @param {number} maxHeight the old plateau's relief scale (ligar.json terrain.maxHeight)
 * @param {object[]} hills the trap-bench hills the workings are driven into (ligar.json `hills`),
 *   added to the plateau (`ligar/mine-plan.js`). `plain` is the ground without them: the datum
 *   the portals' floors are laid from.
 */
export function makeLigarField(maxHeight = 6, hills = []) {
  const tmp = { height: 0, plain: 0, yard: 0, ash: 0, wet: 0, tone: 0 };

  // The plateau, exactly as the world has always stood on it.
  function plateau(x, z, r) {
    const swell =
      Math.sin(x * 0.0112) * Math.cos(z * 0.0131) * 0.5 +
      Math.sin(x * 0.027 + 1.1) * 0.22 +
      Math.cos(z * 0.023 - 0.4) * 0.2;
    const shelf = Math.max(0, Math.sin(x * 0.007 + z * 0.005)) * 0.3;
    const out = Math.max(0, (r - 58) / 42);
    const rise = Math.min(1, out) * Math.min(1, out);
    const grain = Math.sin(x * 1.9) * Math.cos(z * 1.7) * 0.022;
    return (swell + shelf) * (maxHeight * 0.2) + rise * maxHeight * 0.78 + grain;
  }

  // One trap bench: a talus apron rising to a cliff at `edge`, `H` high. The
  // cliff is spread over nine metres, because the grid out there is four and
  // a half metres a cell and a narrower riser would draw as a sawtooth.
  function bench(r, edge, H) {
    const apron = Math.pow(smoothstep(edge - 32, edge - 5, r), 1.5) * 0.3;
    const cliff = smoothstep(edge - 6, edge + 3, r) * 0.7;
    return H * (apron + cliff);
  }

  function sample(x, z, s = tmp) {
    const r = Math.hypot(x, z);
    let h = plateau(x, z, Math.min(r, 100));
    if (r > 100) {
      const az = Math.atan(z, x);
      const c = Math.cos(az), sn = Math.sin(az);
      const dW = Math.atan(Math.sin(az - WINDOW_AZ), Math.cos(az - WINDOW_AZ));
      const open = 1 - 0.92 * (1 - smoothstep(0.45, 0.8, Math.abs(dW)));
      // Past the walk: the plain keeps rising gently to the first apron — and
      // in the window, sinks away instead.
      h += 6 * (1 - Math.exp(-(r - 100) / 30)) * (0.35 + 0.65 * open);
      h -= (1 - open) * Math.max(0, r - 130) * 0.03;
      // Embayments: each bench's front wanders in and out by tens of metres.
      const e1 = 166 + 16 * noise2(c * 2.1 + 3.3, sn * 2.1 - 1.2);
      const e2 = 262 + 30 * noise2(c * 2.8 - 7.1, sn * 2.8 + 4.4);
      // Sectors: in some bearings a bench has been eroded away entirely and
      // the plain runs out toward the far country the sky draws.
      // And to the north-east the benches are gone altogether: that is the
      // window the volcano and the rising moon are seen through.
      const k1 = smoothstep(-0.12, 0.12, noise2(c * 1.3 + 11.0, sn * 1.3)) * open;
      const k2 = smoothstep(-0.15, 0.1, noise2(c * 1.6 - 4.0, sn * 1.6 + 2.0)) * Math.max(k1, 0.35) * open;
      h += bench(r, e1, 15 + 5 * noise2(c * 4.0, sn * 4.0)) * k1;
      h += bench(r, e2, 19 + 6 * noise2(c * 3.0 + 2.0, sn * 3.0)) * k2;
      // Past the upper bench's rim the plateau falls gently away, so the rim
      // is the skyline and the far country (drawn in the sky) shows over it.
      const rimK = Math.max(k1, k2);
      h -= Math.max(0, r - (e2 + 35)) * 0.14 * rimK;
      // Ragged bench tops and the odd butte standing off a front.
      h += fbm2(x / 40, z / 40, 3) * 3.0 * smoothstep(110, 180, r) * (0.4 + 0.6 * open);
      // The rim of the world, tipped down under the haze.
      h -= 30 * smoothstep(HORIZON_R * 0.8, HORIZON_R, r);
    }

    // Paint masks.
    const yx = Math.abs(x - YARD.cx) / YARD.hx;
    const yz = Math.abs(z - YARD.cz) / YARD.hz;
    const edgeN = 0.18 * noise2(x * 0.09, z * 0.09);
    const yard = 1 - smoothstep(0.82, 1.0, Math.max(yx, yz) + edgeN);
    const ash = smoothstep(-0.05, 0.25, fbm2(x / 26 + 4.2, z / 26 - 1.3, 3)) * (1 - yard * 0.6);
    // Rain pools: in the walk only, where the ground is locally low.
    const lowN = fbm2(x / 13 - 2.2, z / 13 + 6.1, 3);
    const wet = smoothstep(0.16, 0.26, lowN) * (1 - smoothstep(90, 115, r));

    s.plain = h;
    if (hills.length) h += hillsHeight(hills, x, z);
    s.height = h;
    s.yard = yard;
    s.ash = ash;
    s.wet = clamp(wet, 0, 1);
    s.tone = 0.5 + fbm2(x / 35 + 9.1, z / 35, 3);
    return s;
  }

  return {
    sample,
    height: (x, z) => sample(x, z, tmp).height,
    /** The ground before any hill is raised on it. */
    plain: (x, z) => { sample(x, z, tmp); return tmp.plain; }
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
export function buildLigarTerrainGeometry(field, { step = 1.25, growth = 1.065, holes = [], inner = 112 } = {}) {
  const ex = [], ez = [];
  for (const h of holes) { ex.push(h.minX, h.maxX); ez.push(h.minZ, h.maxZ); }
  const ax = axis(inner, step, growth, HORIZON_R, ex);
  const az = axis(inner, step, growth, HORIZON_R, ez);
  const nx = ax.length, nz = az.length;
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const mask = new Float32Array(nx * nz * 4);
  const s = { height: 0, yard: 0, ash: 0, wet: 0, tone: 0 };
  let k = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      let x = ax[i], z = az[j];
      const r = Math.hypot(x, z);
      if (r > HORIZON_R) { x *= HORIZON_R / r; z *= HORIZON_R / r; }
      field.sample(x, z, s);
      pos[k * 3] = x; pos[k * 3 + 1] = s.height; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 2.5; uv[k * 2 + 1] = z / 2.5;
      mask[k * 4] = s.yard; mask[k * 4 + 1] = s.ash; mask[k * 4 + 2] = s.wet; mask[k * 4 + 3] = s.tone;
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

/**
 * A flat patch of ground (the quarry floor) drawn with the SAME surface as the
 * plateau, so a puddle in the pit is the same water as a puddle on top.
 * `wetAt(x, z)` and `yard` paint it; `y(x, z)` is its height.
 */
export function buildFloorGeometry({ minX, maxX, minZ, maxZ, y, step = 0.8, wetAt = null, yard = 1 }) {
  const nx = Math.max(2, Math.ceil((maxX - minX) / step) + 1);
  const nz = Math.max(2, Math.ceil((maxZ - minZ) / step) + 1);
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const mask = new Float32Array(nx * nz * 4);
  let k = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = minX + (maxX - minX) * i / (nx - 1);
      const z = minZ + (maxZ - minZ) * j / (nz - 1);
      pos[k * 3] = x; pos[k * 3 + 1] = y(x, z); pos[k * 3 + 2] = z;
      uv[k * 2] = x / 2.5; uv[k * 2 + 1] = z / 2.5;
      mask[k * 4] = yard;
      mask[k * 4 + 1] = 0.25;
      mask[k * 4 + 2] = wetAt ? wetAt(x, z) : 0;
      mask[k * 4 + 3] = 0.45 + 0.3 * (0.5 + noise2(x * 0.1, z * 0.1));
      k++;
    }
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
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
/** Polylines per kind: each gets a bounding box the shader tests before its segments. */
export const MAX_TRACK_LINES = 8;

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
  const lineN = boxes.length;
  while (out.length < max) out.push(new THREE.Vector4(1e5, 1e5, 1e5 + 1, 1e5));
  while (boxes.length < MAX_TRACK_LINES) boxes.push(new THREE.Vector4(1e5, 1e5, -1e5, -1e5));
  while (spans.length < MAX_TRACK_LINES) spans.push(new THREE.Vector2(0, 0));
  return { list: out, boxes, spans, lineN };
}

/**
 * The ground's surface.
 *
 * @param {object} o
 *   stone       — { map, normalMap, roughnessMap, aoMap }: the weathered top of a
 *                 column, the micro-detail inside every polygon
 *   grit        — { map }: scoria albedo, for the yard (normal + roughness packed in gritNR)
 *   gritNR      — scoria normal XY (RG) + roughness (B) packed into one map
 *   detailMacro — fine detail normal XY (RG) + non-repeating macro variation (B) packed into one map
 *   tracks      — { ruts: [[[x,z],...],...] }
 */
export function createLigarTerrainMaterial({ stone, grit, gritNR, detailMacro, detail, macro, tracks }) {
  const mat = new THREE.MeshStandardMaterial({
    map: stone.map,
    normalMap: stone.normalMap,
    roughnessMap: stone.roughnessMap,
    aoMap: stone.aoMap,
    aoMapIntensity: 0.8,
    roughness: 1.0,
    metalness: 0.0,
    normalScale: new THREE.Vector2(1.0, 1.0)
  });
  mat.userData.ligarAir = true;
  const nrTex = gritNR || grit.normalMap;
  const dmTex = detailMacro || detail || macro;
  mat.userData.surfaceMaps = [stone.map, stone.normalMap, stone.roughnessMap, stone.aoMap,
    grit.map, nrTex, dmTex].filter(Boolean);

  // Two pairs (grit normal XY + roughness, detail normal XY + macro) are packed into one map each so the
  // fragment shader stays within WebGPU's guaranteed 16 sampled textures per stage (with shadow maps, bake
  // maps, environment and GTAO all bound alongside the terrain).
  const ruts = segments(tracks?.ruts, MAX_RUTS, 3.3);
  const tex = t => texture(t || BLANK);
  // Pack ruts, bounding boxes, and spans into one vec4 uniformArray (1 WebGPU uniform buffer instead of 3).
  const OFF_RUT_BOX = MAX_RUTS;
  const OFF_RUT_SPAN = MAX_RUTS + MAX_TRACK_LINES;
  const rutPacked = [
    ...ruts.list,
    ...ruts.boxes,
    ...ruts.spans.map(v => new THREE.Vector4(v.x, v.y, 0, 0))
  ];
  const uniforms = {
    uGritMap: tex(grit.map),
    uGritNR: tex(nrTex),
    uDetailMacro: tex(dmTex),
    uRutData: uniformArray(rutPacked, 'vec4'),
    uRutLines: uniform(ruts.lineN, 'int')
  };
  mat.userData.groundUniforms = Object.keys(uniforms);
  Object.defineProperty(mat, 'uniforms', { value: uniforms, enumerable: false });

  // The fields the ground works out once per fragment and every later step reads (GLSL globals).
  const F = {};
  const gVaryW = varying(modelWorldMatrix.mul(vec4(positionLocal, 1.0)).xyz, 'vGW');
  const gVaryN = varying(normalize(modelWorldMatrix.mul(vec4(normalLocal, 0.0)).xyz), 'vGN');

  const ground = (m) => Fn(() => {
    const vGW = gVaryW;
    const vMask = attribute('aMask', 'vec4');
    const gCamD = distance(cameraPosition, vGW).toVar('gCamD');
    const gYard = vMask.x.toVar('gYard');
    const gAsh = vMask.y.toVar('gAsh');
    const gWet = vMask.z.toVar('gWet');
    const Ng = normalize(gVaryN).toVar('gNg');
    const gCliff = float(1.0).sub(sstep(0.55, 0.8, Ng.y)).toVar('gCliff');
    const m1 = uniforms.uDetailMacro.sample(vGW.xz.div(280.0)).b.toVar('gM1');
    const m2 = uniforms.uDetailMacro.sample(vGW.xz.div(41.0).add(0.37)).b.toVar('gM2');
    const near = float(1.0).sub(sstep(55.0, 140.0, gCamD)).toVar('gNear');

    // THE COLUMN TOPS.
    // Past two hundred metres a stone is under a pixel and the pavement is
    // drawn as its average below, so the cell search is skipped there.
    const edge = float(1.0).toVar('gEdge');
    const cr = float(0.5).toVar('gCr');
    const cr2 = float(0.0).toVar('gCr2');
    const gTilt = vec2(0.0).toVar('gTilt');
    const gRimDir = vec2(0.0).toVar('gRimDir');
    If(gCamD.lessThan(200.0), () => {
      const cc = gCells(vGW.xz.div(1.05), gRimDir);
      edge.assign(cc.x.mul(1.05));
      const cid = cc.yz;
      cr.assign(gH1(cid.mul(1.37)));
      cr2.assign(gH1(cid.mul(0.71).add(5.3)));
      gTilt.assign(gH2(cid.add(3.1)).sub(0.5).mul(0.16));
    });
    // A stone sunk a little is where water and dust sit first.
    const sunk = step(0.72, cr2).toVar('gSunk');
    const gJoint = float(1.0).sub(sstep(0.012, sunk.mul(0.03).add(0.035), edge)).mul(near).toVar('gJoint');
    const gRim = float(1.0).sub(sstep(0.03, 0.11, edge)).mul(near).toVar('gRim');

    const stoneC = liveTexture(m, 'map').rgb.toVar('gStone');
    stoneC.mulAssign(cr.mul(0.42).add(0.78));                          // every stone its own
    stoneC.mulAssign(m1.mul(0.3).add(0.85));
    stoneC.assign(mix(stoneC, stoneC.mul(vec3(1.12, 1.0, 0.86)), sstep(0.55, 0.8, m2).mul(0.4)));
    // Weathered rims are paler: the edge dries first and catches dust.
    stoneC.assign(mix(stoneC, stoneC.mul(1.35).add(vec3(0.02, 0.016, 0.01)), gRim.mul(0.35)));
    // Lichen: orange and grey-green crusts on the stones nobody walks.
    const lich = sstep(0.62, 0.8, gN(vGW.xz.mul(0.7).add(cr.mul(9.0)))).mul(float(1.0).sub(gYard)).mul(near);
    const lichC = mix(vec3(0.33, 0.13, 0.04), vec3(0.2, 0.21, 0.15), step(0.5, cr));
    stoneC.assign(mix(stoneC, lichC, lich.mul(0.55).mul(sstep(0.1, 0.4, edge))));
    // A film of dust over every stone (it is a quarry), and dust packed
    // into the joints, lighter than the stone it separates.
    const dust = vec3(0.13, 0.105, 0.08).mul(m2.mul(0.3).add(0.85)).toVar('gDust');
    stoneC.assign(mix(stoneC, dust, sstep(0.4, 0.8, m1).mul(0.2).add(0.22)));
    const col = mix(stoneC, dust, gJoint.mul(0.85)).toVar('gGround');
    // Far off, the pavement is its average: joints merge into a brown field.
    const avg = vec3(0.074, 0.062, 0.051).mul(m2.mul(0.2).add(0.9));
    col.assign(mix(col, avg, sstep(50.0, 220.0, gCamD).mul(0.65)));

    // Ash drifted into the low places.
    const ashN = gN(vGW.xz.mul(0.35)).mul(0.6).add(gN(vGW.xz.mul(1.3)).mul(0.4)).toVar('gAshN');
    const ash = sstep(0.35, 0.75, gAsh.add(ashN.sub(0.5).mul(0.5)));
    col.assign(mix(col, vec3(0.12, 0.098, 0.078).mul(ashN.mul(0.3).add(0.85)), ash.mul(0.75)));

    // The yard: loose scoria over everything.
    const mapUv = slotUv(m, 'map');
    const gritC = uniforms.uGritMap.sample(mapUv.mul(1.3)).rgb;
    const yard = sstep(0.3, 0.7, gYard.add(m2.sub(0.5).mul(0.4)));
    col.assign(mix(col, gritC.mul(m1.mul(0.2).add(0.9)), yard));

    // The haul road: ruts through the scoria, and the crushed berm between.
    const gRut = float(0.0).toVar('gRut');
    const rutEdge = float(0.0).toVar('gRutEdge');
    Loop(MAX_TRACK_LINES, ({ i: l }) => {
      If(l.lessThan(uniforms.uRutLines), () => {
        const bb = uniforms.uRutData.element(l.add(OFF_RUT_BOX));
        If(vGW.x.greaterThanEqual(bb.x).and(vGW.z.greaterThanEqual(bb.y)).and(vGW.x.lessThanEqual(bb.z)).and(vGW.z.lessThanEqual(bb.w)), () => {
          const span = uniforms.uRutData.element(l.add(OFF_RUT_SPAN)).toVar();
          const s0 = int(span.x).toVar();
          const s1 = int(span.y).toVar();
          Loop({ start: s0, end: s1, type: 'int', name: 'ri' }, ({ ri }) => {
            const sg = gSeg(vGW.xz, uniforms.uRutData.element(ri));
            If(sg.d.lessThanEqual(3.2), () => {
              const wob = gN(vec2(sg.along.mul(0.07), float(ri).mul(3.1))).sub(0.5).mul(0.9);
              const s1 = abs(abs(sg.side.add(wob)).sub(1.25)).toVar();
              const rut = float(1.0).sub(sstep(0.14, 0.36, s1)).toVar();
              gRut.assign(max(gRut, rut));
              rutEdge.assign(max(rutEdge, float(1.0).sub(sstep(0.36, 0.7, s1)).mul(float(1.0).sub(rut))));
            });
          });
        });
      });
    });
    col.assign(mix(col, vec3(0.045, 0.038, 0.032), gRut.mul(0.8)));
    col.assign(mix(col, col.mul(1.25), rutEdge.mul(0.3)));
    // Water stands in a rut bottom.
    gWet.assign(max(gWet, gRut.mul(0.55).mul(step(0.45, gN(vGW.xz.mul(0.25))))));

    // Rain: the pools, and the joints that hold water beyond them.
    const pool = sstep(0.45, 0.75, gWet.add(gN(vGW.xz.mul(0.9)).sub(0.5).mul(0.35))).toVar('gPool');
    const wetJ = gJoint.mul(sstep(0.1, 0.4, gWet.add(sunk.mul(0.12))));
    gWet.assign(tclamp(max(pool, wetJ), 0.0, 1.0).mul(float(1.0).sub(gCliff)));
    // Damp stone round a pool is darker before it is wet.
    col.mulAssign(float(1.0).sub(sstep(0.2, 0.55, vMask.z).mul(0.35).mul(float(1.0).sub(pool))));
    col.assign(mix(col, vec3(0.012, 0.011, 0.01), gWet.mul(0.9)));

    // THE CLIFFS beyond the walk: the colonnade in section.
    If(gCliff.greaterThan(0.01), () => {
      const hzN = normalize(Ng.xz.add(1e-4));
      const along = dot(vGW.xz, vec2(hzN.y.negate(), hzN.x)).toVar();
      const shift = gN(vec2(vGW.y.mul(0.05), along.mul(0.1))).mul(0.8);
      const colId = floor(along.div(1.6).add(shift));
      const colF = fract(along.div(1.6).add(shift)).toVar();
      const rib = sstep(0.0, 0.12, colF).mul(sstep(1.0, 0.88, colF));
      const band = gN(vec2(along.mul(0.02), vGW.y.mul(0.35)));
      const cliffC = vec3(0.05, 0.045, 0.04).mul(gH1(vec2(colId, 1.0)).mul(0.6).add(0.7)).mul(rib.mul(0.5).add(0.6)).mul(band.mul(0.4).add(0.8)).toVar();
      // Iron weep down the face.
      cliffC.assign(mix(cliffC, vec3(0.12, 0.05, 0.02), sstep(0.7, 0.9, gN(vec2(along.mul(0.4), vGW.y.mul(0.05)))).mul(0.4)));
      col.assign(mix(col, cliffC, gCliff));
    });
    Object.assign(F, { gCamD, gYard, gWet, gCliff, gJoint, gRim, gTilt, gRimDir, vGW });
    return col;
  })();

  addPatch(mat, {
    key: 'ligar-terrain-v1',
    setup() { for (const k in F) delete F[k]; },
    color(c, m) {
      return vec4(materialReference('color', 'color').mul(ground(m)), 1.0);
    },
    // The steps after the colour read the fields the colour step worked out, so they are built lazily (inside Fn),
    // when the colour has been; a pass that builds them without it gets the material's own value.
    roughness: (r, m) => Fn(() => {
      if (!F.gYard) return r;
      const ru = slotUv(m, 'roughnessMap');
      const rr = mix(r, uniforms.uGritNR.sample(ru.mul(1.3)).b, sstep(0.3, 0.7, F.gYard)).toVar();
      rr.assign(mix(rr, 0.97, F.gJoint.mul(float(1.0).sub(F.gWet))));
      return mix(rr, 0.04, F.gWet);
    })(),
    normal(n, m) {
      if (!m.normalMap) return n;
      const nu = slotUv(m, 'normalMap');
      return Fn(() => {
        if (!F.gYard) return n;
        const mapN = liveTexture(m, 'normalMap', nu).xyz.mul(2.0).sub(1.0).toVar();
        const gN2 = uniforms.uGritNR.sample(nu.mul(1.3)).xy.mul(2.0).sub(1.0);
        mapN.xy.assign(mix(mapN.xy, gN2.mul(1.2), sstep(0.3, 0.7, F.gYard)));
        const detN = uniforms.uDetailMacro.sample(nu.mul(3.1)).xy.mul(2.0).sub(1.0);
        mapN.xy.addAssign(detN.mul(0.3).mul(float(1.0).sub(sstep(4.0, 18.0, F.gCamD))));
        // Each column top at its own slight tilt, and the rim rolling off
        // toward the joint: the bevel is what catches a sun this low.
        const stoneK = float(1.0).sub(sstep(0.3, 0.7, F.gYard)).mul(float(1.0).sub(F.gCliff));
        mapN.xy.addAssign(F.gTilt.mul(stoneK));
        mapN.xy.addAssign(F.gRimDir.mul(F.gRim).mul(0.9).mul(stoneK));
        mapN.xy.mulAssign(materialReference('normalScale', 'vec2').mul(float(1.0).sub(F.gWet)).mul(float(1.0).sub(sstep(30.0, 160.0, F.gCamD).mul(0.75))));
        return perturbNormalFromUv(mapN, vec2(1.0), nu, normalViewGeometry);
      })();
    },
    // The joint is a crack: light does not get to the bottom of it.
    indirect: () => ({ diffuse: Fn(() => (F.gJoint ? float(1.0).sub(F.gJoint.mul(0.5).mul(float(1.0).sub(F.gWet))) : float(1.0)))() }),
    fog(builder) {
      const air = ligarFogNode(builder);
      return Fn(() => {
        if (!F.gWet) return air;
        const vGW = F.vGW;
        const gV = normalize(vGW.sub(cameraPosition)).toVar();
        // Standing water is a mirror of the burning sky.
        If(F.gWet.greaterThan(0.01), () => {
          const rd = reflect(gV, vec3(0.0, 1.0, 0.0)).toVar();
          rd.y.assign(max(rd.y, 0.0008));
          const ripple = gN(vGW.xz.mul(3.0).add(ligarSkyUniforms.uLTime.mul(0.7))).sub(0.5).mul(0.012).mul(float(1.0).sub(sstep(10.0, 60.0, F.gCamD))).toVar();
          rd.x.addAssign(ripple);
          rd.z.subAssign(ripple);
          const fres = pow(float(1.0).sub(max(gV.y.negate(), 0.0)), 5.0).mul(0.97).add(0.03);
          const refl = lgSky(normalize(rd)).mul(0.92);
          output.rgb.assign(mix(output.rgb, outputTransform(refl), F.gWet.mul(tclamp(fres.mul(1.05).add(0.18), 0.0, 0.95))));
        });
        return air;
      })();
    }
  });
  return mat;
}

const BLANK = new THREE.Texture();

const gH1 = Fn(([p]) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453)))
  .setLayout({ name: 'gH1', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
const gH2 = Fn(([p]) => fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))).mul(43758.5453)))
  .setLayout({ name: 'gH2', type: 'vec2', inputs: [{ name: 'p', type: 'vec2' }] });
const gN = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(gH1(i), gH1(i.add(vec2(1.0, 0.0))), f.x), mix(gH1(i.add(vec2(0.0, 1.0))), gH1(i.add(vec2(1.0, 1.0))), f.x), f.y);
}).setLayout({ name: 'gN', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

// The column tops: an irregular polygon field. Returns the distance to the nearest joint in .x, the cell id
// in .yz, and writes the way to that joint (for the bevel) into `rimDir`.
function gCells(p, rimDir) {
  return Fn(() => {
    const i = floor(p).toVar();
    const f = fract(p).toVar();
    const mr = vec2(0.0).toVar();
    const mg = vec2(0.0).toVar();
    const md = float(8.0).toVar();
    Loop({ start: -1, end: 2, type: 'int', name: 'cy' }, ({ cy }) => {
      Loop({ start: -1, end: 2, type: 'int', name: 'cx' }, ({ cx }) => {
        const g = vec2(float(cx), float(cy));
        const o = gH2(i.add(g)).mul(0.7).add(0.15);
        const r = g.add(o).sub(f).toVar();
        const d = dot(r, r).toVar();
        If(d.lessThan(md), () => { md.assign(d); mr.assign(r); mg.assign(g); });
      });
    });
    const ed = float(8.0).toVar();
    const edir = vec2(0.0).toVar();
    // Sites are jittered within 0.15–0.85 of their cell, so the nearest
    // joint is always among the 3 x 3 round the winner.
    Loop({ start: -1, end: 2, type: 'int', name: 'ey' }, ({ ey }) => {
      Loop({ start: -1, end: 2, type: 'int', name: 'ex' }, ({ ex }) => {
        const g = mg.add(vec2(float(ex), float(ey))).toVar();
        const o = gH2(i.add(g)).mul(0.7).add(0.15);
        const r = g.add(o).sub(f).toVar();
        const dd = r.sub(mr).toVar();
        If(dot(dd, dd).greaterThan(1e-5), () => {
          const e = dot(mr.add(r).mul(0.5), normalize(dd)).toVar();
          If(e.lessThan(ed), () => { ed.assign(e); edir.assign(normalize(dd)); });
        });
      });
    });
    rimDir.assign(edir);
    return vec3(ed, i.add(mg));
  })();
}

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
