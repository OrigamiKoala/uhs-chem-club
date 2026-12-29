/**
 * walk-grid.js — What a walking body actually meets, read from the built scene.
 *
 * The walk (`fps-controls.js`) used to know only two things about a place: the height function it
 * stands the player on, and the colliders somebody listed by hand. Everything drawn but not listed —
 * a pond's bank, a hopper's legs, a bench in a hall, the conveyor across a yard — was walked straight
 * through, because nothing told the walk it was there. A second list kept beside the geometry drifts
 * the first time a prop moves, so this reads the geometry itself.
 *
 * THE GRID. Every triangle of every solid mesh is split until its edges are shorter than a cell, and
 * each piece that lies between knee and head height above the ground under it marks its cell solid.
 * Lower than the knee is a kerb, a rail foot or a cable — stepped over. Higher than the head is a
 * lintel, a canopy or a pipe bridge — walked under. A wall is solid along its length; a tabletop is
 * solid over its area; a doorway is open because its header is above the head.
 *
 * THE GROUND IS READ TOO. The terrain mesh and every surface a world tags `phys: 'ground'` (a deck, a
 * pad, a pond) go through the same test, because the height function is not always the surface drawn:
 * a cliff face the function smooths over, or the hoppers and handrail on a deck (tagged ground with the
 * deck they stand on), stand in the body band and are solid. A surface that rises above the walking
 * height by less than the knee — a pad, a grating, a pond's brine — is a FLOOR: `floorAt` gives how
 * far it lifts the feet, so the walk stands on it rather than sinking into it.
 *
 * The world's own terrain mesh is read as a floor and never as a wall. The height function is the
 * authority for the ground; where the two differ steeply it is the mesh's carving round a hole (a cave
 * mouth, a sunken yard), and reading that rim as solid would wall the entrance off.
 *
 * WHAT IS NOT SOLID. Ambience (`phys: 'ambient'`), anything marked `walkThrough`, skinned crew (their
 * discs are colliders already), doors (they open; their colliders come and go with them), and
 * see-through or glowing things: haze, holograms, light shafts, sparks. Things added after the grid is
 * built (a deployed bench, a parked ship) are not in it.
 *
 * The build is time-sliced so a phone does not stall entering a world: until it finishes the walk
 * uses the hand-listed colliders alone, as it always did.
 */

import * as THREE from "three";

export const KNEE = 0.4;
export const HEAD = 1.85;
/** A surface less than this above the walking height is the ground it is drawn as, not a floor on top. */
export const FLUSH = 0.06;

const SEE_THROUGH = /sky|dome|cloud|haze|shaft|glow|halo|mist|fog|smoke|steam|spark|dust|holo|decal|shadow|puddle|light-?cone|beam-light/i;

/**
 * Record what stands in a world as it is built (`stage.warmWorld`). Many worlds put away what the player is too far off to see, a room's
 * machinery or a block of plant; it is still there to walk into, and the map is read once, from wherever the player came in.
 */
export function markStanding(scene) {
  scene.traverse(o => { if (o.visible) o.userData.standing = true; });
}

/** True for a mesh a walking body would actually bump into. */
export function isBodyMesh(o) {
  if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return false;
  for (let p = o; p; p = p.parent) {
    const u = p.userData;
    if (p.visible === false && !u?.standing) return false;
    if (u && (u.walkThrough || u.phys === "ambient")) return false;
    // Doors open and crew walk about: both are held off by colliders that move with them.
    if (p.name === "door" || p.name === "crew" || /^(npc[:-]|lead-prop|guide-arrow)/.test(p.name || "")) return false;
  }
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const seen = m => m && m.visible !== false && m.colorWrite !== false &&
    !(m.transparent && (m.opacity ?? 1) < 0.6) && m.blending !== THREE.AdditiveBlending && m.depthWrite !== false;
  if (!mats.some(seen)) return false;
  if (SEE_THROUGH.test(o.name || "")) return false;
  return true;
}

export class WalkGrid {
  /**
   * @param {{minX:number,maxX:number,minZ:number,maxZ:number}} bounds the walkable rectangle
   * @param {number} cell metres per cell
   */
  constructor(bounds, cell = 0.1) {
    this.cell = cell;
    this.minX = bounds.minX - 1;
    this.minZ = bounds.minZ - 1;
    this.nx = Math.ceil((bounds.maxX + 1 - this.minX) / cell);
    this.nz = Math.ceil((bounds.maxZ + 1 - this.minZ) / cell);
    this.bits = new Uint32Array(Math.ceil((this.nx * this.nz) / 32));
    this.ready = false;
    this.count = 0;
    // Raised floor, in whole centimetres above the walking height (FLUSH..KNEE), on cells twice the size:
    // one byte a cell is 1 MB for a 200 m world, where a map of every raised cell ran to tens of MB.
    this.fcell = cell * 2;
    this.fnx = Math.ceil(this.nx / 2);
    this.fnz = Math.ceil(this.nz / 2);
    this.floor = new Uint8Array(this.fnx * this.fnz);
    this.floorCount = 0;
  }

  _fidx(x, z) {
    const i = Math.floor((x - this.minX) / this.fcell);
    const j = Math.floor((z - this.minZ) / this.fcell);
    if (i < 0 || j < 0 || i >= this.fnx || j >= this.fnz) return -1;
    return i * this.fnz + j;
  }

  raise(x, z, h) {
    const k = this._fidx(x, z);
    if (k < 0) return;
    const cm = Math.min(255, Math.round(h * 100));
    if (cm > this.floor[k]) {
      if (this.floor[k] === 0) this.floorCount++;
      this.floor[k] = cm;
    }
  }

  /** How far a raised floor at (x, z) lifts the feet above the walking height: 0 on bare ground. */
  floorAt(x, z) {
    if (!this.ready || this.floorCount === 0) return 0;
    const k = this._fidx(x, z);
    return k < 0 ? 0 : this.floor[k] / 100;
  }

  _idx(x, z) {
    const i = Math.floor((x - this.minX) / this.cell);
    const j = Math.floor((z - this.minZ) / this.cell);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1;
    return i * this.nz + j;
  }

  mark(x, z) {
    const k = this._idx(x, z);
    if (k < 0) return;
    const w = k >>> 5, b = 1 << (k & 31);
    if (!(this.bits[w] & b)) { this.bits[w] |= b; this.count++; }
  }

  solidAt(x, z) {
    const k = this._idx(x, z);
    return k >= 0 && (this.bits[k >>> 5] & (1 << (k & 31))) !== 0;
  }

  /** Would a body of radius `r` standing at (x, z) overlap a solid cell? */
  blocks(x, z, r) {
    if (!this.ready) return false;
    const c = this.cell;
    const i0 = Math.floor((x - r - this.minX) / c), i1 = Math.floor((x + r - this.minX) / c);
    const j0 = Math.floor((z - r - this.minZ) / c), j1 = Math.floor((z + r - this.minZ) / c);
    for (let i = Math.max(0, i0); i <= Math.min(this.nx - 1, i1); i++) {
      // Nearest point of this column of cells to the centre, in x.
      const cx0 = this.minX + i * c;
      const dx = x < cx0 ? cx0 - x : (x > cx0 + c ? x - cx0 - c : 0);
      for (let j = Math.max(0, j0); j <= Math.min(this.nz - 1, j1); j++) {
        const k = i * this.nz + j;
        if (!(this.bits[k >>> 5] & (1 << (k & 31)))) continue;
        const cz0 = this.minZ + j * c;
        const dz = z < cz0 ? cz0 - z : (z > cz0 + c ? z - cz0 - c : 0);
        if (dx * dx + dz * dz < r * r) return true;
      }
    }
    return false;
  }
}

/**
 * Build the grid for `scene` (synchronously when `budgetMs` is Infinity, else yielding between slices).
 * @param {THREE.Object3D} scene
 * @param {(x:number,z:number)=>number} ground height the walk stands the player on
 * @param {{minX,maxX,minZ,maxZ}} bounds
 * @param {{cell?:number, skip?:(o)=>boolean, terrain?:THREE.Object3D, budgetMs?:number, onReady?:(g:WalkGrid)=>void}} opts
 *   `terrain` is the world's ground mesh: read as a floor only (see the note at the top).
 * @returns {WalkGrid} filled in place; `ready` turns true when done
 */
export function buildWalkGrid(scene, ground, bounds, { cell = 0.1, skip = null, terrain = null, budgetMs = Infinity, onReady = null, trace = null } = {}) {
  const grid = new WalkGrid(bounds, cell);
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse(o => { if (isBodyMesh(o) && !(skip && skip(o))) meshes.push(o); });

  // Ground is read many times per cell; read it once.
  const gcache = new Map();
  const gq = cell;
  const groundAt = (x, z) => {
    const k = Math.floor(x / gq) * 1048576 + Math.floor(z / gq);
    let v = gcache.get(k);
    if (v === undefined) { v = ground(x, z); gcache.set(k, v); }
    return v;
  };

  const lo = KNEE, hi = HEAD;
  const gx0 = grid.minX, gz0 = grid.minZ;

  // Convex polygon clipping, flat [x, y, z, x, y, z, ...]: keep the side of `axis` (0 = x, 2 = z) at or above `v` when `keepAbove`, else at or
  // below. The lists are fixed ones with their length beside them: this runs millions of times while the player takes the first steps, and lists
  // made afresh were over a gigabyte for the browser to clear away in that minute. (A triangle cut by four lines has at most seven corners.)
  const bufT = new Float64Array(24), bufA = new Float64Array(24), bufB = new Float64Array(24), bufC = new Float64Array(24);
  const clip = (src, len, dst, axis, v, keepAbove) => {
    let out = 0;
    for (let i = 0; i < len; i += 3) {
      const j = i + 3 < len ? i + 3 : 0, pa = src[i + axis], pb = src[j + axis];
      const ina = keepAbove ? pa >= v : pa <= v, inb = keepAbove ? pb >= v : pb <= v;
      if (ina) { dst[out++] = src[i]; dst[out++] = src[i + 1]; dst[out++] = src[i + 2]; }
      if (ina !== inb) {
        const t = (v - pa) / (pb - pa);
        dst[out++] = src[i] + (src[j] - src[i]) * t;
        dst[out++] = src[i + 1] + (src[j + 1] - src[i + 1]) * t;
        dst[out++] = src[i + 2] + (src[j + 2] - src[i + 2]) * t;
      }
    }
    return out;
  };

  // One triangle, world space. For every cell its footprint touches, the triangle's height range over
  // that cell (the clipped polygon's lowest and highest corner) against the ground at the cell's centre.
  // Exact for walls (a footprint that is a line) and floors alike, and its cost is the cells it covers.
  const gx1 = gx0 + grid.nx * cell, gz1 = gz0 + grid.nz * cell;
  const triangle = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    // Beyond the grid: most of a world's far country, whose ground is worked out afresh at every corner (Ember: two seconds of it).
    if ((ax < gx0 && bx < gx0 && cx < gx0) || (ax > gx1 && bx > gx1 && cx > gx1) || (az < gz0 && bz < gz0 && cz < gz0) || (az > gz1 && bz > gz1 && cz > gz1)) return;
    const hA = ay - groundAt(ax, az), hB = by - groundAt(bx, bz), hC = cy - groundAt(cx, cz);
    const hMax = Math.max(hA, hB, hC), hMin = Math.min(hA, hB, hC);
    // Lying on the ground it is drawn on (the terrain itself, a pavement, a decal): nothing to meet.
    if (hMax < FLUSH && hMin > -FLUSH) return;
    // Buried well under the ground, or high overhead: nothing to meet either.
    if (hMax < FLUSH - 0.6 || hMin > hi + 2.5) return;
    const zMin = Math.min(az, bz, cz), zMax = Math.max(az, bz, cz);
    const j0 = Math.max(0, Math.floor((zMin - gz0) / cell)), j1 = Math.min(grid.nz - 1, Math.floor((zMax - gz0) / cell));
    const tri = bufT; tri[0] = ax; tri[1] = ay; tri[2] = az; tri[3] = bx; tri[4] = by; tri[5] = bz; tri[6] = cx; tri[7] = cy; tri[8] = cz;
    // Not steep: the height over a cell is the plane's height at its centre, give or take its tilt
    // across half a cell. That is the floors and slabs, most of the cells, at no clipping per cell.
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz);
    const flat = nl > 0 && Math.abs(ny) / nl > 0.35;
    const dydx = flat ? -nx / ny : 0, dydz = flat ? -nz / ny : 0;
    const tilt = flat ? (Math.abs(dydx) + Math.abs(dydz)) * cell * 0.5 : 0;
    for (let j = j0; j <= j1; j++) {
      const z0 = gz0 + j * cell;
      const strip = bufB, sl = clip(bufA, clip(tri, 9, bufA, 2, z0, true), strip, 2, z0 + cell, false);
      if (sl < 3) continue;
      let sx0 = Infinity, sx1 = -Infinity;
      for (let k = 0; k < sl; k += 3) { sx0 = Math.min(sx0, strip[k]); sx1 = Math.max(sx1, strip[k]); }
      const i0 = Math.max(0, Math.floor((sx0 - gx0) / cell)), i1 = Math.min(grid.nx - 1, Math.floor((sx1 - gx0) / cell));
      for (let i = i0; i <= i1; i++) {
        const x0 = gx0 + i * cell;
        let y0 = Infinity, y1 = -Infinity;
        if (flat) {
          const yc = ay + dydx * (x0 + cell / 2 - ax) + dydz * (z0 + cell / 2 - az);
          y0 = yc - tilt; y1 = yc + tilt;
        } else {
          const piece = bufC, pl = clip(bufA, clip(strip, sl, bufA, 0, x0, true), piece, 0, x0 + cell, false);
          if (pl < 3) continue;
          for (let k = 1; k < pl; k += 3) { y0 = Math.min(y0, piece[k]); y1 = Math.max(y1, piece[k]); }
        }
        const g = groundAt(x0 + cell / 2, z0 + cell / 2);
        const h0 = y0 - g, h1 = y1 - g;
        if (onlyFloor) { if (flat && h1 > FLUSH && h1 <= lo) grid.raise(x0 + cell / 2, z0 + cell / 2, h1); continue; }
        if (h1 > lo && h0 < hi) { grid.mark(x0 + cell / 2, z0 + cell / 2); if (trace) trace(x0 + cell / 2, z0 + cell / 2, current); }
        else if (h1 > FLUSH && h1 <= lo) grid.raise(x0 + cell / 2, z0 + cell / 2, h1);
      }
    }
  };

  const box = new THREE.Box3();
  const m = new THREE.Matrix4(), im = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]];

  // A whole mesh far above or below the body band is skipped without reading a triangle.
  const meshNear = (o, mat) => {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(mat);
    if (box.max.x < grid.minX || box.max.z < grid.minZ || box.min.x > grid.minX + grid.nx * cell || box.min.z > grid.minZ + grid.nz * cell) return false;
    let gMin = Infinity, gMax = -Infinity;
    for (const [u, v] of corners) {
      const g = groundAt(box.min.x + (box.max.x - box.min.x) * u, box.min.z + (box.max.z - box.min.z) * v);
      gMin = Math.min(gMin, g); gMax = Math.max(gMax, g);
    }
    const slack = 0.5 + 0.05 * Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    return !(box.max.y < gMin + FLUSH - slack || box.min.y > gMax + hi + slack);
  };

  // Work items: one per mesh instance, picked up again at triangle `from` when a slice ends inside a large one.
  let mi = 0, inst = 0, from = 0, current = null, onlyFloor = false;
  const work = deadline => {
    while (mi < meshes.length) {
      const o = meshes[mi];
      const count = o.isInstancedMesh ? o.count : 1;
      if (inst >= count) { mi++; inst = 0; continue; }
      m.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(inst, im); m.multiply(im); }
      current = o;
      onlyFloor = o === terrain || (o.userData.terrainTile && o.parent === terrain); // Ligar draws its ground in tiles
      if (from === 0 && !meshNear(o, m)) { inst++; continue; }
      const pos = o.geometry.attributes.position, idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      for (let t = from; t + 2 < n; t += 3) {
        if (t > from && t % 768 === 0 && performance.now() > deadline) { from = t; return false; }
        a.fromBufferAttribute(pos, idx ? idx.getX(t) : t).applyMatrix4(m);
        b.fromBufferAttribute(pos, idx ? idx.getX(t + 1) : t + 1).applyMatrix4(m);
        c.fromBufferAttribute(pos, idx ? idx.getX(t + 2) : t + 2).applyMatrix4(m);
        triangle(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
      inst++; from = 0;
      if (performance.now() > deadline) return false;
    }
    return true;
  };

  const finish = () => {
    grid.ready = true;
    gcache.clear();
    onReady?.(grid);
  };
  if (!Number.isFinite(budgetMs)) {
    work(Infinity);
    finish();
  } else {
    const slice = () => {
      if (grid.cancelled) return;
      if (work(performance.now() + budgetMs)) finish();
      else setTimeout(slice, 0);
    };
    slice();
  }
  return grid;
}
