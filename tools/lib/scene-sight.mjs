/**
 * scene-sight.mjs — what can be seen from where in a world, for the opening scenes' cameras (`tools/npc/pick-spots.mjs`
 * places them, `tools/verify-intros.mjs` holds them). The world is built headless and everything solid drawn in it goes
 * into one ray tree; see-through things (glass, water, haze) do not block a view.
 */
import { installDomShim } from './dom-shim.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { MeshBVH } = await import('three-mesh-bvh');

const seen = m => { for (let n = m; n; n = n.parent) if (!n.visible) return false; return true; };

/** @returns {{ clear: (a: number[], b: number[]) => boolean, room: (p: number[]) => number }} */
export function sightOf(world) {
  world.scene.updateMatrixWorld(true);
  const parts = [];
  let n = 0;
  const v = new THREE.Vector3(), M = new THREE.Matrix4();
  world.scene.traverse(o => {
    if (!o.isMesh || o.isPointSprites || !o.geometry?.attributes?.position || !seen(o)) return;
    for (let q = o; q; q = q.parent) if (q.name === 'mystery-site' || q.isSky) return;
    const mats = [].concat(o.material);
    if (mats.every(m => !m || m.transparent || m.side === THREE.BackSide || m.isShaderMaterial)) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index, c = idx ? idx.count : pos.count;
    const each = o.isInstancedMesh ? o.count : 1;
    if (c * each > 9e6) return;
    for (let k = 0; k < each; k++) {
      M.copy(o.matrixWorld);
      if (o.isInstancedMesh) { const L = new THREE.Matrix4(); o.getMatrixAt(k, L); M.multiply(L); }
      const e = M.elements;
      if (Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[5]) + Math.abs(e[6]) < 1e-5) continue;
      const arr = new Float32Array(c * 3);
      for (let i = 0; i < c; i++) { v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(M); arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; }
      parts.push(arr); n += arr.length;
    }
  });
  const all = new Float32Array(n - (n % 9));
  let at = 0;
  for (const p of parts) { all.set(p.subarray(0, Math.min(p.length, all.length - at)), at); at += p.length; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(all, 3));
  const bvh = new MeshBVH(g, { maxLeafSize: 8 });
  const ray = new THREE.Ray(), P = new THREE.Vector3(), out = {};
  return {
    triangles: n / 9,
    /** Nothing solid stands between two points. */
    clear(a, b) {
      ray.origin.set(...a);
      ray.direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const d = ray.direction.length();
      ray.direction.divideScalar(d || 1);
      return !bvh.raycastFirst(ray, THREE.DoubleSide, 0, d);
    },
    /** How far the nearest solid thing is from a point (m), looking no further than 2 m. */
    room(p) { const h = bvh.closestPointToPoint(P.set(...p), out, 0, 2); return h ? h.distance : 2; }
  };
}

/** The points of an event a shot has to show: its focus, its height, and what it did to the ground round it. */
export function eventPoints(ev, place) {
  const s = ev.size * 0.62, [fx, fy, fz] = ev.focus;
  return [[fx, fy, fz], [fx, Math.min(ev.height * 0.9, 2.6), fz], [s, 0.35, 0], [-s, 0.35, 0], [0, 0.35, s], [s * 0.6, 0.7, 0.2], [-s * 0.6, 0.7, 0.2]].map(place);
}

/** From an event's own frame (facing +z) to the world. */
export const placer = (x, y, z, face) => { const c = Math.cos(face), s = Math.sin(face); return ([a, b, d]) => [x + a * c + d * s, y + b, z - a * s + d * c]; };

/**
 * Whether a post, a rail or a tree stands between a camera and an event: any upright strip of the middle `part` of the
 * event that something hides from top to bottom, well in front of it.
 */
export function inTheWay(sight, cam, ev, place, part = 0.8) {
  const [fx, , fz] = place(ev.focus), y = place([0, 0, 0])[1], dx = fx - cam[0], dz = fz - cam[2], d = Math.hypot(dx, dz) || 1, half = ev.size * 0.62 * part, near = Math.max(0.3, d - ev.size * 0.95) / d;
  for (let u = -half; u <= half + 1e-6; u += half / 14) {
    const x = fx - dz / d * u, z = fz + dx / d * u;
    if ([0.25, 0.7, 1.1].every(h => { const to = [x, y + Math.min(h, ev.height), z]; return !sight.clear(cam.slice(0, 3), cam.slice(0, 3).map((v, i) => v + (to[i] - v) * near)); })) return true;
  }
  return false;
}
