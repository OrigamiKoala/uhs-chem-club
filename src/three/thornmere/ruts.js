/**
 * thornmere/ruts.js — The tracks' wear, drawn on the ground they run over: packed smooth where wheels have rolled it, with a wet rut either
 * side of the middle and a low crown between. The ground's vertices carry `rut`: the distance (m) from the nearest track's middle line, and
 * the same with a sign for the side. The signed one changes evenly straight across the middle, so the ruts come out sharp on a one-metre
 * mesh (the plain one has a fold there that a triangle cannot hold: it drew diamonds along the track); the plain one says where a change of
 * sign is not a track at all, half way between two of them. There is no second surface lying on the ground to flicker against it.
 */

import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { noise127, optionalAttribute } from '../gpu/tsl-lib.js';
import { float, vec2, vec4, max, positionWorld, positionView, normalViewGeometry, smoothstep, mix, uniform, abs, sign, faceDirection } from 'three/tsl';

/** Where each rut lies either side of the middle (the ATV's own wheels), and half its width. */
export const RUT_AT = 0.72;
export const RUT_HALF = 0.24;

export function trackRuts(material) {
  if (!material || material.userData.ruts) return material;
  material.userData.ruts = true;
  const { U, share } = sharedUniforms('ruts', [RUT_AT, RUT_HALF], () => ({ at: uniform(RUT_AT), half: uniform(RUT_HALF) }));
  let made = null;
  const wear = () => made || (made = (() => {
    const w = positionWorld;
    const n = noise127(w.xz.mul(0.55)).toVar('rutN');
    const at = optionalAttribute('rut', 'vec2', vec2(99, 99)).toVar();
    // The line wanders a hand's width, as wheels do.
    const d = max(abs(at.y), at.x.sub(1.1)).add(n.sub(0.5).mul(0.3)).toVar('rutD');
    const off = abs(d.sub(U.at));
    const rut = float(1.0).sub(smoothstep(U.half.mul(0.45), U.half.mul(1.25), off)).toVar('rutK');
    const packed = float(1.0).sub(smoothstep(2.0, 2.8, d.add(n.mul(0.5)))).toVar('rutPacked');
    // The rut's floor is low; what was pressed out of it stands as a lip on both sides.
    const lip = smoothstep(U.half, U.half.mul(1.5), off).mul(float(1.0).sub(smoothstep(U.half.mul(1.5), U.half.mul(2.4), off)));
    const h = rut.mul(-0.075).add(lip.mul(0.03)).add(noise127(w.xz.mul(5.3)).mul(0.012)).toVar('rutH');
    // Where the rut holds wet: in stretches, not all along.
    const wet = rut.mul(smoothstep(0.42, 0.62, noise127(w.xz.mul(0.16)))).toVar('rutWet');
    return { rut, packed, h, wet };
  })());
  addPatch(material, {
    key: 'ruts',
    share,
    setup() { made = null; },
    color: c => { const k = wear(); return vec4(c.rgb.mul(mix(float(1.0), float(0.94), k.packed)).mul(float(1.0).sub(k.rut.mul(0.34))).mul(float(1.0).sub(k.wet.mul(0.3))), c.a); },
    roughness: r => { const k = wear(); return mix(mix(r, float(0.82), k.packed.mul(0.5)), float(0.12), k.wet.mul(0.85)); },
    normal: n => {
      const k = wear();
      // The crust's cracks are rolled half flat on the track; then the ruts' own relief, from its slope on the screen (Mikkelsen's method).
      const base = mix(n, normalViewGeometry, k.packed.mul(0.55)).normalize().toVar();
      const sx = positionView.dFdx(), sy = positionView.dFdy();
      const r1 = sy.cross(base), r2 = base.cross(sx);
      const det = sx.dot(r1).mul(faceDirection).toVar();
      const grad = sign(det).mul(k.h.dFdx().mul(r1).add(k.h.dFdy().mul(r2)));
      return abs(det).mul(base).sub(grad).normalize();
    }
  });
  material.needsUpdate = true;
  return material;
}
