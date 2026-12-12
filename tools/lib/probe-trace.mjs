/**
 * probe-trace.mjs — the light a point in the air receives from each direction, as the probe bake counts it. Shared by
 * the bake's threads (`probe-worker.mjs`) and its inspection (`tools/inspect-probes.mjs`, which traces real surface
 * points with it to see how far the interpolated grid is from them). Meaning of the numbers: `probe-worker.mjs`.
 */
import * as THREE from 'three';

/**
 * The least a ratio may be. Only one bounce is traced: light that reaches a shaded surface by two or more bounces
 * (off a sunlit wall onto shaded ground and up again) is missing, and on a bright salt flat or sandstone that is a
 * fifth or more of a shaded surface's fill. Without a floor the underside of a shaded ledge reads close to black.
 */
export const RATIO_FLOOR = 0.2;
/**
 * The most a ratio may be. Over 1 is real (a face looking at a sunlit pale wall gets more than open ground gives
 * it), but the bake knows surfaces' colours only from their materials (textures cannot be read headlessly), so a
 * large ratio says more about a guessed colour than about the light. Capped, nothing can glow.
 */
export const RATIO_CAP = 1.6;
const LUMW = [0.2126, 0.7152, 0.0722];
const lum3 = c => LUMW[0] * c[0] + LUMW[1] * c[1] + LUMW[2] * c[2];

export const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/**
 * @param {{ occBVH: MeshBVH, albedoRgb: Float32Array, L: number[], S: number, rays: number }} o
 */
export function makeTracer({ occBVH, albedoRgb, L, S, rays: R }) {
  const occIndex = occBVH.geometry.index.array;
  // A fixed Fibonacci sphere, tilted off the axes so no ray runs exactly along a wall's plane.
  const dirs = new Float32Array(R * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let r = 0; r < R; r++) {
    const y = 1 - (2 * (r + 0.5)) / R, rad = Math.sqrt(1 - y * y), a = golden * r;
    dirs.set([Math.cos(a + 0.37) * rad, y, Math.sin(a + 0.37) * rad], r * 3);
  }
  const ray = new THREE.Ray();
  const Lv = new THREE.Vector3(...L).normalize();
  const nh = new THREE.Vector3();
  const sunVisible = (px, py, pz) => {
    ray.origin.set(px, py, pz);
    ray.direction.copy(Lv);
    return !occBVH.raycastFirst(ray, THREE.DoubleSide, 0, 450);
  };
  const rad = new Float32Array(R * 3);

  /** The open plain's ground light for a ground colour (sunlit, under the whole sky). */
  const groundRef = ga => ga.map(a => a * (S * Math.max(0, Lv.y) + 0.6));

  /**
   * Trace every ray from (x, y, z): fills `rad` (light seen along each ray) and returns how many met a face's back.
   * `trace.open` is then how many escaped to the sky.
   */
  function trace(x, y, z, ref) {
    let back = 0, open = 0;
    for (let r = 0; r < R; r++) {
      const dx = dirs[r * 3], dy = dirs[r * 3 + 1], dz = dirs[r * 3 + 2];
      ray.origin.set(x, y, z);
      ray.direction.set(dx, dy, dz);
      const h = occBVH.raycastFirst(ray, THREE.DoubleSide, 0, 150);
      if (!h) {
        if (dy > 0) { rad.fill(1, r * 3, r * 3 + 3); open++; } else rad.set(ref, r * 3);
        continue;
      }
      nh.copy(h.face.normal);
      if (nh.x * dx + nh.y * dy + nh.z * dz > 0) { back++; nh.negate(); }
      const tri = occIndex[h.faceIndex * 3] / 3 | 0;
      const cs = nh.dot(Lv);
      const lit = (cs > 0 && sunVisible(h.point.x + nh.x * 0.04, h.point.y + nh.y * 0.04, h.point.z + nh.z * 0.04) ? cs * S : 0) +
        0.6 * (0.5 + 0.5 * nh.y);
      rad[r * 3] = albedoRgb[tri * 3] * lit; rad[r * 3 + 1] = albedoRgb[tri * 3 + 1] * lit; rad[r * 3 + 2] = albedoRgb[tri * 3 + 2] * lit;
    }
    trace.open = open;
    return back;
  }

  /** After `trace`: the RGB ratio for a surface facing unit `n` (its light over the open plain's for that facing). */
  function ratioFor(n, ref) {
    let w0 = 0;
    const e = [0, 0, 0];
    for (let r = 0; r < R; r++) {
      const w = Math.max(0, dirs[r * 3] * n[0] + dirs[r * 3 + 1] * n[1] + dirs[r * 3 + 2] * n[2]);
      if (!w) continue;
      w0 += w;
      e[0] += w * rad[r * 3]; e[1] += w * rad[r * 3 + 1]; e[2] += w * rad[r * 3 + 2];
    }
    const up = (1 + n[1]) / 2;
    const open = ref.map(r => up + (1 - up) * r);
    // How bright, as a luminance ratio held between the floor and the cap; and what hue, relative to the open
    // plain's own (so open ground is neutral whatever its colour): scaled so its luminance is that ratio.
    const le = lum3(e) / w0, lo = lum3(open);
    const L = Math.min(RATIO_CAP, Math.max(RATIO_FLOOR, le / lo));
    if (le <= 1e-6) return [L, L, L];
    const hue = e.map((v, c) => (v / w0 / le) / (open[c] / lo));
    const lh = lum3(hue);
    return hue.map(h => L * h / lh);
  }

  return { R, trace, ratioFor, groundRef };
}
