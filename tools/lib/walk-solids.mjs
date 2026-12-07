/**
 * walk-solids.mjs — The walk's own collision map, built in Node for the checks.
 *
 * `walkGridOf(place)` builds `src/three/walk-grid.js`'s grid exactly as the stage does when the
 * player enters (synchronously here), caches it on the object, and `standable` / `blockedFor` apply
 * the walk's own test: the listed colliders and the drawn solids, at the body's radius.
 */
import { buildWalkGrid } from '../../src/three/walk-grid.js';

export const BODY_R = 0.25;

export function walkGridOf(place, { ship = false, bounds = null } = {}) {
  if (place._bodyGrid) return place._bodyGrid;
  const root = ship ? place.group : place.scene;
  const ground = ship ? () => 0 : (x, z) => place.getTerrainHeight(x, z);
  place._bodyGrid = buildWalkGrid(root, ground, bounds || { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, { terrain: place.terrainMesh });
  return place._bodyGrid;
}

/** The walk's collider test (boxes and discs) at radius r. */
export function collidersBlock(colliders, x, z, r) {
  for (const c of colliders) {
    if (c.radius !== undefined) { if (Math.hypot(x - c.x, z - c.z) < c.radius + r) return true; }
    else if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
  }
  return false;
}

/** (x, z) -> true where a body of radius r cannot stand. */
export function blockedFor(colliders, grid, r = BODY_R) {
  return (x, z) => collidersBlock(colliders, x, z, r) || grid.blocks(x, z, r);
}
