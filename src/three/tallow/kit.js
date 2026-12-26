/**
 * kit.js — the structural stock Tallow's sheds and shelters are built from.
 *
 * A shelter made of boxes reads as a toy because real structure is never a
 * solid bar: a column is an I-section, a roof is corrugated sheet on purlins,
 * and the light rakes across the ribs of it (drawn by the sheet's material). These return geometry in the
 * member's own frame, so a builder places a member by its centre.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * An I-section (H column / beam) running along +y, `len` long, centred.
 * `h` is the depth across the web (x), `w` the flange width (z).
 */
export function iBeamGeometry(len, { h = 0.2, w = 0.14, tf = 0.014, tw = 0.009 } = {}) {
  const web = new THREE.BoxGeometry(h - tf * 2, len, tw);
  const f1 = new THREE.BoxGeometry(tf, len, w);
  f1.translate(-(h - tf) / 2, 0, 0);
  const f2 = new THREE.BoxGeometry(tf, len, w);
  f2.translate((h - tf) / 2, 0, 0);
  const g = mergeGeometries([web, f1, f2]);
  web.dispose(); f1.dispose(); f2.dispose();
  return g;
}

/**
 * A corrugated sheet in the xz plane, `w` across the corrugations (x) and `d` along them (z), `thick` thick.
 *
 * The slab is flat: the corrugation is drawn by the sheet's material (`materials/sheet-profile.js`,
 * `addSheetProfile(mat, corrugation(pitch, amp))`), which reads the profile along uv x. Rippled vertices
 * put a crest and a trough inside one pixel from a few metres away, and those flickered as the view moved.
 * `pitch` and `amp` are kept on the geometry (`userData.corrugation`) for the material that draws it.
 */
export function corrugatedGeometry(w, d, { pitch = 0.076, amp = 0.012, thick = 0.004 } = {}) {
  const g = new THREE.BoxGeometry(w, thick, d);
  // Uvs by metre (2 m a unit, `SHEET_UV_METRES`), x across the corrugations on every face, so the plate texture
  // lies at the same scale on every sheet and the profile runs the right way.
  const gp = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < gp.count; i++) uv.setXY(i, gp.getX(i) / 2, gp.getZ(i) / 2);
  g.userData.corrugation = { pitch, amp };
  return g;
}

/** Turn a geometry's 0..1 uvs into metres, `u` and `v` metres long (a skin laid by uv reads them so). */
export function metreUvs(geo, u, v) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return geo;
}
