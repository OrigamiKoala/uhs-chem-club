/**
 * coplanar.mjs — faces that will flicker: two surfaces lying in one plane, looking the same way, over the same patch of it.
 *
 * The depth buffer cannot choose between them, so the winner changes from pixel to pixel as the view moves. Two faces of ONE material count only where their
 * textures disagree. Faces that look down, and faces off the three axes, are left out: the first are bedded on what is under them, and the second come from
 * turned parts, which do not meet flush.
 *
 * @param {THREE.Object3D} root world matrices up to date
 * @param {{ skip?: (o: THREE.Object3D) => boolean, gap?: number, minFace?: number }} [options] `gap` metres: planes nearer than this are one plane
 * @returns {{ owner: string, axis: string, at: number[], area: number }[]} worst first, `area` in m² for one owner's plane
 */
import * as THREE from 'three';

export function findCoplanar(root, { skip = () => false, gap = 0.0025, minFace = 0.012 } = {}) {
  const cells = new Map(), P = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3();
  const owner = o => { let k = o; while (k.parent && k.parent !== root) k = k.parent; return k.name || k.type; };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || skip(o)) return;
    const { position: p, uv } = o.geometry.attributes, ix = o.geometry.index, count = ix ? ix.count : p.count;
    for (let i = 0; i < count; i += 3) {
      const id = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k));
      id.forEach((v, k) => P[k].fromBufferAttribute(p, v).applyMatrix4(o.matrixWorld));
      n.subVectors(P[1], P[0]).cross(e.subVectors(P[2], P[0]));
      const area = n.length() / 2;
      if (area < minFace) continue;
      n.divideScalar(area * 2);
      const ax = [0, 1, 2].find(k => Math.abs(n.getComponent(k)) > 0.9995);
      if (ax === undefined) continue;
      // The way the drawn side looks: a lining (BackSide) and the skin it lines never meet.
      const s = Math.sign(n.getComponent(ax)) * (o.material.side === THREE.BackSide ? -1 : 1);
      if (ax === 1 && s < 0) continue;
      const d = (P[0].getComponent(ax) + P[1].getComponent(ax) + P[2].getComponent(ax)) / 3;
      const T = P.map(q => [q.getComponent((ax + 1) % 3), q.getComponent((ax + 2) % 3)]);
      const xs = T.map(t => t[0]), ys = T.map(t => t[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const rec = { o, m: o.material, d, ax, T, box, area, uv: uv ? id.map(v => [uv.getX(v), uv.getY(v)]) : null };
      for (let a = Math.floor(box[0] / 2); a <= Math.floor(box[1] / 2); a++) for (let b = Math.floor(box[2] / 2); b <= Math.floor(box[3] / 2); b++) {
        const key = `${ax}|${s}|${Math.round(d * 25)}|${a}|${b}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(rec);
      }
    }
  });

  /** Where `q` lies in triangle `T`, as weights of its second and third corners, or null outside it. */
  const weights = (T, q) => {
    const [a, b, c] = T, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    const u = ((q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1])) / D, v = ((b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1])) / D;
    return u > 1e-4 && v > 1e-4 && u + v < 1 - 1e-4 ? [u, v] : null;
  };
  const uvAt = (r, [u, v]) => [0, 1].map(i => r.uv[0][i] + (r.uv[1][i] - r.uv[0][i]) * u + (r.uv[2][i] - r.uv[0][i]) * v);
  const SAMPLES = [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2]], seen = new Set(), found = new Map();
  let id = 0;
  for (const list of cells.values()) for (const r of list) r.id ??= id++;
  for (const list of cells.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const A = list[i], B = list[j];
    if (Math.abs(A.d - B.d) > gap || A.box[1] < B.box[0] || B.box[1] < A.box[0] || A.box[3] < B.box[2] || B.box[3] < A.box[2]) continue;
    const pair = `${A.id}|${B.id}`;
    if (seen.has(pair)) continue;
    seen.add(pair);
    const small = A.area < B.area ? A : B, big = small === A ? B : A;
    let hits = 0, at = null;
    for (const w of SAMPLES) {
      const q = [0, 1].map(k => small.T[0][k] + (small.T[1][k] - small.T[0][k]) * w[0] + (small.T[2][k] - small.T[0][k]) * w[1]), wb = weights(big.T, q);
      if (!wb) continue;
      if (A.m === B.m) {
        if (!A.uv || !B.uv) continue;
        const ua = uvAt(small, w), ub = uvAt(big, wb), off = Math.max(...[0, 1].map(k => { const f = Math.abs(ua[k] - ub[k]) % 1; return Math.min(f, 1 - f); }));
        if (off < 0.02) continue;
      }
      hits++;
      at = q;
    }
    if (!hits) continue;
    const spot = [0, 0, 0];
    spot[A.ax] = A.d; spot[(A.ax + 1) % 3] = at[0]; spot[(A.ax + 2) % 3] = at[1];
    const key = `${owner(A.o)}|${owner(B.o)}|${A.ax}|${A.d.toFixed(2)}`, f = found.get(key) || { owner: owner(A.o), axis: 'xyz'[A.ax], at: spot.map(v => +v.toFixed(2)), area: 0 };
    f.area += small.area * hits / SAMPLES.length;
    found.set(key, f);
  }
  return [...found.values()].sort((p, q) => q.area - p.area);
}
