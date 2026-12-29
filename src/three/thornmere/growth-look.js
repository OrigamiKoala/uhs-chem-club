/**
 * thornmere/growth-look.js — What grows on a thing rather than on the ground: deep moss, and the shelves of bracket fungus. The moss is the
 * ground's own photograph (`ground-look.js`), laid by place in the world so that it runs on from the ground up a wall; the fungus is worked out
 * from its shape's uvs (regions/moss.js `bracket`): x metres round the lip, y metres out from the wood.
 */

import { float, vec2, vec3, vec4, positionWorld, cameraPosition, cameraViewMatrix, uv, abs, clamp, dot, fract, mix, normalize, select, smoothstep, length, fwidth } from 'three/tsl';
import { addPatch, ownNumbers } from '../gpu/patch.js';
import { surfaceNormalWorld, noise127 } from '../gpu/tsl-lib.js';
import { groundTextures } from './ground-look.js';

/** Deep moss over anything. `tile` metres the picture spans; `fuzz` how much the tips catch the light seen edge on. */
export function mossLook(material, { tile = 1.35, fuzz = 0.55 } = {}) {
  if (material.userData.mossLook) return material;
  material.userData.mossLook = true;
  const own = ownNumbers(material, 'mosslook', { tile, fuzz });
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld, N = surfaceNormalWorld().toVar(), steep = N.y.abs().lessThan(0.62), facesX = abs(N.x).greaterThan(abs(N.z));
    const p = select(steep, select(facesX, vec2(w.z, w.y), vec2(w.x, w.y)), w.xz).toVar();
    const flat = w.xz.add(w.y.mul(vec2(0.47, -0.39))), n0 = noise127(flat.mul(0.31).add(3)).toVar(), n1 = noise127(flat.mul(1.3).add(17)).toVar(), n2 = noise127(flat.mul(6.1).add(5)).toVar();
    // Read at two turns, dealt between by a slow noise with an edge the relief gives it.
    const a = p.div(own.tile).toVar(), b = vec2(p.x.mul(0.6).sub(p.y.mul(0.8)), p.x.mul(0.8).add(p.y.mul(0.6))).div(own.tile.mul(1.37)).add(0.41).toVar();
    const k = smoothstep(0.4, 0.6, n1.mul(0.7).add(n0.mul(0.3))).toVar();
    const c = mix(groundTextures.mossC.sample(a).rgb, groundTextures.mossC.sample(b).rgb, k), r = mix(groundTextures.mossN.sample(a), groundTextures.mossN.sample(b), k).toVar();
    const g = r.xy.mul(2).sub(1).toVar(), tilt = select(steep, select(facesX, vec3(0, g.y, g.x), vec3(g.x, g.y, 0)), vec3(g.x, 0, g.y));
    return { c, h: r.b, n: normalize(N.add(tilt.mul(1.25))).toVar(), N, n0, n1, n2 };
  })());
  addPatch(material, {
    key: 'mosslook', share: '', setup() { made = null; },
    color: c => {
      const k = look(), edge = float(1).sub(clamp(dot(normalize(cameraPosition.sub(positionWorld)), k.N).abs(), 0, 1));
      // The photograph is of wet moss in shade. From old green in the hollows to new yellow-green at the tips, and here and there gone brown.
      const tone = mix(vec3(1.55, 1.8, 1.25), vec3(2.25, 2.5, 1.35), clamp(k.n0.mul(0.55).add(k.n2.mul(0.45)), 0, 1)).mul(k.h.mul(0.7).add(0.55));
      const dead = smoothstep(0.66, 0.82, k.n1.mul(0.6).add(k.n2.mul(0.4))).mul(0.38);
      return vec4(mix(k.c, vec3(dot(k.c, vec3(0.6, 0.55, 0.1))).mul(vec3(1.25, 0.95, 0.6)), dead).mul(tone).mul(edge.pow(3).mul(own.fuzz).add(1)).mul(c.rgb), c.a);
    },
    roughness: () => float(0.97), metalness: () => float(0),
    ao: () => clamp(look().h.mul(0.8).add(0.55), 0, 1),
    normal: () => normalize(cameraViewMatrix.mul(vec4(look().n, 0)).xyz)
  });
  return material;
}

/** A bracket's own grain: fine zones round it, streaks out from the wood, pores beneath. The broad bands of colour are the vertices'. */
export function bracketLook(material) {
  if (material.userData.bracketLook) return material;
  material.userData.bracketLook = true;
  let made = null;
  const look = () => made || (made = (() => {
    const m = uv().toVar(), N = surfaceNormalWorld().toVar(), under = smoothstep(0.1, -0.35, N.y).toVar();
    const drift = noise127(vec2(m.x.mul(1.7), m.y.mul(2.3))).toVar();
    const zone = noise127(vec2(m.x.mul(0.35).add(7), m.y.mul(17).add(drift.mul(5)))).toVar(), fine = noise127(vec2(m.x.mul(1.1), m.y.mul(61).add(drift.mul(16)))).toVar();
    const streak = noise127(vec2(m.x.mul(19), m.y.mul(1.4).add(9))).toVar(), blot = noise127(m.mul(4.3).add(21)).toVar();
    // From further off than a pixel can show them, the pores are their own average.
    const cell = fract(m.mul(42)).sub(0.5), pore = mix(smoothstep(0.2, 0.36, length(cell)), float(0.72), smoothstep(0.25, 0.6, length(fwidth(m.mul(42))))).toVar();
    return { under, zone, fine, streak, blot, pore };
  })());
  addPatch(material, {
    key: 'bracketlook', share: '1', setup() { made = null; },
    color: c => {
      const k = look();
      const top = k.zone.mul(0.42).add(k.fine.mul(0.16)).add(k.streak.mul(0.14)).add(k.blot.mul(0.22)).add(0.52);
      const below = k.pore.mul(0.3).add(k.blot.mul(0.26)).add(k.streak.mul(0.24)).add(k.zone.mul(0.22)).add(0.2);
      return vec4(c.rgb.mul(mix(top, below, k.under)), c.a);
    },
    roughness: () => { const k = look(); return mix(float(0.42).add(k.zone.mul(0.3)), float(0.92), k.under); },
    ao: () => { const k = look(); return mix(float(1), k.pore.mul(0.35).add(0.65), k.under); }
  });
  return material;
}
