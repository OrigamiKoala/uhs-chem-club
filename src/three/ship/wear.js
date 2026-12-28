/**
 * ship/wear.js — dirt on the few surfaces that are drawn and not photographed.
 *
 * Everything in a scanned coat carries its own wear (`skins.js`). What is left are the printed things: placards, hazard paint, footlocker
 * fronts, gauge faces, the container's stencils. They take the same photographed grime from the same place in the world, so a clean decal
 * never sits on a dirty wall.
 */

import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { vec2, vec3, vec4, float, mix, smoothstep, abs, clamp, texture, positionWorld, select } from 'three/tsl';
import { shipPictures } from './skins.js';

/** Patch every lit material under `root` that does not carry its own wear. Lamps, screens and glass are left alone. */
export function applyShipWear(root) {
  const done = new Set();
  root.traverse(o => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || done.has(m)) continue;
      done.add(m);
      if (!m.isMeshStandardMaterial || m.userData.noWear || (m.transparent && !m.map)) continue;
      soiled(m);
    }
  });
}

function soiled(mat) {
  let dirt = null;
  const at = () => dirt || (dirt = (() => {
    const W = positionWorld, n = abs(surfaceNormalWorld()).toVar('soN');
    const uvw = select(n.y.greaterThan(0.72), W.xz, select(n.x.greaterThan(n.z.mul(1.03)), W.zy, W.xy));
    const soil = shipPictures.picture('soil');
    const slow = texture(soil, uvw.mul(0.43)), fine = texture(soil, uvw.mul(2.7));
    const runs = texture(soil, vec2(W.x.add(W.z).mul(0.62), W.y.mul(0.33))).g;
    return clamp(smoothstep(0.35, 0.95, slow.r).mul(0.45).add(fine.r.mul(0.25)).add(runs.mul(0.4)), 0.0, 1.0).toVar('soDirt');
  })());
  addPatch(mat, {
    key: 'shipsoil',
    share: 'ship',
    setup() { dirt = null; },
    color: c => vec4(mix(c.rgb, c.rgb.mul(vec3(0.42, 0.36, 0.3)), at().mul(0.7)), c.a),
    roughness: r => clamp(r.add(at().mul(0.3)), 0.07, float(1.0))
  });
}
