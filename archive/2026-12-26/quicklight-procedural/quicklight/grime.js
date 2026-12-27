/**
 * quicklight/grime.js — What rain, oil and fifty years leave on the refinery's concrete (the realism pass,
 * `docs/plans/realism-quicklight.md`). Two shader patches, both opt-in and keyed to world position:
 *
 *   FOOT GRIME on the cast concrete (walls, retaining faces, kerbs, skirts, plinths): a damp band at the foot of every
 *   vertical face, darkest where the wall meets its floor and fading over the first metre, a little warm where oil and
 *   rust have washed into it, and glossier (wet). Each body carries the height of the floor in front of it as a vertex
 *   attribute (`ttFoot`, set by `terrain.js`), so the band follows each wall's own floor at whatever level it stands
 *   (the yard, the plot, the bund, a sunk room). A body with no floor in front of it carries NO_FOOT and stays clean.
 *   Tops and soffits are left alone: only faces that stand up wear the band.
 *
 *   SAWN JOINTS in the paving: hardstanding is laid in bays and the joints are sawn after it sets. A thin dark line
 *   every `pitch` metres both ways, with a little dirt either side of it, drawn crisp at any distance (it fades out
 *   before it can shimmer).
 *
 * Nothing here is lit and no texture is added. Same attribute name as Teeter's patch (`teeter/grime.js`), which this
 * does not import or change.
 */

import { GRADE, PLOT, PIT, CELLAR, CAT } from './refinery-plan.js';
import * as THREE from 'three';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { noise127, surfaceNormalWorld } from '../gpu/tsl-lib.js';
import {
  float, vec2, vec3, vec4, uniform, attribute, positionWorld, max, exp, step, smoothstep, mix, clamp, abs, fract, fwidth
} from 'three/tsl';

/** The `ttFoot` of a body with no floor in front of it: far enough down that no band reaches it. */
export const NO_FOOT = -1000;

/** Set a geometry's foot (one height for every vertex). */
export function tagFoot(geo, foot) {
  const n = geo.attributes.position.count;
  geo.setAttribute('ttFoot', new THREE.BufferAttribute(new Float32Array(n).fill(foot), 1));
  return geo;
}

/** The floor levels a cast body can stand on, highest first. */
const LEVELS = [PLOT, CAT, GRADE, CELLAR, PIT].sort((a, b) => b - a);

/**
 * The floor a body stands on, from its own base: a wall is cast from a little under its floor (0.3–0.4 m) and a
 * plinth from on it, so the highest level from its base to 0.65 m over it. NO_FOOT when it stands on none (a roof, a
 * lintel high over the floor).
 */
export function footFor(geo) {
  const p = geo.attributes.position;
  let minY = Infinity;
  for (let i = 0; i < p.count; i++) minY = Math.min(minY, p.getY(i));
  for (const L of LEVELS) if (L >= minY - 0.05 && L <= minY + 0.65) return L;
  return NO_FOOT;
}


/** A clone of `m` that draws the foot grime: one clone per source material, made once. */
const FOOT = new WeakMap();
export function footGrimed(m, opts = {}) {
  if (!m) return m;
  if (FOOT.has(m)) return FOOT.get(m);
  // `clone` copies userData through JSON, which would serialise every canvas map listed in it: lift it off first.
  const ud = m.userData;
  m.userData = {};
  const c = m.clone();
  m.userData = ud;
  c.name = `${m.name || 'concrete'}-grimed`;
  c.userData = { ...ud, grimeOf: m };
  addFootGrime(c, opts);
  FOOT.set(m, c);
  return c;
}

/** The foot grime patch (stacks with any other patch on the material). */
export function addFootGrime(material, { damp = 0.4 } = {}) {
  if (!material || material.userData.qlFootGrime) return material;
  material.userData.qlFootGrime = true;
  const { U: { uDamp }, share: footShare } = sharedUniforms('qlfoot', [damp], () => ({ uDamp: uniform(damp) }));
  let dv = null;
  const dampV = () => dv || (dv = (() => {
    const w = positionWorld;
    // Along the wall: every wall runs north-south or east-west, so x + z is a distance along any of them.
    const s = w.x.mul(0.83).add(w.z).toVar('qgS');
    const h = w.y.sub(attribute('ttFoot', 'float')).add(noise127(vec2(s.mul(0.8), 1.3)).sub(0.5).mul(0.16))
      .add(noise127(vec2(s.mul(4.0), 2.1)).sub(0.5).mul(0.05)).toVar('qgH');
    const hp = max(h, 0.0).toVar('qgHp');
    const stand = float(1.0).sub(smoothstep(0.35, 0.75, abs(surfaceNormalWorld().y)));
    return exp(hp.negate().div(0.22)).mul(0.68).add(exp(hp.negate().div(0.95)).mul(0.32)).mul(step(-2.0, h)).mul(stand)
      // Splashback: the first hand's breadth is speckled where rain bounced off the floor.
      .mul(noise127(vec2(s.mul(9.0), w.y.mul(9.0))).mul(0.3).mul(exp(hp.negate().div(0.2))).add(0.85)).toVar('qgDampV');
  })());
  addPatch(material, {
    key: 'qlfoot',
    share: footShare,
    setup() { dv = null; },
    color: c => vec4(c.rgb.mul(float(1.0).sub(dampV().mul(uDamp))).mul(mix(vec3(1.0), vec3(0.97, 0.94, 0.89), dampV())), c.a),
    roughness: r => clamp(r.sub(dampV().mul(uDamp).mul(0.5)), 0.04, 1.0)
  });
  material.needsUpdate = true;
  return material;
}

/** The sawn joints patch, for the paving. `pitch` the bay size (m), `offset` where the grid starts. */
export function addSawnJoints(material, { pitch = 6, offset = [1.5, 2.5], dark = 0.55 } = {}) {
  if (!material || material.userData.qlJoints) return material;
  material.userData.qlJoints = true;
  const { U: { uPitch, uOff, uDark }, share: jointShare } = sharedUniforms('qljoints', [pitch, offset, dark], () => ({
    uPitch: uniform(pitch), uOff: uniform(new THREE.Vector2(...offset)), uDark: uniform(dark)
  }));
  let st = null;
  const fields = () => st || (st = (() => {
    const w = positionWorld;
    const q = w.xz.add(uOff).div(uPitch);
    const f = abs(fract(q).sub(0.5));
    const d = float(0.5).sub(f).mul(uPitch).toVar('qjD');                // metres to the nearest joint, each way
    const fw = max(fwidth(w.xz), vec2(1e-4)).toVar('qjFw');
    // A sawn joint is 6 mm wide and a little ragged where the blade left the edge spalled.
    const wob = noise127(w.xz.mul(3.1)).sub(0.5).mul(0.004);
    const e0 = vec2(wob.add(0.004));
    const cut = vec2(1.0).sub(smoothstep(e0, e0.add(fw.mul(1.2)), d));
    const fade = clamp(vec2(0.03).div(fw), 0.0, 1.0).toVar('qjFade');   // gone before it can shimmer
    const dirt = exp(d.negate().div(0.05)).mul(0.35);
    const qjCut = max(cut.x.mul(fade.x), cut.y.mul(fade.y)).toVar('qjCut');
    const grime = max(dirt.x.mul(fade.x), dirt.y.mul(fade.y));
    return { qjCut, grime };
  })());
  addPatch(material, {
    key: 'qljoints',
    share: jointShare,
    setup() { st = null; },
    color(c) {
      const { qjCut, grime } = fields();
      return vec4(c.rgb.mul(float(1.0).sub(uDark.mul(max(qjCut, grime.mul(0.4))))), c.a);
    },
    roughness: r => clamp(r.add(fields().qjCut.mul(0.1)), 0.04, 1.0)
  });
  material.needsUpdate = true;
  return material;
}
