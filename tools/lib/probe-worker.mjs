/**
 * probe-worker.mjs — one thread of the probe bake (`tools/bake-lightmaps.mjs`): the probes of every `step`-th row of
 * columns. Layout and meaning: `src/three/bake/probes.js`.
 *
 * Per column: its top ground surface (straight down from above) and that ground's colour. Per probe (PROBE_LAYERS a
 * column, at `layerHeight(k)` over that ground), `rays` rays over the whole sphere, the same fixed set for every probe
 * (so neighbouring probes share their sampling pattern and the field comes out smooth, not speckled):
 *   - a ray that escapes upward sees the sky: 1 (the unit is the open sky's light);
 *   - one that hits static scenery sees that surface: its colour times the light on it, which is the sun (S times the
 *     cosine, if a shadow ray reaches the sun) plus the sky (0.6 x its upward share), as the ground bake counts it;
 *   - one that escapes downward (past the terrain's edge) sees the open plain's reference ground.
 * For each axis direction d, the cosine-weighted mean of that light over the rays facing d's side is what a surface
 * facing d would receive there. Divided by what it would receive on an open, sunlit plain of this column's ground
 * (sky above the horizon, the ground's light below it), it is the probe's ratio for d.
 * A probe inside a cover box (whose mask already takes the sun and sky away) is not traced; nor counted is a probe
 * inside solid geometry (most of its rays hit the back of a face). The main thread fills both from their neighbours, and
 * the outer rind of any shut-in air too (see `bakeProbes`).
 *
 * Output per probe: 18 floats (six RGB ratios, in the order +X -X +Y -Y +Z -Z) and a state byte
 * (0 traced, 1 inside geometry, 2 in a cover box, 3 traced but shut in: no ray reaches the sky); per column the
 * ground height (NaN where there is no ground).
 */
import { parentPort, workerData } from 'node:worker_threads';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { PROBE_N, PROBE_LAYERS, PROBE_BIAS, PROBE_TOP_FADE, layerHeight } from '../../src/three/bake/probes.js';
import { makeTracer, AXES } from './probe-trace.mjs';

const { occ, ground, albedoRgb, groundAlbedo, params, row0, step } = workerData;
const { square, L, S, rays: R, cover = [], coverMargin = 0.5 } = params;
const N = PROBE_N;
const inCover = (x, y, z) => cover.some(b => x >= b.min[0] - coverMargin && x <= b.max[0] + coverMargin &&
  y >= b.min[1] - coverMargin && y <= b.max[1] + coverMargin && z >= b.min[2] - coverMargin && z <= b.max[2] + coverMargin);

const geo = d => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
  return MeshBVH.deserialize(d.bvh, g, { setIndex: true });
};
const occBVH = geo(occ);
const groundBVH = geo(ground);
const groundIndex = groundBVH.geometry.index.array;

const tracer = makeTracer({ occBVH, albedoRgb, L, S, rays: R });
const ray = new THREE.Ray();
const cell = (square.maxX - square.minX) / N;
const rows = [];
for (let j = row0; j < N; j += step) rows.push(j);
const out = new Float32Array(rows.length * N * PROBE_LAYERS * 18);
const state = new Uint8Array(rows.length * N * PROBE_LAYERS);
const heights = new Float32Array(rows.length * N);
const liftMask = new Uint8Array(rows.length * N * PROBE_LAYERS); // bit a: facing a was traced beyond a surface
let p = 0, lifted = 0;
const hitRay = new THREE.Ray();
/**
 * From (x, y, z) along unit axis d: the point PROBE_BIAS beyond a surface no thicker than MAX_THICK that starts
 * within `reach`, or null when there is none (open air, or a solid too thick: the probe beyond it then serves it).
 */
const MAX_THICK = 2;
function thinBeyond(x, y, z, d, reach) {
  hitRay.origin.set(x, y, z);
  hitRay.direction.set(d[0], d[1], d[2]);
  const h1 = occBVH.raycastFirst(hitRay, THREE.DoubleSide, 0, reach);
  if (!h1) return null;
  const sx = h1.point.x + d[0] * 0.01, sy = h1.point.y + d[1] * 0.01, sz = h1.point.z + d[2] * 0.01;
  hitRay.origin.set(sx, sy, sz);
  const h2 = occBVH.raycastFirst(hitRay, THREE.DoubleSide, 0, MAX_THICK);
  // A one-sided sheet has no second face: its far side is right behind it.
  const ex = h2 ? h2.point : { x: sx, y: sy, z: sz };
  if (h2) {
    // Two faces close together: a thin solid only if the second is its far side (its normal points along d).
    const n = h2.face.normal;
    if (n.x * d[0] + n.y * d[1] + n.z * d[2] <= 0) return null;
  }
  return [ex.x + d[0] * PROBE_BIAS, ex.y + d[1] * PROBE_BIAS, ex.z + d[2] * PROBE_BIAS];
}
rows.forEach((j, rj) => {
  for (let i = 0; i < N; i++) {
    const x = square.minX + (i + 0.5) * cell, z = square.minZ + (j + 0.5) * cell;
    ray.origin.set(x, 600, z);
    ray.direction.set(0, -1, 0);
    const g = groundBVH.raycastFirst(ray, THREE.DoubleSide, 0, 2000);
    heights[rj * N + i] = g ? g.point.y : NaN;
    const gy = g ? g.point.y : 0;
    const gt = g ? groundIndex[g.faceIndex * 3] / 3 | 0 : -1;
    const ga = gt >= 0 ? [groundAlbedo[gt * 3], groundAlbedo[gt * 3 + 1], groundAlbedo[gt * 3 + 2]] : [0.4, 0.4, 0.4];
    // The open plain's ground: sunlit, under the whole sky.
    const ref = tracer.groundRef(ga);
    for (let k = 0; k < PROBE_LAYERS; k++, p++) {
      const py = gy + layerHeight(k);
      if (inCover(x, py, z)) { state[p] = 2; continue; }
      const back = tracer.trace(x, py, z, ref);
      // Inside closed geometry nearly every ray meets the back of a face (under a one-sided roof at most about half
      // do): not air at all.
      if (back > R * 0.6) { state[p] = 1; continue; }
      AXES.forEach((d, a) => out.set(tracer.ratioFor(d, ref), p * 18 + a * 3));
      // Shut in: no ray reaches the sky (inside a hollow tank, a wall's cavity, a closed room with no cover box).
      if (tracer.trace.open === 0) state[p] = 3;
      // A surface up to 2 m thick (a roof, a sheet wall, a slab) between this probe and the next one along an axis: the face of
      // it turned that way reads this probe's ratio for that facing, from the far side, by interpolation. So that
      // facing is traced again from just beyond the surface, where those faces' air is (a roof's top then reads the
      // sky over the roof, not the dark under it). Skipped when that point is not open air.
      for (let a = 0; a < 6; a++) {
        const d = AXES[a];
        const reach = d[1] === 0 ? cell : d[1] > 0
          // the top layer is read by everything up through the fade above it
          ? (k < PROBE_LAYERS - 1 ? layerHeight(k + 1) - layerHeight(k) : PROBE_TOP_FADE)
          : (k > 0 ? layerHeight(k) - layerHeight(k - 1) : 0);
        if (!reach) continue;
        const beyond = thinBeyond(x, py, z, d, reach);
        if (!beyond) continue;
        const gq = beyond[1] - gy; // still the same column's ground for the reference: one probe, one column
        if (tracer.trace(beyond[0], beyond[1], beyond[2], ref) > R * 0.6 || gq < 0) continue;
        out.set(tracer.ratioFor(d, ref), p * 18 + a * 3);
        liftMask[p] |= 1 << a;
        lifted++;
      }
    }
  }
});
parentPort.postMessage({ rows, out, state, heights, lifted, liftMask }, [out.buffer, state.buffer, heights.buffer, liftMask.buffer]);
