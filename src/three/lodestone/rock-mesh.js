/**
 * lodestone/rock-mesh.js — The canyon's walls, read out of the file they were carved into (`tools/scans/gen_lodestone_rock.py` says how, and how it is packed).
 *
 * The rock comes in squares of 38 m, one mesh each, so what is behind the player is not drawn. It keeps outside the walk's edge up to head height, as the plan
 * draws it, so the walk needs nothing from it. If the file does not come (a phone out of reach of the network) the ground alone stands in (`terrain.js`).
 */

import * as THREE from 'three';

/** @returns {THREE.BufferGeometry[]} */
export function rockGeometries(bin) {
  if (!bin) return [];
  const head = new DataView(bin);
  if (String.fromCharCode(...new Uint8Array(bin, 0, 4)) !== 'LSRK') return [];
  const n = head.getUint32(4, true), box = Array.from({ length: 6 }, (_, i) => head.getFloat32(8 + i * 4, true)), span = [0, 1, 2].map(i => (box[i + 3] - box[i]) / 65535), out = [];
  let at = 32 + n * 8;
  for (let c = 0; c < n; c++) {
    const nv = head.getUint32(32 + c * 8, true), nt = head.getUint32(36 + c * 8, true);
    const q = new Uint16Array(bin, at, nv * 4); at += nv * 8;
    const nr = new Int8Array(bin, at, nv * 4); at += nv * 4;
    const tone = new Uint8Array(bin.slice(at, at + nv * 4)); at += nv * 4;
    const index = new Uint16Array(bin.slice(at, at + nt * 6)); at += Math.ceil(nt * 6 / 4) * 4;
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), W = new Float32Array(nv), T = new Float32Array(nv * 2);
    for (let i = 0; i < nv; i++) {
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = box[k] + q[i * 4 + k] * span[k]; N[i * 3 + k] = nr[i * 4 + k] / 127; }
      W[i] = nr[i * 4 + 3] / 127; T[i * 2] = P[i * 3] / 4; T[i * 2 + 1] = P[i * 3 + 2] / 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    g.setAttribute('tone', new THREE.BufferAttribute(tone, 4, true)); g.setAttribute('wave', new THREE.BufferAttribute(W, 1)); g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingBox(); g.computeBoundingSphere(); out.push(g);
  }
  return out;
}

/**
 * Rays against the rock. `wall(x, y, z, dx, dz)` is how far it is along (dx, dz) to the wall, `roof(x, y, z)` the height of the rock over a point; both fall back
 * to what the plan says where the rock did not come.
 */
export function rockProbe(rock, plan) {
  const ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), meshes = rock ? rock.children : [], two = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const cast = (far) => { ray.set(o, d); ray.near = 0; ray.far = far; let best = null; for (const m of meshes) { const was = m.material; m.material = two; const h = ray.intersectObject(m, false)[0]; m.material = was; if (h && (best === null || h.distance < best)) best = h.distance; } return best; };
  return {
    wall(x, y, z, dx, dz, far = 12) { const L = Math.hypot(dx, dz); o.set(x, y, z); d.set(dx / L, 0, dz / L); const h = cast(far); if (h !== null) return h; let t = 0; while (t < far && plan.sample(x + d.x * t, z + d.z * t).depth > -0.3) t += 0.1; return t; },
    /** The height of the first rock under a point, or null. */
    down(x, y, z) { o.set(x, y, z); d.set(0, -1, 0); const h = cast(40); return h === null ? null : y - h; },
    roof(x, y, z, fallback = 5) { o.set(x, y, z); d.set(0, 1, 0); const h = cast(40); return h === null ? fallback : y + h; }
  };
}
