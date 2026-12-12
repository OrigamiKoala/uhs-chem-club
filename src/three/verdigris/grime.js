/**
 * verdigris/grime.js — What standing water leaves on the fort's stone and the boardwalks' timber, baked into the
 * masonry and the decks (the realism pass, `docs/plans/realism-verdigris.md`).
 *
 * Everything that stands in the swamp stands in the SAME water (`WATER`), so its marks are measured from one height:
 *
 *   under the water the stone and timber are dark and green;
 *   an ALGAE BAND from the water up about 40 cm, near black-green and slick, its top edge ragged;
 *   a DAMP zone above it, darkening that fades over the next metre;
 *   an OLD HIGH-WATER LINE a metre up, a thin pale band of lime and dried scum from when the swamp stood higher,
 *   broken along its length.
 *
 * Only faces that look out over the water carry the marks: the masonry and the decks carry `vdOut` (1 out, 0 into a
 * room), set by `terrain.js` as each block is finished. Anything without the attribute (the hosts, the far country)
 * reads 0 and is left clean. Nothing is lit and no texture is added; the marks are drawn from the attribute and the
 * fragment's world position.
 */

import { WATER } from './fort-plan.js';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { noise127 } from '../gpu/tsl-lib.js';
import {
  Fn, If, float, vec2, vec3, vec4, uniform, attribute, positionWorld, max, exp, smoothstep, mix, clamp
} from 'three/tsl';

const GRIMED = new WeakMap();

/**
 * A clone of `m` that draws the waterline's marks. One clone per source material.
 * @param {THREE.Material} m
 * @param {{ algae?: number, damp?: number, line?: number }} opts how dark the algae band and the damp go (0..1), how
 *   pale the old high-water line
 */
export function grimed(m, { algae = 0.85, damp = 0.4, line = 0.45 } = {}) {
  if (!m) return m;
  if (GRIMED.has(m)) return GRIMED.get(m);
  // `clone` copies userData through JSON, which would serialise every canvas map listed in it: lift it off first.
  const ud = m.userData;
  m.userData = {};
  const c = m.clone();
  m.userData = ud;
  c.name = `${m.name || 'masonry'}-waterline`;
  c.userData = { ...m.userData, grimeOf: m };
  addWaterline(c, { algae, damp, line });
  GRIMED.set(m, c);
  return c;
}

/** The patch itself (stacks with any other patch on the material). */
export function addWaterline(material, { algae = 0.85, damp = 0.4, line = 0.45 } = {}) {
  if (!material || material.userData.waterline) return material;
  material.userData.waterline = true;
  const { U, share } = sharedUniforms('vdwaterline', [algae, damp, line], () => ({ water: uniform(WATER), algae: uniform(algae), damp: uniform(damp), line: uniform(line) }));
  const F = {};
  addPatch(material, {
    key: 'vdwaterline',
    share,
    setup() { delete F.wet; },
    color: c => Fn(() => {
      const col = c.rgb.toVar();
      const wet = float(0.0).toVar('vdWet');
      F.wet = wet;
      If(attribute('vdOut', 'float').greaterThan(0.5), () => {
        const w = positionWorld;
        // Along a wall: every wall runs north-south or east-west, so x + z is a distance along any of them.
        const s = w.x.mul(0.91).add(w.z).toVar();
        const h = w.y.sub(U.water).toVar();
        // The algae band: its top wanders a few centimetres and drips down in short tongues.
        const top = float(0.4).add(noise127(vec2(s.mul(1.7), 2.1)).sub(0.5).mul(0.16)).add(noise127(vec2(s.mul(9.0), 5.3)).mul(0.14)).toVar();
        const alg = float(1.0).sub(smoothstep(top.sub(0.05), top.add(0.03), h)).toVar();
        const under = float(1.0).sub(smoothstep(-0.05, 0.02, h)).toVar();
        const dampV = exp(max(h.sub(top), 0.0).negate().div(0.7)).mul(float(1.0).sub(alg)).toVar();
        // Slime darkens and greens what is under it; the stone's own grain still shows through.
        const slime = vec3(0.24, 0.31, 0.19).mul(noise127(vec2(s.mul(3.0), h.mul(12.0))).mul(0.4).add(0.8));
        col.mulAssign(mix(vec3(1.0), slime, alg.mul(U.algae)));
        col.mulAssign(float(1.0).sub(under.mul(0.25)));
        col.mulAssign(float(1.0).sub(dampV.mul(U.damp)));
        col.assign(mix(col, col.mul(vec3(0.9, 1.0, 0.88)), dampV.mul(0.6)));
        // The old high-water line, broken and wandering between 1.0 and 1.3 m.
        const l0 = float(1.15).add(noise127(vec2(s.mul(0.23), 7.7)).sub(0.5).mul(0.3)).toVar();
        const band = smoothstep(l0.sub(0.03), l0, h)
          .mul(float(1.0).sub(smoothstep(l0.add(0.02), l0.add(0.09).add(noise127(vec2(s.mul(2.1), 3.0)).mul(0.06)), h)))
          .mul(smoothstep(0.35, 0.7, noise127(vec2(s.mul(1.9), 1.0)).mul(0.7).add(noise127(vec2(s.mul(0.5), 4.0)).mul(0.5))))
          // Dried scum is patchy across its own width too, and thins where it ran down the face.
          .mul(noise127(vec2(s.mul(11.0), h.mul(30.0))).mul(0.45).add(0.55));
        col.assign(mix(col, vec3(0.62, 0.64, 0.56), band.mul(U.line)));
        wet.assign(max(alg, max(under, dampV.mul(0.5))));
      });
      return vec4(col, c.a);
    })(),
    roughness: r => Fn(() => (F.wet ? clamp(mix(r, 0.32, F.wet.mul(0.75)), 0.04, 1.0) : r))()
  });
  material.needsUpdate = true;
  return material;
}
