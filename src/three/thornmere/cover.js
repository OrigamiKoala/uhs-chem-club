/**
 * thornmere/cover.js — Thornmere's cover mask for stock materials (the shared `lib/cover.js` arrived with the Kettle rebuild while this world was being built; moving Thornmere onto it is open work): inside a roofed room the sun and the sky do not reach.
 *
 * A phone has no shadow map, so without this a roofed room is as bright as open ground. A world declares its rooms as boxes; a fragment
 * inside one has the directional light, the hemisphere and the environment taken away, with a short falloff outside each box so a doorway
 * is dim rather than cut. Lamps (the pool's point lights) are left alone, so inside a room the lamps are the light. The boxes are uniforms
 * set once, never per frame. Lifted from Ligar's `ligarCover` (`ligar/atmosphere.js`), which keeps its own copy with its own fog.
 *
 * OPT-IN: nothing changes for a world that does not call `createCover`. Use:
 *   const cover = createCover(8); cover.set(boxes); cover.apply(material)   // for every lit material of the world
 */

import * as THREE from 'three';
import { addPatch } from '../gpu/patch.js';
import {
  Fn, If, Loop, float, vec3, uniform, uniformArray, renderGroup, positionWorld, max, length, smoothstep, cos, sin, min, dot, normalWorldGeometry, faceDirection
} from 'three/tsl';

let coverCount = 0;
export function createCover(count = 8, fall = 1.4) {
  const coverId = String(++coverCount); // every material under this mask reads the same nodes
  const far = v => new THREE.Vector4(v, v, v, 0);
  // Each box as two vec4s packed into one uniformArray (1 WebGPU uniform buffer instead of 2):
  // [0..count) low corners (with round radius in w), [count..2*count) high corners.
  const packed = [
    ...Array.from({ length: count }, () => far(1e6)),
    ...Array.from({ length: count }, () => far(-1e6))
  ];
  const uniforms = {
    uCoverLo: { value: packed.slice(0, count) },
    uCoverHi: { value: packed.slice(count) },
    uCoverFall: uniform(fall)
  };
  const coverData = uniformArray(packed, 'vec4').setGroup(renderGroup);
  const coverAt = Fn(([p, n]) => {
    const c = float(0.0).toVar();
    Loop(count, ({ i }) => {
      const l = coverData.element(i).toVar();
      const h = coverData.element(i.add(count)).toVar();
      // A box turned about its own middle (h.w, its yaw): the point is turned back into the box's frame.
      const at = p.toVar();
      If(h.w.notEqual(0.0), () => {
        const mid = l.xz.add(h.xz).mul(0.5); const q = p.xz.sub(mid); const c0 = cos(h.w); const s0 = sin(h.w);
        at.assign(vec3(mid.x.add(q.x.mul(c0)).sub(q.y.mul(s0)), p.y, mid.y.add(q.x.mul(s0)).add(q.y.mul(c0))));
      });
      const d = max(max(l.xyz.sub(at), at.sub(h.xyz)), 0.0).toVar();
      // A round room (w > 0, its radius): the mask is the upright cylinder of that radius in the box, so the outside of a
      // round wall, which a square box's corners would reach, keeps the sun and the sky.
      If(l.w.greaterThan(0.0), () => {
        const mid = l.xz.add(h.xz).mul(0.5);
        d.assign(vec3(max(length(p.xz.sub(mid)).sub(l.w), 0.0), d.y, 0.0));
      });
      const k = float(1.0).sub(smoothstep(0.0, uniforms.uCoverFall, length(d))).toVar();
      // The outside of a square box's walls (the fallen trunk's bark, the plate works' racks) stands inside the box but in the day: a face at
      // the box's edge that looks away from its middle keeps the sun and the sky. A round room's mask already stops short of its walls.
      If(l.w.lessThanEqual(0.0).and(k.greaterThan(0.0)), () => {
        const out = p.sub(vec3(l.x.add(h.x).mul(0.5), l.y, l.z.add(h.z).mul(0.5))).toVar();
        const far = length(out).max(1e-3).toVar(); const half = min(h.x.sub(l.x), h.z.sub(l.z)).mul(0.5);
        k.mulAssign(float(1.0).sub(smoothstep(half.mul(0.86), half.mul(0.95), far).mul(smoothstep(0.1, 0.35, dot(n, out).div(far)))));
      });
      // A round room whose roof comes down inside the mask (`skin`): above that height, what looks out and away from the middle is the roof's
      // outside and keeps the sun and the sky; what looks in stays covered.
      If(l.w.greaterThan(0.0).and(h.w.greaterThan(0.0)).and(k.greaterThan(0.0)), () => {
        const out = p.sub(vec3(l.x.add(h.x).mul(0.5), l.y, l.z.add(h.z).mul(0.5))).toVar(), up = l.y.add(h.w).toVar();
        k.mulAssign(float(1.0).sub(smoothstep(up, up.add(0.8), p.y).mul(smoothstep(0.1, 0.4, dot(n, out).div(length(out).max(1e-3))))));
      });
      c.assign(max(c, k));
    });
    return c;
  });

  return {
    uniforms,
    /**
     * Give the mask its boxes: `[{ min: [x, y, z], max: [x, y, z], round?: radius, yaw?: angle }, ...]`, at most `count`. A box with `round` masks
     * only the upright cylinder of that radius about its middle (a round room), and with `skin` as well leaves out the roof's outside from that
     * many metres up; one with `yaw` is turned about its middle.
     */
    set(boxes) {
      if (boxes.length > count) throw new Error(`cover: ${boxes.length} boxes, the mask holds ${count}`);
      uniforms.uCoverLo.value.forEach(v => v.set(1e6, 1e6, 1e6, 0));
      uniforms.uCoverHi.value.forEach(v => v.set(-1e6, -1e6, -1e6, 0));
      boxes.forEach((b, i) => { uniforms.uCoverLo.value[i].set(...b.min, b.round || 0); uniforms.uCoverHi.value[i].set(...b.max, b.round ? b.skin || 0 : b.yaw || 0); });
    },
    /** Patch one lit material (MeshStandardMaterial and its kin). Stacks with any other patch; safe to call twice. */
    apply(mat) {
      if (!mat || mat.userData.covered || mat.isMeshBasicMaterial || !mat.isMaterial || mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial) return;
      mat.userData.covered = true;
      let k = null;
      const K = () => k || (k = coverAt(positionWorld, normalWorldGeometry.mul(faceDirection)).toVar('tmCoverK'));
      addPatch(mat, {
        key: `cover${count}`,
        share: coverId,
        setup() { k = null; },
        // The sun is taken out of a covered fragment; the sky's fill (hemisphere and environment) mostly so.
        direct: (c, light) => (light && light.isDirectionalLight ? c.mul(float(1.0).sub(K())) : c),
        indirect: () => { const s = float(1.0).sub(K().mul(0.6)); return { diffuse: s, specular: s }; }
      });
    }
  };
}

/** Is a point inside any of the boxes? For checks. */
export const covered = (boxes, [x, y, z]) => boxes.some(b => x >= b.min[0] && x <= b.max[0] && y >= b.min[1] && y <= b.max[1] && z >= b.min[2] && z <= b.max[2]);
