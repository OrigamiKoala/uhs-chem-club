/**
 * quicklight/terrain.js — The refinery as drawn: the lava under it, its alleys' paving, the kerbs, rails, fences and retaining
 * walls that close them, the tank bund, and the shells of the nine rooms with the structures that stand over them.
 *
 * Everything here stands on `refinery-plan.js`. The GROUND MESH is the land that is not walked: both flows' hardstanding inside
 * the plant, the flow front between them in section, the bund's floor, the earth banked over the two bunkers, the lava field to
 * the horizon. It is sampled from the plan's ONE height field on a grid with a row of vertices on every line where the ground
 * steps, so a step is a sharp edge hidden inside the wall or kerb that stands on it. Every open walk volume is a hole in it (the
 * paving draws it), and so is every roofed volume not under earth (its own floor slab draws it).
 *
 *   makeQuicklightField  the height the game walks on (the plan's, with the pad's plate standing on the laydown yard)
 *   buildGroundGeometry  the ground mesh (vertex colours say what it is: flow top, front in section, hardstanding, bund, earth)
 *   buildPaving          the walks' surfaces: alleys, yards, ramps, courts (vertex colours: joints, gullies, wear, oil)
 *   buildRefinery        every built body as lists of geometries by material key: the walks' kerbs, rails, fences and walls;
 *                        the bund wall; each room's floor, walls and roof; the control block; the cracking reactor on its
 *                        skirt; the reactor train on its table; the catalyst bunker's hopper head
 *
 * Built in the world frame, as lists of geometries by material key; the world merges each list into meshes by square.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { floorOf } from '../lib/workings.js';
import { chamferBoxGeometry } from '../kettle/kit.js';
import { NO_FOOT, tagFoot, footFor } from './grime.js';
import {
  GRADE, PLOT, PIT, CELLAR, WALL_T, KERB, RAIL, DOOR, BUND, SKIRT, ROOF_T, land, fbm, frontZ, inPlant
} from './refinery-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const r2 = n => Math.round(n * 100) / 100;

/* ================================================================== the field */

/** The height the game walks on: the plan's, with the pad's plate standing on the laydown yard. */
export function makeQuicklightField(plan, pad) {
  const PAD_TOP = 0.12, PAD_R = 9.4;
  function height(x, z) {
    const y = plan.height(x, z);
    if (pad) {
      const d = Math.hypot(x - pad[0], z - pad[1]);
      if (d < PAD_R + 0.6) return y + PAD_TOP * (1 - smooth(PAD_R - 0.05, PAD_R + 0.6, d));
    }
    return y;
  }
  return { height, PAD_TOP, PAD_R };
}

/* ================================================================== the ground */

/** A ladder of coordinates: `fine` m apart in the walk, `mid` m out to `outer`, then widening to the horizon. */
function ladder(lo, hi, walkLo, walkHi, outerLo, outerHi, fine, mid, breaks) {
  const s = new Set(breaks.map(v => Math.round(v * 100) / 100));
  for (let v = walkLo; v <= walkHi; v += fine) s.add(Math.round(v * 100) / 100);
  for (let v = walkHi; v <= outerHi; v += mid) s.add(Math.round(v * 100) / 100);
  for (let v = walkLo; v >= outerLo; v -= mid) s.add(Math.round(v * 100) / 100);
  for (let v = outerHi, st = mid; v <= hi; st *= 1.12, v += st) s.add(Math.round(v));
  for (let v = outerLo, st = mid; v >= lo; st *= 1.12, v -= st) s.add(Math.round(v));
  s.add(lo); s.add(hi);
  return [...s].filter(v => v >= lo && v <= hi).sort((a, b) => a - b);
}

/** The control block's whole footprint (the control room is its north-west corner); its walls close a2 on that stretch. */
export const BLOCK_FOOT = { minX: -3, maxX: 30, minZ: -61, maxZ: -32, h: 7.2 };

/** Is the cell centred at (x, z) drawn by something other than the ground mesh? */
function builtAt(plan, x, z) {
  const v = plan.volumeAt(x, z);
  if (v) return !plan.underEarth(v);
  if (x > BLOCK_FOOT.minX && x < BLOCK_FOOT.maxX && z > BLOCK_FOOT.minZ && z < BLOCK_FOOT.maxZ) return true;
  return false;
}

const inPlantRect = (x, z) => inPlant(x, z);

/** What the land is at (x, z): 0 lava (flow top), 1 the front in section, 2 hardstanding, 3 the bund's floor, 4 earth, 5 far flanks. */
function surfaceAt(plan, x, z, y, steep) {
  for (const r of plan.rooms) {
    if (!r.mound) continue;
    const base = r.level === CELLAR ? GRADE : PLOT;
    if (y > base + 0.15) {
      const R = r.rect;
      if (x > R.minX - 7 && x < R.maxX + r.doorT + 0.01 && z > R.minZ - 7 && z < R.maxZ + 7) return 4;
    }
  }
  if (inPlantRect(x, z)) {
    if (x > BUND.minX - 0.01 && x < BUND.maxX + 0.01 && z > BUND.minZ - 0.01 && z < BUND.maxZ + 0.01 && y < GRADE - 1) return 3;
    if (steep > 0.8) return 1;
    return 2;
  }
  if (Math.hypot(x, z) > 300) return 5;
  if (steep > 0.9) return 1;
  return 0;
}

/** How the far land is cut, at (x, z): `cut` 0..1 in a gully, `ridge` 0..1 on a ridge, `fade` 0 inside 260 m to 1 by 420 m. */
function farGully(x, z) {
  const r = Math.hypot(x, z);
  const fade = smooth(260, 420, r);
  if (fade <= 0) return { cut: 0, ridge: 0, fade: 0 };
  const th = Math.atan2(z, x);
  const wander = (fbm(r * 0.006, th * 3) - 0.5) * 1.4;
  const cut = Math.pow(1 - Math.abs(Math.sin(th * 38 + wander * 3)), 10) * (0.4 + 0.9 * fbm(th * 9, r * 0.004));
  const ridge = Math.pow(1 - Math.abs(fbm(x * 0.006, z * 0.006) * 2 - 1), 3);
  return { cut: Math.min(1, cut), ridge, fade };
}

/** The far land's drawn relief (m) on top of the plan's height: ridges, gullies, the steps of old flows. */
function farRelief(x, z) {
  const g = farGully(x, z);
  if (g.fade <= 0) return 0;
  const r = Math.hypot(x, z);
  const rise = smooth(260, 900, r);                    // the gullies deepen as the land climbs
  const step = (fbm(x * 0.003 + 9, z * 0.003) * 60) % 9;
  const terrace = (Math.max(0, step - 6.5) - 0.6) * 1.6;   // a riser every few metres, where a flow's front lies
  return g.fade * (g.ridge * 14 * (0.4 + rise) - g.cut * 16 * (0.3 + rise) + terrace * rise);
}

/**
 * The ground mesh. A vertex in a roofed volume under earth takes the land's height (the heap over it); every other walk volume's
 * cells are left out. Returns `{ lava, yard }`: two index sets over one grid of vertices.
 */
export function buildGroundGeometry(field, plan) {
  const br = plan.breaks();
  const xs = ladder(-900, 900, -98, 96, -170, 170, 2, 3.5, br.xs);
  const zs = ladder(-900, 900, -98, 96, -170, 170, 2, 3.5, br.zs);
  const nx = xs.length, nz = zs.length;
  const roofedAt = (x, z) => plan.roofed.find(v => x >= v.rect.minX - 1e-6 && x <= v.rect.maxX + 1e-6 && z >= v.rect.minZ - 1e-6 && z <= v.rect.maxZ + 1e-6);
  const V0 = (x, z) => (roofedAt(x, z) ? plan.land(x, z) : field.height(x, z));
  // The far land, as DRAWN (nobody walks there; the game and the checks read the plan's height): the rise to the far
  // cones and the shield's flanks is cut by gullies down its fall line and broken by ridges and the steps of old flows,
  // so the horizon is eroded land and not smooth domes. Faded to nothing inside 260 m.
  const V = (x, z) => V0(x, z) + farRelief(x, z);
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), kind = new Float32Array(nx * nz * 4), uv = new Float32Array(nx * nz * 2);
  const e = 0.01;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i;
    const y = V(x, z);
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    const gx = (V(x + e, z) - V(x - e, z)) / (2 * e), gz = (V(x, z + e) - V(x, z - e)) / (2 * e);
    let n = [-gx, 1, -gz];
    const steep = Math.min(4, Math.hypot(gx, gz));
    if (steep > 3.5) n = [0, 1, 0];
    const l = Math.hypot(...n);
    nor[k * 3] = n[0] / l; nor[k * 3 + 1] = n[1] / l; nor[k * 3 + 2] = n[2] / l;
    const s = surfaceAt(plan, x, z, y, steep);
    // What lies here, for the ground's materials (`ground.js`): [shade, clinker, rust, ash] on the lava; [shade, earth, oil, silt] in the yard.
    const gl = farGully(x, z);
    let K = [1, 0, 0, 0];
    if (s === 1) {
      // THE FRONT IN SECTION: a flow is a rubbly base of clinker, a dense grey core jointed in slabs, a vesicular crust on top, oxidised red.
      const top = inPlantRect(x, z) ? PLOT : PLOT + (fbm(x * 0.045, z * 0.045) - 0.45) * 2.9, d = top - y;
      K = d < 0.7 ? [0.95, 0.75, 0.9, 0] : d < 3.4 ? [1, 0.12, 0.15, 0] : [0.8, 1, 0.3, 0];
    } else if (s === 0) {
      // Ropy pahoehoe: rusty where steam has altered it, grey ash drifted in the hollows, broken to clinker in patches.
      const swell = fbm(x * 0.045, z * 0.045);
      K = [1, smooth(0.52, 0.68, fbm(x * 0.03 + 11, z * 0.03 + 5)), smooth(0.55, 0.72, fbm(x * 0.012 + 4, z * 0.012)) * 0.8, smooth(0.42, 0.28, swell)];
    } else if (s === 5) K = [1, 0.35, smooth(0.55, 0.75, fbm(x * 0.006 + 4, z * 0.006)) * 0.5, gl.ridge * 0.5];
    else if (s === 2) K = [1, 0, smooth(0.55, 0.75, fbm(x * 0.12, z * 0.12)), 0];
    else if (s === 3) K = [0.92, 0, 0.3, 1];
    else if (s === 4) K = [1, 1, 0, 0];
    if (gl.fade > 0) K[0] *= 1 - gl.cut * 0.55 * gl.fade;
    kind.set(K, k * 4);
    uv[k * 2] = x; uv[k * 2 + 1] = z;
  }
  // Two meshes over the one grid: the LAVA (flow tops, the front in section, the far flanks) and the YARD inside the
  // plant's fence (hardstanding of crushed basalt, the bund's floor, the earth over the bunkers), which wears a gravel.
  const idx = [], yardIdx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (builtAt(plan, cx, cz)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    const cy = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1] + pos[d * 3 + 1]) / 4;
    const steep = Math.hypot(pos[b * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 1] - pos[a * 3 + 1]) / Math.max(0.1, Math.min(xs[i + 1] - xs[i], zs[j + 1] - zs[j]));
    const s = surfaceAt(plan, cx, cz, cy, steep);
    (s >= 2 && s <= 4 ? yardIdx : idx).push(a, c, b, b, c, d);
  }
  const make = (index) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('kind', new THREE.BufferAttribute(kind, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeBoundingSphere();
    return g;
  };
  return { lava: make(idx), yard: make(yardIdx) };
}

/* ================================================================== the walks' surfaces */

const bell = (d, w = 2.2) => Math.exp(-(d * d) / w);

/** How worn the paving is at (x, z): along the middle of an alley or ramp, and in toward each door that opens off it. */
function trodden(plan, v, x, z) {
  const r = v.rect;
  const alongX = r.maxX - r.minX > r.maxZ - r.minZ;
  let w = alongX ? bell(z - (r.minZ + r.maxZ) / 2) : bell(x - (r.minX + r.maxX) / 2);
  for (const o of v.openings) {
    if (!o.to || !o.to.startsWith('door-')) continue;
    const mid = (o.lo + o.hi) / 2;
    if (o.side === 'minX' || o.side === 'maxX') w = Math.max(w, bell(z - mid) * smooth(o.side === 'minX' ? r.minX + 6 : r.maxX - 6, o.side === 'minX' ? r.minX : r.maxX, x));
    else w = Math.max(w, bell(x - mid) * smooth(o.side === 'minZ' ? r.minZ + 6 : r.maxZ - 6, o.side === 'minZ' ? r.minZ : r.maxZ, z));
  }
  return w * 0.9;
}

/**
 * The surface of every open walk: a grid of quads at the floor's height (a ramp's slope included), coloured: a drain gully down
 * one side of an alley, a darker line where feet and trolleys wear it, oil under the racks, and the floor darkening into the foot
 * of every wall and kerb (CONTACT: extra rows of vertices 0.15, 0.45 and 1.0 m from each closed side carry it). The joints are
 * sawn lines drawn by the paving's material (`ground.js`). Uvs in metres.
 * Returns `{ paving, gravel }`: the concrete, and the flare yard's crushed basalt as its own geometry.
 */
export function buildPaving(plan) {
  const parts = [], gravelParts = [];
  const CONTACT = [0.15, 0.45, 1.0];
  for (const v of plan.openVols) {
    const r = v.rect;
    const gravel = v.id === 'flare';
    const alongX = r.maxX - r.minX > r.maxZ - r.minZ;
    const axis = (lo, hi, extra) => {
      const s = new Set();
      for (let t = lo; t < hi - 1e-6; t += 1.0) s.add(r2(t));
      s.add(r2(hi));
      for (const e of extra) if (e > lo + 0.02 && e < hi - 0.02) s.add(r2(e));
      return [...s].sort((a, b) => a - b);
    };
    const near = (lo, hi) => CONTACT.flatMap(d => [lo + d, hi - d]);
    const gullyRows = (lo) => (v.kind === 'alley' ? [lo + 0.4, lo + 0.75] : []);
    const xs = axis(r.minX, r.maxX, [...near(r.minX, r.maxX), ...(!alongX ? gullyRows(r.minX) : [])]);
    const zs = axis(r.minZ, r.maxZ, [...near(r.minZ, r.maxZ), ...(alongX ? gullyRows(r.minZ) : [])]);
    const nx = xs.length, nz = zs.length;
    const pos = new Float32Array(nx * nz * 3), kind = new Float32Array(nx * nz * 4), uv = new Float32Array(nx * nz * 2), nor = new Float32Array(nx * nz * 3);
    /** How far (m) the point is from each CLOSED side (an opening onto another walk is no wall). */
    const closed = (side, a) => !v.openings.some(o => o.side === side && a > o.lo - 0.05 && a < o.hi + 0.05);
    const contact = (x, z) => {
      let c = 0;
      for (const [side, d, a] of [['minX', x - r.minX, z], ['maxX', r.maxX - x, z], ['minZ', z - r.minZ, x], ['maxZ', r.maxZ - z, x]]) {
        if (!closed(side, a)) continue;
        c = Math.max(c, Math.exp(-d / 0.16) * 0.42 + Math.exp(-d / 0.7) * 0.16);
      }
      return Math.min(0.55, c);
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], k = j * nx + i;
      const y = floorOf(v, Math.min(x, r.maxX - 1e-6), Math.min(z, r.maxZ - 1e-6));
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      nor[k * 3 + 1] = 1;
      // [shade, oil, tread, gully]: the foot of every wall; what the racks drip; where feet and trolleys go; the drain down one side of an alley.
      const g = alongX ? z - r.minZ : x - r.minX;
      const drain = !gravel && v.kind === 'alley' && g > 0.39 && g < 0.76 ? 1 : 0, oil = smooth(0.52, 0.72, fbm(x * 0.35, z * 0.35)) * (v.kind === 'alley' ? 1 : 0.5);
      kind.set(gravel ? [1 - contact(x, z), 0, smooth(0.55, 0.75, fbm(x * 0.12, z * 0.12)), 0] : [1 - contact(x, z), oil, trodden(plan, v, x, z), drain], k * 4);
      uv[k * 2] = x; uv[k * 2 + 1] = z;
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('kind', new THREE.BufferAttribute(kind, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    if (v.floor.y1 !== undefined) g.computeVertexNormals();
    (gravel ? gravelParts : parts).push(g.toNonIndexed());
    g.dispose();
  }
  const merge = list => { const m = list.length ? mergeGeometries(list) : null; for (const p of list) p.dispose(); return m; };
  return { paving: merge(parts), gravel: merge(gravelParts) };
}

/* ================================================================== the built bodies */

/**
 * Planar uv in WORLD metres for a point on a face with normal n: the face's two in-plane axes. Every concrete body is
 * laid this way, so the photographed wall's panel joints and tie holes run on from one block to the next.
 */
function worldUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i), p.getZ(i));
    else if (ax >= az) uv.setXY(i, p.getZ(i), p.getY(i));
    else uv.setXY(i, p.getX(i), p.getY(i));
  }
  uv.needsUpdate = true;
  return g;
}

/** How hard a cast edge is broken: 3 cm on a wall or a slab, less on a thin member, none on a plate. */
const castChamfer = (sx, sy, sz) => {
  const m = Math.min(sx, sy, sz);
  return m < 0.05 ? 0 : Math.min(0.03, m * 0.1);
};

/**
 * A box geometry at (cx, cy, cz) of size (sx, sy, sz): its edges chamfered (`chamferBoxGeometry`, the kit's) and its
 * texture laid in world metres (1 uv = 1 m; each material's repeat is 1 / its tile). `tile` is no longer read: it
 * was the old per-call tile, from before every surface was laid in metres.
 */
export function block(sx, sy, sz, cx, cy, cz, tile = null) {   // eslint-disable-line no-unused-vars
  const g = chamferBoxGeometry(sx, sy, sz, castChamfer(sx, sy, sz));
  g.translate(cx, cy, cz);
  return worldUV(g);
}
/** A box from (x0, y0, z0) to (x1, y1, z1). */
export const span = (x0, x1, y0, y1, z0, z1, tile) => block(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, tile);

/** A round tube of radius r from p to q (a handrail, a post, an insulated line), closed or open, uvs in metres. */
export function tube(p, q, r, seg = 8, open = false) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open);
  const uv = g.attributes.uv, n = g.attributes.normal, pos = g.attributes.position;
  const s = (p[0] * 0.37 + p[2] * 0.61) % 7;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(n.getY(i)) > 0.999) uv.setXY(i, pos.getX(i) + s, pos.getZ(i));
    else uv.setXY(i, uv.getX(i) * 2 * Math.PI * r + s, uv.getY(i) * len);
  }
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  return g;
}

/** A rail from p to q: a 48 mm tube (its old square bar was `t` across). */
export const bar = (p, q, t) => tube(p, q, Math.min(t, 0.06) * 0.53, 6, true);

/** A post from (x, y0, z) to y1: a round tube, closed at the top. */
export const postTube = (x, z, y0, y1, r) => tube([x, y0, z], [x, y1, z], r, 6);

/** A vertical cylinder (closed) with its texture laid in metres round it. */
export function drum(r, h, x, y0, z, seg = 24, rTop = r) {
  const g = new THREE.CylinderGeometry(rTop, r, h, seg);
  const uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(n.getY(i)) > 0.999) uv.setXY(i, p.getX(i) + x, p.getZ(i) + z);
    else uv.setXY(i, uv.getX(i) * 2 * Math.PI * r, uv.getY(i) * h + y0);
  }
  g.translate(x, y0 + h / 2, z);
  return g;
}

/** Split [a, b] into pieces no longer than `len`, skipping the gaps. */
function pieces(a, b, gaps, len = 24) {
  const spans = [];
  let cur = a;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g1 <= a || g0 >= b) continue;
    if (g0 > cur + 0.01) spans.push([cur, g0]);
    cur = Math.max(cur, g1);
  }
  if (b > cur + 0.01) spans.push([cur, b]);
  const out = [];
  for (const [s0, s1] of spans) {
    const n = Math.max(1, Math.ceil((s1 - s0) / len));
    for (let i = 0; i < n; i++) out.push([s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n]);
  }
  return out;
}

/** The keys whose bodies wear the foot grime (cast concrete standing on a floor). */
const GRIMED_KEYS = new Set(['concrete', 'face', 'coping', 'block', 'skirt']);

/** The material keys the refinery is built in. */
export const BUILT_KEYS = ['concrete', 'face', 'coping', 'floor', 'block', 'steel', 'rail', 'fence', 'corrugated', 'cladding', 'skirt', 'roof', 'grating', 'brick', 'shed'];

/** Is a wall's far side, a metre out, the lava outside the plant or a yard's edge (a fence), or a unit inside it (a rail)? */
const fenced = (v, px, pz) => v.kind === 'yard' || !inPlant(px, pz);

/**
 * Every built body of the refinery, as lists of geometries by material key. The world merges each list into meshes
 * (`phys: 'ground'`). Keys: concrete (walls, slabs, columns), face (retaining walls, cast against the rock), coping (kerbs,
 * copings, lintels), floor (rooms' floor slabs), block (blockwork infill), steel (beams, frames), rail (handrails), fence (the
 * yards' chain-link), corrugated (the analyser bunker's arch), cladding (insulated vessels' aluminium jacket), skirt (fireproofed
 * concrete round a vessel's skirt), roof (sheeting), grating (open steel floor over a room, never walked), brick (the laboratory's walls), shed (the pilot plant's profiled sheet).
 */
export function buildRefinery(plan) {
  const G = Object.fromEntries(BUILT_KEYS.map(k => [k, []]));
  // The cast concrete carries the height of the floor in front of it (`ttFoot`, read by the foot grime): set while a walk's
  // walls are built, otherwise found from the block's own base (`footFor`).
  let foot = null;
  const put = (key, geo) => { if (GRIMED_KEYS.has(key)) tagFoot(geo, foot ?? footFor(geo)); G[key].push(geo); };
  const T = WALL_T;

  /* ---- the walls round every open walk: a kerb and a handrail along a unit, a fence along a yard or the plant's edge, a
   * parapet over a drop, a retaining wall where the land stands higher. */
  const roofedNear = (w) => plan.roofed.filter(v => {
    const r = v.rect, t = 1.05 + (v.room?.doorT ?? 0);
    if (w.side === 'minX') return Math.abs(r.maxX - w.plane) < t && r.maxZ > w.from - 1 && r.minZ < w.to + 1;
    if (w.side === 'maxX') return Math.abs(r.minX - w.plane) < t && r.maxZ > w.from - 1 && r.minZ < w.to + 1;
    if (w.side === 'minZ') return Math.abs(r.maxZ - w.plane) < t && r.maxX > w.from - 1 && r.minX < w.to + 1;
    return Math.abs(r.minZ - w.plane) < t && r.maxX > w.from - 1 && r.minX < w.to + 1;
  });
  for (const w of plan.work.walls) {
    const v = plan.byId.get(w.volume);
    if (!plan.openVols.includes(v)) continue;
    const along = w.side === 'minX' || w.side === 'maxX' ? 'z' : 'x';
    const dir = w.side === 'minX' || w.side === 'minZ' ? -1 : 1;
    // A room's or a building's own wall stands where its side meets this one: leave that stretch to it.
    const gaps = [];
    for (const rv of roofedNear(w)) {
      const r = rv.rect, t = rv.room?.doorT ?? T;
      gaps.push(along === 'z' ? [r.minZ - t, r.maxZ + t] : [r.minX - t, r.maxX + t]);
    }
    if (along === 'z' && w.side === 'maxX' && Math.abs(w.plane - BLOCK_FOOT.minX) < 0.01) gaps.push([BLOCK_FOOT.minZ, BLOCK_FOOT.maxZ]);
    const r = v.rect;
    const full = along === 'z' ? [r.minZ, r.maxZ] : [r.minX, r.maxX];
    const fl = (s) => (along === 'z'
      ? floorOf(v, Math.min(Math.max(w.plane - dir * 0.01, r.minX), r.maxX - 1e-6), Math.min(Math.max(s, r.minZ), r.maxZ - 1e-6))
      : floorOf(v, Math.min(Math.max(s, r.minX), r.maxX - 1e-6), Math.min(Math.max(w.plane - dir * 0.01, r.minZ), r.maxZ - 1e-6)));
    for (const [a0, a1] of pieces(w.from, w.to, gaps, 4)) {
      // Turn the corner: a piece that ends at the volume's corner runs on over the wall it meets.
      const a = Math.abs(a0 - full[0]) < 1e-6 ? a0 - T : a0, b = Math.abs(a1 - full[1]) < 1e-6 ? a1 + T : a1;
      let lo = Infinity, hi = -Infinity;
      for (const t of [0.05, 0.3, 0.5, 0.7, 0.95]) {
        const s = a + (b - a) * t;
        const [px, pz] = along === 'z' ? [w.plane + dir * 1.0, s] : [s, w.plane + dir * 1.0];
        const y = land(px, pz);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
      const floorHi = Math.max(fl(a), fl(b)), floorLo = Math.min(fl(a), fl(b));
      foot = floorLo;
      const drop = lo < floorLo - 0.5;
      const rise = hi > floorHi + 0.5;
      const mid = (a + b) / 2;
      const [px, pz] = along === 'z' ? [w.plane + dir * 1.0, mid] : [mid, w.plane + dir * 1.0];
      const box = (t0, t1, y0, y1, key, tile = 2.4) => {
        const [x0, x1, z0, z1] = along === 'z'
          ? (dir < 0 ? [w.plane - t1, w.plane - t0, a, b] : [w.plane + t0, w.plane + t1, a, b])
          : (dir < 0 ? [a, b, w.plane - t1, w.plane - t0] : [a, b, w.plane + t0, w.plane + t1]);
        put(key, span(x0, x1, y0, y1, z0, z1, tile));
      };
      const at = (s, off, y) => along === 'z' ? [w.plane + dir * off, y, s] : [s, y, w.plane + dir * off];
      if (rise) {
        // A retaining wall: cast against the rock or the earth, a hand over the land it holds back.
        box(0, T, floorLo - 0.4, hi + 0.3 - 0.12, 'face', 3);
        box(-0.04, T + 0.04, hi + 0.3 - 0.12, hi + 0.3, 'coping', 1.2);
        continue;
      }
      if (drop) {
        // A parapet over a drop, its foot on the land below.
        box(0, T + 0.2, lo - 0.3, floorHi + RAIL - 0.12, 'concrete', 2.4);
        box(-0.04, T + 0.24, floorHi + RAIL - 0.12, floorHi + RAIL, 'coping', 1.2);
        continue;
      }
      // Level with the land: a kerb, and a rail or a fence on it.
      const ground = Math.min(floorLo, lo) - 0.3;
      box(0, 0.35, ground, floorHi + KERB, 'coping', 1.2);
      if (fenced(v, px, pz)) {
        // Chain-link on steel posts every 3 m, 2.4 m high, a top rail.
        put('fence', along === 'z' ? span(w.plane + dir * 0.17 - 0.01, w.plane + dir * 0.17 + 0.01, floorHi + KERB, floorHi + 2.4, a, b, 1) : span(a, b, floorHi + KERB, floorHi + 2.4, w.plane + dir * 0.17 - 0.01, w.plane + dir * 0.17 + 0.01, 1));
        const n = Math.max(1, Math.round((b - a) / 3));
        for (let i = 0; i <= n; i++) {
          const s = a + (b - a) * i / n, p = at(s, 0.17, 0);
          put('steel', postTube(p[0], p[2], floorHi + KERB, floorHi + 2.5, 0.038));
        }
        put('steel', bar(at(a, 0.17, floorHi + 2.45), at(b, 0.17, floorHi + 2.45), 0.05));
      } else {
        // A handrail: posts every 2 m, a top rail and a knee rail, following the floor.
        const n = Math.max(1, Math.round((b - a) / 2));
        for (let i = 0; i <= n; i++) {
          const s = a + (b - a) * i / n, p = at(s, 0.17, 0);
          const y = fl(Math.min(Math.max(s, full[0]), full[1]));
          put('rail', postTube(p[0], p[2], floorHi + KERB, y + RAIL, 0.024));
        }
        for (const h of [0.55, RAIL]) put('rail', bar(at(a, 0.17, fl(Math.max(a, full[0])) + h), at(b, 0.17, fl(Math.min(b, full[1])) + h), 0.045));
      }
    }
  }

  foot = null;

  /* ---- the tank bund: a wall round it from its floor to 0.6 m over grade, broken where the ramp and the cellar come through. */
  {
    const t = BUND.wall, y0 = PIT - 0.3, y1 = GRADE + 0.6;
    const ramp = plan.byId.get('down-3').rect, cellar = plan.byId.get('room-3').rect, cT = plan.roomById.get('room-3').doorT;
    const sides = [
      ['z', BUND.minZ - t, BUND.minZ, BUND.minX - t, BUND.maxX + t, []],
      ['z', BUND.maxZ, BUND.maxZ + t, BUND.minX - t, BUND.maxX + t, []],
      ['x', BUND.minX - t, BUND.minX, BUND.minZ, BUND.maxZ, [[cellar.minZ - cT, cellar.maxZ + cT]]],
      ['x', BUND.maxX, BUND.maxX + t, BUND.minZ, BUND.maxZ, [[ramp.minZ - T - 0.2, ramp.maxZ + T + 0.2]]]
    ];
    for (const [ax, p0, p1, s0, s1, gaps] of sides) {
      for (const [a, b] of pieces(s0, s1, gaps, 12)) {
        if (ax === 'z') put('concrete', span(a, b, y0, y1, p0, p1, 2.4));
        else put('concrete', span(p0, p1, y0, y1, a, b, 2.4));
      }
    }
  }

  /* ---- the rooms, the passages, the control block, the structures over the rooms. */
  for (const v of plan.roofed) buildShell(plan, v, put);
  buildControlBlock(plan, put);
  return G;
}

/** The walls of a roofed volume on its four sides, outside its rectangle, from `base` to `top`, cut for its openings. */
function sideWalls(v, put, { key = 'concrete', top, base, thick = WALL_T, lintel = DOOR.top, skip = [] }) {
  const r = v.rect;
  for (const side of ['minX', 'maxX', 'minZ', 'maxZ']) {
    if (skip.includes(side)) continue;
    const alongZ = side === 'minX' || side === 'maxX';
    const [lo, hi] = alongZ ? [r.minZ - thick, r.maxZ + thick] : [r.minX, r.maxX];
    const gaps = v.openings.filter(o => o.side === side).map(o => [o.lo, o.hi]);
    const plane = r[side];
    const out = side === 'minX' || side === 'minZ' ? -1 : 1;
    const slab = (a, b, y0, y1) => alongZ
      ? put(key, span(out < 0 ? plane - thick : plane, out < 0 ? plane : plane + thick, y0, y1, a, b, 2.4))
      : put(key, span(a, b, y0, y1, out < 0 ? plane - thick : plane, out < 0 ? plane : plane + thick, 2.4));
    for (const [a, b] of pieces(lo, hi, gaps, 30)) slab(a, b, base, top);
    if (top > v.floor.y0 + lintel + 0.05) for (const [a, b] of gaps) slab(a, b, v.floor.y0 + lintel, top);
  }
}

/** A floor slab over a rectangle, its top at `y`. */
const floorSlab = (put, r, y, d = 0.3) => put('floor', span(r.minX, r.maxX, y - d, y, r.minZ, r.maxZ, 1.8));

/** Every roofed volume's shell: floor, walls, roof, by its kind and (for a room) its `shell`. */
function buildShell(plan, v, put) {
  const r = v.rect, L = v.floor.y0;
  if (v.kind === 'passage') {
    const room = plan.rooms.find(m => m.doorVol === v);
    floorSlab(put, r, L);
    if (room.shell === 'skirt') {
      // The access way through the skirt: block cheeks either side, a slab over, open to c1.
      for (const x of [r.minX - WALL_T, r.maxX]) put('block', span(x, x + WALL_T, L - 0.3, L + DOOR.top + 0.3, r.minZ, r.maxZ, 2.4));
      put('concrete', span(r.minX - WALL_T, r.maxX + WALL_T, L + DOOR.top, L + DOOR.top + 0.35, r.minZ, r.maxZ, 2.4));
      return;
    }
    // Through a wall: the wall's own lintel over the door, and (under earth) the headwall up to the heap.
    const alongZ = room.door === 'minX' || room.door === 'maxX';
    const up = room.mound ? room.mound + 0.3 : L + DOOR.top + 0.5;
    const [x0, x1, z0, z1] = alongZ ? [r.minX, r.maxX, r.minZ - 0.3, r.maxZ + 0.3] : [r.minX - 0.3, r.maxX + 0.3, r.minZ, r.maxZ];
    put('coping', span(x0, x1, L + DOOR.top, L + DOOR.top + 0.3, z0, z1, 1.2));
    if (up > L + DOOR.top + 0.31) put(room.mound ? 'face' : 'concrete', span(alongZ ? r.minX : r.minX - 0.3, alongZ ? r.maxX : r.maxX + 0.3, L + DOOR.top + 0.3, up, alongZ ? r.minZ - 0.3 : r.minZ, alongZ ? r.maxZ + 0.3 : r.maxZ, 2.4));
    return;
  }
  const room = plan.roomById.get(v.id);
  floorSlab(put, r, L);
  const T = room.doorT;
  if (room.shell === 'arch') {
    // A corrugated steel arch spanning north and south over concrete stem walls 2 m high, ribs every 1.5 m; the ends are
    // concrete: the back wall, and the headwall with the door in it, carried up to the heap's top.
    const half = (r.maxZ - r.minZ) / 2, spring = L + 2.0, rise = room.top + 0.4 - 2.0;
    const R = (half * half + rise * rise) / (2 * rise), cy = spring + rise - R, midZ = (r.minZ + r.maxZ) / 2;
    for (const z of [r.minZ - 0.5, r.maxZ]) put('concrete', span(r.minX - 0.5, r.maxX + T, L - 0.4, spring, z, z + 0.5, 2.4));
    const n = 22, th = 0.08, a0 = Math.asin(half / R);
    for (let i = 0; i < n; i++) {
      const a = -a0 + (2 * a0) * (i + 0.5) / n;
      const chord = 2 * R * Math.sin(a0 / n) + 0.02;
      const off = Math.sin(a) * (R + th / 2), y = cy + Math.cos(a) * (R + th / 2);
      const geo = block(r.maxX - r.minX + 0.02, th, chord, 0, 0, 0, 0.6);
      // One sheet laid round the arch: its picture runs on from strip to strip.
      const P = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, P.getX(k), P.getZ(k) + a * R);
      geo.rotateX(a);
      geo.translate((r.minX + r.maxX) / 2, y, midZ + off);
      put('corrugated', geo);
    }
    for (let x = r.minX + 0.75; x < r.maxX; x += 1.5) {
      for (let i = 0; i < n; i++) {
        const a = -a0 + (2 * a0) * (i + 0.5) / n;
        const chord = 2 * R * Math.sin(a0 / n) + 0.02;
        const off = Math.sin(a) * (R - 0.05), y = cy + Math.cos(a) * (R - 0.05);
        const geo = block(0.12, 0.1, chord, 0, 0, 0, 1);
        geo.rotateX(a);
        geo.translate(x, y, midZ + off);
        put('steel', geo);
      }
    }
    const crown = cy + R + th;
    put('concrete', span(r.minX - 0.6, r.minX, L - 0.4, crown + 0.2, r.minZ - 0.5, r.maxZ + 0.5, 2.4));
    // The headwall: from the door's lintel line out to the corners, up to the heap.
    const top = room.mound + 0.3, [d0, d1] = [v.openings[0].lo, v.openings[0].hi];
    for (const [a, b] of [[r.minZ - 0.5, d0], [d1, r.maxZ + 0.5]]) put('face', span(r.maxX, r.maxX + T, L - 0.4, top, a, b, 2.4));
    return;
  }
  if (room.shell === 'block') {
    // The control room: blast-resistant walls a metre thick, a slab roof on downstand beams, the plant's cable trays under it.
    const roof = L + room.top + 1.0;
    sideWalls(v, put, { key: 'concrete', top: BLOCK_FOOT.h, base: L - 0.4, thick: T });
    put('concrete', span(r.minX, r.maxX, roof, roof + 0.45, r.minZ, r.maxZ, 2.4));
    for (let i = 1; i < 4; i++) {
      const x = r.minX + (r.maxX - r.minX) * i / 4;
      put('concrete', span(x - 0.25, x + 0.25, roof - 0.55, roof, r.minZ, r.maxZ, 2.4));
    }
    // Cable trays along the room at 4.7 m, on drop rods from the beams.
    for (const z of [r.minZ + 2.2, (r.minZ + r.maxZ) / 2 + 2.6, r.maxZ - 2.2]) {
      put('steel', span(r.minX + 0.4, r.maxX - 0.4, L + room.top + 0.1, L + room.top + 0.16, z - 0.3, z + 0.3, 1));
      for (const s of [-1, 1]) put('steel', span(r.minX + 0.4, r.maxX - 0.4, L + room.top + 0.16, L + room.top + 0.26, z + s * 0.3 - 0.015, z + s * 0.3 + 0.015, 1));
      for (let x = r.minX + 1; x < r.maxX - 0.5; x += 3) put('steel', span(x - 0.015, x + 0.015, L + room.top + 0.16, roof - 0.55, z - 0.015, z + 0.015, 1));
    }
    return;
  }
  if (room.shell === 'cellar') {
    // The pump cellar: concrete walls from the bund floor, a slab on rolled steel beams every 2 m carrying the manifold deck.
    const top = L + room.top;
    sideWalls(v, put, { key: 'concrete', top: top + 0.66, base: L - 0.4, thick: T });
    put('concrete', span(r.minX - T, r.maxX + T, top + 0.36, top + 0.66, r.minZ - T, r.maxZ + T, 2.4));
    const n = Math.round((r.maxZ - r.minZ) / 2);
    for (let i = 1; i < n; i++) {
      const z = r.minZ + (r.maxZ - r.minZ) * i / n;
      put('steel', span(r.minX, r.maxX, top, top + 0.03, z - 0.14, z + 0.14, 1));
      put('steel', span(r.minX, r.maxX, top + 0.33, top + 0.36, z - 0.14, z + 0.14, 1));
      put('steel', span(r.minX, r.maxX, top + 0.03, top + 0.33, z - 0.012, z + 0.012, 1));
    }
    return;
  }
  if (room.shell === 'skirt') {
    // Inside the cracking reactor's skirt: blockwork walls 3 m high round the square of the room (the access way in the north),
    // and over them the round fireproofed skirt rising to the vessel, whose bottom head closes the room overhead.
    const wallTop = L + 3.0;
    sideWalls(v, put, { key: 'block', top: wallTop, base: L - 0.3, thick: 0.3, lintel: DOOR.top, skip: [] });
    const S = SKIRT, y0 = L - 0.3, y1 = L + 8.0, n = 40;
    const door = v.openings[0];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      const cx = S.x + Math.sin(am) * (S.r + S.t / 2), cz = S.z + Math.cos(am) * (S.r + S.t / 2);
      const chord = 2 * (S.r + S.t) * Math.sin(Math.PI / n) + 0.02;
      // The access opening: where the ring crosses the passage, it stands only over the lintel.
      const inDoor = Math.abs(cx - (door.lo + door.hi) / 2) < (door.hi - door.lo) / 2 + 0.7 && cz > S.z;
      const lo = inDoor ? L + DOOR.top + 0.35 : y0;
      const g = block(chord, y1 - lo, S.t, 0, 0, 0, 2.4);
      g.rotateY(am);
      g.translate(cx, (lo + y1) / 2, cz);
      // Laid round the ring by arc length, so the panels run on from one chord to the next.
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let q = 0; q < U.count; q++) {
        const px = P.getX(q), py = P.getY(q), pz = P.getZ(q);
        if (Math.abs(N.getY(q)) > 0.7) { U.setXY(q, px, pz); continue; }
        let d = Math.atan2(px - S.x, pz - S.z) - am;
        d -= Math.PI * 2 * Math.round(d / (Math.PI * 2));
        U.setXY(q, (am + d) * (S.r + S.t), py);
      }
      put('skirt', g);
    }
    // The bottom head: a shallow dish from the ring's top down to its middle, 1.2 m lower; under it, the reactor.
    const dish = new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);
    const rr = S.r + S.t, depth = 1.2;
    const sy = depth / (1 - Math.cos(Math.PI * 0.38));
    dish.scale(rr / Math.sin(Math.PI * 0.62), sy, rr / Math.sin(Math.PI * 0.62));
    const bb = new THREE.Box3().setFromBufferAttribute(dish.attributes.position);
    dish.translate(S.x, y1 - bb.max.y + 0.01, S.z);
    dish.scale(1, 1, 1);
    put('cladding', dish);
    return;
  }
  if (room.shell === 'table') {
    // Under the reactor train's table: columns 0.9 m square at the corners and every 6 m, a deep beam round the top, the table's
    // slab over it all; the bays between the columns filled with blockwork, the door in the north wall.
    const top = L + room.top + 0.5;
    sideWalls(v, put, { key: 'block', top, base: L - 0.3, thick: T });
    const cols = [];
    for (let x = r.minX - T; x <= r.maxX + T + 1e-6; x += (r.maxX - r.minX + 2 * T) / 3) for (const z of [r.minZ - T, r.maxZ + T]) cols.push([x, z]);
    for (const z of [r.minZ - T + (r.maxZ - r.minZ + 2 * T) / 2]) for (const x of [r.minX - T, r.maxX + T]) cols.push([x, z]);
    const door = v.openings[0];
    for (const [x, z] of cols) {
      if (Math.abs(x - (door.lo + door.hi) / 2) < (door.hi - door.lo) / 2 + 0.5 && z > r.maxZ) continue;
      put('concrete', span(x - 0.45, x + 0.45, L - 0.3, top + 1.2, z - 0.45, z + 0.45, 2.4));
    }
    put('concrete', span(r.minX - T - 0.45, r.maxX + T + 0.45, top, top + 1.2, r.minZ - T - 0.45, r.maxZ + T + 0.45, 2.4));
    for (let i = 1; i < 3; i++) {
      const x = r.minX + (r.maxX - r.minX) * i / 3;
      put('concrete', span(x - 0.3, x + 0.3, top - 0.7, top, r.minZ, r.maxZ, 2.4));
    }
    return;
  }
  if (room.shell === 'lab') {
    // The works laboratory: brick walls on a concrete plinth, a concrete band round their top, a slab on rolled beams, a flat roof behind a coping.
    const top = L + room.top, W = [r.minX - T, r.maxX + T, r.minZ - T, r.maxZ + T], ring = (key, y0, y1, o, t) => { put(key, span(W[0] - o, W[1] + o, y0, y1, W[2] - o, W[2] + t, t)); put(key, span(W[0] - o, W[1] + o, y0, y1, W[3] - t, W[3] + o, t)); for (const [x0, x1] of [[W[0] - o, W[0] + t], [W[1] - t, W[1] + o]]) put(key, span(x0, x1, y0, y1, W[2] + t, W[3] - t, t)); };
    sideWalls(v, put, { key: 'brick', top: top + 0.02, base: L - 0.3, thick: T });
    ring('concrete', top + 0.02, top + 0.62, 0.03, T); put('concrete', span(r.minX, r.maxX, top + 0.34, top + 0.62, r.minZ, r.maxZ, 2.4)); ring('brick', top + 0.62, top + 1.15, 0, 0.35); ring('coping', top + 1.15, top + 1.27, 0.05, 0.42);
    for (let i = 1; i < 6; i++) { const z = r.minZ + (r.maxZ - r.minZ) * i / 6; for (const [y0, y1, w] of [[0, 0.03, 0.12], [0.03, 0.31, 0.011], [0.31, 0.34, 0.12]]) put('steel', span(r.minX, r.maxX, top + y0, top + y1, z - w, z + w, 1)); }
    return;
  }
  if (room.shell === 'piers') {
    // The ozone house: painted block walls between cast piers, a ring beam on them, ribs both ways under the slab, a coping round the roof.
    const top = L + room.top, X0 = r.minX - T, X1 = r.maxX + T, Z0 = r.minZ - T, Z1 = r.maxZ + T;
    sideWalls(v, put, { key: 'block', top: top + 0.02, base: L - 0.3, thick: T });
    for (const s of [-1, 1]) { const x0 = s < 0 ? X0 - 0.03 : r.maxX, x1 = s < 0 ? r.minX : X1 + 0.03, z0 = s < 0 ? Z0 - 0.03 : r.maxZ, z1 = s < 0 ? r.minZ : Z1 + 0.03; put('concrete', span(x0, x1, top + 0.02, top + 0.72, Z0 - 0.03, Z1 + 0.03, 2.4)); put('concrete', span(r.minX, r.maxX, top + 0.02, top + 0.72, z0, z1, 2.4)); put('coping', span(x0 - 0.02, x1 + 0.02, top + 1.02, top + 1.12, Z0 - 0.05, Z1 + 0.05, 1.8)); put('coping', span(r.minX, r.maxX, top + 1.02, top + 1.12, z0 - 0.02, z1 + 0.02, 1.8)); }
    put('concrete', span(r.minX, r.maxX, top + 0.62, top + 0.9, r.minZ, r.maxZ, 2.4)); for (const s of [-1, 1]) { put('block', span(s < 0 ? X0 : X1 - 0.3, s < 0 ? X0 + 0.3 : X1, top + 0.72, top + 1.02, Z0, Z1, 2.4)); put('block', span(X0 + 0.3, X1 - 0.3, top + 0.72, top + 1.02, s < 0 ? Z0 : Z1 - 0.3, s < 0 ? Z0 + 0.3 : Z1, 2.4)); }
    for (let i = 1; i < 6; i++) { const x = r.minX + (r.maxX - r.minX) * i / 6, z = r.minZ + (r.maxZ - r.minZ) * i / 6; put('concrete', span(x - 0.11, x + 0.11, top + 0.18, top + 0.63, r.minZ, r.maxZ, 2.4)); put('concrete', span(r.minX, r.maxX, top + 0.2, top + 0.63, z - 0.11, z + 0.11, 2.4)); }
    for (const x of [r.minX, r.maxX]) for (let i = 0; i < 4; i++) { const z = r.minZ + 0.25 + (r.maxZ - r.minZ - 0.5) * i / 3; put('concrete', span(x - 0.12, x + 0.12, L, top + 0.03, z - 0.2, z + 0.2, 2.4)); }
    return;
  }
  if (room.shell === 'shed') {
    // The pilot plant: a concrete dwarf wall with profiled sheet standing on it, steel frames up the walls and over the room, purlins and the roof's sheet.
    const top = L + room.top, eave = top + 0.75, D = v.openings[0], mid = (D.lo + D.hi) / 2;
    sideWalls(v, put, { key: 'concrete', top: L + 1.2, base: L - 0.3, thick: T });
    const wall = (alongZ, a, b, p0, p1, y0) => { const g = alongZ ? span(p0, p1, y0, eave, a, b, 1) : span(a, b, y0, eave, p0, p1, 1); put('shed', g); };
    wall(true, r.minZ - 0.28, r.maxZ + 0.28, r.minX - 0.3, r.minX - 0.22, L + 1.2); wall(true, r.minZ - 0.28, r.maxZ + 0.28, r.maxX + 0.22, r.maxX + 0.3, L + 1.2); wall(false, r.minX - 0.3, r.maxX + 0.3, r.minZ - 0.3, r.minZ - 0.22, L + 1.2);
    for (const [a, b, y] of [[r.minX - 0.3, D.lo, L + 1.2], [D.hi, r.maxX + 0.3, L + 1.2], [D.lo, D.hi, L + DOOR.top + 0.3]]) wall(false, a, b, r.maxZ + 0.22, r.maxZ + 0.3, y);
    for (const y of [2.1, 3.3, 4.5]) { for (const x of [r.minX - 0.21, r.maxX + 0.13]) put('steel', span(x, x + 0.08, L + y, L + y + 0.16, r.minZ, r.maxZ, 1)); put('steel', span(r.minX, r.maxX, L + y, L + y + 0.16, r.minZ - 0.21, r.minZ - 0.13, 1)); for (const [a, b] of [[r.minX, D.lo], [D.hi, r.maxX]]) put('steel', span(a, b, L + y, L + y + 0.16, r.maxZ + 0.13, r.maxZ + 0.21, 1)); }
    for (let i = 0; i < 4; i++) {
      const z = r.minZ + 0.3 + (r.maxZ - r.minZ - 0.6) * i / 3;
      for (const s of [r.minX - 0.12, r.maxX + 0.12]) { put('steel', span(s - 0.012, s + 0.012, L + 1.2, top, z - 0.1, z + 0.1, 1)); for (const q of [-0.1, 0.1]) put('steel', span(s - 0.1, s + 0.1, L + 1.2, top, z + q - 0.01, z + q + 0.01, 1)); }
      put('steel', span(r.minX - 0.22, r.maxX + 0.22, top, top + 0.025, z - 0.12, z + 0.12, 1)); put('steel', span(r.minX - 0.22, r.maxX + 0.22, top + 0.025, top + 0.42, z - 0.01, z + 0.01, 1)); put('steel', span(r.minX - 0.22, r.maxX + 0.22, top + 0.42, top + 0.445, z - 0.12, z + 0.12, 1));
    }
    for (let x = r.minX + 0.6; x < r.maxX - 0.3; x += 1.575) put('steel', span(x - 0.035, x + 0.035, top + 0.445, top + 0.62, r.minZ - 0.2, r.maxZ + 0.2, 1));
    put('shed', span(r.minX - 0.5, r.maxX + 0.5, top + 0.62, top + 0.7, r.minZ - 0.5, r.maxZ + 0.5, 1)); void mid;
    return;
  }
  // The catalyst bunker: concrete walls a metre thick, a half-metre roof slab under the heap, the headwall up to its top.
  const top = L + room.top + 0.2;
  sideWalls(v, put, { key: 'concrete', top: top + 0.5, base: L - 0.4, thick: T, skip: ['maxX'] });
  put('concrete', span(r.minX - T, r.maxX, top, top + 0.5, r.minZ - T, r.maxZ + T, 2.4));
  const [d0, d1] = [v.openings[0].lo, v.openings[0].hi];
  for (const [a, b] of [[r.minZ - T, d0], [d1, r.maxZ + T]]) put('face', span(r.maxX, r.maxX + T, L - 0.4, room.mound + 0.3, a, b, 2.4));
  // The hopper's head over the heap: a steel hatch frame on a concrete collar, where the catalyst is loaded from above.
  const hx = r.minX + 2.6, hz = r.minZ + 2.6;
  put('concrete', span(hx - 1.3, hx + 1.3, top + 0.5, room.mound + 0.6, hz - 1.3, hz + 1.3, 2.4));
  put('steel', span(hx - 1.0, hx + 1.0, room.mound + 0.6, room.mound + 0.75, hz - 1.0, hz + 1.0, 1));
  put('steel', span(hx - 0.9, hx + 0.9, room.mound + 0.75, room.mound + 0.95, hz - 0.9, hz + 0.9, 1));
}

/**
 * THE CONTROL BLOCK, round the control room: one storey of blast-resistant concrete over the room's height, its other rooms
 * (switch room, battery room, the analyser rack room) closed to the walk; louvres for the air, the air-handling plant on the
 * roof behind a parapet.
 */
function buildControlBlock(plan, put) {
  const B = BLOCK_FOOT, room = plan.roomById.get('room-2').vol.rect, T = 1.0;
  const y0 = GRADE - 0.4, H = B.h;
  // The block round the room: north and south of it, and all of it east of the room's east wall.
  put('concrete', span(B.minX, room.maxX + T, y0, H, B.minZ, room.minZ - T, 2.4));
  put('concrete', span(B.minX, room.maxX + T, y0, H, room.maxZ + T, B.maxZ, 2.4));
  put('concrete', span(room.maxX + T, B.maxX, y0, H, B.minZ, B.maxZ, 2.4));
  // The parapet round the roof and the plant on it.
  for (const [x0, x1, z0, z1] of [[B.minX, B.maxX, B.minZ, B.minZ + 0.3], [B.minX, B.maxX, B.maxZ - 0.3, B.maxZ], [B.minX, B.minX + 0.3, B.minZ, B.maxZ], [B.maxX - 0.3, B.maxX, B.minZ, B.maxZ]]) {
    put('concrete', span(x0, x1, H, H + 0.9, z0, z1, 2.4));
  }
  put('coping', span(B.minX - 0.05, B.maxX + 0.05, H + 0.9, H + 1.0, B.minZ - 0.05, B.minZ + 0.35, 1.2));
  put('coping', span(B.minX - 0.05, B.maxX + 0.05, H + 0.9, H + 1.0, B.maxZ - 0.35, B.maxZ + 0.05, 1.2));
  // The room's roof stands lower than the block's (the cable floor is over the equipment rooms only): roof it at the block's top.
  put('concrete', span(room.minX - T, room.maxX + T, H - 0.4, H, room.minZ - T, room.maxZ + T, 2.4));
}

/**
 * Merge a list of geometries into one (or null for none). `ttFoot` (the floor in front of a wall, `quicklight/grime.js`)
 * is kept when any part carries it; a part without it gets NO_FOOT, and stays clean.
 */
export function mergeList(list) {
  if (!list.length) return null;
  const nonIndexed = list.map(g => (g.index ? g.toNonIndexed() : g));
  const keep = nonIndexed.some(g => g.attributes.ttFoot) ? ['position', 'normal', 'uv', 'ttFoot'] : ['position', 'normal', 'uv'];
  for (const g of nonIndexed) {
    for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k);
    if (keep.length === 4 && !g.attributes.ttFoot) tagFoot(g, NO_FOOT);
  }
  const m = mergeGeometries(nonIndexed);
  for (const g of list) g.dispose();
  for (const g of nonIndexed) if (!list.includes(g)) g.dispose();
  return m;
}

export { r2, frontZ, ROOF_T };
