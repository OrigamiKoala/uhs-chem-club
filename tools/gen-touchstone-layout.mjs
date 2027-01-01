#!/usr/bin/env node
/**
 * gen-touchstone-layout.mjs — Writes `src/three/world-data/touchstone.json` from the one plan in `src/three/touchstone/site-plan.js`. Nothing in it is random.
 *
 * Run: node tools/gen-touchstone-layout.mjs
 */
import { writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { HOST_PLAN, APPROACH, SPAWN, PAD, hostToWorld, routeTo, walkable } from '../src/three/touchstone/site-plan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), r2 = n => Math.round(n * 100) / 100;
const sites = Object.entries(HOST_PLAN).map(([id, p]) => {
  const [ax, az] = hostToWorld(p, 0, APPROACH); if (!walkable(ax, az)) throw new Error(`${id}: its approach is in a wall`);
  return { id, questId: p.questId, stage: p.stage, pos: [r2(p.pos[0]), 0, r2(p.pos[1])], approachPos: [ax, 1.6, az], label: p.label, structure: p.structure, built: existsSync(join(root, 'src/learn/quests/unit15', `${p.questId}.js`)), route: routeTo(id), floor: 0 };
});
const out = {
  id: 'touchstone', name: 'Touchstone', place: 'Old laboratory', oneLine: 'Measure, mix, titrate, weigh, and separate by hand, and say how far your number can be trusted.', sky: 'touchstone-sky',
  ambience: { fogColor: 0xb9c3cc, fogNear: 120, fogFar: 1100 }, spawn: { pos: [...SPAWN], lookAt: [0, 2.6, 0] }, pad: { pos: [PAD[0], 0, PAD[1]], r: 10 },
  roads: [], sites, landmarks: [{ asset: 'landing-pad', pos: [PAD[0], 0, PAD[1]], rotY: 0, radius: 9 }],
  t2: { stillCamera: Object.fromEntries(Object.entries(HOST_PLAN).map(([id, p]) => { const e = hostToWorld(p, 0, APPROACH), a = hostToWorld(p, 0, 0); return [id, { pos: [e[0], 1.6, e[1]], lookAt: [a[0], 1.1, a[1]] }]; })) },
  t1: { siteOrder: Object.keys(HOST_PLAN) }
};
writeFileSync(join(root, 'src/three/world-data/touchstone.json'), JSON.stringify(out, null, 2) + '\n'); console.log(`Wrote touchstone.json: ${sites.length} sites, ${sites.filter(s => s.built).length} built.`);
