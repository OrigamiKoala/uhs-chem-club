/**
 * lanternfall/ground.js — Lanternfall's land: the terrain mesh, the lake's ice, the faces cut through moraine and glacier beside the walk, the
 * pressure ridges along the shore, the snout's ice cliff and the crevasses. (The mountains are `vista.js`; how it all looks is `surfaces.js`.)
 *
 * ONE HEIGHT FUNCTION (`glacier-plan.js`): the mesh is drawn from `plan.surface`, which is the walk's floor inside an open volume and the land
 * everywhere else, the hill or the ice included over a room buried in it. Grid lines are snapped onto every volume's sides and onto the lines
 * a cut face stands between, so a face meets the ground at its foot and at its top. The rooms that stand on the land (the caves on the lake
 * ice, the crawler, the erratic) and every door are cut out of the mesh; their shells draw their own floors.
 *
 * Everything here is `phys: 'ground'` and arrives merged, one mesh per material.
 */

import * as THREE from 'three';
import {
  LAKE, GLACIER, NUNATAK, EDGE, FACE_T, PAD, SPAWN, fbm2, smooth, lakeE, glacierMask, glacierSurface, crevasseBend
} from './glacier-plan.js';
import { Buckets, rng, slabGeometry, coarse, facets } from './kit.js';
import { joined, NEAR_END } from './vista.js';
import { pieceGeometry } from './pictures.js';

const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ======================================================================
   GRID AXES
   ====================================================================== */

function mergeLines(all, eps) {
  const v = [...all].sort((a, b) => a - b);
  const out = [];
  for (const x of v) if (!out.length || x - out[out.length - 1] > eps) out.push(x);
  return out;
}

function axisLines(core, step, reach, snaps) {
  const pos = [];
  for (let v = 0; v <= core; v += step) pos.push(v);
  let v = core, s = step;
  while (v < reach) { s *= 1.22; v = Math.min(reach, v + s); pos.push(v); }
  return mergeLines([...pos.slice(1).reverse().map(p => -p), ...pos, ...snaps], 0.1);
}

/* ======================================================================
   WHAT THE GROUND IS MADE OF
   `lay` says what may lie at a vertex (surfaces.js): x trodden, y bare ice, z rock (below nought: the nunatak's bedrock, above: till), w which way
   the path runs (0 along z, 1 along x). `color` is the same thing as one plain colour, for the light bake and the 3D Off map.
   ====================================================================== */

const C = {
  snow: [0.80, 0.835, 0.865], trod: [0.62, 0.66, 0.70], ice: [0.44, 0.62, 0.72], till: [0.15, 0.145, 0.14], rock: [0.10, 0.098, 0.098], bed: [0.05, 0.08, 0.10]
};

const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), Math.abs(dx) > Math.abs(dz) ? 1 : 0];
};
/** Where people have walked over the yard and the turn: the pad, the landing's foot, the ways out. */
const TRACKS = [
  [PAD, [SPAWN[0], SPAWN[2]]], [[SPAWN[0], SPAWN[2]], [22, 31]], [[22, 31], [45, 31]], [PAD, [44, 40]], [[44, 40], [45, 30]],
  [[SPAWN[0], SPAWN[2]], [-24, 33]], [[-24, 33], [-24, 29]], [[-24, 33], [-42, 36]], [[-42, 36], [-53, 38]], [[-53, 38], [-53, 46]], [[-53, 38], [-57, 29]], [PAD, [-24, 40]]
];

function groundLay(x, z, slope, plan) {
  const v = plan.volumeAt(x, z);
  const n = fbm2(x * 0.35, z * 0.35, 31, 3);
  if (v && ['yard', 'path', 'ramp'].includes(v.kind)) {
    const r = v.rect, along = (r.maxX - r.minX) > (r.maxZ - r.minZ) ? 1 : 0;
    if (v.id === 'yard' || v.id === 'sw-turn') {
      let best = 1e9, dir = 0;
      for (const [a, b] of TRACKS) { const [d, w] = segDist(x, z, a, b); if (d < best) { best = d; dir = w; } }
      best = Math.min(best, Math.max(0, Math.hypot(x - PAD[0], z - PAD[1]) - plan.PAD_R - 1.2));
      return [Math.max(0, 1 - smooth(0.9, 3.2, best + (n - 0.5) * 2.4)) * 0.95, 0, 0, dir];
    }
    const across = along ? (z - (r.minZ + r.maxZ) / 2) / ((r.maxZ - r.minZ) / 2) : (x - (r.minX + r.maxX) / 2) / ((r.maxX - r.minX) / 2);
    const narrow = Math.min(r.maxX - r.minX, r.maxZ - r.minZ) < 7;
    const lane = narrow ? 1 - smooth(0.75, 1.0, Math.abs(across)) * 0.5 : 1 - smooth(0.16, 0.62, Math.abs(across + (n - 0.5) * 0.7));
    // The crossing is on the glacier: the wind keeps the ice bare in places beside the track.
    const ice = glacierMask(x, z) > 0.9 ? smooth(0.52, 0.68, fbm2(x * 0.16, z * 0.16, 37, 3)) * (1 - lane) : 0;
    return [lane, ice, 0, along];
  }
  const gm = glacierMask(x, z), rn = Math.hypot(x - NUNATAK.x, z - NUNATAK.z);
  const onLand = 1 - smooth(120, NEAR_END - 10, Math.hypot(x - LAKE.x, z - LAKE.z));
  if (rn < NUNATAK.r + 4 && gm < 0.98) return [0, 0, -Math.max(smooth(0.10, 0.34, slope), 0.02), 0];
  // The ridge heaped on the lake is broken ice under snow.
  if (lakeE(x, z) < 1.12 && z > GLACIER.snout + 2) return [0, smooth(0.16, 0.42, slope) * 0.8, 0, 0];
  if (gm > 0.5) return [0, Math.max(smooth(0.05, 0.25, slope) * 0.9, smooth(0.54, 0.70, fbm2(x * 0.055, z * 0.055, 39, 3)) * 0.85) * onLand, 0, 0];
  // The outwash plain's channels, frozen, winding south from the yard.
  let ch = 0;
  if (z > 70 && x > -70 && x < 70) for (let k = 0; k < 5; k++) ch = Math.max(ch, 1 - smooth(1.2, 3.4, Math.abs(x - (-34 + k * 17 + Math.sin(z * 0.045 + k * 2.1) * 11 + Math.sin(z * 0.13 + k) * 3)) - 1));
  // Snow lies on what is flat; what is steep, and what the wind has blown clear on the moraines' crests, shows what the land is made of.
  return [0, ch * smooth(70, 80, z) * 0.9, Math.max(smooth(0.10, 0.36, slope), smooth(0.60, 0.80, fbm2(x * 0.09, z * 0.09, 41, 3)) * 0.55 * smooth(-70, -20, -z + 0)) * onLand, 0];
}

function layColour([trod, ice, rock]) {
  let c = mix3(C.snow, C.trod, trod);
  c = mix3(c, C.ice, ice);
  return mix3(c, rock < 0 ? C.rock : C.till, smooth(0.3, 0.7, Math.abs(rock)));
}

/* ======================================================================
   TERRAIN MESH
   ====================================================================== */

export function buildTerrainGeometry(plan, { step = 1.5 } = {}) {
  const holes = plan.holes();
  const snapX = [], snapZ = [];
  for (const v of plan.volumes) {
    snapX.push(v.rect.minX, v.rect.maxX);
    snapZ.push(v.rect.minZ, v.rect.maxZ);
  }
  for (const v of plan.openVols) {
    for (const d of [EDGE, FACE_T + 0.05]) {
      snapX.push(v.rect.minX - d, v.rect.maxX + d);
      snapZ.push(v.rect.minZ - d, v.rect.maxZ + d);
    }
  }
  for (const h of holes) { snapX.push(h.minX, h.maxX); snapZ.push(h.minZ, h.maxZ); }
  const xs = axisLines(104, step, NEAR_END + 12, snapX);
  const zs = axisLines(104, step, NEAR_END + 12, snapZ);
  const nx = xs.length, nz = zs.length;

  const inHole = (x, z) => holes.some(h => x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ);
  const onRim = (x, z) => holes.some(h => x >= h.minX - 0.05 && x <= h.maxX + 0.05 && z >= h.minZ - 0.05 && z <= h.maxZ + 0.05);

  const atWalk = (x, z) => plan.openVols.some(({ rect: r }) => x > r.minX - 0.06 && x < r.maxX + 0.06 && z > r.minZ - 0.06 && z < r.maxZ + 0.06);

  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) {
    const z = zs[j];
    for (let i = 0; i < nx; i++) {
      const x = xs[i];
      // A line a hair outside a doorway is the doorway's: the land must not lean in from it.
      const y = !plan.volumeAt(x, z) && onRim(x, z) && !atWalk(x, z) ? plan.landHeight(x, z) : plan.surface(x, z);
      const k = j * nx + i;
      pos[k * 3] = x; pos[k * 3 + 1] = joined(y, x, z); pos[k * 3 + 2] = z;
      uv[k * 2] = x * 0.09; uv[k * 2 + 1] = z * 0.09;
    }
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) {
    const zc = (zs[j] + zs[j + 1]) * 0.5;
    for (let i = 0; i < nx - 1; i++) {
      const xc = (xs[i] + xs[i + 1]) * 0.5;
      if (Math.hypot(xc - LAKE.x, zc - LAKE.z) > NEAR_END || inHole(xc, zc)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      // Split along the diagonal the land bends least across, or a slope's foot would show as a row of teeth.
      const Y = k => pos[k * 3 + 1];
      if (Math.abs(Y(a) - Y(d)) < Math.abs(Y(b) - Y(c))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const col = new Float32Array(nx * nz * 3), lay = new Float32Array(nx * nz * 4);
  for (let k = 0; k < nx * nz; k++) {
    const l = groundLay(pos[k * 3], pos[k * 3 + 2], 1 - Math.max(0, norm.getY(k)), plan);
    lay.set(l, k * 4);
    col.set(lakeE(pos[k * 3], pos[k * 3 + 2]) < 0.98 && pos[k * 3 + 1] < 0 ? C.bed : layColour(l), k * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('lay', new THREE.BufferAttribute(lay, 4));
  geo.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(nx * nz).fill(1), 1));
  return geo;
}

/* ======================================================================
   THE LAKE'S ICE
   A grid over the ellipse, with every cell left out that a walk volume or a room stands over.
   ====================================================================== */

export function buildLakeGeometry(plan) {
  const holes = [...plan.holes(), ...plan.volumes.map(v => v.rect)];
  const step = 1.5;
  const pos = [], uv = [], idx = [];
  const cols = Math.ceil(LAKE.rx * 2.1 / step), rows = Math.ceil(LAKE.rz * 2.1 / step);
  const x0 = LAKE.x - LAKE.rx * 1.05, z0 = LAKE.z - LAKE.rz * 1.05;
  const vid = new Map();
  const vert = (i, j) => {
    const k = i * 10000 + j;
    if (vid.has(k)) return vid.get(k);
    const x = x0 + i * step, z = z0 + j * step;
    pos.push(x, LAKE.ice, z);
    uv.push(x * 0.045, z * 0.045);
    vid.set(k, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const cx = x0 + (i + 0.5) * step, cz = z0 + (j + 0.5) * step;
      if (lakeE(cx, cz) > 1.04) continue;
      if (holes.some(h => cx > h.minX - 0.8 && cx < h.maxX + 0.8 && cz > h.minZ - 0.8 && cz < h.maxZ + 0.8)) continue;
      // Under the snout the lake's ice runs in under the cliff; the land is higher there anyway.
      if (plan.landHeight(cx, cz) > LAKE.ice + 0.9) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const n = pos.length / 3, shore = new Float32Array(n);
  for (let k = 0; k < n; k++) shore[k] = smooth(0.80, 1.02, lakeE(pos[k * 3], pos[k * 3 + 2]));
  geo.setAttribute('shore', new THREE.BufferAttribute(shore, 1));
  geo.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  return geo;
}

/* ======================================================================
   CUT FACES, SHORE RIDGES, THE SNOUT
   ====================================================================== */

/** Glacier ice in section: white, bubbly layers over clear blue ones, and here and there a thin dark one where the dust of a summer lies buried. */
export function iceSection(x, y, z) {
  const t = y + fbm2(x * 0.08, z * 0.08, 51, 2) * 5 + (x + z) * 0.05;
  const band = fbm2(t * 0.9, 3.7, 53, 3);
  let c = mix3([0.78, 0.84, 0.87], [0.46, 0.66, 0.76], smooth(0.42, 0.70, band));
  const dirt = smooth(0.965, 0.995, Math.sin(t * 0.83 + 1.2)) * smooth(0.45, 0.6, fbm2(x * 0.12, z * 0.12 + y * 0.1, 57, 2));
  if (dirt > 0) c = mix3(c, [0.17, 0.165, 0.16], dirt * 0.75);
  return c;
}
/** Moraine in section: grey till, frosted in places. The stones are in its picture (skin `till`). */
export const tillSection = (x, y, z) => { const k = 1.5 + fbm2(x * 0.3 + z * 0.3, y * 0.3, 63, 2) * 0.6; return [k, k, k * 1.01]; };

/**
 * Every cut face (`plan.cutFaces()`): a sheet from below the floor to the land's top, set back behind the volume's side and broken away from the
 * walk (never into it): ice in flat facets with cracks between them, till in lumps.
 */
export function buildCutFaces(ctx, plan) {
  const b = new Buckets(), cell = ctx.t4 ? 0.3 : 0.7;
  const cuts = plan.cutFaces(), key = q => q.map(v => v.toFixed(2)).join(), shared = new Map();
  for (const f of cuts) for (const q of [f.a, f.b]) shared.set(key(q), (shared.get(key(q)) || 0) + 1);
  for (const f of cuts) {
    const [ax, az] = f.a, [bx, bz] = f.b;
    const ox = -f.dirX, oz = -f.dirZ;       // out of the walk, into the land
    const len = Math.hypot(bx - ax, bz - az);
    const nu = Math.max(2, Math.round(len / cell));
    const lo = Math.min(...f.floor) - 0.4;
    const hiA = f.top[0] + 0.15, hiB = f.top[1] + 0.15;
    const nv = Math.max(2, Math.round((Math.max(hiA, hiB) - lo) / cell));
    const openA = shared.get(key(f.a)) < 2, openB = shared.get(key(f.b)) < 2;
    // The land's own height behind the face, column by column.
    const topAt = u => plan.landHeight(ax + (bx - ax) * u + ox * (FACE_T + 0.08), az + (bz - az) * u + oz * (FACE_T + 0.08));
    // The winding faces INTO the walk.
    const flip = (f.dirX * (bz - az) - f.dirZ * (bx - ax)) > 0;
    b.sheet(f.ice ? 'faceIce' : 'faceTill', nu, nv, (u0, v) => {
      const u = flip ? 1 - u0 : u0;
      const x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      const top = topAt(u) + 0.12;
      const y = lo + (top - lo) * v;
      const s = x + z;
      const rough = f.ice ? 0.44 * facets(s / 1.5, y / 2.1, 7) : 0.46 * Math.pow(fbm2(s * 0.8, y * 0.8, 9, 4), 1.2);
      const inset = 0.03 + Math.min(FACE_T - 0.06, rough) * smooth(0, 0.08, v) * smooth(1, 0.94, v);
      return [x + ox * inset, y, z + oz * inset];
    }, f.ice ? iceSection : tillSection);
    // The snow that has settled along the top, banked back on the land and rounded over the edge, thicker here and thinner there.
    const lip = 9, thick = (s) => 0.10 + 0.42 * Math.pow(fbm2(s * 0.55, 3.3, 11, 3), 1.5);
    b.sheet('snow', nu, lip, (u0, v) => {
      const u = flip ? 1 - u0 : u0, x = ax + (bx - ax) * u, z = az + (bz - az) * u, s = x + z, top = topAt(u), end = Math.min(openA ? u * len : 9, openB ? (1 - u) * len : 9), h = thick(s) * smooth(0, 1.4, end);
      // From over the front (v 0) up and back to the land (v 1).
      const a = Math.min(1, v / 0.55) * Math.PI / 2, back = Math.max(0, (v - 0.55) / 0.45);
      const out = 0.05 + 0.34 * (1 - Math.sin(Math.PI / 2 - a)) + back * 1.5 + 0.5 * smooth(1.2, 0, end), X = x + ox * out, Z = z + oz * out;
      const land = back > 0 ? plan.surface(X, Z) : top;
      const drop = (0.25 + 0.9 * fbm2(s * 1.3, 9.1, 13, 2)) * (1 - Math.min(1, v / 0.55));
      return [X, (back > 0 ? Math.max(top + h, land + 0.02) * (1 - back) + (land - 0.03) * back : top + h * Math.sin(a) - drop * Math.cos(a) * 0.5), Z];
    });
  }
  return b.build(ctx.M, 'lanternfall-cut-faces', { shadows: false, cell: 48 });
}

/**
 * The shore's pressure ridges: plates of lake ice broken by the push of the glacier, tilted and piled along the edges of the walk that look down
 * to the lake. Each stands on the land beyond the edge, never in the walk.
 */
export function buildShoreRidges(ctx, plan) {
  const b = new Buckets();
  const r = rng(907);
  const placed = [];
  let k = 0;
  const plate = (L, T, W, p, e) => { const g = slabGeometry(L, T, W, 1200 + k++); g.rotateX(e[0]).rotateY(e[1]).rotateZ(e[2]); g.translate(...p); b.add('slab', g); };
  for (const e of plan.shoreEdges()) {
    const n = 1 + Math.floor(r() * 2.4);
    for (let i = 0; i < n; i++) {
      const off = 1.4 + r() * 3.2;
      const along = (r() - 0.5) * 1.6;
      const px = e.at[0] + e.out[0] * off + e.out[1] * along;
      const pz = e.at[1] + e.out[1] * off - e.out[0] * along;
      if (plan.volumeAt(px, pz) || plan.inBuilt(px, pz, 1.8)) continue;
      // Not where a cut face stands, or on the far side of a room.
      if (placed.some(p => Math.hypot(p[0] - px, p[1] - pz) < 1.3)) continue;
      const gy = plan.landHeight(px, pz);
      // Only on the lake or the shore bank: never up on a moraine.
      if (gy > e.floor - 0.5) continue;
      const L = 1.3 + r() * 2.0, W = 1.0 + r() * 1.4, T = 0.16 + r() * 0.2;
      const yaw = Math.atan2(e.out[0], e.out[1]) + (r() - 0.5) * 1.3;
      const tilt = 0.25 + r() * 0.9;
      plate(L, T, W, [px, gy + Math.sin(tilt) * W * 0.32, pz], [tilt * (r() < 0.5 ? 1 : -1), yaw, (r() - 0.5) * 0.5]);
      placed.push([px, pz]);
    }
  }
  // The open ridge out on the lake: plates rafted over one another across the ice from the snout's foot toward the south-east, with the rubble
  // they broke into along both sides of it.
  for (let i = 0; i < 150; i++) {
    const t = i / 149, big = i % 3 === 0;
    const px = -20 + t * 46 + (r() - 0.5) * 2.5, pz = -9 + t * 22 + Math.sin(t * 9) * 1.6 + (r() - 0.5) * (big ? 2.2 : 5);
    if (lakeE(px, pz) > 0.86 || plan.inBuilt(px, pz, 3)) continue;
    const L = big ? 1.3 + r() * 2.2 : 0.3 + r() * 0.6, W = L * (0.55 + r() * 0.4), T = big ? 0.18 + r() * 0.14 : 0.12 + r() * 0.12;
    plate(L, T, W, [px, LAKE.ice + (big ? 0.1 + r() * 0.5 : T * 0.4), pz], [(big ? 0.25 + r() * 0.8 : (r() - 0.5) * 0.5) * (r() < 0.5 ? 1 : -1), Math.atan2(46, 22) + (r() - 0.5) * 1.6, (r() - 0.5) * 0.5]);
  }
  // Beside each cave's door, plates that stand on end and hold the ridge back from the way in.
  for (const v of plan.doorVols.filter(q => q.id === 'door-1' || q.id === 'door-9')) {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const T = 0.3 + r() * 0.25, H = 6.6 - i * 0.85 + r() * 0.5, W = 1.3 + r() * 0.5;
      const x = (s < 0 ? v.rect.minX : v.rect.maxX) + s * (0.5 + T / 2 + r() * 0.25), z = v.rect.maxZ + 0.3 + i * 0.8;
      const g = slabGeometry(W, H, T, 1500 + k++); g.rotateY(Math.PI / 2 + (r() - 0.5) * 0.25).rotateZ(-s * (0.02 + r() * 0.05)); g.translate(x + s * 0.12, plan.height(x - s * 1.2, z) + H / 2 - 0.5, z);
      b.add('slab', g);
    }
  }
  // The two ridges with the caves in them: plates standing out of the snow all over, thickest where the heap is steepest.
  for (const v of plan.roomVols.filter(q => q.id === 'room-1' || q.id === 'room-9')) {
    const R = v.rect;
    for (let i = 0; i < 720; i++) {
      const x = R.minX - 6 + r() * (R.maxX - R.minX + 12), z = R.minZ - 6 + r() * (R.maxZ - R.minZ + 12);
      const L = 0.5 + Math.pow(r(), 2) * 2.4, pad = L * 0.75;
      if (plan.openVols.some(o => x > o.rect.minX - pad && x < o.rect.maxX + pad && z > o.rect.minZ - pad && z < o.rect.maxZ + pad)) continue;
      if (plan.doorVols.some(o => x > o.rect.minX - 0.6 - pad && x < o.rect.maxX + 0.6 + pad && z > o.rect.minZ - 0.6 - pad && z < o.rect.maxZ + 0.6 + pad)) continue;
      const y = plan.landHeight(x, z);
      const inside = x > R.minX - 2.3 && x < R.maxX + 2.3 && z > R.minZ - 2.3 && z < R.maxZ + 2.3;
      // Over the room only small ones, or the roof would show them from below; on the flanks they stand up.
      if (y < 0.15 || (inside && (L > 1.3 || y < v.floor.y0 + 5.6)) || plan.rooms.some(q => q.id !== v.id && x > q.rect.minX - 3 && x < q.rect.maxX + 3 && z > q.rect.minZ - 3 && z < q.rect.maxZ + 3)) continue;
      const e = 0.6, sx = plan.landHeight(x + e, z) - plan.landHeight(x - e, z), sz = plan.landHeight(x, z + e) - plan.landHeight(x, z - e);
      const T = 0.14 + r() * 0.2, W = L * (0.55 + r() * 0.45), tilt = inside ? 0.15 + r() * 0.35 : 0.35 + r() * 0.8;
      plate(L, T, W, [x, y + (inside ? T * 0.6 : Math.sin(tilt) * W * 0.22), z], [tilt * (r() < 0.75 ? 1 : -1), Math.atan2(-sx, -sz) + (r() - 0.5) * 1.1, (r() - 0.5) * 0.35]);
    }
  }
  return b.build(ctx.M, 'lanternfall-shore-ridges', { shadows: ctx.t4, cell: 48 });
}

/** Where a bench's filmed intro stands its prop by a wall (`src/npc/intros/spots.js`): no bank there. x, z, half width. */
const KEEP_OPEN = [[-54.25, 7.25, 1.5]];

/**
 * What has come down and drifted at the foot of the rooms' headwalls, on both sides of their doors: a bank from high on the wall out over the edge
 * of the walk, with stones or blocks of ice in it. `colliders`: the walk's new edge.
 */
export function buildDrifts(ctx, plan) {
  const b = new Buckets(), r = rng(3391), colliders = [];
  const forms = [6, 10].map(n => { const g = pieceGeometry('boulderb'); g.deleteAttribute('uv'); return coarse(g, n); }), rock = s => forms[s > 0.3 ? 1 : 0].clone();
  const KIND = { 'room-2': 'faceTill', 'room-3': 'snow', 'room-7': 'faceTill', 'room-8': 'snow', 'room-11': 'faceTill', 'room-12': 'faceTill' };
  for (const rm of plan.rooms) {
    const mat = KIND[rm.id];
    if (!mat) continue;
    // Every one of these doors is in a side that runs along z.
    const out = rm.door.side === 'minX' ? -1 : 1, x0 = (out < 0 ? rm.rect.minX : rm.rect.maxX) + out * 0.8, floor = z => plan.height(x0 + out * 0.6, z);
    for (const s of [-1, 1]) {
      const zA = s < 0 ? rm.door.lo - 0.85 : rm.door.hi + 0.85, zB = s < 0 ? rm.rect.minZ - 2.4 : rm.rect.maxZ + 2.4, len = Math.abs(zB - zA);
      const open = t => KEEP_OPEN.reduce((k, [x, z, w]) => (Math.abs(x - x0) > 5 ? k : k * smooth(w, w + 2.4, Math.abs(zA + (zB - zA) * (t / len) - z))), 1);
      const kept = KEEP_OPEN.some(([x, z]) => Math.abs(x - x0) < 5 && (z - zA) * s > 0), thin = (t, v) => (kept ? v * (1 - open(t)) : 0);
      const deep = t => ((1.15 + 1.35 * fbm2(t * 0.45, s + rm.floor, 121, 3)) * open(t) + thin(t, 0.3)) * smooth(0, 1.6, t) * smooth(0, 1.2, len - t);
      const low = (mat === 'snow' ? 0.5 : 1) * (kept ? 0.45 : 1);
      const high = t => low * (1.6 + 3.8 * fbm2(t * 0.33, s * 3 + rm.floor, 123, 3)) * smooth(0, 3.4, t) * smooth(-0.6, 3.2, len - t) * open(t) + thin(t, 0.32) * smooth(0, 1.6, t);
      const nu = Math.round(len / 0.22), at = (t, q) => {
        const z = zA + (zB - zA) * (t / len), D = deep(t), H = high(t);
        const lump = (fbm2(z * 1.1, q * D * 1.1, 125, 3) - 0.5) * 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.1));
        return [x0 - out * 0.5 + out * (0.5 + D) * q, floor(z) - 0.06 + H * Math.pow(1 - q, 1.35) + lump * Math.min(1, H), z];
      };
      b.sheet(mat, nu, 14, (u, q) => at((s * out > 0 ? 1 - u : u) * len, q), mat === 'faceTill' ? tillSection : null);
      for (let i = 0; i < 16; i++) {
        const t = 1 + r() * (len - 1.6), q = 0.35 + r() * 0.6, D = deep(t);
        if (D < 0.7) continue;
        const [x, y, z] = at(t, q), size = 0.16 + Math.pow(r(), 2) * 0.42;
        if (Math.abs(x - x0) + size > D * 0.95 + 0.1) continue;
        if (rm.id === 'room-3') { const g = slabGeometry(size, size * 0.7, size * 0.8, 7000 + i); g.rotateX((r() - 0.5)).rotateY(r() * 6); g.translate(x, y + size * 0.1, z); b.add('slab', g); }
        else {
          const g = rock(size);
          g.scale(size * 0.6, size * 0.6, size * 0.6).rotateY(r() * 6.28).rotateX((r() - 0.5) * 0.8); g.translate(x, y - size * 0.18, z); b.add('boulder', g);
        }
      }
      for (let t = 0.6; t < len - 0.5; t += 1.2) {
        const D = Math.max(deep(t), deep(t + 0.6), deep(Math.min(len, t + 1.2))) * 0.82, z = zA + (zB - zA) * (t / len), z2 = zA + (zB - zA) * (Math.min(len, t + 1.2) / len);
        if (D > 0.35) colliders.push({ minX: Math.min(x0, x0 + out * D), maxX: Math.max(x0, x0 + out * D), minZ: Math.min(z, z2), maxZ: Math.max(z, z2) });
      }
    }
  }
  const group = b.build(ctx.M, 'lanternfall-drifts', { shadows: ctx.t4, cell: 48 });
  return { group, colliders };
}

/**
 * The snout: the glacier's end as a cliff of ice standing on the lake. Ice breaks off it along the cracks it was carried here with, so the face is
 * a wall of upright blocks, each broken off at its own depth and its own slant, its top a broken edge, with what fell last lying at its foot.
 */
export function buildSnout(ctx, plan) {
  const b = new Buckets();
  const x0 = GLACIER.west - 2, x1 = GLACIER.east + 2, cell = ctx.t4 ? 0.26 : 0.6;
  const nu = Math.round((x1 - x0) / cell), nv = ctx.t4 ? 64 : 28;
  b.sheet('snoutIce', nu, nv, (u, v) => {
    const x = x0 + (x1 - x0) * u;
    const edge = smooth(x0, x0 + 6, x) * smooth(x1, x1 - 6, x);
    const top = LAKE.ice + (glacierSurface(x, GLACIER.snout) + 0.2 - LAKE.ice) * edge;
    const block = facets(x / 3.1, 0.5, 81) * 2.6 * edge;
    const y = LAKE.ice - 0.3 + (top - block * 0.8 + 0.3) * v;
    const d = facets(x / 3.1, y / 9.0 + 0.5, 81) * 1.05 + facets(x / 1.15, y / 2.3, 83) * 0.42 + fbm2(x * 0.9, y * 0.7, 85, 3) * 0.16;
    const z = GLACIER.snout + 1.5 + (1.65 - d) * (0.55 + 0.45 * smooth(0, 0.3, v)) * edge - smooth(0.96, 1, v) * 1.3 * edge;
    return [x, y, z];
  }, iceSection);
  // The blocks at its foot.
  const r = rng(4471);
  for (let i = 0; i < 110; i++) {
    const x = x0 + 5 + r() * (x1 - x0 - 10), s = 0.25 + Math.pow(r(), 3) * 1.7, z = GLACIER.snout + 3.0 + s * 0.6 + Math.pow(r(), 2) * 3.6;
    if (plan.inBuilt(x, z, 2) || plan.volumeAt(x, z)) continue;
    const g = slabGeometry(s, s * (0.55 + r() * 0.4), s * (0.6 + r() * 0.4), 5000 + i);
    g.rotateX((r() - 0.5) * 0.9).rotateY(r() * 6).rotateZ((r() - 0.5) * 0.9); g.translate(x, LAKE.ice + s * 0.16, z);
    b.add('slab', g);
  }
  return b.build(ctx.M, 'lanternfall-snout', { shadows: false });
}

/**
 * THE CREVASSE FIELD between the crossing and the snout: each crack a slot a metre or so wide across the tongue. A strip is laid over each, and its
 * material (`surfaces.js` crevasseLook) shows the walls going down.
 */
export function buildCrevasses(ctx, plan) {
  const r = rng(515), pos = [], slot = [], idx = [];
  const keep = (x, z) => !plan.volumeAt(x, z) && !plan.inBuilt(x, z, 2.2) && plan.landHeight(x, z) > 12 &&
    !plan.openVols.some(v => x > v.rect.minX - 2.2 && x < v.rect.maxX + 2.2 && z > v.rect.minZ - 2.2 && z < v.rect.maxZ + 2.2);
  const step = Math.PI / 0.42;
  for (let zk = -58; zk < GLACIER.snout - 4; zk += step * (0.8 + r() * 0.4)) {
    const x0 = GLACIER.west + 4 + r() * 6, x1 = GLACIER.east - 3 - r() * 6;
    let run = [];
    const flush = () => {
      if (run.length >= 3) {
        const n0 = pos.length / 3;
        run.forEach(([x, z, w], i) => {
          // Pinched shut at both ends.
          const half = w * Math.min(1, Math.min(i, run.length - 1 - i) / 3 + 0.02);
          for (let k = 0; k < 5; k++) {
            const a = (k / 4 * 2 - 1) * half * 1.05;
            pos.push(x, plan.landHeight(x, z + a) + 0.06, z + a); slot.push(a, Math.max(half, 0.01), 5 + w * 4);
            if (i && k) { const c = n0 + i * 5 + k; idx.push(c - 6, c - 5, c - 1, c - 5, c, c - 1); }
          }
        });
      }
      run = [];
    };
    for (let x = x0; x <= x1; x += 0.75) {
      const z = zk - crevasseBend(x);
      const t = (x - x0) / (x1 - x0);
      const w = (0.45 + 0.65 * Math.sin(Math.PI * t)) * (0.7 + 0.6 * fbm2(x * 0.2, zk, 19, 2));
      if (!keep(x, z) || !keep(x, z - w - 0.5) || !keep(x, z + w + 0.5)) { flush(); continue; }
      run.push([x, z, w]);
    }
    flush();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('slot', new THREE.Float32BufferAttribute(slot, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(ctx.own(g), ctx.M.crevasse);
  m.name = 'lanternfall-crevasses';
  m.receiveShadow = true;
  Object.assign(m.userData, { phys: 'ground', noWeather: true, noMerge: true });
  return m;
}

/* ======================================================================
   WHAT LIES ON THE LAND
   ====================================================================== */

/** The stones the glacier has left: boulders on the moraines and the plain, smaller ones round them and along the foot of the cut faces. */
export function buildStones(ctx, plan) {
  const b = new Buckets(), r = rng(2203);
  // A stone the walk passes is the scan; one farther off has the triangles it needs there.
  const made = new Map(), stone = (name, far) => {
    const k = `${name}:${far}`;
    if (!made.has(k)) { const g = pieceGeometry(name); g.deleteAttribute('uv'); made.set(k, far && g.index.count > 60 ? coarse(g, far) : g); }
    return made.get(k).clone();
  };
  const near = (x, z) => Math.min(...plan.openVols.map(({ rect: q }) => Math.hypot(Math.max(q.minX - x, 0, x - q.maxX), Math.max(q.minZ - z, 0, z - q.maxZ))));
  const put = (name, x, z, s, sink) => {
    const d = near(x, z) / s, g = stone(name, name.startsWith('stone') ? (d > 14 ? 3 : 0) : d > 30 ? 6 : d > 9 ? 9 : 16);
    g.scale(s, s, s).rotateY(r() * 6.28).rotateX((r() - 0.5) * 0.5).rotateZ((r() - 0.5) * 0.5); g.computeBoundingBox();
    g.translate(x, joined(plan.landHeight(x, z), x, z) - (g.boundingBox.max.y - g.boundingBox.min.y) * sink, z);
    b.add('boulder', g);
  };
  const free = (x, z, pad) => !plan.volumeAt(x, z) && !plan.inBuilt(x, z, pad) && lakeE(x, z) > 1.12 && glacierMask(x, z) < 0.3 &&
    !plan.openVols.some(v => x > v.rect.minX - pad && x < v.rect.maxX + pad && z > v.rect.minZ - pad && z < v.rect.maxZ + pad);
  const BIG = ['bouldera', 'boulderb', 'boulderc'], SMALL = ['stonea', 'stoneb', 'stonec'];
  for (let i = 0; i < 420; i++) {
    const a = r() * 6.28, d = 42 + Math.pow(r(), 0.8) * 92, x = LAKE.x + Math.cos(a) * d, z = LAKE.z + Math.sin(a) * d;
    const s = 0.35 + Math.pow(r(), 3) * 1.5;
    if (!free(x, z, 1.2 + s * 1.7)) continue;
    if (fbm2(x * 0.06, z * 0.06, 91, 2) < 0.5) continue;
    put(BIG[i % 3], x, z, s, 0.35);
    if (Math.hypot(x, z - 6) < 95) for (let k = 0; k < 5; k++) { const e = r() * 6.28, f = s * (1.4 + r() * 2.2); if (free(x + Math.cos(e) * f, z + Math.sin(e) * f, 0.7)) put(SMALL[k % 3], x + Math.cos(e) * f, z + Math.sin(e) * f, 1 + r() * 2.2, 0.3); }
  }
  return b.build(ctx.M, 'lanternfall-stones', { shadows: ctx.t4, cell: 60 });
}

/** The tower on the nunatak's summit (a lattice of four legs), and its stays. */
export function buildTower(ctx, plan) {
  const b = new Buckets();
  const tx = NUNATAK.x + 2, tz = NUNATAK.z + 1;
  const gy = plan.landHeight(tx, tz) - 0.3;
  const H = 16;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.rod('mastSteel', [tx + sx * 2.0, gy, tz + sz * 2.0], [tx + sx * 0.5, gy + H, tz + sz * 0.5], 0.09);
    b.rod('mastSteel', [tx + sx * 0.5, gy + H, tz + sz * 0.5], [tx + sx * 9, plan.landHeight(tx + sx * 9, tz + sz * 9), tz + sz * 9], 0.02, 4);
  }
  for (let k = 0; k < 6; k++) {
    const y0 = gy + k * (H / 6), y1 = gy + (k + 1) * (H / 6);
    const w0 = 2.0 - 1.5 * (k / 6), w1 = 2.0 - 1.5 * ((k + 1) / 6);
    for (const [a, c] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      b.rod('mastSteel', [tx + a[0] * w0, y0, tz + a[1] * w0], [tx + c[0] * w1, y1, tz + c[1] * w1], 0.035);
      b.rod('mastSteel', [tx + a[0] * w1, y1, tz + a[1] * w1], [tx + c[0] * w1, y1, tz + c[1] * w1], 0.03);
    }
  }
  b.box('mastSteel', [1.6, 1.0, 1.6], [tx, gy + H + 0.5, tz]);
  b.cyl('mastSteel', 0.04, 0.04, 4, 6, [tx, gy + H + 3, tz]);
  return b.build(ctx.M, 'lanternfall-vista', { phys: 'ambient', shadows: false });
}

/* ======================================================================
   CONTACT SHADE (baked per vertex)
   ====================================================================== */

/**
 * Darken the ground where something stands on it or a wall rises from it: the sky cannot reach the foot of a cut face,
 * the snow banked round a room, or the ice round a cave on the lake, so the foot is a little darker, fading out over a
 * metre or two. Baked into the vertex colour once (the terrain's grid has lines snapped to every wall's foot), so it
 * costs nothing per frame and needs no extra light.
 *
 * @param {THREE.BufferGeometry} geo a ground mesh; given a white colour attribute first if it has none
 * @param {{ faces?: Array<{a, b, floor, top}>, boxes?: number[][], circles?: number[][], strength?: number }} o
 *   faces: cut faces (`plan.cutFaces()`), shade at their foot by how tall they stand; boxes [minX, minZ, maxX, maxZ];
 *   circles [x, z, r]
 */
export function bakeContactShade(geo, { faces = [], boxes = [], circles = [], strength = 0.38 } = {}) {
  const pos = geo.attributes.position;
  if (!geo.attributes.color) {
    const c = new Float32Array(pos.count * 3).fill(1);
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const col = geo.attributes.color, shade = geo.attributes.shade;
  const segs = faces.map(f => {
    const tall = Math.max(f.top[0] - f.floor[0], f.top[1] - f.floor[1]);
    return { ax: f.a[0], az: f.a[1], bx: f.b[0], bz: f.b[1], foot: Math.min(f.floor[0], f.floor[1]), w: smooth(0.4, 2.5, tall) };
  }).filter(s => s.w > 0.02);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let occ = 0;
    for (const s of segs) {
      if (y > s.foot + 0.6) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
      if (d < 4) occ = Math.max(occ, s.w * Math.exp(-d / 1.1));
    }
    for (const [x0, z0, x1, z1] of boxes) {
      const qx = Math.max(x0 - x, 0, x - x1), qz = Math.max(z0 - z, 0, z - z1);
      const d = Math.hypot(qx, qz);
      if (d < 5) occ = Math.max(occ, Math.exp(-d / 1.4));
    }
    for (const [cx, cz, r] of circles) {
      const d = Math.max(0, Math.hypot(x - cx, z - cz) - r);
      if (d < 4) occ = Math.max(occ, Math.exp(-d / (0.5 + 0.3 * r)));
    }
    const k = 1 - strength * occ;
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
    if (shade) shade.setX(i, shade.getX(i) * k);
  }
  col.needsUpdate = true;
  if (shade) shade.needsUpdate = true;
  return geo;
}
