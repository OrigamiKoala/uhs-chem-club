/**
 * thornmere/works/index.js — The tar works of The Basics: everything built between and beside the six rooms, as one plant. Raw tar is dredged
 * from the lake and tapped from the stump, boiled apart in the towers by the engine house's steam, cast, barrelled, stored and shipped; wood is
 * baked in the kilns; armour is cut and sent to the Carapace's gate.
 *
 * Every piece is its own group (the overlap check measures between them). `gatherWorks` then brings them together for drawing: bodies by
 * thirds of the map, detail by yard, the detail shown only near the player.
 */

import * as THREE from 'three';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { buildPans, buildEngineHouse, buildQuay, buildKilns, buildStore, buildPlateYard } from './yards.js';
import { GALLERIES } from './galleries.js';
import { PLANT, bridges } from './lake.js';

/** How far off a piece's rails, rivets and tools are still drawn. */
export const DETAIL_FAR = 34;

export function buildWorks(w) {
  const pieces = [buildPans, buildEngineHouse, buildQuay, buildKilns, buildStore, buildPlateYard, ...GALLERIES, ...PLANT].map(make => make(w));
  pieces.push(...bridges(w));
  for (const p of pieces) { w.scene.add(p.g); w.siteColliders.push(...p.colliders()); }
  return pieces;
}

/** Merge the pieces for drawing. Returns what `country.js` thins: `{ hulls, details: [{ o, x, z, r }] }`. */
export function gatherWorks(w, pieces) {
  w.scene.updateMatrixWorld(true);
  const lots = new Map(), details = [], c = new THREE.Vector3(), box = new THREE.Box3();
  const lotOf = z => (z < -34 ? 'north' : z < 6 ? 'middle' : 'south');
  for (const p of pieces) {
    box.setFromObject(p.d); 
    if (!box.isEmpty()) {
      const r = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2; box.getCenter(c);
      w.scene.attach(p.d); mergeStatic(p.d, { keep: ['color'] }); p.d.userData.noMerge = true; p.d.userData.works = true;
      p.d.traverse(o => { if (o.isMesh) o.castShadow = false; });
      details.push({ o: p.d, x: c.x, z: c.z, r });
    }
    const lot = lotOf(p.g.position.z);
    if (!lots.has(lot)) { const g = new THREE.Group(); g.name = `works-${lot}`; w.scene.add(g); lots.set(lot, g); }
    const g = lots.get(lot);
    for (const m of p.movers) w.scene.attach(m);
    g.attach(p.g);
  }
  const hulls = [];
  for (const g of lots.values()) { mergeStatic(g, { keep: ['color'] }); g.userData.works = true; g.traverse(o => { if (o.isMesh) { o.userData.phys = 'works'; hulls.push(o); } }); }
  return { hulls, details, movers: pieces.flatMap(p => p.movers) };
}
