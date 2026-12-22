/**
 * thornmere/works/index.js — The tar works of The Basics: everything built between and beside the six rooms, as one plant. Raw tar is dredged
 * from the lake and tapped from the stump, boiled apart in the towers by the engine house's steam, cast, barrelled, stored and shipped; wood is
 * baked in the kilns; armour is cut and sent to the Carapace's gate.
 *
 * Every piece is its own group (the overlap check measures between them). `gatherWorks` then brings them together for drawing: bodies and
 * small parts apart, each in a north and a south half, the small parts shown only when the player is near some of them.
 */

import * as THREE from 'three';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { buildPans, buildEngineHouse, buildQuay, buildKilns, buildStore, buildPlateYard } from './yards.js';
import { GALLERIES } from './galleries.js';
import { PLANT, bridges } from './lake.js';

/** How far off a piece's rails, rivets and tools are still drawn. */
export const DETAIL_FAR = 34;
/** How far off the beam engine is drawn and turns: it stands inside its hall, seen only through the doors. */
export const ENGINE_FAR = 45;
/** The plant is drawn in two halves, split here. */
const LOT_Z = -34;

export function buildWorks(w) {
  const pieces = [buildPans, buildEngineHouse, buildQuay, buildKilns, buildStore, buildPlateYard, ...GALLERIES, ...PLANT].map(make => make(w));
  pieces.push(...bridges(w));
  for (const p of pieces) { w.scene.add(p.g); w.siteColliders.push(...p.colliders()); }
  return pieces;
}

/** Merge the pieces for drawing. Returns what `country.js` thins: `{ hulls, details: [{ o, near: [{ x, z, r }] }], movers: [{ o, x, z }] }`. */
export function gatherWorks(w, pieces) {
  w.scene.updateMatrixWorld(true);
  const lots = new Map(), box = new THREE.Box3(), c = new THREE.Vector3();
  const lot = (kind, z) => {
    const name = `works-${z < LOT_Z ? 'north' : 'south'}-${kind}`;
    if (!lots.has(name)) { const o = new THREE.Group(); o.name = name; o.userData.works = true; w.scene.add(o); lots.set(name, { kind, o, near: [] }); }
    return lots.get(name);
  };
  // One material a moving part, and two barks between them all: each spared material is a draw spared.
  const wear = (o, mat) => o.traverse(m => { if (m.isMesh) m.material = mat; });
  for (const p of pieces) p.g.traverse(m => { if (m.material === w.M.bark) m.material = w.M.barkDarkV; else if (m.material === w.M.glassDark) m.material = w.M.pitch; });
  const always = new Set([w.M.lantern, w.M.ember, w.M.brass, w.M.sack, w.M.glassDark, w.M.copper, w.M.pitch, w.M.case]);
  for (const p of pieces) {
    box.setFromObject(p.d);
    if (!box.isEmpty()) {
      const q = lot('detail', p.g.position.z); box.getCenter(c);
      q.near.push({ x: c.x, z: c.z, r: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2 });
      // What shines, and the handful of small parts whose material the bodies already carry, are drawn with the bodies: no extra draw.
      const small = []; p.d.traverse(m => { if (m.isMesh && always.has(m.material)) small.push(m); });
      for (const m of small) p.g.attach(m);
      q.o.attach(p.d);
    }
    // A moving part is one thing: its own pieces never move against each other.
    for (const m of p.movers) { w.scene.attach(m); m.userData.noMerge = false; wear(m, m.name === 'engine-beam' ? w.M.rusted : m.name === 'engine-flywheel' ? w.M.darkSteel : w.M.steel); mergeStatic(m, { keep: ['color'] }); m.userData.noMerge = true; }
    lot('hull', p.g.position.z).o.attach(p.g);
  }
  const hulls = [], details = [];
  for (const { kind, o, near } of lots.values()) {
    mergeStatic(o, { keep: ['color'] });
    if (kind === 'detail') { o.userData.noMerge = true; o.traverse(m => { if (m.isMesh) m.castShadow = false; }); details.push({ o, near }); }
    else o.traverse(m => { if (m.isMesh) { m.userData.phys = 'works'; hulls.push(m); } });
  }
  return { hulls, details, movers: pieces.flatMap(p => p.movers.map(o => ({ o, x: p.g.position.x, z: p.g.position.z }))) };
}
