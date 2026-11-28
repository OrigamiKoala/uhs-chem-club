/**
 * lodestone/terrain.js — The canyon's ground and its rock, from the one plan (`canyon-plan.js`).
 *
 * ONE HEIGHT FIELD. `field.height(x, z)` is the plan's: the walk's floor inside the walk (the hollow, the runs graded
 * between level landings, the alcoves, the pothole) and the rock outside it, held at the floor for 1.6 m past the edge,
 * then rising to the tableland. The pad's plate is let into the hollow's floor. The walk, the landing solver and every
 * Node check stand on exactly this function.
 *
 * WHAT IS DRAWN
 *   the ground     one grid mesh to the horizon (1 m cells across the walk, growing to a 900 m disc), sampled from the
 *                  height field. Where the rock rises it does so 1.6 to 3.6 m behind the walk's edge, hidden by:
 *   the faces      the canyon's walls: a sheet of rock stood along the walk's whole edge (`plan.edgeLoops()`), from
 *                  under the floor to the tableland, its courses stepped in and out by the beds (a hard bed stands
 *                  proud, a soft one is cut back) and broken at the joints. It never leans over the walk. Over an alcove
 *                  it stops at the roof.
 *   the roofs      over each alcove, the overhanging bed: a block of rock from the roof to above the tableland, its
 *                  underside and its lip broken a little. A stepped roof is two blocks; a chimney is a gap between two.
 * The faces and roofs are GROUND (`phys: 'ground'`): everything stands in them, as Kettle's walls are. All three wear the
 * banded rock (`rock.js`), which colours by height in the world, so a bed runs level across all of them.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm } from './canyon-plan.js';
import { bedHardness, bedY } from './rock.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

export function makeLodestoneField(plan, pad) {
  const PAD_TOP = 0.12;
  const PAD_R = 9.4;
  const height = (x, z) => {
    const y = plan.height(x, z);
    if (pad) {
      const d = Math.hypot(x - pad[0], z - pad[1]);
      if (d < PAD_R + 0.6) return y + PAD_TOP * (1 - smooth(PAD_R - 0.05, PAD_R + 0.6, d));
    }
    return y;
  };
  return { height, PAD_TOP, PAD_R };
}

/* ------------------------------------------------------------------ the ground */

function axisLines(core, step, reach) {
  const pos = [];
  for (let v = 0; v <= core; v += step) pos.push(v);
  let v = core, s = step;
  while (v < reach) { s *= 1.22; v = Math.min(reach, v + s); pos.push(v); }
  return pos;
}

/**
 * THE DRAWN HEIGHT: the height field, with the far tableland (from 8 m past the walk's square) broken into
 * BREAKAWAYS, benches and short scarps where the beds give way, as a stony plateau weathers. In the drawn mesh only:
 * the walk, the landing solver and every check stand on `field.height`, which is unchanged. The far country, which is
 * horizon (`phys: 'ambient'`), stands on this.
 */
export function makeDrawnHeight(field, plan) {
  const b = plan.bounds;
  const S = 2.6;
  return (x, z) => {
    const y = field.height(x, z);
    const dx = Math.max(b.minX - x, x - b.maxX, 0), dz = Math.max(b.minZ - z, z - b.maxZ, 0);
    const k = smooth(8, 30, Math.hypot(dx, dz));
    if (k <= 0) return y;
    const w = (fbm(x * 0.011, z * 0.011, 131, 2) - 0.5) * 1.8;
    const yy = y + w;
    const base = Math.floor(yy / S) * S;
    const f = (yy - base) / S;
    return y + (base + smooth(0.62, 0.92, f) * S - w - y) * k;
  };
}

/** One grid to the horizon, sampled from the height field: 1 m across the walk, coarser outward. */
export function buildGroundGeometry(field, plan) {
  const drawn = makeDrawnHeight(field, plan);
  const b = plan.bounds;
  // The fine core covers the walk and the rock round it; the axes are offset so the walk's square is centred.
  const cx = Math.round((b.minX + b.maxX) / 2), cz = Math.round((b.minZ + b.maxZ) / 2);
  const half = Math.ceil(Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2) + 8;
  const ax = axisLines(half, 1, 900);
  const xs = [...ax.slice(1).reverse().map(p => cx - p), ...ax.map(p => cx + p)];
  const zs = [...ax.slice(1).reverse().map(p => cz - p), ...ax.map(p => cz + p)];
  const nx = xs.length, nz = zs.length;
  const positions = new Float32Array(nx * nz * 3);
  const uvs = new Float32Array(nx * nz * 2);
  const TILE = 7;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i;
    positions[k * 3] = x; positions[k * 3 + 1] = drawn(x, z); positions[k * 3 + 2] = z;
    uvs[k * 2] = x / TILE; uvs[k * 2 + 1] = z / TILE;
  }
  const index = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let p = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b2 = a + 1, c = a + nx, d = c + 1;
    index[p++] = a; index[p++] = c; index[p++] = b2;
    index[p++] = b2; index[p++] = c; index[p++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(), 2));
  geo.setAttribute('lsStain', new THREE.BufferAttribute(wornGround(xs, zs, plan), 2));
  geo.setAttribute('lsFoot', new THREE.BufferAttribute(groundFoot(xs, zs, plan), 1));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Where people walk, per ground vertex (`rock.js`: [how much, 3]): from the pad and the spawn across the hollow to the
 * cleft, then down the middle of the canyon, a path a metre and a half wide either side, faded at its edges, in at
 * every alcove's mouth to its plate.
 */
function wornGround(xs, zs, plan) {
  const legs = [];
  const line = plan.runs.map(r => [r.A.x, r.A.z]).concat([[plan.runs[plan.runs.length - 1].B.x, plan.runs[plan.runs.length - 1].B.z]]);
  for (let i = 0; i < line.length - 1; i++) legs.push([line[i], line[i + 1], 1.5]);
  legs.push([[66, 74], [44, 80], 2.0], [[44, 86], [36, 74], 1.6], [[44, 80], [30, 74], 1.8]);
  for (const al of plan.alcoves) {
    const m = plan.mouthOf(al);
    const back = [m.mid[0] - al.face[0] * (plan.distFromBack(al, ...m.mid) - 5.5), m.mid[1] - al.face[1] * (plan.distFromBack(al, ...m.mid) - 5.5)];
    legs.push([plan.pointAt(plan.sAt(...m.out)), back, 1.2]);
  }
  const segDist = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
  const out = new Float32Array(xs.length * zs.length * 2);
  const b = plan.bounds;
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
    const x = xs[i], z = zs[j], k = (j * xs.length + i) * 2;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    let w = 0;
    for (const [a, c, hw] of legs) {
      const d = segDist(x, z, a, c);
      if (d < hw + 1.2) w = Math.max(w, 1 - smooth(hw * 0.5, hw + 1.2, d));
    }
    // Broken up, as a trodden way is: patches where the gravel lies loose again.
    w *= 0.55 + 0.45 * fbm(x * 0.35, z * 0.35, 101, 2);
    out[k] = w * 0.85;
    out[k + 1] = 3;
  }
  return out;
}

/**
 * How far each ground vertex lies from the foot of the rock (`rock.js` \`lsFoot\`: 1 + metres; 0 for none): inside the
 * walk, its depth in from the edge; under the faces, 1 (the crease itself). Past the walk's square, none.
 */
function groundFoot(xs, zs, plan) {
  const out = new Float32Array(xs.length * zs.length);
  const b = plan.bounds;
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
    const x = xs[i], z = zs[j];
    if (x < b.minX - 4 || x > b.maxX + 4 || z < b.minZ - 4 || z > b.maxZ + 4) continue;
    const d = plan.sample(x, z).depth;
    out[j * xs.length + i] = d > -1.7 ? 1 + Math.min(4, Math.max(0, d)) : 0;
  }
  return out;
}

/* ------------------------------------------------------------------ the faces */

/**
 * How far a face stands back from the walk's edge at height `y`, `along` m round the edge, at (x, z): the beds. A bed
 * rich in iron oxide (`rock.js` \`bedHardness\`, the same beds the colour is drawn from) resists the water and stands
 * proud as a ledge; the soft jasper and chert between are cut back under it. Vertical joints break each bed into blocks
 * 1.4 to 3.6 m long, offset bed to bed, each standing a little in or out of its neighbours. Always between 0.15 and
 * 0.95 m: never over the walk, never behind where the ground starts to rise (1.6 m).
 */
export function faceSetback(y, along, x = 0, z = 0) {
  const ledge = smooth(0.3, 0.62, bedHardness(x, y, z));
  const course = Math.floor(bedY(x, y, z) * 1.25 + 3);
  const hc = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const len = 1.4 + hc(course * 3.3 + 0.7) * 2.2;
  const block = Math.floor((along + hc(course * 7.1) * 3) / len);
  const jitter = hc(block * 12.9898 + course * 78.233);
  const set = 0.17 + (1 - ledge) * 0.5 + jitter * 0.16 * (0.4 + 0.6 * ledge) + (fbm(along * 1.3, y * 1.3, 57, 2) - 0.5) * 0.08;
  return Math.max(0.15, Math.min(0.93, set));
}

/**
 * The canyon's faces: a sheet along every loop of the walk's edge, from 0.6 m under the floor to the tableland (or an
 * alcove's roof), stepped by the beds, closed at the top by a lip back to where the ground has risen.
 */
export function buildFaceGeometry(field, plan) {
  const loops = plan.edgeLoops();
  const positions = [], uvs = [], index = [], stains = [], foot = [];
  // Rows of 0.45 m and columns of 0.7 m: fine enough for a ledge to stand out over the bed cut back beneath it.
  const ROW = 0.45, STEP = 0.7;
  for (const loop of loops) {
    // Resample the loop at <= STEP m.
    const pts = [];
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
      for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    const N = pts.length;
    // Outward normals (the walk is on the left of the loop's direction, so outward is to the right), averaged at corners.
    const out = pts.map((p, i) => {
      const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
      const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
      return [tz / l, -tx / l];
    });
    let along = 0;
    const columns = pts.map((p, i) => {
      if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const [x, z] = p;
      const floor = plan.sample(x - out[i][0] * 0.3, z - out[i][1] * 0.3).floor;
      const roof = plan.roofOver(x - out[i][0] * 0.3, z - out[i][1] * 0.3);
      const T = plan.tableland(x + out[i][0] * 4, z + out[i][1] * 4);
      const top = roof === null || roof === Infinity ? Math.max(floor + 2, T + 0.4) : floor + roof + 0.5;
      const shape = plan.sample(x - out[i][0] * 0.3, z - out[i][1] * 0.3).shape;
      return { x, z, floor, top, open: roof === null || roof === Infinity, along, n: out[i], alcove: plan.alcoveById.get(shape) || null };
    });
    const rows = Math.max(...columns.map(c => Math.ceil((c.top - c.floor + 0.6) / ROW)));
    const base = positions.length / 3;
    const per = rows + 2;
    for (const c of columns) {
      for (let r = 0; r <= rows; r++) {
        const y = c.floor - 0.6 + (c.top - c.floor + 0.6) * (r / rows);
        const set = faceSetback(y, c.along, c.x, c.z);
        positions.push(c.x + c.n[0] * set, y, c.z + c.n[1] * set);
        uvs.push(c.along / 3, y / 3);
        stains.push(...stainAt(c, y));
        foot.push(1 + Math.max(0, y - c.floor));
      }
      // The lip: back into the rock to where the ground has risen, a little under the tableland's own surface there.
      const lx = c.x + c.n[0] * 3.9, lz = c.z + c.n[1] * 3.9;
      const ly = c.open ? Math.min(c.top, field.height(lx, lz) - 0.05) : c.top;
      positions.push(lx, ly, lz);
      uvs.push(c.along / 3, ly / 3 + 1);
      stains.push(0, 0);
      foot.push(0);
    }
    for (let i = 0; i < N; i++) {
      const a = base + i * per, b = base + ((i + 1) % N) * per;
      for (let r = 0; r < per - 1; r++) {
        // Wound so the face looks INTO the walk.
        index.push(a + r, b + r, a + r + 1);
        index.push(b + r, b + r + 1, a + r + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs.slice(), 2));
  geo.setAttribute('lsStain', new THREE.Float32BufferAttribute(stains, 2));
  geo.setAttribute('lsFoot', new THREE.Float32BufferAttribute(foot, 1));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * What stains an alcove's walls (`rock.js` STAIN): in the chimney, streaks run down from the cleft (copper blue-green,
 * iron ochre, manganese black, by joint); at the manganese face, a black seam crosses the walls a metre up; in the
 * magnetite pocket, two black bands of magnetite. Elsewhere nothing.
 */
function stainAt(c, y) {
  const al = c.alcove;
  if (!al) return [0, 0];
  const h = y - al.floor;
  if (al.id === 'chimney') {
    const joint = Math.floor(c.along / 0.9);
    const pick = Math.abs(Math.sin(joint * 12.9898) * 43758.5453) % 1;
    const kind = pick < 0.45 ? 0 : pick < 0.75 ? 1 : 2;
    const streak = smooth(0.25, 0.75, fbm(c.along * 0.9, 0.5, 83, 2));
    return [streak * smooth(-0.3, 1.2, h) * (1 - smooth(al.roof + 2, al.roof + 6, h)) * 0.85, kind];
  }
  if (al.id === 'manganese-face') {
    const wob = (fbm(c.along * 0.35, 2.1, 89, 2) - 0.5) * 0.5;
    return [smooth(0.85, 1.05, h + wob) * (1 - smooth(2.35, 2.6, h + wob)) * 0.92, 2];
  }
  if (al.id === 'magnetite-pocket') {
    const wob = (fbm(c.along * 0.3, 4.7, 97, 2) - 0.5) * 0.3;
    const band = (a, b) => smooth(a - 0.08, a + 0.08, h + wob) * (1 - smooth(b - 0.08, b + 0.08, h + wob));
    return [Math.max(band(1.2, 2.05), band(3.0, 3.45)), 2];
  }
  return [0, 0];
}

/* ------------------------------------------------------------------ the roofs */

/** A box whose faces are cut into ~1 m quads, so its underside and lip can be broken by the beds. */
function roughBlock(minX, maxX, y0, y1, minZ, maxZ, { lipSide, seed, topAt = null }) {
  const sx = maxX - minX, sy = y1 - y0, sz = maxZ - minZ;
  const g = new THREE.BoxGeometry(sx, sy, sz, Math.max(1, Math.round(sx)), Math.max(1, Math.round(sy / 1.2)), Math.max(1, Math.round(sz)));
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const x = lx + (minX + maxX) / 2, y = ly + (y0 + y1) / 2, z = lz + (minZ + maxZ) / 2;
    // The underside is the bed's base, a bedding plane: flat, one bed, its relief the photograph's (rock.js draws it
    // as one band). Left as the box made it.
    // The top lies on the tableland round it, as the rock's own surface does, not a metre proud of it.
    if (topAt && Math.abs(ly - sy / 2) < 1e-4) pos.setY(i, Math.max(topAt(x, z), y0 + 0.8) - (y0 + y1) / 2);
    // The lip's face is broken by the beds, set back (into the block), never out over the canyon.
    const onLip = lipSide === 'maxX' ? Math.abs(lx - sx / 2) < 1e-4 : lipSide === 'minX' ? Math.abs(lx + sx / 2) < 1e-4
      : lipSide === 'maxZ' ? Math.abs(lz - sz / 2) < 1e-4 : Math.abs(lz + sz / 2) < 1e-4;
    if (onLip && ly > -sy / 2 + 1e-4 && ly < sy / 2 - 1e-4) {
      const set = faceSetback(y, (lipSide === 'maxX' || lipSide === 'minX') ? z : x, x, z) - 0.15;
      const ax = lipSide === 'maxX' ? -1 : lipSide === 'minX' ? 1 : 0, az = lipSide === 'maxZ' ? -1 : lipSide === 'minZ' ? 1 : 0;
      pos.setX(i, lx + ax * set);
      pos.setZ(i, lz + az * set);
    }
    // Texture in metres (1 uv = 3 m, as the faces): the top and the underside laid flat, the sides upright.
    const flat = Math.abs(g.attributes.normal.getY(i)) > 0.5;
    uv.setXY(i, flat ? x / 3 : (x + z) / 3, flat ? z / 3 : y / 3);
  }
  g.translate((minX + maxX) / 2, (y0 + y1) / 2, (minZ + maxZ) / 2);
  g.computeVertexNormals();
  g.setAttribute('uv1', g.attributes.uv.clone());
  return g;
}

/**
 * The overhanging bed over every alcove, as geometries in the world frame: from its roof to a metre over the tableland
 * round it, reaching 1.2 m into the rock on the three closed sides and stopping at the mouth's plane on the open one.
 */
export function buildRoofGeometries(plan) {
  const out = [];
  plan.alcoves.forEach((al, n) => {
    const r = al.rect, side = al.side;
    const grow = s => (s === side ? 0 : 1.2);
    let minX = r.minX - grow('minX'), maxX = r.maxX + grow('maxX'), minZ = r.minZ - grow('minZ'), maxZ = r.maxZ + grow('maxZ');
    let topT = -Infinity;
    for (const x of [minX, maxX]) for (const z of [minZ, maxZ]) topT = Math.max(topT, plan.tableland(x, z));
    const top = topT + 1.0;
    // Pieces along the depth (back to mouth), each with its own roof height; the chimney is a gap.
    const depth = side === 'maxX' || side === 'minX' ? r.maxX - r.minX : r.maxZ - r.minZ;
    const cuts = [];
    if (al.chimney) cuts.push([-1.2, al.chimney[0], al.roof], [al.chimney[1], depth, al.roof]);
    else if (al.roofBack) cuts.push([-1.2, al.backDepth, al.roofBack], [al.backDepth, depth, al.roof]);
    else cuts.push([-1.2, depth, al.roof]);
    for (const [d0, d1, roof] of cuts) {
      // From-back distances to world ranges along the facing axis.
      let a = minX, b = maxX, c = minZ, d = maxZ;
      if (side === 'maxX') { a = r.minX + d0; b = r.minX + d1; }
      if (side === 'minX') { b = r.maxX - d0; a = r.maxX - d1; }
      if (side === 'maxZ') { c = r.minZ + d0; d = r.minZ + d1; }
      if (side === 'minZ') { d = r.maxZ - d0; c = r.maxZ - d1; }
      const lip = d1 >= depth - 1e-6 ? side : null;
      const g = roughBlock(a, b, al.floor + roof, top, c, d, { lipSide: lip, seed: 71 + n, topAt: (x, z) => plan.tableland(x, z) + 0.45 });
      g.userData = { alcove: al.id };
      out.push(g);
    }
  });
  return out;
}

/* ------------------------------------------------------------------ fallen rock */

/** A seeded 0..1 hash of a position, for shapes that must close: both copies of a split vertex move alike. */
const posHash = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return v - Math.floor(v); };

/**
 * A block fallen from a wall: banded iron breaks along its beds and joints, so it falls as a TABULAR SLAB, flat top
 * and bottom, its edges broken and its corners knocked off, its faces never quite flat. Within the envelope of the
 * flattened dodecahedron it replaces (±1.25, ±0.72, ±1.0 of `size`). Uvs in the faces' units (1 uv = 3 m).
 */
export function slabRockGeometry(size, seed) {
  const hx = 1.12 * size, hy = 0.6 * size, hz = 0.88 * size;
  const g = new THREE.BoxGeometry(2 * hx, 2 * hy, 2 * hz, 6, 3, 5);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const qx = Math.abs(x) / hx, qy = Math.abs(y) / hy, qz = Math.abs(z) / hz;
    // The corners and edges knocked off: pulled in where two or three faces meet.
    const corner = Math.max(0, qx + qz - 1.35) * 0.55 + Math.max(0, qx + qy - 1.5) * 0.3 + Math.max(0, qz + qy - 1.5) * 0.3;
    const k = 1 - Math.min(0.32, corner);
    x *= k; z *= k; y *= 1 - Math.min(0.2, corner * 0.6);
    // The faces broken: a dent or a spall, by position, scaled to the block.
    const n = (posHash(Math.round(x * 6), Math.round(y * 6), Math.round(z * 6), seed) - 0.5) * 0.07 * size;
    const len = Math.hypot(x, y * 1.6, z) || 1;
    x += x / len * n; y += (y * 1.6) / len * n * 0.5; z += z / len * n;
    pos.setXYZ(i, x, y, z);
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const merged = mergeVertices(g);
  g.dispose();
  const p = merged.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + p.getZ(i) * 0.7) / 3 + seed * 0.37; uv[i * 2 + 1] = p.getY(i) / 3; }
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setAttribute('uv1', new THREE.BufferAttribute(uv.slice(), 2));
  merged.computeVertexNormals();
  return merged;
}

/**
 * TALUS: the chips and spalls that fall from a face gather at its foot, between the walk's edge and the rock. One
 * instanced mesh along every edge loop, in drifts (the noise), none in an alcove (the hosts furnish those) and none
 * more than 0.2 m onto the walk. Ground (`phys: 'ground'`): grit, not a body.
 */
export function buildTalus(field, plan, material) {
  const base = new THREE.IcosahedronGeometry(1, 0);
  {
    const p = base.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 0.8 + 0.4 * posHash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9), 5);
      p.setXYZ(i, x * k, y * k * 0.7, z * k);
    }
    base.deleteAttribute('normal');
    base.deleteAttribute('uv');
  }
  const geo = mergeVertices(base);
  base.dispose();
  {
    const p = geo.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + p.getZ(i)) * 0.1; uv[i * 2 + 1] = p.getY(i) * 0.1; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('uv1', new THREE.BufferAttribute(uv.slice(), 2));
    geo.computeVertexNormals();
  }
  const place = [];
  let n = 0;
  const rnd = () => { n++; return posHash(n * 0.37, n * 0.11, n * 0.73, 9); };
  for (const loop of plan.edgeLoops()) {
    let along = 0;
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-6) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      const nx = tz, nz = -tx;
      for (let t = 0; t < L; t += 0.28) {
        const x = a[0] + tx * t, z = a[1] + tz * t;
        const s = along + t;
        const k = plan.sample(x - nx * 0.3, z - nz * 0.3);
        if (plan.alcoveById.get(k.shape)) continue;
        if (rnd() > 0.2 + 0.75 * smooth(0.4, 0.7, fbm(s * 0.12, 3.7, 151, 2))) continue;
        const r = 0.05 + Math.pow(rnd(), 2.2) * 0.22;
        const set = faceSetback(k.floor + 0.1, s, x, z);
        const u = -0.2 + rnd() * (set + 0.15 - r * 0.5);
        const px = x + nx * u, pz = z + nz * u;
        place.push([px, field.height(px, pz) + r * 0.12, pz, r, rnd() * 6.283, rnd()]);
      }
      along += L;
    }
  }
  const mesh = new THREE.InstancedMesh(geo, material, place.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  place.forEach(([x, y, z, r, yaw, f], i) => {
    e.set((f - 0.5) * 0.5, yaw, (f - 0.5) * 0.4);
    q.setFromEuler(e);
    sc.set(r * (1 + f * 0.5), r * (0.7 + f * 0.3), r);
    m.compose(v.set(x, y, z), q, sc);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox?.();
  mesh.computeBoundingSphere?.();
  mesh.name = 'talus';
  mesh.userData.phys = 'ground';
  mesh.userData.noMerge = true;
  return mesh;
}
