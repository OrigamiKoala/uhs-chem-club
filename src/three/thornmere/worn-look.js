/**
 * thornmere/worn-look.js — Years out of doors, for whatever has a plain colour and no photograph: the ATV, the instrument cases, the crates.
 * Paint faded unevenly and rubbed through in small chips, dust and dried mud from below and on whatever faces up, and a shine that is
 * nowhere quite the same. Laid in the thing's own frame, so it goes where the thing goes.
 */

import { float, vec2, vec3, vec4, positionLocal, positionWorld, normalLocal, normalize, mix, smoothstep, clamp, fract, abs } from 'three/tsl';
import { addPatch, ownNumbers } from '../gpu/patch.js';
import { wvN } from '../gpu/tsl-lib.js';

/** `mud` how much of it, `chips` how much paint has gone, `low` the height (m, in the thing's own frame) the mud has splashed up to. */
export function wornLook(material, { mud = 0.5, chips = 0.5, low = 0.6 } = {}) {
  if (!material?.isMeshStandardMaterial || material.map || material.transparent && material.opacity < 0.85 || material.userData.wornLook) return material;
  material.userData.wornLook = true;
  const own = ownNumbers(material, 'wornlook', { mud, chips, low });
  let made = null;
  const look = () => made || (made = (() => {
    const p = positionLocal, n1 = wvN(p.mul(1.9)).toVar(), n2 = wvN(p.mul(7.3).add(5)).toVar(), n3 = wvN(p.mul(31).add(2)).toVar(), n4 = wvN(p.mul(96)).toVar();
    const up = clamp(normalLocal.y, 0, 1);
    const splash = float(1).sub(smoothstep(own.low.mul(0.25), own.low, p.y.add(n2.sub(0.5).mul(own.low.mul(0.7)))));
    const dirt = clamp(smoothstep(0.42, 0.8, n2.mul(0.5).add(n3.mul(0.3)).add(up.mul(0.24)).add(splash.mul(0.36))).mul(own.mud.mul(1.5)), 0, 0.92).toVar();
    const chip = smoothstep(0.66, 0.7, n3.mul(0.55).add(n1.mul(0.3)).add(n4.mul(0.15))).mul(own.chips).toVar();
    const worn = n1.mul(0.26).add(n2.mul(0.2)).add(n4.mul(0.1)).add(0.68).toVar();
    return { dirt, chip, worn, n3, n4 };
  })());
  addPatch(material, {
    key: 'wornlook', share: `${material.transparent}`,
    setup() { made = null; },
    color: c => { const k = look(); return vec4(mix(mix(c.rgb.mul(k.worn), vec3(0.085, 0.062, 0.045).mul(k.n4.add(0.6)), k.chip), vec3(0.074, 0.06, 0.045).mul(k.n3.mul(0.6).add(0.7)), k.dirt), c.a); },
    roughness: r => { const k = look(); return clamp(mix(r.add(k.n3.sub(0.4).mul(0.28)), float(0.88), k.dirt.max(k.chip.mul(0.7))), 0.05, 1); },
    metalness: m => { const k = look(); return m.mul(float(1).sub(k.dirt)); },
    // A sheet over a load (the crates' wrapping) hangs in folds.
    ...(material.transparent ? { normal: n => { const p = positionLocal, f = v => wvN(p.mul(vec3(3.1, 1.1, 3.1)).add(v)).sub(0.5); return normalize(n.add(vec3(f(0), f(9), f(17)).mul(1.1))); } } : {})
  });
  material.needsUpdate = true;
  return material;
}
/** The landing pad: cast concrete in slabs three metres square, its paint walked and burned thin, black in the joints, moss and rain lying where it dips. */
export function padLook(material) {
  if (!material?.isMeshStandardMaterial || material.userData.wornLook) return material;
  material.userData.wornLook = true;
  let made = null;
  const look = () => made || (made = (() => {
    const q = positionWorld.xz, flat = v => vec3(v.x, 0.5, v.y);
    const n1 = wvN(flat(q.mul(0.33))).toVar(), n2 = wvN(flat(q.mul(1.7)).add(4)).toVar(), n3 = wvN(flat(q.mul(9)).add(8)).toVar(), n4 = wvN(flat(q.mul(60))).toVar();
    const e = abs(fract(vec2(q.x.div(3), q.y.div(3))).sub(0.5)).toVar(), edge = float(0.5).sub(e.x.max(e.y)).mul(3).toVar(); // metres to the nearest joint
    const joint = float(1).sub(smoothstep(0.012, 0.03, edge.add(n3.sub(0.5).mul(0.02)))).toVar();
    const damp = smoothstep(0.42, 0.62, n1.mul(0.7).add(n2.mul(0.3))).toVar(), pool = smoothstep(0.6, 0.63, n1.mul(0.78).add(n2.mul(0.22))).toVar();
    const moss = smoothstep(0.5, 0.75, n3.mul(0.5).add(n2.mul(0.5)).add(float(1).sub(smoothstep(0, 0.35, edge)).mul(0.22))).mul(float(1).sub(pool)).mul(0.8).toVar();
    return { n1, n2, n3, n4, joint, damp, pool, moss };
  })());
  addPatch(material, {
    key: 'padlook', share: '1',
    setup() { made = null; },
    color: c => {
      const k = look(), slab = vec3(0.2, 0.19, 0.172).mul(k.n4.mul(0.35).add(k.n3.mul(0.35)).add(k.n2.mul(0.3)).add(0.5));
      // What is brighter than the bare slab in the picture is paint: it stays only where feet and jets have not taken it.
      const paint = smoothstep(0.02, 0.14, c.r.sub(c.b)).mul(smoothstep(0.34, 0.6, k.n3.mul(0.55).add(k.n4.mul(0.25)).add(k.n2.mul(0.2)))).mul(0.8);
      const dry = mix(slab, c.rgb.mul(0.62), paint);
      const wet = mix(dry, dry.mul(0.42), k.damp.max(k.pool));
      return vec4(mix(mix(wet, vec3(0.05, 0.065, 0.022).mul(k.n4.add(0.5)), k.moss), vec3(0.012, 0.011, 0.01), k.joint), c.a);
    },
    roughness: () => { const k = look(); return mix(mix(float(0.86), float(0.42), k.damp), float(0.05), k.pool.mul(float(1).sub(k.joint))).max(k.moss.mul(0.9)); },
    metalness: () => float(0)
  });
  material.needsUpdate = true;
  return material;
}

/** Every plain-coloured surface under `root`. */
export function wearAll(root, opts) { root?.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) for (const m of [].concat(o.material)) wornLook(m, opts); }); }
