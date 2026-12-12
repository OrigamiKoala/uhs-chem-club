/**
 * bake-worker.mjs — one thread of `tools/bake-lightmaps.mjs`: the ground lightmap's texels on every `step`-th row.
 *
 * Per texel, at the top ground surface found straight down from above (in sky-irradiance units: a level, open patch
 * of ground under the sky receives 1):
 *   R  sun visibility: the fraction of `sunRays` rays toward the sun (from points spread over the texel, in a cone of
 *      the sun's softness) that reach the sky. This is the baked shadow, soft at its edge.
 *   G  sky visibility: the fraction of `skyRays` cosine-weighted rays over the surface's hemisphere that reach the
 *      sky (ambient occlusion from everything static round it, the terrain included).
 *   B  bounce: what the surfaces those blocked rays hit send back, as a share of the open sky's light. A hit surface
 *      of albedo a lit by the sun (its own shadow ray, times the sun-to-sky ratio S) and by the sky gives a times
 *      that light; the mean over all rays is B (clamped to 1).
 * Texels with no ground under them, or whose ground is inside one of the world's cover boxes (whose mask already
 * takes the sun and sky away there), or where two ground surfaces are stacked, hold (1, 1, 0): neutral, the live
 * lighting unchanged.
 */
import { parentPort, workerData } from 'node:worker_threads';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const { occ, ground, albedo, params, row0, step } = workerData;
const { N, square, L, softDeg, S, sunRays, skyRays, cover = [] } = params;
const inCover = (x, y, z) => cover.some(b => x >= b.min[0] - 0.1 && x <= b.max[0] + 0.1 && y >= b.min[1] - 0.3 && y <= b.max[1] && z >= b.min[2] - 0.1 && z <= b.max[2] + 0.1);

const geo = d => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
  return MeshBVH.deserialize(d.bvh, g, { setIndex: true });
};
const occBVH = geo(occ);
const groundBVH = geo(ground);
const occIndex = occBVH.geometry.index.array;

// Deterministic jitter: the bake gives the same image every run.
let seed = 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const ray = new THREE.Ray();
const Lv = new THREE.Vector3(...L).normalize();
const tu = new THREE.Vector3(), tv = new THREE.Vector3();
// A frame round the sun direction, for the cone.
const sunU = new THREE.Vector3(0, 1, 0).cross(Lv).normalize();
const sunV = Lv.clone().cross(sunU).normalize();
const soft = Math.tan(softDeg * Math.PI / 180);

function frame(n) {
  const a = Math.abs(n.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  tu.crossVectors(a, n).normalize();
  tv.crossVectors(n, tu);
}

function sunVisible(px, py, pz, jitter) {
  let dx = Lv.x, dy = Lv.y, dz = Lv.z;
  if (jitter) {
    const r = Math.sqrt(rnd()) * soft, a = rnd() * Math.PI * 2;
    dx += (sunU.x * Math.cos(a) + sunV.x * Math.sin(a)) * r;
    dy += (sunU.y * Math.cos(a) + sunV.y * Math.sin(a)) * r;
    dz += (sunU.z * Math.cos(a) + sunV.z * Math.sin(a)) * r;
    const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  }
  ray.origin.set(px, py, pz);
  ray.direction.set(dx, dy, dz);
  return !occBVH.raycastFirst(ray, THREE.DoubleSide, 0, 450);
}

const cell = (square.maxX - square.minX) / N;
const n = new THREE.Vector3(), nh = new THREE.Vector3();
const rows = [];
for (let j = row0; j < N; j += step) rows.push(j);
const out = new Uint8Array(rows.length * N * 3);
let k = 0;
for (const j of rows) {
  for (let i = 0; i < N; i++, k += 3) {
    seed = (Math.imul(i + 1, 73856093) ^ Math.imul(j + 1, 19349663)) >>> 0 || 1;
    const x = square.minX + (i + 0.5) * cell, z = square.minZ + (j + 0.5) * cell;
    ray.origin.set(x, 600, z);
    ray.direction.set(0, -1, 0);
    const g = groundBVH.raycastFirst(ray, THREE.DoubleSide, 0, 2000);
    // No ground, ground inside a cover box (the cover mask darkens it already), or two ground surfaces stacked
    // here (a ramp over lower ground: one texel cannot light both): neutral.
    let stacked = false;
    if (g) {
      ray.origin.set(x, g.point.y - 0.05, z);
      const g2 = groundBVH.raycastFirst(ray, THREE.DoubleSide, 0, 60);
      // An upward-facing surface below (the underside of a slab faces down and does not count).
      stacked = !!g2 && g2.face.normal.y > 0.3;
    }
    if (!g || stacked || inCover(g.point.x, g.point.y, g.point.z)) { out[k] = 255; out[k + 1] = 255; out[k + 2] = 0; continue; }
    n.copy(g.face.normal);
    if (n.y < 0) n.negate();
    const py = g.point.y;
    // Points spread over the texel, on the surface's plane, lifted off it a little.
    const at = (ox, oz) => {
      const dx = ox - x, dz = oz - z;
      const y = py - (n.x * dx + n.z * dz) / Math.max(n.y, 0.2);
      return [ox + n.x * 0.04, y + n.y * 0.04, oz + n.z * 0.04];
    };
    let sun = 0;
    if (n.dot(Lv) > 0) {
      for (let s = 0; s < sunRays; s++) {
        const [px, py2, pz] = at(x + (rnd() - 0.5) * cell, z + (rnd() - 0.5) * cell);
        if (sunVisible(px, py2, pz, true)) sun++;
      }
      sun /= sunRays;
    }
    frame(n);
    let open = 0, bounce = 0;
    const side = Math.round(Math.sqrt(skyRays));
    for (let a = 0; a < side; a++) {
      for (let b = 0; b < side; b++) {
        // Stratified, cosine-weighted.
        const u1 = (a + rnd()) / side, u2 = (b + rnd()) / side;
        const r = Math.sqrt(u1), ph = u2 * Math.PI * 2;
        const lx = r * Math.cos(ph), lz = r * Math.sin(ph), ly = Math.sqrt(Math.max(0, 1 - u1));
        const dx = tu.x * lx + n.x * ly + tv.x * lz, dy = tu.y * lx + n.y * ly + tv.y * lz, dz = tu.z * lx + n.z * ly + tv.z * lz;
        const [px, py2, pz] = at(x + (rnd() - 0.5) * cell, z + (rnd() - 0.5) * cell);
        ray.origin.set(px, py2, pz);
        ray.direction.set(dx, dy, dz);
        const h = occBVH.raycastFirst(ray, THREE.DoubleSide, 0, 300);
        if (!h) { if (dy > 0) open++; continue; }
        nh.copy(h.face.normal);
        if (nh.x * dx + nh.y * dy + nh.z * dz > 0) nh.negate();
        const tri = occIndex[h.faceIndex * 3] / 3 | 0;
        const al = albedo[tri];
        const hx = h.point.x + nh.x * 0.04, hy = h.point.y + nh.y * 0.04, hz = h.point.z + nh.z * 0.04;
        const lit = nh.dot(Lv) > 0 && sunVisible(hx, hy, hz, false) ? nh.dot(Lv) * S : 0;
        bounce += al * (lit + 0.6 * (0.5 + 0.5 * nh.y));
      }
    }
    const total = side * side;
    out[k] = Math.round(sun * 255);
    out[k + 1] = Math.round(Math.min(1, open / total) * 255);
    out[k + 2] = Math.round(Math.min(1, bounce / total) * 255);
  }
}
parentPort.postMessage({ rows, out }, [out.buffer]);
