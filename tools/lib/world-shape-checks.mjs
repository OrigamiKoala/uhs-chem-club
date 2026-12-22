/**
 * world-shape-checks.mjs — Is this walkable world a place of its own? The measurements a world's verify
 * script holds its site to (`docs/plans/world-distinction-plan.md` section 3).
 *
 * `tools/world-shape.mjs` prints these for every world as a reading aid; a rebuilt world's own
 * `verify-<world>.mjs` calls them as checks against the numbers its site spec declares.
 *
 *   benchGround     the ground under every bench's approach mark, and its span
 *   housing         per bench, at the mark, at eye height: a roof within 14 m overhead, and how many of
 *                   eight compass directions meet a body within 12 m. `R4` or better is housed
 *   sharedLayout    the other worlds whose benches stand on the same coordinates (a cloned layout)
 *   oneCircle       true when every bench stands on one circle (the ring template)
 *   twoColumns      true when the benches stand in two straight lines, or one (the road template)
 *   platesInView    the benches whose plate can be seen from a point (the spawn)
 *   flood           the ground a player can reach from the spawn, against the real colliders
 *   lowBodies       reachable cells with a body less than 2.4 m over them (a second floor, or a beam
 *                   to walk into), outside the doorways a world declares
 *
 * Every function takes the BUILT world (`new World(null)`) and `THREE`; none changes it.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { walkGridOf } from './walk-solids.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const xz = p => [p[0], p[p.length - 1]];
const EYE = 1.6;

/** Every drawn mesh that is not the sky. Cached on the world for one script's run. */
export function bodiesOf(world) {
  if (world.__shapeBodies) return world.__shapeBodies;
  world.scene.updateMatrixWorld(true);
  const bodies = [];
  world.scene.traverse(o => {
    if (o.isMesh && o.geometry?.attributes?.position && o !== world.sky && !/sky|dome|cloud|haze|shaft/i.test(o.name || '')) bodies.push(o);
  });
  world.__shapeBodies = bodies;
  return bodies;
}

/** Where the player stands to use each bench. */
export const marksOf = world => world.data.sites.map(s => xz(s.approachPos || s.pos));

export function benchGround(world) {
  const heights = marksOf(world).map(([x, z]) => world.getTerrainHeight(x, z));
  const lo = Math.min(...heights), hi = Math.max(...heights);
  return { heights, lo, hi, span: hi - lo };
}

/** Precomputed world AABBs for every body mesh, cached on the world for fast ray culling. */
function bodyBoxesOf(world, THREE) {
  if (world.__shapeBodyBoxes) return world.__shapeBodyBoxes;
  const boxes = [];
  for (const o of bodiesOf(world)) {
    if (o.isInstancedMesh && !o.boundingBox) o.computeBoundingBox();
    const box = new THREE.Box3().setFromObject(o);
    if (!box.isEmpty()) boxes.push({ o, box });
  }
  world.__shapeBodyBoxes = boxes;
  return boxes;
}

const _rayHit = { pt: null };
/** Fast boolean raycast against `bodiesOf(world)`: culls by cached world AABB and exits on the very first hit. */
export function rayHitsAny(world, THREE, origin, dir, far) {
  const boxes = bodyBoxesOf(world, THREE);
  const ray = world.__shapeRay || (world.__shapeRay = new THREE.Raycaster());
  const pt = _rayHit.pt || (_rayHit.pt = new THREE.Vector3());
  ray.set(origin, dir);
  ray.far = far;
  const far2 = far * far;
  for (let i = 0; i < boxes.length; i++) {
    const { o, box } = boxes[i];
    if (!box.containsPoint(origin)) {
      if (!ray.ray.intersectBox(box, pt)) continue;
      if (pt.distanceToSquared(origin) > far2) continue;
    }
    if (ray.intersectObject(o, false).length) return true;
  }
  return false;
}

/** `[{ id, roof, closed, code, housed }]`, the reading `world-shape.mjs` prints. */
export function housing(world, THREE) {
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  return world.data.sites.map((s, i) => {
    const [x, z] = marksOf(world)[i];
    const eye = new THREE.Vector3(x, world.getTerrainHeight(x, z) + EYE, z);
    const roof = rayHitsAny(world, THREE, eye, up, 14);
    let closed = 0;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      dir.set(Math.sin(a), 0, Math.cos(a));
      if (rayHitsAny(world, THREE, eye, dir, 12)) closed++;
    }
    return { id: s.id, roof, closed, code: (roof ? 'R' : '-') + closed, housed: roof && closed >= 4 };
  });
}

/** A world's bench coordinates as one comparable string. */
export const layoutKey = data => data.sites.map(s => xz(s.pos).map(Math.round).join(',')).sort().join(' ');

/** The ids of the OTHER worlds in `src/three/world-data/` whose benches stand on the same coordinates. */
export function sharedLayout(data) {
  const dir = join(here, '../../src/three/world-data');
  const mine = layoutKey(data);
  const same = [];
  for (const f of readdirSync(dir).filter(n => n.endsWith('.json'))) {
    let other;
    try { other = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
    if (!other?.sites?.length || other.id === data.id) continue;
    if (layoutKey(other) === mine) same.push(other.id || f);
    // A bench on the very spot another world's bench stands on is the template showing through.
    else {
      const theirs = new Set(other.sites.map(s => xz(s.pos).map(Math.round).join(',')));
      const hits = data.sites.filter(s => theirs.has(xz(s.pos).map(Math.round).join(',')));
      if (hits.length >= Math.ceil(data.sites.length / 2)) same.push(`${other.id || f} (${hits.length} benches)`);
    }
  }
  return same;
}

/** True when every bench is within `tol` m of one circle about their centroid (and there are enough to tell). */
export function oneCircle(data, tol = 3) {
  const P = data.sites.map(s => xz(s.pos));
  if (P.length < 4) return false;
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  const r = P.map(p => Math.hypot(p[0] - cx, p[1] - cz));
  return Math.max(...r) - Math.min(...r) <= tol * 2;
}

/** How many separate values a list holds, values within `tol` of each other counting as one. */
function clusters(values, tol) {
  const v = [...values].sort((a, b) => a - b);
  let n = v.length ? 1 : 0;
  for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] > tol) n++;
  return n;
}

/** True when the benches stand on at most two lines of constant x, or of constant z. */
export function twoColumns(data, tol = 3) {
  const P = data.sites.map(s => xz(s.pos));
  if (P.length < 4) return false;
  return clusters(P.map(p => p[0]), tol) <= 2 || clusters(P.map(p => p[1]), tol) <= 2;
}

/**
 * The benches whose plate can be seen from `eye` ([x, y, z]): a sight line to the middle or either end
 * of the plate that meets nothing on the way.
 */
export function platesInView(world, THREE, eye) {
  const from = new THREE.Vector3(...eye);
  const seen = [];
  for (const site of world.data.sites) {
    const a = world.benchAnchor(site.questId);
    if (!a) continue;
    const cos = Math.cos(a.rotationY), sin = Math.sin(a.rotationY);
    let open = false;
    for (const lx of [-2, 0, 2]) {
      const to = new THREE.Vector3(a.position[0] + lx * cos, a.topY + 0.25, a.position[2] - lx * sin);
      const d = from.distanceTo(to);
      if (!rayHitsAny(world, THREE, from, to.clone().sub(from).normalize(), d - 0.6)) { open = true; break; }
    }
    if (open) seen.push(site.id);
  }
  return seen;
}

/**
 * Flood the ground from the spawn against the world's real colliders (discs `{ x, z, radius }` and boxes
 * `{ minX, maxX, minZ, maxZ }`) and the drawn solids the walk reads from the scene, with the player's own radius.
 * @returns {{ reached: number, ledges: string[], reachable: (x, z, within) => boolean, cells: number[][], blocked: (x, z) => boolean }}
 */
export function flood(world, { bound = world.bounds?.maxX || 100, cell = 0.5, radius = 0.25, step = 0.6, spawn = null } = {}) {
  const MIN = -bound, N = Math.round(bound * 2 / cell), BUCK = 4;
  const discs = new Map(), boxes = [];
  const bkey = (i, j) => i * 4096 + j;
  for (const c of world.colliders) {
    if (c.radius === undefined) { boxes.push(c); continue; }
    for (let i = Math.floor((c.x - c.radius - radius) / BUCK); i <= Math.floor((c.x + c.radius + radius) / BUCK); i++) {
      for (let j = Math.floor((c.z - c.radius - radius) / BUCK); j <= Math.floor((c.z + c.radius + radius) / BUCK); j++) {
        if (!discs.has(bkey(i, j))) discs.set(bkey(i, j), []);
        discs.get(bkey(i, j)).push(c);
      }
    }
  }
  const boxGrid = new Map();
  for (const b of boxes) {
    for (let i = Math.floor((b.minX - radius) / BUCK); i <= Math.floor((b.maxX + radius) / BUCK); i++) {
      for (let j = Math.floor((b.minZ - radius) / BUCK); j <= Math.floor((b.maxZ + radius) / BUCK); j++) {
        if (!boxGrid.has(bkey(i, j))) boxGrid.set(bkey(i, j), []);
        boxGrid.get(bkey(i, j)).push(b);
      }
    }
  }
  // The drawn solids the walk holds the player off too (`src/three/walk-grid.js`), built as the stage builds them.
  const grid = walkGridOf(world);
  const blocked = (x, z) => {
    if (grid.blocks(x, z, radius) || world.offLimits?.(x, z, radius)) return true;
    const k = bkey(Math.floor(x / BUCK), Math.floor(z / BUCK));
    if ((discs.get(k) || []).some(c => Math.hypot(x - c.x, z - c.z) < c.radius + radius)) return true;
    return (boxGrid.get(k) || []).some(b => x > b.minX - radius && x < b.maxX + radius && z > b.minZ - radius && z < b.maxZ + radius);
  };
  const idx = (i, j) => i * N + j;
  const at = i => MIN + (i + 0.5) * cell;
  const seen = new Uint8Array(N * N);
  const sp = spawn || (Array.isArray(world.data.spawn) ? world.data.spawn : world.data.spawn.pos);
  const si = Math.floor((sp[0] - MIN) / cell), sj = Math.floor((sp[sp.length - 1] - MIN) / cell);
  const queue = [[si, sj]];
  seen[idx(si, sj)] = 1;
  const ledges = [];
  const cells = [];
  while (queue.length) {
    const [i, j] = queue.pop();
    const x = at(i), z = at(j), h = world.getTerrainHeight(x, z);
    cells.push([x, z, h]);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= N || nj >= N || seen[idx(ni, nj)]) continue;
      const nx = at(ni), nz = at(nj);
      if (blocked(nx, nz)) continue;
      const nh = world.getTerrainHeight(nx, nz);
      if (Math.abs(nh - h) > step && ledges.length < 8) ledges.push(`(${x.toFixed(1)}, ${z.toFixed(1)}) ${h.toFixed(2)}u -> (${nx.toFixed(1)}, ${nz.toFixed(1)}) ${nh.toFixed(2)}u`);
      seen[idx(ni, nj)] = 1;
      queue.push([ni, nj]);
    }
  }
  const reachable = (px, pz, within) => {
    const r = Math.ceil(within / cell);
    const ci = Math.floor((px - MIN) / cell), cj = Math.floor((pz - MIN) / cell);
    for (let i = Math.max(0, ci - r); i <= Math.min(N - 1, ci + r); i++) {
      for (let j = Math.max(0, cj - r); j <= Math.min(N - 1, cj + r); j++) {
        if (seen[idx(i, j)] && Math.hypot(at(i) - px, at(j) - pz) <= within) return true;
      }
    }
    return false;
  };
  return { reached: cells.length, ledges, reachable, cells, blocked };
}

/**
 * SINGLE FLOOR. The reachable cells (sampled every `every`-th) that have a body between `from` and `clear`
 * metres above the ground: a deck to walk under, a beam at head height, a second floor. `allow(x, z)` names
 * the places a world declares (a doorway's header is higher than `clear` anyway; a pipe bridge is not).
 * @returns {string[]} the first few offenders
 */
export function lowBodies(world, THREE, cells, { from = 0.35, clear = 2.4, every = 5, allow = null, skip = null } = {}) {
  if (!cells.length) return [];
  let cMinX = Infinity, cMaxX = -Infinity, cMinZ = Infinity, cMaxZ = -Infinity, cMinH = Infinity, cMaxH = -Infinity;
  for (let k = 0; k < cells.length; k += every) {
    const [x, z, h] = cells[k];
    if (x < cMinX) cMinX = x; if (x > cMaxX) cMaxX = x;
    if (z < cMinZ) cMinZ = z; if (z > cMaxZ) cMaxZ = z;
    if (h < cMinH) cMinH = h; if (h > cMaxH) cMaxH = h;
  }
  const bandMinY = cMinH + from, bandMaxY = cMaxH + clear;

  const bodies = bodiesOf(world).filter(o => !(skip && skip(o)));
  const CELL = 4;
  const key = (ix, iz) => ix * 8192 + iz;
  const meshGrid = new Map();
  const triGrid = new Map();
  const addTo = (map, k, item) => {
    let arr = map.get(k);
    if (!arr) { arr = []; map.set(k, arr); }
    arr.push(item);
  };

  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  const instMat = new THREE.Matrix4(), fullMat = new THREE.Matrix4(), instBox = new THREE.Box3();
  const addTriangles = (o, pos, idx, mat, side) => {
    const doubleSide = side === THREE.DoubleSide;
    const flip = side === THREE.BackSide;
    const triCount = (idx ? idx.count : pos.count) / 3;
    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      vA.fromBufferAttribute(pos, i0).applyMatrix4(mat);
      vB.fromBufferAttribute(pos, flip ? i2 : i1).applyMatrix4(mat);
      vC.fromBufferAttribute(pos, flip ? i1 : i2).applyMatrix4(mat);
      const minX = Math.min(vA.x, vB.x, vC.x), maxX = Math.max(vA.x, vB.x, vC.x);
      if (maxX < cMinX || minX > cMaxX) continue;
      const minZ = Math.min(vA.z, vB.z, vC.z), maxZ = Math.max(vA.z, vB.z, vC.z);
      if (maxZ < cMinZ || minZ > cMaxZ) continue;
      const minY = Math.min(vA.y, vB.y, vC.y), maxY = Math.max(vA.y, vB.y, vC.y);
      if (maxY < bandMinY || minY > bandMaxY) continue;
      const tri = {
        o, doubleSide, minX, maxX, minY, maxY, minZ, maxZ,
        ax: vA.x, ay: vA.y, az: vA.z,
        bx: vB.x, by: vB.y, bz: vB.z,
        cx: vC.x, cy: vC.y, cz: vC.z
      };
      const tx0 = Math.floor(minX / CELL), tx1 = Math.floor(maxX / CELL);
      const tz0 = Math.floor(minZ / CELL), tz1 = Math.floor(maxZ / CELL);
      for (let ix = tx0; ix <= tx1; ix++) {
        for (let iz = tz0; iz <= tz1; iz++) addTo(triGrid, key(ix, iz), tri);
      }
    }
  };

  for (const o of bodies) {
    const pos = o.geometry?.attributes?.position;
    if (!pos) continue;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const geoBox = o.geometry.boundingBox;
    if (!geoBox || geoBox.isEmpty()) continue;

    if (o.isInstancedMesh) {
      const idx = o.geometry.index;
      const mat0 = Array.isArray(o.material) ? o.material[0] : o.material;
      const side = mat0 ? mat0.side : THREE.FrontSide;
      for (let ii = 0; ii < o.count; ii++) {
        o.getMatrixAt(ii, instMat);
        fullMat.multiplyMatrices(o.matrixWorld, instMat);
        instBox.copy(geoBox).applyMatrix4(fullMat);
        if (instBox.max.x < cMinX || instBox.min.x > cMaxX || instBox.max.z < cMinZ || instBox.min.z > cMaxZ || instBox.max.y < bandMinY || instBox.min.y > bandMaxY) continue;
        addTriangles(o, pos, idx, fullMat, side);
      }
      continue;
    }

    const box = geoBox.clone().applyMatrix4(o.matrixWorld);
    if (box.isEmpty()) continue;
    if (box.max.x < cMinX || box.min.x > cMaxX || box.max.z < cMinZ || box.min.z > cMaxZ || box.max.y < bandMinY || box.min.y > bandMaxY) continue;
    const x0 = Math.floor(Math.max(box.min.x, cMinX) / CELL), x1 = Math.floor(Math.min(box.max.x, cMaxX) / CELL);
    const z0 = Math.floor(Math.max(box.min.z, cMinZ) / CELL), z1 = Math.floor(Math.min(box.max.z, cMaxZ) / CELL);
    const triCount = (o.geometry.index ? o.geometry.index.count : pos.count) / 3;

    // Bucket per-triangle for any mesh with more than 32 triangles (including multi-material meshes) so vertical rays never brute-force.
    if (triCount > 32) {
      const mat0 = Array.isArray(o.material) ? o.material[0] : o.material;
      const side = mat0 ? mat0.side : THREE.FrontSide;
      addTriangles(o, pos, o.geometry.index, o.matrixWorld, side);
    } else {
      const entry = { o, box };
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) addTo(meshGrid, key(ix, iz), entry);
      }
    }
  }

  const ray = new THREE.Raycaster();
  const up = new THREE.Vector3(0, 1, 0);
  const origin = new THREE.Vector3();
  const bad = [];
  const far = clear - from;

  for (let k = 0; k < cells.length; k += every) {
    const [x, z, h] = cells[k];
    if (allow && allow(x, z)) continue;
    const y0 = h + from, y1 = h + clear;
    const cellKey = key(Math.floor(x / CELL), Math.floor(z / CELL));

    let bestDist = Infinity;
    let bestObj = null;

    const localMeshes = meshGrid.get(cellKey);
    if (localMeshes) {
      const candidates = [];
      for (let i = 0; i < localMeshes.length; i++) {
        const { o, box } = localMeshes[i];
        if (x >= box.min.x && x <= box.max.x && z >= box.min.z && z <= box.max.z && box.max.y >= y0 && box.min.y <= y1) {
          candidates.push(o);
        }
      }
      if (candidates.length) {
        origin.set(x, y0, z);
        ray.set(origin, up);
        ray.far = far;
        const hit = ray.intersectObjects(candidates, false)[0];
        if (hit && hit.distance < bestDist) {
          bestDist = hit.distance;
          bestObj = hit.object;
        }
      }
    }

    const localTris = triGrid.get(cellKey);
    if (localTris) {
      for (let i = 0; i < localTris.length; i++) {
        const t = localTris[i];
        if (x < t.minX || x > t.maxX || z < t.minZ || z > t.maxZ || t.maxY < y0 || t.minY > y1) continue;
        // 2D XZ barycentric test for a vertical ray at (x, z) along +Y.
        const e0x = t.bx - t.ax, e0z = t.bz - t.az;
        const e1x = t.cx - t.ax, e1z = t.cz - t.az;
        const ny = e0z * e1x - e0x * e1z; // y-component of (B - A) x (C - A)
        if (!t.doubleSide && ny >= 0) continue; // FrontSide upward ray only hits downward-facing triangles (ny < 0)
        if (Math.abs(ny) < 1e-12) continue;
        const px = x - t.ax, pz = z - t.az;
        const u = (pz * e1x - px * e1z) / ny;
        if (u < 0 || u > 1) continue;
        const v = (e0z * px - e0x * pz) / ny;
        if (v < 0 || u + v > 1) continue;
        const hitY = t.ay + u * (t.by - t.ay) + v * (t.cy - t.ay);
        const dist = hitY - y0;
        if (dist >= 0 && dist <= far && dist < bestDist) {
          bestDist = dist;
          bestObj = t.o;
        }
      }
    }

    if (bestObj) {
      let top = bestObj;
      while (top.parent && top.parent !== world.scene) top = top.parent;
      bad.push(`(${x.toFixed(1)}, ${z.toFixed(1)}): ${top.name || top.type} is ${(from + bestDist).toFixed(2)} m over the floor`);
      if (bad.length >= 8) break;
    }
  }
  return bad;
}

/**
 * Every bracket lamp and pendant lamp (`kettle/kit.js` marks `userData.lampMount`) must meet a real supporting body:
 * a bracket's root against a wall or post behind it, and a pendant's rod top against a roof, vault or beam above it.
 */
export function floatingLamps(world, THREE, { bracketTol = 0.35, pendantTol = 0.15 } = {}) {
  world.scene.updateMatrixWorld(true);
  const bodies = bodiesOf(world);
  const ray = new THREE.Raycaster();
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const bad = [];
  world.scene.traverse(mark => {
    const m = mark.userData?.lampMount;
    if (!m) return;
    vA.set(m.anchor[0], m.anchor[1], m.anchor[2]);
    if (mark.parent) mark.parent.localToWorld(vA);
    if (m.kind === 'bracket') {
      vB.set(m.anchor[0] + m.arm[0], m.anchor[1], m.anchor[2] + m.arm[1]);
      if (mark.parent) mark.parent.localToWorld(vB);
      dir.subVectors(vB, vA).normalize();
      const backDir = dir.clone().negate();
      let best = Infinity;
      for (const dy of [0.06, -0.06, 0.12, -0.12]) {
        const origin = vA.clone().addScaledVector(dir, 0.25);
        origin.y += dy;
        ray.set(origin, backDir);
        ray.near = 0;
        ray.far = 0.25 + bracketTol;
        const hits = ray.intersectObjects(bodies, false);
        if (hits.length) best = Math.min(best, hits[0].distance - 0.25);
      }
      if (best > bracketTol) bad.push(`bracket in ${mark.parent?.name || '?'} at (${vA.x.toFixed(1)}, ${vA.y.toFixed(2)}, ${vA.z.toFixed(1)}) has no wall or post behind it`);
    } else if (m.kind === 'pendant') {
      let best = Infinity;
      for (const [dx, dz] of [[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]]) {
        const origin = new THREE.Vector3(vA.x + dx, vA.y - 1.5, vA.z + dz);
        ray.set(origin, up);
        ray.near = 0;
        ray.far = 1.5 + pendantTol;
        const hits = ray.intersectObjects(bodies, false);
        if (hits.length) best = Math.min(best, hits[0].distance - 1.5);
      }
      if (best > pendantTol) bad.push(`pendant in ${mark.parent?.name || '?'} at (${vA.x.toFixed(1)}, ${vA.y.toFixed(2)}, ${vA.z.toFixed(1)}) stops short of the roof`);
    }
  });
  return bad;
}
