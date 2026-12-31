#!/usr/bin/env node
/**
 * verify:teeter — Teeter (unit08), Learn world 08: the planners' data, and the hillside of salt terraces as a place
 * (`docs/plans/teeter-world.md` section 9). The first build's script, which held the old field of pans, is in
 * `archive/2026-11-16/site-teeter/tools/`.
 *
 * THE PLANNERS (kept): `checkTeeterData` and the per-bench checks hold `engine/eqdata.js` and the quests to hand figures.
 *
 * THE SAFETY RULES every walkable world is held to, held to this one:
 *
 *  - NO TWO THINGS OCCUPY THE SAME SPACE: the real `TeeterWorld` is built in Node and every pair of bodies measured
 *    (tolerance 0.06 m); nothing is buried under the floor it stands on; the landmarks' footprints are disjoint.
 *  - All eleven benches have a host, every site names a quest the chart declares, says truly whether it is built, and its
 *    label is a signpost (`Bench N - <what it teaches>`, six words at most).
 *  - Every site FACES ITS APPROACH, stands on a level floor with its lane, and its bench deploys onto a real plate under a
 *    lamp; every room has at least two lamps of its own.
 *  - THE PLAYER CAN WALK TO EVERY BENCH, to the pad and to the Tipper's ground, and nowhere they should not: the ground is
 *    flood-filled from the spawn against the real colliders; no reachable cell drops off a ledge; every reachable cell is
 *    inside the walk (no pan, no wall top, no roof, no hill); no reachable cell is in a pan's brine.
 *  - ONLY LAMPS ARE LIT: every emissive material is a lamp's filament; no opaque material leaves the depth buffer unwritten.
 *  - A HOST STANDS INSIDE ITS OWN ROOM, under its roof, and furnishes it; the floor under it is level.
 *  - EVERY BENCH HOST HOLDS THE BAY and the leaned-in view at seven viewports (also measured by `verify:bench`).
 *  - THE TIPPER'S GROUND IS THE ONE `boss-arena.js` NAMES, on the drying floor; it is open and level, the boss in view.
 *  - What moves keeps together: the pump over room 6 never puts its rod into the barrel, nor lifts it out of the shaft.
 *  - Every landmark is built at T3 (no reachable ground depends on T4 decoration); no player-facing string carries emoji;
 *    no sign stands on the terraces.
 *
 * THE SHAPE, which replaces the checks that held the old template (two columns of hosts either side of a causeway, props
 * inside a 100 m disc, the largest pan by the plaza, a lamp lane down one road). These hold the numbers the site spec
 * declares, through `tools/lib/world-shape-checks.mjs`:
 *
 *  - bench ground spans at least 10 m on four levels, in bench order down the stair; all eleven benches are housed, each
 *    R5 or better; every room is at least 11.2 x 11 m inside with 4.4 m over the plate, no two alike;
 *  - no bench stands on another world's bench coordinates; the benches are not on one circle and not in two columns;
 *  - NO PLATE CAN BE SEEN FROM THE SPAWN, and from each bench's mark no other plate;
 *  - ONE FLOOR: no reachable cell has a body less than 2.4 m over it;
 *  - THE TERRACES: five walk levels 5.5 m apart, each wall taller than a person can step;
 *  - INSIDE IS COVERED: at every bench the sun and at least 0.65 of the sky are taken away; on the dikes nothing is;
 *  - THE WAY IS LED AND LIT: the guide's route to every bench stays on the walk, goes in by the room's door, and no metre
 *    of it is more than 12 m from a lamp;
 *  - the world costs at most 566 draws and 900k triangles.
 */

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { checkTeeterData } from './lib/teeter-data-checks.mjs';
import { checkTeeterQ2 } from './lib/teeter-q2-checks.mjs';
import { checkTeeterQ3 } from './lib/teeter-q3-checks.mjs';
import { checkTeeterQ8 } from './lib/teeter-q8-checks.mjs';
import { checkTeeterQ6 } from './lib/teeter-q6-checks.mjs';
import { checkTeeterQ7 } from './lib/teeter-q7-checks.mjs';
import { checkTeeterQ4 } from './lib/teeter-q4-checks.mjs';
import { checkTeeterQ5 } from './lib/teeter-q5-checks.mjs';
import { checkTeeterBoss } from './lib/teeter-boss-checks.mjs';
import { HOST_PLAN, LANE, APPROACH, hostExtent, toWorld, WALL_IN } from '../src/three/teeter/host-plan.js';
import { makeTerracePlan, WALK, ARENA, LEVEL, FACE, WALL_T, ROOMS, SPAWN, PAN, STAIR, land } from '../src/three/teeter/terrace-plan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const world = JSON.parse(readFileSync(join(root, 'src/three/world-data/teeter.json'), 'utf8'));

/** Colour pass of the dearest view, frustum-culled, at full quality. */
// While the ring's edge crosses a square both its copies are drawn, and count here (ring.js).
const VIEW_BUDGET = { draws: 460, tris: 1080000 }; // (two rooms more than the first nine: 36 k)

let failures = 0;
const ok = msg => console.log(`  ok   ${msg}`);
const fail = msg => { failures++; console.log(`  FAIL ${msg}`); };
const check = (cond, okMsg, failMsg) => cond ? ok(okMsg) : fail(failMsg || okMsg);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

console.log('Teeter data (the planners)\n');
checkTeeterData(ok, fail);
await checkTeeterQ2(ok, fail);
await checkTeeterQ3(ok, fail);
await checkTeeterQ8(ok, fail);
await checkTeeterQ7(ok, fail);
await checkTeeterQ6(ok, fail);
await checkTeeterQ4(ok, fail);
await checkTeeterQ5(ok, fail);
await checkTeeterBoss(ok, fail);

console.log(`\nTeeter — ${world.name}, ${world.place}\n`);

/* ------------------------------------------------------------ declarations */

const plan = makeTerracePlan();
{
  const L = world.landmarks;
  const clashes = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const need = L[i].radius + L[j].radius, d = dist(L[i].pos, L[j].pos);
    if (d < need) clashes.push(`${L[i].asset}@[${L[i].pos[0]},${L[i].pos[2]}] and ${L[j].asset}@[${L[j].pos[0]},${L[j].pos[2]}]`);
  }
  check(clashes.length === 0, `${L.length} landmarks, every footprint disjoint`, `landmark footprints overlap:\n         ${clashes.join('\n         ')}`);

  const p = plan.problems();
  check(p.length === 0, `the terrace plan is sound: ${plan.volumes.length} volumes, every room's door on its dike, every roof under the pans above`, p.join('\n         '));
  const stale = world.terraces?.rooms?.length !== ROOMS.length || world.terraces.rooms.some((r, i) => r.id !== ROOMS[i].id || JSON.stringify(r.rect) !== JSON.stringify(plan.rooms[i].vol.rect));
  check(!stale, 'world-data/teeter.json is in step with terrace-plan.js', 'world-data/teeter.json is out of step with terrace-plan.js: run tools/gen-teeter-layout.mjs');

  const small = [];
  const shapes = new Set();
  for (const s of world.sites) {
    const hp = HOST_PLAN[s.id];
    if (!hp || hp.structure !== s.structure || hp.questId !== s.questId || hp.room !== s.room || hp.label !== s.label) { small.push(`${s.id}: the host plan names a different structure, quest, label or room than the layout`); continue; }
    const room = plan.roomById.get(hp.room);
    const r = room.vol.rect, across = r.maxZ - r.minZ, deep = r.maxX - r.minX;
    if (across < 11.2 || deep < 11 || room.top < 4.4) small.push(`${s.id}: ${room.id} is ${across} x ${deep} m with ${room.top} m over its floor, under 11.2 x 11 x 4.4`);
    if (Math.abs(s.pos[1] - room.level) > 1e-6) small.push(`${s.id}: declared at ${s.pos[1]} m, but ${room.id}'s floor is ${room.level}`);
    for (const [lx, lz] of [[-2.5, -0.7], [2.5, -0.7], [-LANE.hw, LANE.to], [LANE.hw, LANE.to], [0, APPROACH]]) {
      const [x, z] = toWorld(hp, lx, lz);
      if (plan.volumeAt(x, z) !== room.vol) small.push(`${s.id}: its plate or lane leaves ${room.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`);
    }
    shapes.add(`${room.shell}`);
  }
  if (new Set(world.sites.map(s => s.room)).size !== world.sites.length) small.push('two benches share a room');
  if (shapes.size !== world.sites.length) small.push('two rooms have the same kind of roof');
  const sizes = new Set(plan.rooms.map(r => `${(r.vol.rect.maxZ - r.vol.rect.minZ).toFixed(1)}x${r.depth}`));
  if (sizes.size !== plan.rooms.length) small.push('two rooms have the same size');
  check(small.length === 0, `${world.sites.length} benches, each in a room of its own (no two the same size or roofed alike), at least 11.2 x 11 m with 4.4 m over the plate, its plate and lane inside it`, small.join('\n         '));
  const near = [];
  for (let i = 0; i < world.sites.length; i++) for (let j = i + 1; j < world.sites.length; j++) {
    const d = dist(world.sites[i].pos, world.sites[j].pos);
    if (d < 20) near.push(`${world.sites[i].id} and ${world.sites[j].id} are ${d.toFixed(1)}u apart`);
  }
  check(near.length === 0, 'no two benches are within 20 m of each other', near.join('; '));
  const b = plan.bounds;
  check(b.minX >= -WALK + 4 && b.maxX <= WALK - 4 && b.minZ >= -WALK + 4 && b.maxZ <= WALK - 4, `the walk stands inside the stage's square (x ${b.minX} to ${b.maxX}, z ${b.minZ} to ${b.maxZ})`, 'the walk reaches past the stage\'s bound');
  // THE TERRACES: five walk levels 5.5 m apart; every wall higher than a step.
  const steps = LEVEL.slice(0, 5).map((v, i, a) => (i ? a[i - 1] - v : null)).filter(v => v !== null);
  check(steps.length === 4 && steps.every(v => Math.abs(v - 5.5) < 1e-6), `five terraces, ${LEVEL.slice(0, 5).join(', ')} m: each wall 5.5 m`, `the terraces step by ${steps.join(', ')}`);
}

/* -------------------------------------------------------------------- sites */

const chart = readFileSync(join(root, 'src/learn/worlds/unit08-equilibrium.js'), 'utf8');
const chartQuests = [...chart.matchAll(/id:\s*'((?:q\d+|boss)-[a-z]+)',\s*title:\s*["']([^"']+)["'][\s\S]*?status:\s*'(\w+)'/g)].map(m => ({ id: m[1], title: m[2], status: m[3] }));
const PLAN_QUESTS = ['q1-both', 'q2-k', 'q3-q', 'q4-properties', 'q5-ice', 'q6-lean', 'q7-dissolve', 'q8-free', 'q9-slope', 'q10-pressure', 'q11-select'];
{
  const siteQuests = world.sites.map(s => s.questId);
  check(world.sites.length === 11 && PLAN_QUESTS.every((q, i) => siteQuests[i] === q), 'eleven sites, one per bench of the plan, in teaching order', `sites name ${siteQuests.join(', ')}`);
  const missing = chartQuests.filter(q => !q.id.startsWith('boss') && !siteQuests.includes(q.id));
  check(missing.length === 0, 'every charted bench has a host on the ground, live or not', `charted benches with no site: ${missing.map(q => q.id).join(', ')}`);
  const invented = siteQuests.filter(q => !PLAN_QUESTS.includes(q));
  check(invented.length === 0, 'every site names a quest the plan declares', `sites naming quests that do not exist: ${invented.join(', ')}`);
  const stale = world.sites.filter(s => s.built !== existsSync(join(root, 'src/learn/quests/unit08', `${s.questId}.js`)));
  check(stale.length === 0, 'a site is built exactly when its quest has a module (rerun tools/gen-teeter-layout.mjs when one lands)', `sites whose built flag disagrees with src/learn/quests/unit08: ${stale.map(s => s.id).join(', ')}`);
  const stateless = chartQuests.filter(q => q.status === 'live' && !q.id.startsWith('boss') && !world.sites.find(s => s.questId === q.id)?.built);
  check(stateless.length === 0, 'every live chart quest has its site built', `live quests whose site is sealed: ${stateless.map(q => q.id).join(', ')}`);

  const stem = w => w.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
  const off = [];
  for (const s of world.sites) {
    const hp = HOST_PLAN[s.id];
    const title = chartQuests.find(x => x.id === s.questId)?.title || hp.title;
    const prefix = `Bench ${s.stage} - `;
    if (!s.label.startsWith(prefix)) { off.push(`${s.id} reads "${s.label}", which does not start "${prefix}"`); continue; }
    const words = s.label.slice(prefix.length).split(/\s+/).map(stem).filter(w => w.length >= 1);
    const have = new Set(title.split(/\s+/).map(stem));
    if (!words.some(w => have.has(w))) off.push(`${s.id} reads "${s.label}", which shares no word with "${title}"`);
    if (s.label.split(/\s+/).length > 6) off.push(`${s.id}: "${s.label}" is longer than six words`);
  }
  check(off.length === 0, 'every site label names its bench by what it teaches, in six words or fewer', off.join('\n         '));
  const stages = world.sites.map(s => s.stage);
  check(new Set(stages).size === stages.length && stages.every((v, i) => v === i + 1), 'site stage numbers run 1 to 11', 'site stage numbers are out of order');
  const badA = world.sites.filter(s => { const d = dist(s.pos, s.approachPos); return d < 1.5 || d > 8; });
  check(badA.length === 0, 'every site has a usable approach mark', `approach marks out of range: ${badA.map(s => s.id).join(', ')}`);
  // Bench order is the walk's order (the two olympiad benches past the ninth stand north of it, on terraces already passed): down the stair terrace by terrace, and along each dike away from the stair.
  const order = world.sites.slice(0, 9).map(s => { const r = plan.roomById.get(s.room); return r.wall * 1000 + (STAIR.z0 - (r.door.rect.minZ + r.door.rect.maxZ) / 2); });
  check(order.every((v, i) => i === 0 || v > order[i - 1]), 'the nine benches stand in bench order down the stair and along each dike', `bench order and walk order differ: ${order.map(v => v.toFixed(0)).join(', ')}`);
}

/* -------------------------------------------------------------- tier parity, words, spawn */

{
  const t4Only = world.landmarks.filter(l => l.minTier === 'T4');
  check(t4Only.length === 0, 'every landmark is built at T3 as at T4: no ground or lamp depends on decoration', `${t4Only.length} landmarks are T4 only`);
  const blocked = [];
  for (const s of world.sites) for (const l of world.landmarks) if (dist(s.approachPos, l.pos) < l.radius + 0.5) blocked.push(`${s.id}'s approach is blocked by ${l.asset}`);
  check(blocked.length === 0, 'no landmark stands on a bench\'s approach mark', blocked.join('\n         '));
  check(world.sites.every(s => world.t2?.stillCamera?.[s.id]), 'every site has a still framing for the baked tier', 'a site has no T2 still camera');
  const offStill = world.sites.filter(s => { const c = world.t2.stillCamera[s.id]; return plan.volumeAt(c.pos[0], c.pos[2])?.id !== s.room || Math.abs(c.pos[1] - (s.pos[1] + 1.6)) > 0.01; });
  check(offStill.length === 0, 'every still stands in its bench\'s own room, at the eye, on its floor', `stills out of their rooms: ${offStill.map(s => s.id).join(', ')}`);
  check(world.t1?.siteOrder?.join() === world.sites.map(s => s.id).join(), 'the list tier keeps the benches in order', 'the T1 site order is out of step');

  const strings = [world.name, world.place, world.oneLine, ...world.sites.map(s => s.label)];
  check(!strings.some(s => /\p{Extended_Pictographic}/u.test(s)), 'the world is emoji-free', 'emoji in a player-facing string');
  const lettered = ['teeter.js', 'teeter/terrain.js', 'teeter/stations.js', 'teeter/plant.js', 'teeter/terrace-plan.js', 'teeter/assembly.js', 'teeter/aqueduct.js', 'teeter/thornworks.js', 'teeter/incline.js', 'teeter/mills.js', 'teeter/cascade.js', 'teeter/dressing.js', 'teeter/valley.js', 'teeter/fittings.js'].filter(f => /placard\s*\(/.test(readFileSync(join(root, 'src/three', f), 'utf8')));
  check(lettered.length === 0, 'no sign stands on the terraces (no module letters a placard)', `placards in: ${lettered.join(', ')}`);

  const sp = world.spawn.pos;
  const inProp = world.landmarks.find(l => l.asset !== 'landing-pad' && dist(sp, l.pos) < l.radius + 0.5);
  check(!inProp && plan.volumeAt(sp[0], sp[2])?.id === 'shelf' && Math.abs(sp[1] - (LEVEL[0] + 1.6)) < 1e-6, 'the player spawns on the top shelf, at the eye, inside nothing', `spawn is inside ${inProp?.asset || 'something other than the shelf'}`);
  const nearest = Math.min(...world.sites.map(s => dist(sp, s.pos)));
  check(nearest < 60, `the first bench is ${nearest.toFixed(0)} m from the spawn`, `the nearest bench is ${nearest.toFixed(0)} m away: too far to find`);
  check(world.landmarks.some(l => l.asset === 'landing-pad'), 'the Avalon has a pad to land on', 'no landing-pad landmark');
}

/* ------------------------------------------------ the boss's ground agrees */

{
  const src = readFileSync(join(root, 'src/learn/engine/boss-arena.js'), 'utf8');
  const m = src.match(/'boss-tipper':\s*\{([\s\S]*?)\}/);
  const num = re => (m?.[1].match(re)?.[1] || '').split(',').map(Number);
  const player = num(/playerPos:\s*\[([^\]]+)\]/), boss = num(/bossPos:\s*\[([^\]]+)\]/);
  const worldId = m?.[1].match(/worldId:\s*'(\w+)'/)?.[1];
  const same = (a, b) => a.length === 3 && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  check(Boolean(m) && worldId === 'unit08' && same(player, world.arena.player) && same(boss, world.arena.boss) && same(boss, ARENA.boss),
    `the Tipper is fought where the world keeps its ground open (${world.arena.boss.join(', ')})`,
    `boss-arena.js puts the Tipper at ${boss.join(',')} / player ${player.join(',')}, but the world opens ${world.arena.boss.join(',')} / ${world.arena.player.join(',')}`);
}

/* --------------------------------------------- the world as it is built */

{
  const { installDomShim } = await import('./lib/dom-shim.mjs');
  // The bench checks run above stub a bare `document`/`window` for themselves; the world needs the real canvas shim.
  delete globalThis.document;
  delete globalThis.window;
  installDomShim({ tier: 'T4' });
  const THREE = await import('three');
  const { findOverlaps, collectBoxes, findBayIntrusions } = await import('./lib/overlap.mjs');
  const SHAPE = await import('./lib/world-shape-checks.mjs');
  const { consolidateStatic } = await import('../src/three/materials/pbr-kit.js');
  const { TeeterWorld } = await import('../src/three/teeter.js');
  const { PUMP, PUMP_GLAND } = await import('../src/three/teeter/plant.js');

  let built = null;
  try { built = new TeeterWorld(null); } catch (err) { fail(`TeeterWorld threw while building: ${err.stack || err.message}`); }

  if (built) {
    let meshes = 0;
    built.scene.traverse(o => { if (o.isMesh) meshes++; });
    check(meshes > 250, `the world builds — ${meshes} meshes`, `only ${meshes} meshes were built: something failed silently`);
    const kinds = new Set(built.landmarkNodes.map(n => n.lm.asset));
    check(world.landmarks.every(l => kinds.has(l.asset)), `every declared landmark kind is built (${[...kinds].join(', ')})`, 'a declared landmark was not built');

    built.terrainMesh.geometry.computeBoundingBox();
    const tb = built.terrainMesh.geometry.boundingBox;
    const r = Math.min(-tb.min.x, tb.max.x, -tb.min.z, tb.max.z);
    check(r > 800, `the ground runs ${Math.round(r)} m to the horizon`, `the ground ends ${Math.round(r)} m out: there is an edge to fall off the world`);
    // The hill rises behind the shelf and the spurs close the valley's head; the valley lies under the drying floor.
    {
      const east = built.getTerrainHeight(220, 10) - LEVEL[0], north = built.getTerrainHeight(0, -200) - LEVEL[2], valley = built.getTerrainHeight(-300, 0);
      check(east > 30 && north > 25 && valley < LEVEL[4] - 15, `the hill stands ${east.toFixed(0)} m over the shelf, the north spur ${north.toFixed(0)} m over the terraces, the valley ${(-valley).toFixed(0)} m under the drying floor`, `the land round the terraces is wrong: hill ${east.toFixed(1)}, spur ${north.toFixed(1)}, valley ${valley.toFixed(1)}`);
    }

    {
      const eye = new THREE.Vector3(SPAWN[0], SPAWN[1], SPAWN[2]);
      let threw = null;
      try { for (let f = 0; f < 12; f++) built.update(1 / 60, eye); } catch (err) { threw = err; }
      check(!threw && built.sky.position.distanceTo(eye) < 1e-6, 'a frame updates with the eye handed in as a position, and the sky follows it', `update(delta, cameraPos) failed: ${threw?.message || 'the sky did not follow'}`);
    }

    const hits = findOverlaps(built.scene, { tolerance: 0.06, label: owner => owner.name || `${owner.type}#${owner.id}` });
    const pairs = new Map();
    for (const h of hits) {
      const key = [h.a, h.b].sort().join(' <-> ');
      if (!pairs.has(key) || pairs.get(key).depth < h.depth) pairs.set(key, h);
    }
    check(pairs.size === 0, `no two bodies share space — ${meshes} meshes measured`,
      `bodies occupy the same space:\n${[...pairs.entries()].slice(0, 16).map(([k, h]) => `         ${h.depth.toFixed(2)}m  ${k}  at ${h.at.join(', ')}`).join('\n')}`);

    /* NOTHING IS BURIED. */
    {
      const { relief } = await import('../src/three/teeter/terrain.js');
      const buried = [];
      const EXEMPT = new Set(['ground', 'ambient']);
      const tagOf = o => { for (let n = o; n; n = n.parent) if (n.userData?.phys) return n.userData.phys; return null; };
      const ownerName = o => { let n = o; while (n.parent && n.parent !== built.scene) n = n.parent; return n.name || n.type; };
      const test = (box, o) => {
        if (box.isEmpty() || box.getSize(new THREE.Vector3()).lengthSq() < 1e-8) return;
        const c = box.getCenter(new THREE.Vector3());
        // Beyond the shelf the drawn hill is carved (the cascade's gully), below the height the walk would use there.
        const ground = Math.min(built.getTerrainHeight(c.x, c.z), land(c.x, c.z) + relief(c.x, c.z));
        if (box.max.y < ground - 0.3 && buried.length < 10) buried.push(`${ownerName(o)}: a part at (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}) tops out at ${box.max.y.toFixed(2)}u, under ground at ${ground.toFixed(2)}u`);
      };
      built.scene.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || EXEMPT.has(tagOf(o))) return;
        if (o.userData.partBoxes?.length) { for (const pb of o.userData.partBoxes) test(pb.clone().applyMatrix4(o.matrixWorld), o); return; }
        if (o.parent?.userData?.partBoxes?.length && o.userData.ownGeometry) { for (const pb of o.parent.userData.partBoxes) test(pb.clone().applyMatrix4(o.parent.matrixWorld), o); return; }
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        test(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), o);
      });
      check(buried.length === 0, 'no body is buried under the floor it stands on', `bodies buried under the ground:\n         ${buried.join('\n         ')}`);
    }

    /* NOTHING HANGS IN THE AIR (a part a hand from a terrace wall is bolted to it): from every part of the great works a chain of touching parts reaches the drawn ground or a wall. */
    {
      const { relief } = await import('../src/three/teeter/terrain.js');
      const WORKS = /^(aqueduct|thorn-works|incline|sail-mills?|dressing|spring|flowstone)/;
      const parts = [];
      built.scene.updateMatrixWorld(true);
      for (const top of built.scene.children) top.traverse(o => {
        if (!o.userData.partBoxes?.length) return;
        const works = WORKS.test(top.name);
        if (!works && top.name !== 'terraces') return;
        for (const pb of o.userData.partBoxes) parts.push({ box: pb.clone().applyMatrix4(o.matrixWorld).expandByScalar(0.06), name: top.name, held: !works });
      });
      const up = parts.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
      const grid = new Map(), CELL = 6;
      parts.forEach((p, i) => {
        const b = p.box;
        if (!p.held) for (const x of [b.min.x - 0.2, b.min.x, (b.min.x + b.max.x) / 2, b.max.x, b.max.x + 1.1]) for (const z of [b.min.z, (b.min.z + b.max.z) / 2, b.max.z]) if (b.min.y <= Math.max(built.getTerrainHeight(x, z), land(x, z)) + relief(x, z) + 0.06) p.held = true;
        for (let gx = Math.floor(b.min.x / CELL); gx <= Math.floor(b.max.x / CELL); gx++) for (let gz = Math.floor(b.min.z / CELL); gz <= Math.floor(b.max.z / CELL); gz++) {
          const k = `${gx},${gz}`;
          if (!grid.has(k)) grid.set(k, []);
          for (const q of grid.get(k)) if (parts[q].box.intersectsBox(b)) up[find(q)] = find(i);
          grid.get(k).push(i);
        }
      });
      const held = new Set(parts.map((p, i) => (p.held ? find(i) : -1)));
      const loose = new Map();
      parts.forEach((p, i) => { const r = find(i); if (!held.has(r) && !loose.has(r)) loose.set(r, `${p.name}: a part at (${p.box.getCenter(new THREE.Vector3()).toArray().map(v => v.toFixed(1)).join(', ')}) touches nothing that stands on the ground`); });
      check(parts.length > 500 && loose.size === 0, `nothing hangs in the air: ${parts.length} parts of the great works, each held up from the ground`, `${parts.length} parts, ${loose.size} loose:\n         ${[...loose.values()].slice(0, 30).join('\n         ')}`);
    }

    /* THE AVALON'S BERTH. The landing is solved from the walk's colliders, which know nothing of what is overhead or drawn without one. */
    {
      const X = await import('../src/three/ship-exterior.js');
      const { MysterySite } = await import('../src/three/mystery/site.js');
      const w = new TeeterWorld(null);
      for (const c of new MysterySite(w, 'teeter').colliders) w.colliders.push(c);
      const L = X.solveLanding(w, X.landingPrefsFor(w)), pad = w.data.landmarks.find(l => l.asset === 'landing-pad').pos;
      check(Math.hypot(L.x - pad[0], L.z - pad[2]) < 14, `the Avalon lands on its pad's side of the shelf (${L.x.toFixed(1)}, ${L.z.toFixed(1)})`, `something with a collider has pushed the landing to (${L.x.toFixed(1)}, ${L.z.toFixed(1)}), ${Math.hypot(L.x - pad[0], L.z - pad[2]).toFixed(0)} m from the pad`);
      const hull = X.shipWorldColliders(L).filter(b => b.minX !== undefined).map(b => new THREE.Box3(new THREE.Vector3(b.minX, LEVEL[0] + 0.4, b.minZ), new THREE.Vector3(b.maxX, LEVEL[0] + 9, b.maxZ)));
      const met = [];
      built.scene.traverse(o => { if (o.userData.partBoxes?.length) for (const pb of o.userData.partBoxes) { const b = pb.clone().applyMatrix4(o.matrixWorld); if (hull.some(h => h.intersectsBox(b)) && met.length < 8) met.push(`${o.name || o.parent?.name} at (${b.getCenter(new THREE.Vector3()).toArray().map(v => v.toFixed(1)).join(', ')})`); } });
      check(hull.length > 0 && met.length === 0, 'nothing of the works stands in the parked ship', `drawn through the parked ship: ${met.join('; ')}`);
    }

    /* A HOUSE'S ROOF IS IN DAYLIGHT: no cover box (which takes the sky's light away) reaches its tiles. */
    {
      const dark = [];
      const cover = plan.coverSpec().boxes;
      for (const r of ROOMS.filter(q => q.ridge)) {
        const v = plan.roomById.get(r.id).vol.rect, L = LEVEL[r.wall], mid = (v.minZ + v.maxZ) / 2;
        // The roof's underside over a point (`roofUnder` in stations.js), which its tiles lie on.
        const under = (x, z) => (r.shell === 'gable'
          ? r.ridge - (r.ridge - r.top) * Math.abs(z - mid) / ((v.maxZ - v.minZ) / 2 + 1)
          : r.top + (r.ridge - r.top) * ((x - (v.minX - WALL_T - 0.4)) / (v.maxX + 1 - (v.minX - WALL_T - 0.4)))) + L + 0.05;
        const over = cover.filter(b => b.id.startsWith(r.id));
        if (over.length < 2) dark.push(`${r.id}: no cover box of its own`);
        for (const b of over) for (const x of [b.min[0], b.max[0]]) for (const z of [b.min[2], b.max[2]]) if (b.max[1] > under(x, z) + 0.12) dark.push(`${b.id} stands ${(b.max[1] - under(x, z)).toFixed(2)} m through ${r.id}'s roof at (${x.toFixed(1)}, ${z.toFixed(1)})`);
      }
      check(dark.length === 0, 'no cover box reaches a house\'s tiles', dark.join('; '));
    }

    /* ONLY LAMPS ARE LIT. */
    const lampAt = built.lamps.map(m => m.getWorldPosition(new THREE.Vector3()));
    {
      const lit = new Set();
      const opaqueNoDepth = new Set();
      built.scene.traverse(o => {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m && m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0) lit.add(m);
          if (m && !m.transparent && m.depthWrite === false && o !== built.sky) opaqueNoDepth.add(m);
        }
      });
      const strangers = [...lit].filter(m => m !== built.M.lantern);
      check(strangers.length === 0, `${lit.size} emissive material(s): the lamps' filament; nothing else on the terraces is lit`, `${strangers.length} emissive material(s) that are not a lamp's filament`);
      let realLights = 0;
      built.scene.traverse(o => { if (o.isPointLight || o.isSpotLight) realLights++; });
      check(realLights === 3 && built.lamps.length >= 30, `${built.lamps.length} lamps share ${realLights} real lights`, `${built.lamps.length} lamps and ${realLights} real lights: the lamp pool is not what keeps the frame cheap`);
      check(opaqueNoDepth.size === 0, 'no opaque material leaves the depth buffer unwritten', `${opaqueNoDepth.size} opaque material(s) set depthWrite false`);
      check(built.M.panWater.transparent && !built.M.panWater.emissive.getHex(), 'the brine is translucent and not lit', 'the brine is solid or lit');
    }

    /* EVERY SITE FACES ITS DOOR, and its bench deploys onto a real plate. */
    for (const site of world.sites) {
      const anchor = built.benchAnchor(site.questId);
      check(Boolean(anchor), `${site.id}: the bench reports a working surface`, `${site.id} has no bench anchor to deploy onto`);
      if (!anchor) continue;
      const want = Math.atan2(site.approachPos[0] - site.pos[0], site.approachPos[2] - site.pos[2]);
      const diff = Math.abs(Math.atan2(Math.sin(anchor.rotationY - want), Math.cos(anchor.rotationY - want)));
      check(diff < 0.01, `${site.id}: faces its door, where the player walks in`, `${site.id}: faces ${anchor.rotationY.toFixed(2)} rad, but its approach is at ${want.toFixed(2)}`);
      const ground = built.getTerrainHeight(anchor.position[0], anchor.position[2]);
      check(Math.abs(anchor.topY - (ground + 0.995)) < 0.05 && Math.abs(ground - site.pos[1]) < 0.001, `${site.id}: the plate is at ${anchor.topY.toFixed(2)}u, on ${site.room}'s floor at ${ground.toFixed(2)}u`, `${site.id}: bench top at ${anchor.topY.toFixed(2)}, but the floor under it is ${ground.toFixed(2)}`);
      check(Boolean(anchor.dormant), `${site.id}: the cased instrument can be opened`, `${site.id}: no dormant cabinet, so deploying would draw two instruments in one place`);
      built.setBenchDeployed(site.questId, true); built.setBenchDeployed(site.questId, false);
      built.setSiteComplete(site.questId, true); built.setSiteComplete(site.questId, false);
    }

    /* A TABLE IS WORKED BY ITS LAMP: a lamp over every plate, and at least two in every room. */
    {
      const bad = [];
      for (const site of world.sites) {
        const g = built.siteMarkers.get(site.questId).group;
        g.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
        const over = lampAt.some(q => { const p = q.clone().applyMatrix4(inv); return Math.abs(p.x) < 2.4 && p.z > -1.4 && p.z < 1.0 && p.y > 2.4 && p.y < 4.2; });
        if (!over) bad.push(`${site.id}: no lamp hangs over the plate`);
        const inRoom = lampAt.filter(q => plan.volumeAt(q.x, q.z)?.id === site.room).length;
        if (inRoom < 2) bad.push(`${site.id}: ${site.room} has ${inRoom} lamp(s) of its own`);
      }
      check(bad.length === 0, `every one of the ${world.sites.length} plates has a lamp over it, and its room at least two`, bad.join('\n         '));
    }

    /* THE WALK. Flood the ground from the spawn against the real colliders, with the player's own radius. */
    const walk = SHAPE.flood(built, { bound: WALK });
    check(walk.ledges.length === 0, `${walk.reached} cells of ground are walkable, and none of them drops off a ledge`, `the player can walk off a drop:\n         ${walk.ledges.join('\n         ')}`);
    for (const site of world.sites) check(walk.reachable(site.approachPos[0], site.approachPos[2], 1.2), `${site.id}: a player can walk from the spawn to the bench's approach`, `${site.id}: its approach mark is sealed off from the spawn`);
    {
      const hs = walk.cells.map(c => c[2]);
      const lo = Math.min(...hs), hi = Math.max(...hs);
      check(lo >= LEVEL[4] - 0.01 && hi <= LEVEL[0] + 0.2, `the walk runs from ${lo.toFixed(2)} to ${hi.toFixed(2)} m: the drying floor to the shelf (and the pad's plate), nothing above or below`, `walkable ground at ${lo.toFixed(2)} to ${hi.toFixed(2)} m, outside the terraces' levels`);
      const off = walk.cells.filter(c => !plan.volumeAt(c[0], c[1]));
      check(off.length === 0, `every reachable cell is on the walk: no pan, no wall top, no roof, no hill can be stood on (the walk's walls are ${built.edgeColliders.length} colliders)`, `${off.length} reachable cell(s) off the walk, first at (${off[0]?.[0]}, ${off[0]?.[1]})`);
      const wet = walk.cells.filter(c => plan.pans().some(p => c[0] > p.minX && c[0] < p.maxX && c[1] > p.minZ && c[1] < p.maxZ && c[2] > p.level - 1));
      check(wet.length === 0, `no reachable cell is in any of the ${plan.pans().length} pans: brine is never waded`, `${wet.length} reachable cells are in a pan, first at (${wet[0]?.[0]}, ${wet[0]?.[1]})`);
      const lost = plan.rooms.filter(r => !walk.reachable((r.vol.rect.minX + r.vol.rect.maxX) / 2, (r.vol.rect.minZ + r.vol.rect.maxZ) / 2, 4));
      check(lost.length === 0, `all ${plan.rooms.length} rooms are reached on foot`, `rooms nobody can walk into: ${lost.map(v => v.id).join(', ')}`);
    }
    const pad = world.landmarks.find(l => l.asset === 'landing-pad');
    check(walk.reachable(pad.pos[0], pad.pos[2], 6), 'the landing pad is joined to the rest of the ground', 'the landing pad is walled off from the spawn');

    /* THE BRINE: one sheet over every pan, at the brine's level. */
    {
      const sheets = built.scene.getObjectByName('teeter-brine').children, pans = plan.pans(), off = [];
      for (const m of sheets) { const k = Number(m.name.split('@')[1]), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - (plan.LEVEL?.[k] ?? pans.find(q => q.terrace === k).level) - PAN.water) > 1e-3) { off.push(m.name); break; } }
      check(!off.length && sheets.length === new Set(pans.map(p => p.terrace)).size && sheets.every(m => m.userData.phys === 'ambient'), `${pans.length} pans, their brine ${-PAN.water} m under each terrace`, `brine off its level or missing: ${off.join(', ') || sheets.length}`);
    }

    /* A HOST STANDS INSIDE ITS OWN ROOM, under its roof, and furnishes it: its machinery reaches both side walls and the back. */
    {
      const off = [];
      for (const site of world.sites) {
        const marker = built.siteMarkers.get(site.questId);
        const p = HOST_PLAN[site.id];
        if (!marker || !p) { off.push(`${site.id}: no host group`); continue; }
        const g = marker.group;
        g.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
        const room = plan.roomById.get(p.room);
        const total = new THREE.Box3();
        let through = null;
        g.traverse(o => {
          if (!o.isMesh || !o.geometry) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          const bx = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
          total.union(bx);
          const roofTop = room.level + (room.shell === 'gable' || room.shell === 'mono' ? room.ridge : room.top + 0.45);
          if (bx.max.y + g.position.y > roofTop + 0.05 && !through) through = `${o.name || 'a part'} reaches ${(bx.max.y).toFixed(2)} m over the floor, through its roof`;
        });
        const [x0, x1, z0, z1] = hostExtent(p);
        let touched = 0;
        for (const [name, got, want, dir] of [['left', total.min.x, x0, -1], ['right', total.max.x, x1, 1], ['back', total.min.z, z0, -1], ['door', total.max.z, z1, 1]]) {
          // `hostExtent` stops at the walls' colliders, WALL_IN clear of the stone: a broom may lean on the stone itself.
          if (dir * (got - want) > WALL_IN) off.push(`${site.id} (${p.room}) stands ${(dir * (got - want)).toFixed(2)} m past its ${name}`);
          if (name !== 'door' && dir * (want - got) < 2.5) touched++;
        }
        if (touched < 3) off.push(`${site.id} (${p.room}) reaches only ${touched} of its room's three walls: the room is not furnished, the bench is standing in it`);
        if (through) off.push(`${site.id}: ${through}`);
      }
      check(off.length === 0, 'every host stands inside its own room, under its roof, and reaches both side walls and the back', `hosts out of step with their rooms:\n         ${off.join('\n         ')}`);
    }

    /* THE LEVEL FLOOR UNDER EVERY HOST AND ITS LANE. */
    {
      const bad = [];
      for (const site of world.sites) {
        const p = HOST_PLAN[site.id];
        const [x0, x1, z0, z1] = hostExtent(p);
        const hs = [];
        for (let lx = x0 + 0.1; lx <= x1 - 0.1; lx += 1.0) for (let lz = z0 + 0.1; lz <= z1 - 0.1; lz += 1.0) hs.push(built.getTerrainHeight(...toWorld(p, lx, lz)));
        const spread = Math.max(...hs) - Math.min(...hs);
        if (spread > 0.01) bad.push(`${site.id}: the floor of its room varies by ${spread.toFixed(2)} m`);
      }
      check(bad.length === 0, 'the floor of every room is level, wall to wall and out to its door', bad.join('\n         '));
    }

    /* THE TIPPER'S GROUND. */
    {
      const A = world.arena;
      check(walk.reachable(A.player[0], A.player[2], 1.0) && walk.reachable(A.boss[0], A.boss[2], 1.0), "the Tipper's ground and the player's mark in front of it are walkable", "the boss's ground is sealed off");
      let clear = true;
      for (let a = 0; a < 16; a++) {
        const x = A.boss[0] + Math.cos(a / 16 * Math.PI * 2) * 7, z = A.boss[2] + Math.sin(a / 16 * Math.PI * 2) * 7;
        for (let t = 0; t <= 1; t += 0.1) if (walk.blocked(A.boss[0] + (x - A.boss[0]) * t, A.boss[2] + (z - A.boss[2]) * t)) clear = false;
      }
      check(clear, 'seven metres all round the Tipper are open floor', 'something stands within seven metres of the Tipper');
      const heights = [];
      for (let dx = -7; dx <= 7; dx += 1) for (let dz = -7; dz <= 7; dz += 1) heights.push(built.getTerrainHeight(A.boss[0] + dx, A.boss[2] + dz));
      check(plan.volumeAt(A.boss[0], A.boss[2])?.id === 'floor' && plan.volumeAt(A.player[0], A.player[2])?.id === 'floor' && Math.max(...heights) - Math.min(...heights) < 1e-6,
        'the Tipper is fought on the drying floor, level for seven metres round', 'the arena is not on the drying floor, or not level');
      const bodies = SHAPE.bodiesOf(built);
      const ray = new THREE.Raycaster();
      const from = new THREE.Vector3(A.player[0], A.player[1], A.player[2]);
      const to = new THREE.Vector3(A.boss[0], A.boss[1] + 3, A.boss[2]);
      ray.set(from, to.clone().sub(from).normalize());
      ray.far = from.distanceTo(to) - 1;
      check(ray.intersectObjects(bodies, false).length === 0, 'nothing stands between the player\'s mark and the Tipper', 'something blocks the view of the Tipper');
    }

    /* WHAT MOVES KEEPS TOGETHER: the pump over room 6 works its rod down the shaft, never into the barrel. */
    {
      const pump = built.scene.getObjectByName('pump-shaft');
      const r6 = ROOMS.find(r => r.shaft);
      let lo = Infinity, hi = -Infinity;
      for (let t = 0; t < PUMP.period; t += 0.05) {
        pump.userData.pump.set(PUMP.tip * Math.sin((t / PUMP.period) * Math.PI * 2));
        pump.updateMatrixWorld(true);
        const box = new THREE.Box3();
        const rod = pump.children.find(c => c.isGroup && c.children.some(m => m.geometry?.parameters?.radiusTop === 0.045));
        box.setFromObject(rod);
        lo = Math.min(lo, box.min.y); hi = Math.max(hi, box.max.y);
      }
      const gland = LEVEL[r6.wall] + PUMP_GLAND;
      check(lo >= gland + 0.04 && lo <= gland + 0.12 && hi > LEVEL[r6.wall - 1], `the pump's rod works ${(lo - gland).toFixed(2)} m over the barrel's gland at the bottom of its stroke and up out of the shaft at the top`, `the rod's stroke runs ${lo.toFixed(2)} to ${hi.toFixed(2)}, the gland is at ${gland.toFixed(2)}`);
      check(built.movers.length >= 6, `${built.movers.length} things move: the pumps, the mills, the wheel, the cars and their sheaves, the balance, the clock, the flywheel, the trough, the falls`, `only ${built.movers.length} movers`);
    }

    /* EVERY BENCH HOST HOLDS THE BAY, and the leaned-in view from each (plan bench-tabletop.md section 2.6). */
    {
      const BAY = await import('../src/three/bench-bay.js');
      const { planLeanIn, PLATE_ZONE } = await import('../src/learn/engine/lean.js');
      const { sightBlockers, behindCover } = await import('./lib/lean-check.mjs');
      const VIEWPORTS = [['ultrawide', 2560, 1080], ['16:9', 1920, 1080], ['16:10', 1680, 1050], ['3:2', 1440, 960], ['4:3', 1280, 960], ['phone landscape', 812, 375], ['small phone', 667, 375]];
      const proto = TeeterWorld.prototype;
      const baked = proto.bakeStatics;
      proto.bakeStatics = function () { /* bodies stay identifiable for this check */ };
      let w;
      try { w = new TeeterWorld(null); } finally { proto.bakeStatics = baked; }
      w.scene.updateMatrixWorld(true);
      const volumes = BAY.bayBoxes();
      const lift = BAY.PLATE_TOP - 0.895;
      const poses = VIEWPORTS.map(([name, vw, vh]) => [name, vw, vh, planLeanIn({ viewport: { w: vw, h: vh } })]);
      const problems = [];
      let rays = 0;
      for (const [questId, anchor] of w.benchAnchors) {
        const node = new THREE.Group();
        node.position.set(anchor.position[0], anchor.topY - BAY.PLATE_TOP, anchor.position[2]);
        node.rotation.y = anchor.rotationY;
        node.updateMatrixWorld(true);
        const frame = new THREE.Matrix4().copy(node.matrixWorld).invert();
        const own = anchor.dormant?.parent;
        if (!own) { problems.push(`${questId}: the anchor has no bench to exempt`); continue; }
        const bodies = collectBoxes(w.scene, { frame, skip: o => o === own });
        for (const h of findBayIntrusions(w.scene, frame, volumes, { skip: o => o === own, bodies })) problems.push(`${questId}: ${h.body} stands ${h.depth.toFixed(2)} m inside the bay's ${h.volume} volume at (${h.at.join(', ')})`);
        for (const [name, vw, vh, pose] of poses) {
          const cam = [pose.position[0], pose.position[1] + lift, pose.position[2]];
          const sb = sightBlockers(bodies, cam, PLATE_ZONE, BAY.PLATE_TOP);
          if (sb.blocked) problems.push(`${questId}: ${sb.first.name} stands between the leaned-in camera and the plate (${name})`);
          const camera = new THREE.PerspectiveCamera(55, vw / vh, 0.05, 80);
          camera.position.set(...cam);
          camera.lookAt(pose.target[0], pose.target[1] + lift, pose.target[2]);
          const bc = behindCover({ bodies, camera, plateY: BAY.PLATE_TOP, farZ: -BAY.BENCH_BAY.depth / 2, toWorld: node.matrixWorld, terrain: (x, z) => w.getTerrainHeight(x, z), safe: pose.safe });
          rays += bc.total;
          if (bc.covered < bc.total) problems.push(`${questId}: ${bc.total - bc.covered} of ${bc.total} rays past the plate reach no host and no ground (${name})`);
        }
      }
      check(problems.length === 0, `all ${w.benchAnchors.size} hosts hold the bay's volumes clear, have nothing between the camera and the plate and a host or ground behind it at ${VIEWPORTS.length} viewports (${rays} rays)`, `bay or lean-in problems:\n         ${problems.slice(0, 12).join('\n         ')}`);
      w.dispose();
    }

    /* ================================================================ THE SHAPE */
    console.log('');
    {
      const g = SHAPE.benchGround(built);
      check(g.span >= 10, `bench ground runs from ${g.lo.toFixed(2)} to ${g.hi.toFixed(2)} m: a span of ${g.span.toFixed(2)} m`, `bench ground spans only ${g.span.toFixed(2)} m (the spec holds 10)`);
      const levels = new Set(g.heights.map(h => h.toFixed(1)));
      check(levels.size >= 4, `the benches stand on ${levels.size} different levels`, `the benches stand on only ${levels.size} levels`);
      const rows = SHAPE.housing(built, THREE);
      const housed = rows.filter(r2 => r2.housed).length;
      check(housed === rows.length && rows.every(r2 => r2.closed >= 5), `${housed} of ${rows.length} benches are housed, each R5 or better (${rows.map(r2 => r2.code).join(' ')})`, `the spec holds every bench at R5 or better: ${rows.map(r2 => r2.code).join(' ')}`);
      const shared = SHAPE.sharedLayout(world);
      check(shared.length === 0, 'no bench stands on another world\'s bench coordinates', `the layout is shared with: ${shared.join(', ')}`);
      check(!SHAPE.oneCircle(world), 'the benches are not on one circle', 'every bench stands on one circle: the ring template');
      check(!SHAPE.twoColumns(world), 'the benches are not in two columns or two rows', 'the benches stand on two lines: the road template');
      const seen = SHAPE.platesInView(built, THREE, world.spawn.pos);
      check(seen.length === 0, 'no plate can be seen from the spawn', `plates in view from the spawn: ${seen.join(', ')}`);
      const others = [];
      for (const s of world.sites) {
        const v = SHAPE.platesInView(built, THREE, s.approachPos).filter(id => id !== s.id);
        if (v.length) others.push(`${s.id} sees ${v.join(', ')}`);
      }
      check(others.length === 0, 'from each bench no other bench\'s plate can be seen', others.join('; '));
      const low = SHAPE.lowBodies(built, THREE, walk.cells, { every: 3, skip: o => o === built.terrainMesh });
      check(low.length === 0, 'one floor: no reachable cell has a body less than 2.4 m over it', `bodies low over the walk:\n         ${low.join('\n         ')}`);
      const unmounted = SHAPE.floatingLamps(built, THREE);
      check(unmounted.length === 0, 'every bracket and pendant lamp meets its wall, post or roof', `floating lamps:\n         ${unmounted.join('\n         ')}`);
    }

    /* INSIDE IS COVERED. */
    {
      const spec = plan.coverSpec();
      const bad = [];
      if (!built.cover || built.cover.boxes.length !== spec.boxes.length) bad.push('the world did not set its cover mask from the plan');
      if (spec.boxes.filter(b => plan.roomById.has(b.id)).length !== plan.rooms.length) bad.push('a room has no box in the cover mask');
      for (const site of world.sites) {
        const c = built.cover.at(site.approachPos[0], site.approachPos[1], site.approachPos[2]);
        if (c.sun < 0.99 || c.sky < 0.65) bad.push(`${site.id}: at its mark the sun is ${(1 - c.sun).toFixed(2)} and the sky ${(1 - c.sky).toFixed(2)} of full`);
      }
      // Out on the dike, a few metres from each door: nothing is taken away.
      for (const r of plan.rooms) {
        const d = r.door.rect, z = (d.minZ + d.maxZ) / 2;
        const c = built.cover.at(d.minX - 3, r.level + 1.6, z);
        if (c.sun > 0 || c.sky > 0) bad.push(`${r.id}: the dike outside its door is covered`);
        // Just inside the door, on the floor, the sun comes in.
        const inside = built.cover.at(d.maxX + 0.6, r.level + 0.1, z - 0.5);
        if (inside.sun > 0.6) bad.push(`${r.id}: no sun reaches the floor inside its door`);
      }
      const sp = world.spawn.pos;
      const out = built.cover.at(sp[0], sp[1], sp[2]);
      if (out.sun > 0 || out.sky > 0) bad.push('the spawn, on the shelf, is covered');
      let unpatched = 0;
      built.scene.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial && !o.material.userData.worldCover) unpatched++; });
      if (unpatched) bad.push(`${unpatched} meshes' materials never had the cover mask`);
      check(bad.length === 0, `the sun and 0.7 of the sky are taken out of every room and passage (${spec.boxes.length} boxes); the sun comes in at each door; the dikes and the shelf keep all of it`, bad.join('\n         '));
    }

    /* THE WAY IS LED AND LIT. */
    {
      const edge = built.edgeColliders;
      const inEdge = (x, z) => edge.some(b => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
      const bad = [];
      for (const site of world.sites) {
        const way = built.routeTo(site.id, { x: world.spawn.pos[0], z: world.spawn.pos[2] });
        if (!way || way.length < 3) { bad.push(`${site.id}: the guide has no way down the terraces`); continue; }
        let off = null, dark = null;
        for (let i = 0; i < way.length - 1; i++) {
          const [ax, az] = way[i], [bx, bz] = way[i + 1];
          const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
          for (let k = 0; k <= n; k++) {
            const x = ax + (bx - ax) * (k / n), z = az + (bz - az) * (k / n);
            if (!off && (!walk.reachable(x, z, 0.5) || inEdge(x, z))) off = [x, z];
            if (!dark && !lampAt.some(q => Math.hypot(q.x - x, q.z - z) <= 12)) dark = [x, z];
          }
        }
        if (off) bad.push(`${site.id}: the guide's way leaves the walk at (${off.map(v => v.toFixed(1))})`);
        if (dark) bad.push(`${site.id}: dark at (${dark.map(v => v.toFixed(1))}): no lamp within 12 m of the way`);
        const end = way[way.length - 1];
        if (Math.hypot(end[0] - site.approachPos[0], end[1] - site.approachPos[2]) > 0.01) bad.push(`${site.id}: the way does not end at its approach mark`);
        const d = plan.roomById.get(site.room).door.rect;
        if (!way.some(p => p[0] >= d.minX - 1 && p[0] <= d.maxX + 1 && p[1] >= d.minZ && p[1] <= d.maxZ)) bad.push(`${site.id}: the way does not go in by the room's door`);
      }
      // And back: from each bench to the next, and from the last up to the shelf.
      for (let i = 0; i < world.sites.length; i++) {
        const s = world.sites[i], next = world.sites[i + 1];
        const way = next ? built.routeTo(next.id, { x: s.approachPos[0], z: s.approachPos[2] }) : built.plan.routeTo(s.approachPos[0], s.approachPos[2], SPAWN[0], SPAWN[2]);
        for (let j = 0; j < way.length - 1; j++) {
          const [ax, az] = way[j], [bx, bz] = way[j + 1];
          const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
          let off = null;
          for (let k = 0; k <= n && !off; k++) { const x = ax + (bx - ax) * (k / n), z = az + (bz - az) * (k / n); if (!walk.reachable(x, z, 0.5) || inEdge(x, z)) off = [x, z]; }
          if (off) { bad.push(`from ${s.id} ${next ? `to ${next.id}` : 'back to the shelf'}: the way leaves the walk at (${off.map(v => v.toFixed(1))})`); break; }
        }
      }
      check(bad.length === 0, 'the guide\'s way to every bench (and on to the next, and back up) stays on the walk, goes in by the room\'s door, and no metre of it is more than 12 m from a lamp', bad.join('\n         '));
    }

    /*
     * THE COST OF A VIEW. The terraces are drawn a square at a time, plain past thirty metres (`teeter/economy.js`), so what counts is not what the world holds
     * but the dearest view a player can stand in: every eighth metre of the walk, eight ways round. The scanned things are read off the disk, as a browser has them.
     */
    {
      const { piecesFromDisk } = await import('../src/three/teeter/pictures.js'); await piecesFromDisk();
      const again = new TeeterWorld(null, { drawn: true }); again.scene.updateMatrixWorld(true);
      const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 1500), eye = new THREE.Vector3(), f = new THREE.Frustum(), M4 = new THREE.Matrix4(), most = { draws: 0, tris: 0, at: '' }; let views = 0;
      for (const { rect: r } of again.plan.volumes) for (let x = r.minX + 1; x < r.maxX; x += 8) for (let z = r.minZ + 1; z < r.maxZ; z += 8) {
        eye.set(x, again.getTerrainHeight(x, z) + 1.6, z); again.showSquares(eye); const shown = [];
        again.scene.traverseVisible(o => { if (!(o.isMesh || o.isLine || o.isPoints)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); shown.push([o, (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1)]); });
        for (let h = 0; h < 8; h++, views++) {
          cam.position.copy(eye); cam.rotation.set(0.08, h * Math.PI / 4, 0, 'YXZ'); cam.updateMatrixWorld(true); f.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
          let draws = 0, tris = 0; for (const [o, t] of shown) if (!o.frustumCulled || f.intersectsObject(o)) { draws++; tris += t; }
          if (draws > most.draws) { most.draws = draws; most.at = `${x.toFixed(0)}, ${z.toFixed(0)}`; } most.tris = Math.max(most.tris, tris);
        }
      }
      const said = `the dearest of ${views} views on the walk (at ${most.at}) costs ${most.draws} draws; the heaviest ${Math.round(most.tris / 1000)}k triangles`;
      check(most.draws <= VIEW_BUDGET.draws && most.tris <= VIEW_BUDGET.tris, `${said} (the budget is ${VIEW_BUDGET.draws} and ${VIEW_BUDGET.tris / 1000}k)`, `over budget: ${said}`);
      // From inside a room the terraces outside are put away, but not what stands before its open door.
      const bad = again.plan.rooms.filter((r, i) => {
        const d = again.doors[i], z = (d.lo + d.hi) / 2; eye.set(d.inner + 4, r.level + 1.6, z); again.showSquares(eye);
        const out = again.squares.filter(q => q.rect.minX < d.at - 6 && q.rect.maxX > d.at - 25 && q.rect.minZ < z && q.rect.maxZ > z), host = [...again.siteMarkers.values()][i].group;
        return !host.visible || out.some(q => ![...q.near, ...q.far].some(o => o.visible)) || again.squares.every(q => [...q.near, ...q.far].some(o => o.visible));
      }).map(r => r.id);
      check(!bad.length, 'in every room its own fittings and what stands before its door are drawn, and the rest of the terraces are not', `drawn wrongly from ${bad.join(', ')}`);
      again.dispose();
    }
    built.dispose();
    void FACE; void WALL_T;
  }
}

/* ------------------------------------------------ the registry */

{
  const { world3dFor } = await import('../src/learn/worlds3d.js');
  const w3d = world3dFor('unit08');
  check(Boolean(w3d) && w3d.worldName === 'Teeter' && w3d.key === 'teeter', 'worlds3d.js registers unit08 as Teeter', 'unit08 is not a walkable world in worlds3d.js');
  check(w3d && world.sites.every(s => w3d.siteForQuest(s.questId)?.id === s.id), 'every quest of the plan resolves to its site, live or not', 'a quest does not resolve to its site');
  check(w3d && w3d.siteForQuest('q9-nothing') === null && w3d.siteForQuest('boss-tipper') === null, 'a quest with no site (the boss, or one not charted) resolves to null, not an error', 'siteForQuest is not tolerant of a quest with no site');
  const voyageSrc = readFileSync(join(root, 'src/three/voyage.js'), 'utf8');
  check(/key:\s*'teeter',\s*name:\s*'Teeter',\s*hash:\s*'#\/learn\/unit08'/.test(voyageSrc), 'the voyage has a destination for Teeter, landing on its Learn road', 'voyage.js has no Teeter destination');
  const stageSrc = readFileSync(join(root, 'src/three/stage.js'), 'utf8');
  check(/key === "teeter"/.test(stageSrc) && /enterTeeterScene/.test(stageSrc) && /setTeeterSiteComplete/.test(stageSrc) && /w === this\.teeterWorld/.test(stageSrc), 'stage.js builds, enters, lights and recognises Teeter', 'stage.js is missing part of Teeter');
}

console.log(failures ? `\nTEETER FAILED (${failures})` : '\nTEETER OK');
process.exit(failures ? 1 : 0);
