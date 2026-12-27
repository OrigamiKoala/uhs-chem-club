/**
 * verdigris/works/index.js — Verdigris's great works, all of them: built once, added to the scene, moved each frame.
 *
 * A builder takes the world and hands back a group (or `{ groups, update }` when part of it moves). Where each stands: `works-plan.js`; why it
 * stands there and what it is: `docs/plans/verdigris-grand-works.md`.
 */

import { workMaterials } from './materials.js';
import { buildGate } from './gate.js';
import { buildTideTower, buildHoarding, buildWaterGateDome, buildKeepCrown } from './crowns.js';
import { buildEngine } from './engine.js';
import { buildBelfry } from './belfry.js';
import { buildNoria, buildWindmill } from './mills.js';
import { buildCopperworks, buildLimeworks, buildVats, buildConduit } from './yards.js';
import { buildCloister, buildBastions, buildGlasshouse, buildCurtain } from './ruins.js';
import { buildColossus, buildDredger, buildQuay, buildHuts, buildWreck, buildMoat } from './marsh.js';
import { buildDressing } from './dressing.js';

const BUILDERS = [buildGate, buildTideTower, buildHoarding, buildWaterGateDome, buildKeepCrown, buildEngine, buildBelfry, buildNoria, buildWindmill,
  buildCopperworks, buildLimeworks, buildVats, buildConduit, buildCloister, buildBastions, buildGlasshouse, buildCurtain,
  buildColossus, buildDredger, buildQuay, buildHuts, buildWreck, buildMoat, buildDressing];

export { workMaterials };
export { fitRoom } from './fittings.js';
export { REACH, FINE_ORDER } from './kit.js';

export function buildWorks(w) {
  const all = [];
  for (const make of BUILDERS) {
    const got = make(w), groups = got.groups || [got];
    for (const g of groups) w.scene.add(g);
    all.push({ name: make.name, groups, update: got.update || null });
  }
  const movers = all.filter(a => a.update);
  return { all, update(t, dt) { for (const m of movers) m.update(t, dt); } };
}
