/**
 * thornmere/region-kit.js — Building a region a few milliseconds at a time.
 *
 * A region is thousands of parts. Its builder is a generator that yields between parts, and what it makes is merged here, a slice at a
 * time too, into one mesh a material. Everything a region makes is held by its own `Shop`, so dropping the region frees all of it
 * and nothing of the world's.
 */

import * as THREE from 'three';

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
 * Merge every still part under `root` into one mesh a material, in `root`'s frame, `verts` vertices a slice. Parts under a mover or
 * anything marked `noMerge` or `detail` are left as they are. The parts' own geometry is freed as it is used.
 */
export function* mergeSteps(root, own, verts = 5000) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent || isKept(o, root)) return;
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}|${o.userData.phys || ''}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  });
  yield;
  const m = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  let done = 0;
  for (const meshes of buckets.values()) {
    let nv = 0, ni = 0;
    const coloured = meshes.some(o => o.geometry.attributes.color);
    for (const o of meshes) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = coloured ? new Float32Array(nv * 3).fill(1) : null, idx = new Uint32Array(ni);
    let at = 0, ia = 0;
    for (const o of meshes) {
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color;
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
    const mesh = new THREE.Mesh(geo, meshes[0].material);
    mesh.castShadow = meshes[0].castShadow;
    mesh.receiveShadow = meshes[0].receiveShadow;
    if (meshes[0].userData.phys) mesh.userData.phys = meshes[0].userData.phys;
    root.add(mesh);
    yield;
  }
}
