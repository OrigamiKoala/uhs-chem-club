/**
 * bake/static-set.js — which parts of a world are fixed scenery (baked) and which stay live.
 *
 * One definition, used by the bake (`tools/bake-lightmaps.mjs`), the game (`bake/runtime.js`) and the staleness
 * check (`tools/verify-bake.mjs`), so the three can never disagree about what was baked.
 *
 * LIVE, never baked (they cast into the live shadow map and take live light): everything under a bench
 * (`userData.bench`, set by `buildBayBench`), anything that moves or is addressable (`mover`, `noMerge`), anything
 * hidden (a cased instrument), instanced meshes (swaying scrub, scattered rocks), skinned meshes (crew), sprites and
 * point sprites, transparent materials (glass, water, effects) and the sky (`phys: 'ambient'`). A part can opt out
 * with `userData.noBake`. Everything else is a mesh the world built once and never touches again: STATIC.
 *
 * The baked GROUND is the static meshes the world calls ground (`phys: 'ground'`).
 */

import * as THREE from 'three';

/** The square every world is walked inside (the pixel maps' bounds), with a margin for shadows cast into it. */
export const BAKE_SQUARE = Object.freeze({ minX: -110, maxX: 110, minZ: -110, maxZ: 110 });
/** The square of a part of a world that is baked on its own: this far each way from its middle. */
export const PART_HALF = 80;
export const partSquare = ({ x, z }) => ({ minX: x - PART_HALF, maxX: x + PART_HALF, minZ: z - PART_HALF, maxZ: z + PART_HALF });

/**
 * What throws a shadow and is never seen (a tree drawn on a card that turns to the player has a sheet of its own outline, square to the sun) stands on
 * this layer: no camera draws it but the sun's (`bake/runtime.js`). It is static scenery otherwise.
 */
export const SHADE_LAYER = 7;

/** True when `o` or any ancestor (up to `root`, when only a part of the world is asked about) keeps it live. */
export function isLive(o, root = null) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isPointSprites || o.isSprite) return true;
  if (o.userData.phys === 'ambient') return true;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  if (!mats[0] || mats.some(m => !m || m.transparent || m.visible === false)) return true;
  for (let n = o; n && n !== root; n = n.parent) {
    const u = n.userData;
    // `baked`: kept apart and shown or hidden by where the player stands (Quicklight's squares), but it never moves.
    if (u.bench || u.mover || u.noBake || (!u.baked && (u.noMerge || !n.visible))) return true;
  }
  return false;
}

/** The static meshes of a built world, in traversal order; or of one part of it, `root`, that the world lays and drops as a whole. */
export function staticMeshes(scene, root = null) {
  const out = [];
  scene.traverse(o => { if (o.isMesh && !isLive(o, root)) out.push(o); });
  return out;
}

/**
 * Fixed scenery a world keeps out of the bake but that never moves (`userData.fixed`: Brinewire's barrage, one floor over another, which a map
 * read by x and z cannot hold). It is lit live like any live mesh, and casts from the static sun map, drawn once, like the baked scenery.
 */
export function fixedCasters(scene) {
  const out = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.userData.fixed || !o.castShadow) return;
    for (let n = o; n; n = n.parent) if (!n.visible) return;
    out.push(o);
  });
  return out;
}

/**
 * True for a static mesh the world calls ground. `userData.probed` (opt-in) says a mesh that is ground to the walk is a building to the light: a wall or a
 * ship standing over the ground reads the probes where it is, not the patch of ground under it.
 */
export const isGround = o => o.userData.phys === 'ground' && !o.userData.probed;

/**
 * World-space triangles of `meshes` (9 floats each), optionally only those touching `square` grown by `margin`.
 * Used as the bake's occluders and hashed by the staleness check.
 */
export function worldTriangles(meshes, { square = null, margin = 0 } = {}) {
  const parts = [];
  let total = 0;
  const v = new THREE.Vector3();
  for (const o of meshes) {
    o.updateWorldMatrix(true, false);
    const g = o.geometry;
    const pos = g.attributes.position;
    const idx = g.index;
    const n = idx ? idx.count : pos.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
      arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z;
    }
    let keep = arr;
    if (square) {
      const tmp = new Float32Array(arr.length);
      let k = 0;
      for (let t = 0; t + 9 <= arr.length; t += 9) {
        const minX = Math.min(arr[t], arr[t + 3], arr[t + 6]), maxX = Math.max(arr[t], arr[t + 3], arr[t + 6]);
        const minZ = Math.min(arr[t + 2], arr[t + 5], arr[t + 8]), maxZ = Math.max(arr[t + 2], arr[t + 5], arr[t + 8]);
        if (maxX < square.minX - margin || minX > square.maxX + margin || maxZ < square.minZ - margin || minZ > square.maxZ + margin) continue;
        for (let j = 0; j < 9; j++) tmp[k++] = arr[t + j];
      }
      keep = tmp.subarray(0, k);
    }
    parts.push(keep);
    total += keep.length;
  }
  const out = new Float32Array(total);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/**
 * A fingerprint of a set of world-space triangles that does not depend on how they are grouped into meshes or
 * ordered (positions rounded to 5 mm, so float noise between machines does not change it): a sum of per-triangle
 * hashes, and the triangle count.
 */
export function triangleHash(tris) {
  let h1 = 0, h2 = 0;
  const q = x => Math.round(x * 200) | 0;
  for (let t = 0; t + 9 <= tris.length; t += 9) {
    let a = 2166136261, b = 0x9e3779b9;
    for (let j = 0; j < 9; j++) {
      const v = q(tris[t + j]);
      a = Math.imul(a ^ v, 16777619);
      b = Math.imul(b + v, 2246822519) ^ (b >>> 13);
    }
    h1 = (h1 + (a >>> 0)) >>> 0;
    h2 = (h2 + (b >>> 0)) >>> 0;
  }
  return `${(tris.length / 9) | 0}:${h1.toString(16)}:${h2.toString(16)}`;
}
