/**
 * thornmere/region-kit.js — Building a region a few milliseconds at a time.
 *
 * A region is thousands of parts. Its builder is a generator that yields between parts, and what it makes is merged here, a slice at a
 * time too, into one mesh a material. Everything a region makes is held by its own `Shop`, so dropping the region frees all of it
 * and nothing of the world's.
 */

import * as THREE from 'three';
import { comesAt, standAt, hasRing, SLACK } from '../dissolve.js';

/** A region's stand-in for the world in the builders: the world's materials, but its own list of what to free and its own lamps. */
export class Shop {
  constructor(world) {
    this.world = world;
    this.M = world.M;
    this.t4 = world.t4;
    this.lamps = [];
    this.disposables = [];
  }
  own(...objs) { for (const o of objs) if (o?.dispose) this.disposables.push(o); return objs[0]; }
  get ctx() { return { M: this.M, own: (...o) => this.own(...o), lamps: this.lamps, t4: this.t4, field: this.world.field }; }
  get stock() { const M = this.M; return { ...this.ctx, M: { ...M, steel: M.steelStock, darkSteel: M.darkSteelStock, rusted: M.rustedStock, concrete: M.concreteStock } }; }
  dispose() { for (const d of this.disposables) d.dispose(); this.disposables = []; this.lamps = []; }
}

const isKept = (o, root) => { for (let n = o; n && n !== root; n = n.parent) if (n.userData.noMerge || n.userData.mover || n.userData.detail || !n.visible) return true; return false; };

/**
 * SMALL PARTS are drawn only near the player. A part under 0.4 m across its middle is a dot from 25 m, one under 0.85 m from 38 m, and there are
 * tens of thousands of triangles of them. Each is put in a LOT (its size, and the 14 m square it lies in) when its thing is merged; the lots of
 * one size end up in one mesh beside the region's few, on the same vertices, and `drawLots` writes into its index only the lots in reach. The mesh
 * comes in over a band of distance (dissolve.js), so no lot is seen to switch on.
 */
const SMALL = Object.freeze([[0.4, 25], [0.85, 38]]), SMALL_BAND = 0.2;
const LOT = 14;
const _c = new THREE.Vector3();
function lotOf(o) {
  const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(), size = SMALL.find(q => r < q[0]);
  if (!size) return '';
  _c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
  return `${size[1]}|${Math.floor(_c.x / LOT)}|${Math.floor(_c.z / LOT)}`;
}
/** Draw the lots of `mesh` that are in reach of `eye`. A lot is let go 4 m later than it came. `seen` false: its region does not stand there yet. */
export function drawLots(mesh, eye, seen = true) {
  const L = mesh.userData.lots; if (!L) return;
  if (!hasRing(mesh)) comesAt(mesh, { at: L.reach, band: L.reach * SMALL_BAND });
  if (!standAt(mesh, eye, seen)) return;
  let turned = false;
  for (const q of L.lots) { const show = Math.hypot(eye.x - q.x, eye.z - q.z) - q.r < L.reach * (1 + SMALL_BAND) + SLACK + (q.shown ? 4 : 0); if (show !== q.shown) { q.shown = show; turned = true; } }
  if (!turned) return;
  const index = mesh.geometry.index; let n = 0;
  for (const q of L.lots) if (q.shown) { index.array.set(L.full.subarray(q.start, q.start + q.count), n); n += q.count; }
  mesh.geometry.setDrawRange(0, n);
  index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true;
}
/** From how near the region has to be whole for the lots of `mesh` to be drawn on it (m). */
export const lotsFrom = mesh => mesh.userData.lots.reach * (1 + SMALL_BAND);

/**
 * Merge every still part under `root` into one mesh a material, in `root`'s frame, `verts` vertices a slice. Parts under a mover or
 * anything marked `noMerge` are left as they are. The parts' own geometry is freed as it is used. `lots`: 'mark' keeps the small parts
 * in meshes of their own, marked with their lot; 'gather' brings meshes so marked together and puts the lots of each size in a mesh beside them, ready for `drawLots`.
 */
export function* mergeSteps(root, own, { verts = 5000, lots = null } = {}) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent || isKept(o, root)) return;
    // One that casts no shadow goes with those that do: apart they would be two draws.
    const lot = lots === 'mark' ? lotOf(o) : '';
    if (lot) o.userData.lot = lot;
    const key = `${o.material.uuid}|${o.userData.phys || ''}|${lot}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  });
  yield;
  const m = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  let done = 0;
  for (const meshes of buckets.values()) {
    let nv = 0, ni = 0;
    const inLots = lots === 'gather' && meshes.some(o => o.userData.lot), found = [];
    if (inLots) meshes.sort((a, b) => ((a.userData.lot || '') < (b.userData.lot || '') ? -1 : (a.userData.lot || '') > (b.userData.lot || '') ? 1 : 0));
    const coloured = meshes.some(o => o.geometry.attributes.color);
    for (const o of meshes) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = coloured ? new Float32Array(nv * 3).fill(1) : null, idx = new Uint32Array(ni);
    let at = 0, ia = 0;
    for (const o of meshes) {
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color, lot = inLots && o.userData.lot, first = at;
      if (lot && found[found.length - 1]?.lot !== lot) found.push({ lot, start: ia, count: 0, box: new THREE.Box3() });
      m.multiplyMatrices(inverse, o.matrixWorld); n3.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        const k = (at + i) * 3;
        v.fromBufferAttribute(P, i).applyMatrix4(m); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
        if (T) { uv[(at + i) * 2] = T.getX(i); uv[(at + i) * 2 + 1] = T.getY(i); }
        if (C) { col[k] = C.getX(i); col[k + 1] = C.getY(i); col[k + 2] = C.getZ(i); }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[ia++] = at + g.index.getX(i);
      else for (let i = 0; i < P.count; i++) idx[ia++] = at + i;
      at += P.count; done += P.count;
      if (lot) { const q = found[found.length - 1]; q.count = ia - q.start; for (let i = first; i < at; i++) q.box.expandByPoint(v.fromArray(pos, i * 3)); }
      o.parent.remove(o);
      g.dispose();
      if (done > verts) { done = 0; yield; }
    }
    const geo = own(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('uv1', geo.attributes.uv);
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const cast = meshes.some(o => o.castShadow), receive = meshes.some(o => o.receiveShadow), phys = meshes[0].userData.phys;
    const stand = g => { const mesh = new THREE.Mesh(g, meshes[0].material); mesh.castShadow = cast; mesh.receiveShadow = receive; if (phys) mesh.userData.phys = phys; root.add(mesh); return mesh; };
    const body = found.length ? found[0].start : ni;
    if (body) { const mesh = stand(geo); if (lots === 'mark' && meshes[0].userData.lot) mesh.userData.lot = meshes[0].userData.lot; if (body < ni) geo.setIndex(new THREE.BufferAttribute(idx.slice(0, body), 1)); }
    for (const reach of new Set(found.map(q => Number(q.lot.split('|')[0])))) {
      const mine = found.filter(q => Number(q.lot.split('|')[0]) === reach), from = mine[0].start, last = mine[mine.length - 1], full = idx.slice(from, last.start + last.count), s = new THREE.Vector3();
      const g = own(new THREE.BufferGeometry());
      for (const [name, q] of Object.entries(geo.attributes)) g.setAttribute(name, q);
      g.setIndex(new THREE.BufferAttribute(full.slice(), 1));
      g.boundingBox = mine.reduce((all, q) => all.union(q.box), new THREE.Box3()); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      const mesh = stand(g); mesh.name = `small-${reach}`;
      mesh.userData.lots = { full, reach, lots: mine.map(({ start, count, box }) => { box.getCenter(v).applyMatrix4(root.matrixWorld); box.getSize(s); return { start: start - from, count, x: v.x, z: v.z, r: Math.hypot(s.x, s.z) / 2, shown: true }; }) };
    }
    yield;
  }
}
