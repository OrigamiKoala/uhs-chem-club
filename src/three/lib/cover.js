/**
 * cover.js — Under a roof: the sun and the sky taken out of a covered space, for any world.
 *
 * WHY. On a phone there is no shadow map, so the sun and the sky's fill would light the inside of a
 * roofed room as if it stood in the open. The COVER MASK is a small table of boxes (the air of each
 * roofed space): a fragment inside one has the sun, the sky's hemisphere and the environment taken
 * away, with a short falloff outside each so a doorway is dim rather than cut. What is left inside is
 * lamps (the world's `LampPool`) and nothing else. It is baked once: the boxes are uniforms, never
 * recomputed per frame.
 *
 * WHERE IT CAME FROM. Ligar's workings (`ligar/atmosphere.js`: `ligarCover`, `setLigarCover`).
 * `makeCover` is the same test for a world on STOCK materials and
 * `THREE.Fog` (the template worlds), with three things Ligar never needed, each opt-in:
 *
 *   sky        a box may keep a fraction of the sky's fill (`sky: 0.2`): a tall hall is dim, not black
 *   push       the test is made a little way in FRONT of the surface (along its normal), so the outside
 *              face of a building's wall, which lies on a covered box's own plane, stays in the sun
 *   openings   rectangles the sun really comes through (a roof slot, a window, a doorway): a covered
 *              fragment the sun reaches through one keeps its sun. That is a light shaft with no
 *              shadow map, and it lands where the sun's direction says it lands.
 *
 * USE
 *   const cover = makeCover({ sun: SUN_DIR, boxes, openings });
 *   cover.applyTo(scene);            // once the world is built; again for materials made later
 *
 * A box is `{ min: [x, y, z], max: [x, y, z], sky? }` (`lib/workings.js` `coverBoxes()` makes them).
 * An opening is `{ axis: 'x' | 'y' | 'z', at, lo: [u, v], hi: [u, v], reach: { min, max } }`: a
 * rectangle in the plane `axis = at`, its two spans given in the order of the remaining axes (x before y
 * before z), and the box its light may land in (so a shaft never lights the far side of a wall).
 */

import * as THREE from 'three';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { addPatch, hasPatch } from '../gpu/patch.js';
import {
  Fn, If, Loop, uniform, uniformArray, renderGroup, float, vec2, max, min, abs, length, smoothstep, select, all,
  greaterThanEqual, lessThanEqual, positionWorld, faceDirection
} from 'three/tsl';

/** How many boxes and openings one mask holds. Fixed: they size the shader's arrays. */
export const COVER_BOXES = 20;
export const COVER_OPENINGS = 8;

const AXIS = { x: 0, y: 1, z: 2 };

/**
 * A cover mask for a world on stock materials.
 * @param {{ sun: THREE.Vector3, boxes?: object[], openings?: object[], fall?: number, push?: number, soft?: number }} opts
 *   `sun` points TOWARD the sun. `fall` is the falloff outside a box (m), `push` how far in front of a
 *   surface the test is made (m), `soft` the width of an opening's edge (m).
 */
let coverCount = 0;
export function makeCover({ sun, boxes = [], openings = [], fall = 0.5, push = 0.6, soft = 0.35 } = {}) {
  const coverId = String(++coverCount); // every material masked by this cover holds the same uniform nodes
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
  // Pack all 6 cover arrays into one vec4 uniformArray (1 WebGPU uniform buffer instead of 6, keeping
  // fragment shaders well within WebGPU's 12 maxUniformBuffersPerShaderStage limit).
  // Layout: [0..COVER_BOXES) lo, [COVER_BOXES..2*COVER_BOXES) hi,
  //         [OPEN_BASE..+8) openA, [+8..+16) openR, [+16..+24) openLo, [+24..+32) openHi.
  const HI_OFF = COVER_BOXES;
  const OPEN_A_OFF = COVER_BOXES * 2;
  const OPEN_R_OFF = OPEN_A_OFF + COVER_OPENINGS;
  const OPEN_LO_OFF = OPEN_R_OFF + COVER_OPENINGS;
  const OPEN_HI_OFF = OPEN_LO_OFF + COVER_OPENINGS;
  const packed = v4(OPEN_HI_OFF + COVER_OPENINGS);
  const uniforms = {
    uCvLo: { value: packed.slice(0, COVER_BOXES) },           // a box's low corner, and in .w the fraction of the sky it keeps
    uCvHi: { value: packed.slice(HI_OFF, OPEN_A_OFF) },
    uCvBoundLo: uniform(new THREE.Vector3()),
    uCvBoundHi: uniform(new THREE.Vector3()),
    uCvFall: uniform(fall),
    uCvPush: uniform(push),
    uCvSoft: uniform(soft),
    uCvSun: uniform((sun || new THREE.Vector3(0, 1, 0)).clone().normalize()),
    uCvOpenA: { value: packed.slice(OPEN_A_OFF, OPEN_R_OFF) },     // axis, plane, -, on
    uCvOpenR: { value: packed.slice(OPEN_R_OFF, OPEN_LO_OFF) },    // lo.u, lo.v, hi.u, hi.v
    uCvOpenLo: { value: packed.slice(OPEN_LO_OFF, OPEN_HI_OFF) },  // where its light may land
    uCvOpenHi: { value: packed.slice(OPEN_HI_OFF) }
  };
  const cvData = uniformArray(packed, 'vec4').setGroup(renderGroup);

  function set(nextBoxes, nextOpenings = []) {
    if (nextBoxes.length > COVER_BOXES) throw new Error(`${nextBoxes.length} roofed spaces; the cover mask holds ${COVER_BOXES}`);
    if (nextOpenings.length > COVER_OPENINGS) throw new Error(`${nextOpenings.length} openings; the cover mask holds ${COVER_OPENINGS}`);
    U.uCvBoundLo.value.setScalar(1e6);
    U.uCvBoundHi.value.setScalar(-1e6);
    for (let i = 0; i < COVER_BOXES; i++) {
      const b = nextBoxes[i];
      if (b) { U.uCvLo.value[i].set(b.min[0], b.min[1], b.min[2], b.sky ?? 0); U.uCvHi.value[i].set(b.max[0], b.max[1], b.max[2], 0); } else { U.uCvLo.value[i].set(1e6, 1e6, 1e6, 0); U.uCvHi.value[i].set(-1e6, -1e6, -1e6, 0); }
      if (b) { U.uCvBoundLo.value.min(new THREE.Vector3(...b.min)); U.uCvBoundHi.value.max(new THREE.Vector3(...b.max)); }
    }
    if (nextBoxes.length) {
      U.uCvBoundLo.value.subScalar(U.uCvFall.value + U.uCvPush.value);
      U.uCvBoundHi.value.addScalar(U.uCvFall.value + U.uCvPush.value);
    }
    for (let j = 0; j < COVER_OPENINGS; j++) {
      const o = nextOpenings[j];
      if (!o) { U.uCvOpenA.value[j].set(0, 0, 0, 0); continue; }
      U.uCvOpenA.value[j].set(AXIS[o.axis], o.at, 0, 1);
      U.uCvOpenR.value[j].set(o.lo[0], o.lo[1], o.hi[0], o.hi[1]);
      U.uCvOpenLo.value[j].set(o.reach.min[0], o.reach.min[1], o.reach.min[2], 0);
      U.uCvOpenHi.value[j].set(o.reach.max[0], o.reach.max[1], o.reach.max[2], 0);
    }
    state.boxes = nextBoxes;
    state.openings = nextOpenings;
  }

  // x: how much of the sun to take away, y: how much of the sky. 0 in the open.
  const U = uniforms;
  const worldCover = Fn(([cvP]) => {
    const out = vec2(0.0).toVar();
    const inBound = all(greaterThanEqual(cvP, U.uCvBoundLo)).and(all(lessThanEqual(cvP, U.uCvBoundHi)));
    If(inBound, () => {
      const cvC = float(0.0).toVar();
      const cvKeep = float(0.0).toVar();
      Loop(COVER_BOXES, ({ i }) => {
        const lo = cvData.element(i);
        const cvD = max(max(lo.xyz.sub(cvP), cvP.sub(cvData.element(i.add(HI_OFF)).xyz)), 0.0);
        const cvIn = float(1.0).sub(smoothstep(0.0, U.uCvFall, length(cvD)));
        If(cvIn.greaterThan(cvC), () => { cvC.assign(cvIn); cvKeep.assign(lo.w); });
      });
      If(cvC.greaterThan(0.0), () => {
        const cvShaft = float(0.0).toVar();
        Loop(COVER_OPENINGS, ({ i }) => {
          const A = cvData.element(i.add(OPEN_A_OFF));
          const reachIn = all(greaterThanEqual(cvP, cvData.element(i.add(OPEN_LO_OFF)).xyz)).and(all(lessThanEqual(cvP, cvData.element(i.add(OPEN_HI_OFF)).xyz)));
          If(A.w.greaterThanEqual(0.5).and(reachIn), () => {
            const ax = A.x;
            const cvAlong = select(ax.lessThan(0.5), U.uCvSun.x, select(ax.lessThan(1.5), U.uCvSun.y, U.uCvSun.z));
            const cvFrom = select(ax.lessThan(0.5), cvP.x, select(ax.lessThan(1.5), cvP.y, cvP.z));
            If(abs(cvAlong).greaterThanEqual(0.0001), () => {
              const cvT = A.y.sub(cvFrom).div(cvAlong);
              If(cvT.greaterThan(0.0), () => {
                const cvQ = cvP.add(U.uCvSun.mul(cvT));
                const cvUV = select(ax.lessThan(0.5), cvQ.yz, select(ax.lessThan(1.5), cvQ.xz, cvQ.xy));
                const R = cvData.element(i.add(OPEN_R_OFF));
                const cvE = min(cvUV.sub(R.xy), R.zw.sub(cvUV));
                cvShaft.assign(max(cvShaft, smoothstep(0.0, U.uCvSoft, min(cvE.x, cvE.y))));
              });
            });
          });
        });
        out.assign(vec2(cvC.mul(float(1.0).sub(cvShaft)), cvC.mul(float(1.0).sub(cvKeep))));
      });
    });
    return out;
  });

  /** Put the mask on one material: a TSL lighting patch (gpu/patch.js). Skips what has no lights to take away. */
  function apply(mat) {
    if (!mat || hasPatch(mat, 'world-cover') || mat.userData.noWorldCover || mat.isMeshBasicMaterial || mat.isSpriteMaterial || mat.isPointsMaterial || mat.isLineBasicMaterial) return false;
    if (!(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial || mat.isMeshPhongMaterial)) return false;
    mat.userData.worldCover = true;
    let cvK = null;
    // The test is made a little way in front of the surface, along its geometry normal.
    const K = () => cvK || (cvK = worldCover(positionWorld.add(surfaceNormalWorld().mul(faceDirection).mul(U.uCvPush))).toVar('cvK'));
    addPatch(mat, {
      key: 'world-cover',
      share: coverId,
      setup() { cvK = null; },
      direct: (c, light) => (light && light.isDirectionalLight ? c.mul(float(1.0).sub(K().x)) : c),
      indirect: () => { const k = float(1.0).sub(K().y); return { diffuse: k, specular: k }; }
    });
    return true;
  }

  const seen = new WeakSet();
  /** Put the mask on every material under `root` that has not had it. Cheap to call again for late arrivals. */
  function applyTo(root) {
    let n = 0;
    root.traverse(o => {
      if (!o.isMesh && !o.isPoints && !o.isLine) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        if (apply(m)) n++;
      }
    });
    return n;
  }

  /**
   * The same test in plain JS, for the Node checks: `{ sun, sky }` taken away at a point (no normal push).
   */
  function at(x, y, z) {
    const p = [x, y, z];
    let c = 0, keep = 0;
    for (const b of state.boxes) {
      const d = Math.hypot(...p.map((v, i) => Math.max(b.min[i] - v, v - b.max[i], 0)));
      const t = Math.min(1, Math.max(0, d / uniforms.uCvFall.value));
      const k = 1 - t * t * (3 - 2 * t);
      if (k > c) { c = k; keep = b.sky ?? 0; }
    }
    if (c <= 0) return { sun: 0, sky: 0 };
    const s = uniforms.uCvSun.value.toArray();
    let shaft = 0;
    for (const o of state.openings) {
      if (p.some((v, i) => v < o.reach.min[i] || v > o.reach.max[i])) continue;
      const ax = AXIS[o.axis];
      if (Math.abs(s[ax]) < 1e-4) continue;
      const t = (o.at - p[ax]) / s[ax];
      if (t <= 0) continue;
      const q = p.map((v, i) => v + s[i] * t);
      const uv = q.filter((_, i) => i !== ax);
      const e = Math.min(uv[0] - o.lo[0], o.hi[0] - uv[0], uv[1] - o.lo[1], o.hi[1] - uv[1]);
      const u = Math.min(1, Math.max(0, e / uniforms.uCvSoft.value));
      shaft = Math.max(shaft, u * u * (3 - 2 * u));
    }
    return { sun: c * (1 - shaft), sky: c * (1 - keep) };
  }

  const state = { boxes: [], openings: [] };
  set(boxes, openings);
  return { uniforms, set, apply, applyTo, at, get boxes() { return state.boxes; }, get openings() { return state.openings; } };
}
