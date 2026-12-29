/**
 * flush.js — two surfaces in one plane.
 *
 * Trim is often built flush with the wall it is on: a rail on a parapet's face, a coping's edge over the stone under it. Drawn at one depth, whichever
 * is drawn last shows, and as the order of drawing follows the player the two change places in view. The wall is set back by a hair in depth, not in
 * place: the trim always shows, and nothing moves. The thing behind gives way rather than the trim coming forward, so signs and stains laid on either still
 * lie on top.
 */
export function setBehind(material, places = 1) {
  if (!material) throw new Error('setBehind: no such material');
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = places;
  return material;
}
