/**
 * ship/charts.js — which faces of the built ship hold a piece of the light map, worked out the same way by the bake and by the game.
 *
 * A CHART is a run of consecutive triangles lying in one plane: the face of a panel, a deck tile, a bulkhead round its doorway. Faces at
 * least `MIN_SIDE` across get one; everything smaller, everything round and everything that moves reads the light volume (`light.js`).
 * The walk is over the merged meshes in tree order, so the same build gives the same list. The bake stores where on the sheet each chart
 * lies and a hash of the list; a ship that has been changed since hashes differently, and the game then lights it from the volume alone.
 */

import * as THREE from 'three';

export const TEXEL = 0.028;
const MIN_SIDE = 0.055, MIN_AREA = 0.011;

/** The meshes the light is baked on: every lit, fixed part of the structure and the rooms. */
export function bakedMeshes(root) {
  const out = [];
  const walk = (o, moves) => {
    const m = moves || Boolean(o.userData?.noMerge) || o.name === 'vista';
    if (o.isMesh && !m && !o.isInstancedMesh && o.material?.isMeshStandardMaterial && !o.material.transparent && o.geometry?.attributes?.normal) out.push(o);
    for (const c of o.children) walk(c, m);
  };
  walk(root, false);
  return out;
}

/** An in-plane frame for a normal, the same for every face that looks the same way. */
export function planeAxes(n) {
  const b = Math.abs(n[1]);
  const up = b > 0.9 ? [0, 0, 1] : [0, 1, 0];
  let u = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
  const l = Math.hypot(...u); u = u.map(v => v / l);
  return [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]];
}

/**
 * @returns {{ charts: { mesh: number, from: number, to: number, n: number[], o: number[], u: number[], v: number[], w: number, h: number }[], hash: number }}
 *   from/to — the triangles of the run; o, u, v — the chart's corner and axes in the world, metres; w, h — its size in texels
 */
export function chartsOf(meshes) {
  const charts = [];
  let hash = 2166136261;
  const mix = v => { hash = Math.imul(hash ^ (Math.round(v) | 0), 16777619) >>> 0; };
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  meshes.forEach((mesh, mi) => {
    // Scanned things are all small faces: counted, so a missing file is noticed, and lit from the volume.
    if (mesh.material.userData.scanned) { const g = mesh.geometry; mix((g.index ? g.index.count : g.attributes.position.count) / 3); return; }
    mesh.updateWorldMatrix(true, false);
    const g = mesh.geometry, pos = g.attributes.position, idx = g.index, count = (idx ? idx.count : pos.count) / 3, M = mesh.matrixWorld;
    let run = null;
    const close = () => {
      const r = run; run = null;
      if (!r || r.area < MIN_AREA) return;
      const [u, v] = planeAxes(r.n);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let i = 0; i < r.pts.length; i += 3) {
        const a = r.pts[i] * u[0] + r.pts[i + 1] * u[1] + r.pts[i + 2] * u[2], b = r.pts[i] * v[0] + r.pts[i + 1] * v[1] + r.pts[i + 2] * v[2];
        u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b);
      }
      if (u1 - u0 < MIN_SIDE || v1 - v0 < MIN_SIDE) return;
      const w = Math.max(3, Math.ceil((u1 - u0) / TEXEL - 0.01) + 1), h = Math.max(3, Math.ceil((v1 - v0) / TEXEL - 0.01) + 1);
      const d = r.d;
      charts.push({ mesh: mi, from: r.from, to: r.to, n: r.n, o: [0, 1, 2].map(k => u[k] * u0 + v[k] * v0 + r.n[k] * d), u, v, du: u1 - u0, dv: v1 - v0, w, h });
      mix(r.to - r.from); mix(w); mix(h); mix(u0 * 50 + 0.0613); mix(v0 * 50 + 0.0613); mix(d * 50 + 0.0613);   // off the round numbers parts are built to, so no engine's last digit turns one
    };
    for (let t = 0; t < count; t++) {
      for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, idx ? idx.getX(t * 3 + k) : t * 3 + k).applyMatrix4(M);
      n.crossVectors(e1.subVectors(p[1], p[0]), e2.subVectors(p[2], p[0]));
      const l = n.length();
      if (l < 1e-9) { if (run) run.to = t + 1; continue; }
      n.multiplyScalar(1 / l);
      const d = n.dot(p[0]);
      if (!run || n.x * run.n[0] + n.y * run.n[1] + n.z * run.n[2] < 0.99995 || Math.abs(d - run.d) > 6e-4) {
        close();
        run = { from: t, to: t, n: [n.x, n.y, n.z], d, area: 0, pts: [] };
      }
      run.to = t + 1; run.area += l / 2;
      for (const q of p) run.pts.push(q.x, q.y, q.z);
    }
    close();
    mix(count);
  });
  return { charts, hash };
}
