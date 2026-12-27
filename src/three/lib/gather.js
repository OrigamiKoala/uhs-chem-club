/**
 * lib/gather.js — A WORLD'S STANDING THINGS, FEWER DRAWS. Each builder leaves one mesh per material of its own; what several of them made of one material in
 * one square of `cell` metres is drawn as one. Only for the screen: the checks measure each builder's own meshes.
 *
 * `works` are the top groups gathered; a group under them with `userData.zone` (put away when it cannot be seen) keeps its own. What moves, is glass, or is drawn
 * in a way of its own is left alone. What is `phys: 'ambient'` goes by squares of 130 m where it casts, and as one where it does not.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function gather(scene, works, { cell = 64, keep = new Set() } = {}) {
  scene.updateMatrixWorld(true);
  const lists = new Map(), c = new THREE.Vector3();
  for (const top of works) top.traverse(o => {
    const g = o.geometry, m = o.material;
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(m) || m.transparent || keep.has(o) || o.children.length || o.frustumCulled === false || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    let zone = null;
    for (let n = o; n && n !== scene; n = n.parent) { if (!n.visible || n.userData.mover || n.userData.bench) return; if (n.userData.zone) zone = n; }
    if (o.matrixWorld.determinant() <= 0) return;
    if (!g.boundingBox) g.computeBoundingBox();
    g.boundingBox.getCenter(c).applyMatrix4(o.matrixWorld);
    const far = o.userData.phys === 'ambient', at = zone ? zone.uuid : far ? (o.castShadow ? `far${Math.floor(c.x / 130)},${Math.floor(c.z / 130)}` : 'far') : `${Math.floor(c.x / cell)},${Math.floor(c.z / cell)}`;
    const key = [m.uuid, at, o.castShadow ? 1 : 0, o.userData.phys || '', Object.keys(g.attributes).sort().join()].join('|');
    if (!lists.has(key)) lists.set(key, { zone, meshes: [] });
    lists.get(key).meshes.push(o);
  });
  let before = 0;
  for (const { zone, meshes } of lists.values()) {
    before += meshes.length;
    const first = meshes[0], home = zone || scene, inv = zone ? new THREE.Matrix4().copy(zone.matrixWorld).invert() : new THREE.Matrix4();
    for (const o of meshes) o.userData.fixed = true;
    if (meshes.length < 2) continue;
    const geos = meshes.map(o => { const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; });
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, first.material);
    mesh.name = `works:${first.name}`; mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
    Object.assign(mesh.userData, { noMerge: true, noWeather: true, fixed: true, ownGeometry: merged }, first.userData.phys ? { phys: first.userData.phys } : null);
    for (const o of meshes) { o.parent.remove(o); o.geometry.dispose(); }
    home.add(mesh);
  }
  return { before, after: lists.size };
}
