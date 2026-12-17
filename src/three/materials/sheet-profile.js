/**
 * sheet-profile.js — the ribs of profiled (trapezoidal) and corrugated steel sheet, drawn in the shading, not built.
 *
 * WHY NOT GEOMETRY. Tallow's halls had a 6 cm box standing 3.5 cm off the sheet every 0.3 m, and the corrugated
 * roofs (and Ligar's housing) rippled their vertices. From 15 m on, a rib's shaded side is narrower than a pixel,
 * so whether it shows depends on where inside the pixel the frame's one sample lands: TRAA's sub-pixel jitter, the
 * idle breathing sway and every step of a walk moved that sample, and every rib on every wall flickered on and off
 * (the shimmer along all the building edges). TRAA cannot hold a line it misses in some frames: its history is
 * clipped to what the current frame's 3x3 neighbourhood shows, and in a frame that missed the rib that is plain sheet.
 *
 * WHAT THIS DOES. The sheet is a flat slab and the profile is a height along the sheet's u (its uv x, laid in metres
 * by the builders). The shading normal is tilted by that height's slope, AVERAGED OVER THE PIXEL: the slope used is
 * (h(c + w/2) - h(c - w/2)) / w, where w is how many metres of sheet one pixel spans (`fwidth`). Close up that is the
 * exact slope (sharp rib edges that the sun rakes across); as a rib shrinks toward a pixel the ups and downs inside
 * one pixel cancel and the sheet shades flat, which is what it looks like from far away. Nothing in it can change
 * between two frames of a still view, and nothing jumps when the view moves a fraction of a pixel.
 */

import { Fn, uv, vec2, vec3, float, fract, clamp, min, max, sin, fwidth, smoothstep } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { perturbNormalFromUv } from '../gpu/tsl-lib.js';

/** Metres of sheet per unit of uv, as `boxUVs(geo, 0.5)` and `corrugatedGeometry` lay them. */
export const SHEET_UV_METRES = 2;

/**
 * Trapezoidal profiled sheet (the hall walls): a rib `top` wide at the crest, sides `side` wide, standing `depth` off
 * the pan, every `pitch`.
 */
export const TRAPEZOID_RIB = { kind: 'rib', pitch: 0.3, top: 0.03, side: 0.015, depth: 0.035 };

/** Corrugated sheet: a sine of `pitch` and amplitude `depth`. */
export const corrugation = (pitch = 0.076, depth = 0.012) => ({ kind: 'sine', pitch, depth });

/** The profile's height (m) at `x` metres along the sheet. */
function heightAt(p, x) {
  if (p.kind === 'sine') return sin(x.mul((2 * Math.PI) / p.pitch)).mul(p.depth);
  const ribW = p.top + 2 * p.side;
  const t = fract(x.div(p.pitch)).mul(p.pitch);
  return clamp(min(t, float(ribW).sub(t)).div(p.side), 0.0, 1.0).mul(p.depth);
}

/**
 * Give `material` the profile `p` (TRAPEZOID_RIB or corrugation(...)). Its meshes must lay uv x along the profile,
 * `uvMetres` metres per unit, and uv y the same scale across it (the normal's frame is taken from the uv).
 */
export function addSheetProfile(material, p, { uvMetres = SHEET_UV_METRES } = {}) {
  if (!material || material.userData.sheetProfile) return material;
  material.userData.sheetProfile = { ...p };
  const key = `sheet-profile:${p.kind}:${p.pitch}:${p.top ?? 0}:${p.side ?? 0}:${p.depth}:${uvMetres}`;
  return addPatch(material, {
    key,
    share: '', // constants only
    normal: n => Fn(() => {
      const st = uv();
      const c = st.x.mul(uvMetres).toVar();
      const w = max(fwidth(c), 1e-5).toVar();
      const slope = heightAt(p, c.add(w.mul(0.5))).sub(heightAt(p, c.sub(w.mul(0.5)))).div(w);
      // Past a third of a pitch per pixel the box average still leaves a faint beat; fade it out by half a pitch.
      const keep = float(1.0).sub(smoothstep(p.pitch * 0.3, p.pitch * 0.5, w));
      return perturbNormalFromUv(vec3(slope.mul(keep).negate(), 0.0, 1.0), vec2(1.0), st, n);
    })()
  });
}
