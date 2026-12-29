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
 * What lies on it is `createLigarTerrainMaterial`, below.
 */

import * as THREE from 'three';
import { noise2, fbm2, smoothstep, clamp } from '../erebus/noise.js';
import { ligarSkyUniforms, ligarFogNode, skyLight } from './atmosphere.js';
import { picture } from './pictures.js';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import {
  Fn, If, Loop, int, float, vec2, vec3, vec4, texture, uniform, uniformArray, renderGroup, attribute,
  positionWorld, cameraPosition, cameraViewMatrix, normalize,
  smoothstep as sstep, mix, max, min, step, abs, dot, floor, fract, sin, length, reflect, clamp as tclamp
} from 'three/tsl';
import { hillsHeight } from './mine-plan.js';
import { cliffRise } from './cliffs.js';

export const HORIZON_R = 880;

/** The bearing (atan(z, x)) of the gap in the benches the volcano is seen through. */
const WINDOW_AZ = -0.62;

/** Ground graded level for a cast slab: its centre, how far the level runs, where it has run out, and the point whose height it takes. */
const GRADED = [{ x: -36, z: -0.9, flat: 10.2, out: 14.5, ax: -36, az: 1 }];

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

    for (const g of GRADED) { const d = Math.hypot(x - g.x, z - g.z); if (d < g.out) h += (plateau(g.ax, g.az, Math.hypot(g.ax, g.az)) - 0.02 - h) * (1 - smoothstep(g.flat, g.out, d)); }
    s.plain = h;
    s.height = h;
    if (hills.length) { h += hillsHeight(hills, x, z); h += cliffRise(x, z, r); }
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

/** The ground's colour seen from above, for the flat map (sRGB 0..255): the mean of each picture the shader lays there. `sunk` is a floor cut below the plateau. */
export function mapGround(field, tracks, x, z, sunk = false) {
  const s = field.sample(x, z, {}), f = 0.5 + fbm2(x / 11 + 3.1, z / 11 - 7.4, 3), yard = sunk ? 1 : s.yard;
  const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  let c = mix3(mix3([88, 88, 85], [76, 75, 73], smoothstep(0.1, 0.5, s.ash)), [80, 78, 76], yard);
  let rut = 0;
  for (const line of tracks?.ruts || []) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    rut = Math.max(rut, 1 - smoothstep(0.3, 0.6, Math.abs(Math.hypot(x - ax - dx * t, z - az - dz * t) - 1.25)));
  }
  c = mix3(c, [74, 82, 48], smoothstep(0.42, 0.62, f) * (1 - smoothstep(0.02, 0.35, yard)) * (1 - rut) * 0.85);
  c = mix3(c, [50, 48, 44], rut * 0.7);
  return mix3(c, [48, 53, 58], s.wet * 0.6);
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
 * The ground's surface, wet from the rain. Every picture is a photograph laid in world metres (`pictures.js`):
 *
 *   THE COLUMN TOPS  the pavement: polygons a metre across, each its own piece of one weathered stone, standing a little proud or sunk, moss and grit in the
 *                    joints between them
 *   THE GRAVEL       crushed black basalt over the yard, the ruts of the haul road pressed into it
 *   THE TALUS        broken stone on the banks
 *   THE MOSS         on the stones nobody walks, thick where water is held
 *   THE CLIFFS       past the walk: columns in section
 *
 * Water stands where the ground is lowest and shows the photographed sky. `aMask` says what lies where: yard, drift, wet, tone.
 *
 * @param {object} o  tracks { ruts: [[[x,z],...],...] }
 */
export function createLigarTerrainMaterial({ tracks } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  mat.userData.ligarAir = true;
  mat.userData.skinMean = 0x45463c;
  const ruts = segments(tracks?.ruts, MAX_RUTS, 3.3);
  // Ruts, their bounding boxes and their spans in one uniform array.
  const OFF_RUT_BOX = MAX_RUTS, OFF_RUT_SPAN = MAX_RUTS + MAX_TRACK_LINES;
  const uRutData = uniformArray([...ruts.list, ...ruts.boxes, ...ruts.spans.map(v => new THREE.Vector4(v.x, v.y, 0, 0))], 'vec4').setGroup(renderGroup);
  const uRutLines = uniform(ruts.lineN, 'int');
  const lc = texture(picture('lid_c')), ln = texture(picture('lid_n')), gc = texture(picture('gravel_c')), gn = texture(picture('gravel_n'));
  const mc = texture(picture('moss_c')), fc = texture(picture('face_c'));
  const slope = n => n.xy.mul(2.0).sub(1.0);

  let S = null;
  const look = () => {
    const P = positionWorld, V = cameraPosition.sub(P).toVar('gV'), far = length(V).toVar('gFar'); V.divAssign(far);
    const K = attribute('aMask', 'vec4').toVar('gK'), N = normalize(surfaceNormalWorld()).toVar('gNw');
    const cliff = float(1).sub(sstep(0.50, 0.74, N.y)).toVar('gCliff'), bank = sstep(0.965, 0.86, N.y).toVar('gBank');
    const w = P.xz, t = vec2(w.x.mul(0.8).add(w.y.mul(0.6)), w.y.mul(0.8).sub(w.x.mul(0.6)));
    const f = weatherFbm(w.mul(0.11).add(3)).toVar('gF'), g = weatherFbm(w.mul(0.9)).toVar('gG'), fine = weatherNoise(w.mul(5.3)).toVar('gFine');
    const wide = sstep(30, 130, far).toVar('gWide');

    /* the stones */
    const rim = vec2(0).toVar('gRimDir'), edge = float(0.3).toVar('gEdge'), id = vec2(0).toVar('gId');
    If(far.lessThan(170), () => { const c = gCells(w.div(0.82).add(vec2(weatherNoise(w.mul(0.33)), weatherNoise(w.mul(0.33).add(31))).sub(0.5).mul(1.6)), rim); edge.assign(c.x.mul(0.82)); id.assign(c.yz); });
    const own = gH1(id.mul(1.37)).toVar('gOwn'), own2 = gH1(id.mul(0.71).add(5.3)).toVar('gOwn2'), turn = gH2(id.add(3.1)).toVar('gTurn');
    const lu = mix(w.div(2.0).add(turn.mul(5)), t.div(11), wide.mul(0.7)).toVar('gLu');
    const l = lc.sample(lu).rgb.toVar('gL'), lh = ln.sample(lu).toVar('gLn');
    const sunk = sstep(0.55, 0.95, own2).toVar('gSunk'), fade = sstep(170, 60, far).toVar('gFade');
    const gap = mix(0.012, 0.045, own2).mul(fine.mul(0.8).add(0.6)).toVar('gGap');
    const joint = float(1).sub(sstep(gap.mul(0.45), gap, edge)).mul(fade).toVar('gJoint'), lip = float(1).sub(sstep(gap, gap.add(0.13), edge)).mul(fade).toVar('gLip');
    const c = l.mul(own.mul(0.30).add(0.72)).mul(mix(vec3(1.05, 1.0, 0.94), vec3(0.95, 1.0, 1.05), own2)).toVar('gC');
    c.mulAssign(lip.mul(0.10).add(0.86));                                      // the worn arris is paler
    const n = slope(lh).mul(1.25).add(turn.sub(0.5).mul(0.22).mul(fade)).add(rim.mul(lip).mul(0.45)).toVar('gN2');
    const h = mix(float(0.62), float(0.36), sunk).sub(joint.mul(0.5)).toVar('gH');

    /* the gravel, and what has washed in between the stones */
    const q = sstep(0.42, 0.58, weatherNoise(w.mul(0.45))).toVar('gQ');
    const gu = mix(w.div(2.5), t.div(13), wide.mul(0.65)).toVar('gGu');
    const a = mix(gc.sample(gu).rgb, gc.sample(t.div(2.9)).rgb, q).toVar('gA'), ah = mix(gn.sample(gu), gn.sample(t.div(2.9)), q).toVar('gAn');
    const yard = sstep(0.34, 0.60, K.x.add(f.sub(0.5).mul(0.55)).add(ah.b.sub(0.5).mul(0.24))).toVar('gYard');
    joint.mulAssign(float(1).sub(yard)); lip.mulAssign(float(1).sub(yard));
    const drift = sstep(0.24, 0.44, K.y.mul(0.8).add(g.mul(0.46)).add(f.sub(0.5).mul(1.1)).add(sunk.mul(0.18)).add(joint.mul(0.55)).add(ah.b.mul(0.16)).sub(lh.b.mul(0.06)));
    const grit = max(yard, drift).toVar('gGrit');
    c.assign(mix(c, a.mul(vec3(1.12, 1.09, 1.05)), grit)); n.assign(mix(n, slope(ah).mul(1.35), grit)); h.assign(mix(h, ah.b.mul(0.34).add(0.18), grit));

    // Grit fills a joint to its lip and hides it: only here and there does the line of one still show through.
    joint.mulAssign(float(1).sub(grit.mul(sstep(0.75, 0.35, g).mul(0.35).add(0.65)))); lip.mulAssign(float(1).sub(grit));

    /* the banks */
    If(bank.greaterThan(0.01), () => {
      const b = sstep(0.3, 0.7, bank.add(g.sub(0.5).mul(0.6))), th = gn.sample(w.div(4.6)).toVar();     // broken stone is the gravel seen larger: with the light's own maps the ground is at the limit of 16 pictures
      c.assign(mix(c, gc.sample(w.div(4.6)).rgb.mul(1.12), b)); n.assign(mix(n, slope(th).mul(1.3), b)); h.assign(mix(h, th.b, b));
    });

    /* the haul road */
    const rut = float(0).toVar('gRut'), berm = float(0).toVar('gBerm');
    Loop(MAX_TRACK_LINES, ({ i: line }) => {
      If(line.lessThan(uRutLines), () => {
        const bb = uRutData.element(line.add(OFF_RUT_BOX));
        If(w.x.greaterThanEqual(bb.x).and(w.y.greaterThanEqual(bb.y)).and(w.x.lessThanEqual(bb.z)).and(w.y.lessThanEqual(bb.w)), () => {
          const span = uRutData.element(line.add(OFF_RUT_SPAN)).toVar();
          Loop({ start: int(span.x).toVar(), end: int(span.y).toVar(), type: 'int', name: 'ri' }, ({ ri }) => {
            const sg = gSeg(w, uRutData.element(ri));
            If(sg.d.lessThanEqual(3.2), () => {
              const wob = gN(vec2(sg.along.mul(0.07), float(ri).mul(3.1))).sub(0.5).mul(0.9);
              const off = abs(abs(sg.side.add(wob)).sub(1.25)).add(g.sub(0.5).mul(0.12)).toVar();
              const r = float(1).sub(sstep(0.16, 0.40, off)).toVar();
              rut.assign(max(rut, r)); berm.assign(max(berm, float(1).sub(sstep(0.40, 0.75, off)).mul(float(1).sub(r))));
            });
          });
        });
      });
    });
    // Tyres press the grit to mud, and leave their blocks in it.
    const mud = vec3(0.046, 0.043, 0.038).mul(fine.mul(0.35).add(g.mul(0.5)).add(0.6));
    c.assign(mix(c, mud, rut.mul(0.72))); c.mulAssign(berm.mul(0.22).add(1)); h.assign(mix(h, h.mul(0.5).sub(0.06), rut).add(berm.mul(0.12)));

    /* the moss */
    const wild = float(1).sub(sstep(0.02, 0.35, K.x)).mul(float(1).sub(max(rut, berm.mul(0.6)))).toVar('gWild');
    const lush = sstep(0.40, 0.60, f.mul(0.72).add(g.mul(0.30)).add(joint.mul(0.10)).add(lh.b.sub(0.5).mul(-0.10)).add(bank.mul(0.10)).add(wide.mul(0.05)).sub(0.03)).mul(wild).toVar('gLush');
    const seam = joint.mul(sstep(0.35, 0.6, g.add(f.mul(0.3)))).mul(float(1).sub(yard)).mul(0.2);
    const moss = max(lush, seam).mul(float(1).sub(cliff.mul(0.75))).toVar('gMoss');
    const mu = mix(w.div(1.9), t.div(9), wide.mul(0.7)), ms = mc.sample(mu).rgb.toVar('gMs');
    c.assign(mix(c, ms.mul(mix(vec3(0.78, 0.92, 0.62), vec3(1.12, 1.02, 0.70), weatherNoise(w.mul(0.23).add(9)))).mul(1.08), moss));
    const ml = ms.g.mul(5).clamp(0, 1);
    n.assign(mix(n, vec2(g.sub(0.5), fine.sub(0.5)).mul(0.55), moss.mul(0.8))); h.assign(mix(h, h.add(ml.mul(0.2)).add(0.12), moss));

    /* the cliffs past the walk, in section */
    const tilt = vec3(n.x, 0, n.y).toVar('gTilt');
    If(cliff.greaterThan(0.01), () => {
      const hz = normalize(N.xz.add(1e-4)), side = vec2(hz.y.negate(), hz.x), along = dot(w, side).toVar();
      const bend = gN(vec2(P.y.mul(0.05), along.mul(0.1))).mul(0.8), cu = along.div(1.5).add(bend).toVar(), ci = floor(cu), cf = fract(cu).toVar();
      const rib = sstep(0, 0.10, cf).mul(sstep(1, 0.90, cf)), pic = fc.sample(vec2(along.div(2.4).add(gH1(vec2(ci, 1)).mul(7)), P.y.div(2.4))).rgb;
      const cc = pic.mul(gH1(vec2(ci, 3)).mul(0.6).add(0.75)).mul(rib.mul(0.7).add(0.3)).toVar();
      cc.assign(mix(cc, ms.mul(1.2), sstep(0.52, 0.66, weatherFbm(vec2(along.mul(0.25), P.y.mul(0.8)))).mul(0.65)));
      c.assign(mix(c, cc, cliff));
      const round = cf.sub(0.5).mul(1.5).mul(sstep(260, 60, far));
      tilt.assign(mix(tilt, vec3(side.x, 0, side.y).mul(round), cliff));
    });

    /* the rain */
    const wetK = K.z.add(rut.mul(0.42).mul(step(0.42, gN(w.mul(0.25))))).toVar('gWetK');
    const damp = max(sstep(0.36, 0.60, f.mul(0.5).add(g.mul(0.35)).add(wetK.mul(0.5))), joint.mul(0.5)).toVar('gDamp');
    const level = sstep(0.972, 0.994, N.y).mul(float(1).sub(cliff));
    const pool = sstep(0.0, 0.05, wetK.mul(0.62).add(f.mul(0.30)).add(g.mul(0.10)).add(sunk.mul(fade).mul(float(1).sub(yard)).mul(0.05)).sub(h.mul(0.42)).sub(0.235).sub(lush.mul(0.12)))
      .mul(level).mul(sstep(170, 80, far)).toVar('gPool');
    c.mulAssign(mix(float(1.10), float(0.60), damp)); c.mulAssign(K.w.mul(0.35).add(0.80));
    c.assign(mix(c, c.mul(0.34).add(vec3(0.004, 0.004, 0.003)), pool));
    const rough = mix(mix(mix(mix(float(0.86), float(0.42), damp), 0.94, moss), 1, wide.mul(0.7)), 0.04, pool);
    tilt.mulAssign(float(1).sub(pool)); tilt.mulAssign(sstep(200, 30, far).mul(0.8).add(0.2));
    const ruffle = vec2(weatherNoise(w.mul(7).add(ligarSkyUniforms.uLTime.mul(0.6))).sub(0.5), weatherNoise(w.mul(7).add(19).sub(ligarSkyUniforms.uLTime.mul(0.5))).sub(0.5)).mul(0.016);
    return { P, V, far, colour: c, rough, tilt, pool, joint, ruffle, sheen: mix(float(1), float(0.25), sstep(10, 80, far)).mul(moss.mul(-0.6).add(1)) };
  };
  const at = () => S || (S = look());

  addPatch(mat, {
    key: 'ligar-terrain-v1',
    setup() { S = null; },
    color: c => vec4(at().colour, c.a),
    roughness: () => at().rough,
    normal: n => normalize(n.add(cameraViewMatrix.mul(vec4(at().tilt, 0.0)).xyz)),
    // The bottom of a joint sees little sky; standing water shows the sky by `emissive`, not twice.
    indirect: () => ({ diffuse: float(1).sub(at().joint.mul(0.45)), specular: float(1).sub(at().pool).mul(at().sheen) }),
    emissive: () => {
      const s = at();
      return Fn(() => {
        const o = vec3(0).toVar();
        If(s.pool.greaterThan(0.01), () => {
          const fres = float(0.021).add(float(0.979).mul(float(1).sub(tclamp(s.V.y, 0, 1)).pow(5)));
          const r = reflect(s.V.negate(), normalize(vec3(s.ruffle.x, 1, s.ruffle.y))), up = normalize(vec3(r.x, max(r.y, 0.02), r.z));
          // Near the horizon the water shows the rock that stands round it, an uneven dark skyline.
          const top = weatherNoise(normalize(up.xz.add(1e-4)).mul(9)).mul(0.20).add(0.05);
          o.assign(mix(vec3(0.075, 0.078, 0.076), skyLight(up, 2), sstep(top.sub(0.03), top.add(0.04), up.y)).mul(fres).mul(s.pool));
        });
        return o;
      })();
    },
    fog: builder => ligarFogNode(builder)
  });
  return mat;
}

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
