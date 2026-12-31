#!/usr/bin/env node
/**
 * verify:verdigris — Verdigris (unit09), Learn world 09: the acid-base planners, and the drowned fort as a place
 * (`docs/plans/verdigris-world.md` section 8). The first build's script, which held the old field of pools, is in
 * `archive/2026-11-16/site-verdigris/tools/`.
 *
 * THE PLANNERS (kept): `checkVerdigrisData` holds the pH planners (`engine/phdata.js`) to independent values; the per-bench
 * checks run in `verify:learn`.
 *
 * THE SAFETY RULES every walkable world is held to, held to this one:
 *
 *  - NO TWO THINGS OCCUPY THE SAME SPACE: the real `VerdigrisWorld` is built in Node and every pair of bodies measured
 *    (tolerance 0.06 m); nothing is buried under the floor it stands on; the landmarks' footprints are disjoint.
 *  - All eleven benches have a host, every site names a quest the chart declares, says truly whether it is built, and its
 *    label is a signpost (`Bench N - <what it teaches>`, six words at most).
 *  - Every site FACES ITS APPROACH, stands on a level floor with its lane, and its bench deploys onto a real plate under a
 *    lamp; every room has at least two lamps of its own.
 *  - THE PLAYER CAN WALK TO EVERY BENCH, to the pad and to the Leach's ground, and nowhere they should not: the ground is
 *    flood-filled from the spawn against the real colliders; no reachable cell drops off a ledge; every reachable cell is
 *    inside the walk (no water, no reed bed, no wall top, no tower, no cistern's earth bank); the water is never waded.
 *  - ONLY LAMPS ARE LIT: every emissive material is a lamp's filament; no opaque material leaves the depth buffer unwritten.
 *  - A HOST STANDS INSIDE ITS OWN ROOM, under its roof, and furnishes it; the floor under it is level.
 *  - EVERY BENCH HOST HOLDS THE BAY and the leaned-in view at seven viewports (also measured by `verify:bench`).
 *  - THE LEACH'S GROUND IS THE ONE `boss-arena.js` NAMES, on the pump stage; it is open and level, the boss in view.
 *  - What moves is counted: the swamp's skin, the pump's discharge pouring into the moat.
 *  - Every landmark is built at T3 (no reachable ground depends on T4 decoration); no player-facing string carries emoji;
 *    no sign stands in the fort.
 *
 * THE SHAPE, which replaces the checks that held the old template (two columns of hosts either side of a plank spine,
 * props inside a 100 m disc, the largest pool by the court, a lamp lane down one road). These hold the numbers the site
 * spec declares, through `tools/lib/world-shape-checks.mjs`:
 *
 *  - bench ground spans at least 6 m on at least six levels; all eleven benches are housed, each R5 or better; every room is
 *    at least 11.2 x 11 m inside with 4.4 m over the plate, no two alike in size or roof;
 *  - no bench stands on another world's bench coordinates; the benches are not on one circle and not in two columns;
 *  - NO PLATE CAN BE SEEN FROM THE SPAWN, and from each bench's mark no other plate;
 *  - ONE FLOOR: no reachable cell has a body less than 2.4 m over it;
 *  - THE BOARDWALK BRANCHES AND TURNS: no run of planks longer than 22 m; at least five junctions where three ways meet;
 *  - THE FORT: a curtain round a flooded ward, the walk crossing the moat on one bridge and entering by the gatehouse;
 *    the benches are in towers (above the water), cisterns (below it) and the gatehouse; the fog is thick;
 *  - INSIDE IS COVERED: at every bench the sun and at least 0.65 of the sky are taken away; on the boardwalks nothing is;
 *  - THE WAY IS LED AND LIT: the guide's route to every bench stays on the walk, goes in by the room's door, and no metre
 *    of it is more than 12 m from a lamp;
 *  - nothing of the great works hangs in the air, stands on the walk, leaves its plot, or stands where the ship is parked.
 *  - the world costs at most 970 draws and 2.1M triangles (566 and 900k until the great works: `docs/plans/verdigris-grand-works.md`; the two outer cisterns and their laboratory tables took it past 860 and 1.95M).
 */

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { checkVerdigrisData } from './lib/verdigris-data-checks.mjs';
import { HOST_PLAN, LANE, APPROACH, WALL_IN, hostExtent, toWorld } from '../src/three/verdigris/host-plan.js';
import { makeFortPlan, WALK, ARENA, ROOMS, SPAWN, WATER, DECK, MAX_RUN, FORT } from '../src/three/verdigris/fort-plan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const world = JSON.parse(readFileSync(join(root, 'src/three/world-data/verdigris.json'), 'utf8'));

let failures = 0;
const ok = msg => console.log(`  ok   ${msg}`);
const fail = msg => { failures++; console.log(`  FAIL ${msg}`); };
const check = (cond, okMsg, failMsg) => cond ? ok(okMsg) : fail(failMsg || okMsg);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

console.log('Verdigris data (the planners)\n');
{
  const found = checkVerdigrisData();
  check(found.length === 0, 'phdata.js agrees with every independent value', `phdata.js disagrees:\n         ${found.join('\n         ')}`);
}

console.log(`\nVerdigris — ${world.name}, ${world.place}\n`);

/* ------------------------------------------------------------ declarations */

const plan = makeFortPlan();
{
  const L = world.landmarks;
  const clashes = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const need = L[i].radius + L[j].radius, d = dist(L[i].pos, L[j].pos);
    if (d < need) clashes.push(`${L[i].asset}@[${L[i].pos[0]},${L[i].pos[2]}] and ${L[j].asset}@[${L[j].pos[0]},${L[j].pos[2]}]`);
  }
  check(clashes.length === 0, `${L.length} landmark(s), every footprint disjoint`, `landmark footprints overlap:\n         ${clashes.join('\n         ')}`);

  const p = plan.problems();
  check(p.length === 0, `the fort plan is sound: ${plan.volumes.length} volumes, ${plan.links.length} doorways, every room's door across its middle, no volume in a structure not its own`, p.join('\n         '));
  const stale = world.fort?.rooms?.length !== ROOMS.length || world.fort.rooms.some((r, i) => r.id !== ROOMS[i].id || JSON.stringify(r.rect) !== JSON.stringify(plan.rooms[i].vol.rect))
    || world.fort.volumes.length !== plan.volumes.length;
  check(!stale, 'world-data/verdigris.json is in step with fort-plan.js', 'world-data/verdigris.json is out of step with fort-plan.js: run tools/gen-verdigris-layout.mjs');

  const small = [];
  const shells = new Set(), sizes = new Set();
  for (const s of world.sites) {
    const hp = HOST_PLAN[s.id];
    if (!hp || hp.structure !== s.structure || hp.questId !== s.questId || hp.room !== s.room || hp.label !== s.label) { small.push(`${s.id}: the host plan names a different structure, quest, label or room than the layout`); continue; }
    const room = plan.roomById.get(hp.room);
    const r = room.vol.rect;
    const across = room.face.endsWith('x') ? r.maxZ - r.minZ : r.maxX - r.minX, deep = room.face.endsWith('x') ? r.maxX - r.minX : r.maxZ - r.minZ;
    if (across < 11.2 || deep < 11 || room.top < 4.4) small.push(`${s.id}: ${room.id} is ${across} x ${deep} m with ${room.top} m over its floor, under 11.2 x 11 x 4.4`);
    if (Math.abs(s.pos[1] - room.level) > 1e-6) small.push(`${s.id}: declared at ${s.pos[1]} m, but ${room.id}'s floor is ${room.level}`);
    for (const [lx, lz] of [[-2.5, -0.7], [2.5, -0.7], [-LANE.hw, LANE.to], [LANE.hw, LANE.to], [0, APPROACH]]) {
      const [x, z] = toWorld(hp, lx, lz);
      if (plan.volumeAt(x, z) !== room.vol) small.push(`${s.id}: its plate or lane leaves ${room.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`);
    }
    shells.add(room.shell);
    sizes.add(`${across.toFixed(1)}x${deep.toFixed(1)}@${room.level}`);
  }
  if (new Set(world.sites.map(s => s.room)).size !== world.sites.length) small.push('two benches share a room');
  if (shells.size !== world.sites.length) small.push('two rooms have the same kind of roof');
  if (sizes.size !== world.sites.length) small.push('two rooms have the same size at the same level');
  check(small.length === 0, `${world.sites.length} benches, each in a room of its own (no two alike in size or roof), at least 11.2 x 11 m with 4.4 m over the plate, its plate and lane inside it`, small.join('\n         '));
  const near = [];
  for (let i = 0; i < world.sites.length; i++) for (let j = i + 1; j < world.sites.length; j++) {
    const d = dist(world.sites[i].pos, world.sites[j].pos);
    if (d < 20) near.push(`${world.sites[i].id} and ${world.sites[j].id} are ${d.toFixed(1)} m apart`);
  }
  check(near.length === 0, 'no two benches are within 20 m of each other', near.join('; '));
  const b = plan.bounds;
  check(b.minX >= -WALK + 4 && b.maxX <= WALK - 4 && b.minZ >= -WALK + 4 && b.maxZ <= WALK - 4, `the walk stands inside the stage's square (x ${b.minX} to ${b.maxX}, z ${b.minZ} to ${b.maxZ})`, 'the walk reaches past the stage\'s bound');

  // THE BOARDWALK BRANCHES AND TURNS.
  const runs = plan.openVols.filter(v => v.id !== 'stage' && v.id !== 'pump').map(v => Math.max(v.rect.maxX - v.rect.minX, v.rect.maxZ - v.rect.minZ));
  const degree = new Map();
  for (const [a, c] of plan.links) { degree.set(a, (degree.get(a) || 0) + 1); degree.set(c, (degree.get(c) || 0) + 1); }
  const forks = [...degree].filter(([id, n]) => n >= 3 && plan.byId.get(id).kind === 'deck').map(([id]) => id);
  check(Math.max(...runs) <= MAX_RUN + 1e-6 && forks.length >= 5, `the boardwalk branches and turns: the longest run of planks is ${Math.max(...runs).toFixed(1)} m (at most ${MAX_RUN}), and three or more ways meet at ${forks.length} junctions (${forks.join(', ')})`,
    `the boardwalk is too straight or does not branch: longest run ${Math.max(...runs).toFixed(1)} m, ${forks.length} forks`);

  // THE FORT: the housing is towers above the water, cisterns below it, and the gatehouse; the walk enters by the gate.
  const kinds = { tower: 0, keep: 0, cistern: 0, gatehouse: 0 };
  for (const r of plan.rooms) {
    const st = plan.structures().find(s => s.room === r.id) || (r.id === 'room-1' ? plan.structures().find(s => s.kind === 'gatehouse') : null);
    if (st) kinds[st.kind] = (kinds[st.kind] || 0) + 1;
    if (st?.kind === 'cistern' && !(r.level < WATER - 1)) kinds.bad = `${r.id} is a cistern above the water`;
    if ((st?.kind === 'tower' || st?.kind === 'keep') && !(r.level > DECK)) kinds.bad = `${r.id} is a tower chamber not above the deck`;
  }
  check(!kinds.bad && kinds.tower === 3 && kinds.keep === 1 && kinds.cistern === 6 && kinds.gatehouse === 1,
    'the rooms are three tower chambers and the keep\'s hall above the decks, six cisterns below the water, and the gatehouse\'s winch chamber',
    `the rooms' housing is off: ${JSON.stringify(kinds)}`);
  const into = plan.volumes.filter(v => {
    const r = v.rect;
    const inside = (x, z) => x > FORT.minX && x < FORT.maxX && z > FORT.minZ && z < FORT.maxZ;
    const corners = [[r.minX, r.minZ], [r.maxX, r.minZ], [r.minX, r.maxZ], [r.maxX, r.maxZ]].map(([x, z]) => inside(x, z));
    return corners.some(Boolean) && !corners.every(Boolean) && plan.structures().every(s => s.kind !== 'tower' || !(s.rect[0] <= r.minX && s.rect[1] >= r.maxX && s.rect[2] <= r.minZ && s.rect[3] >= r.maxZ));
  }).filter(v => v.kind !== 'room' && v.kind !== 'door');
  check(into.length === 1 && into[0].id === 'gate', 'the walk crosses the curtain once, through the gatehouse\'s passage', `the walk crosses the curtain at: ${into.map(v => v.id).join(', ')}`);
  const amb = world.ambience;
  check(amb.fogNear <= 10 && amb.fogFar <= 240, `the fog is thick: from ${amb.fogNear} m, gone at ${amb.fogFar} m`, `the fog is thin (${amb.fogNear} to ${amb.fogFar} m)`);
}

/* -------------------------------------------------------------------- sites */

const chart = readFileSync(join(root, 'src/learn/worlds/unit09-acids-and-bases.js'), 'utf8');
const chartQuests = [...chart.matchAll(/id:\s*'((?:q\d+|boss)-[a-z]+)',\s*title:\s*["']([^"']+)["'][\s\S]*?status:\s*'(\w+)'/g)].map(m => ({ id: m[1], title: m[2], status: m[3] }));
const PLAN_QUESTS = ['q1-handover', 'q2-scale', 'q3-weak', 'q4-structure', 'q5-salts', 'q9-titrate', 'q6-titrate', 'q7-buffer', 'q8-capacity', 'q10-polyprotic', 'q11-solids'];
{
  const siteQuests = world.sites.map(s => s.questId);
  check(world.sites.length === 11 && PLAN_QUESTS.every((q, i) => siteQuests[i] === q), 'eleven sites, one per bench of the plan, in teaching order', `sites name ${siteQuests.join(', ')}`);
  const missing = chartQuests.filter(q => !q.id.startsWith('boss') && !siteQuests.includes(q.id));
  check(missing.length === 0, 'every charted bench has a host on the ground, live or not', `charted benches with no site: ${missing.map(q => q.id).join(', ')}`);
  const invented = siteQuests.filter(q => !PLAN_QUESTS.includes(q));
  check(invented.length === 0, 'every site names a quest the plan declares', `sites naming quests that do not exist: ${invented.join(', ')}`);
  const stale = world.sites.filter(s => s.built !== existsSync(join(root, 'src/learn/quests/unit09', `${s.questId}.js`)));
  check(stale.length === 0, 'a site is built exactly when its quest has a module (rerun tools/gen-verdigris-layout.mjs when one lands)', `sites whose built flag disagrees with src/learn/quests/unit09: ${stale.map(s => s.id).join(', ')}`);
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
  check(new Set(stages).size === stages.length && stages.every((v, i) => v === i + 1), 'site stage numbers run 1 to 9', 'site stage numbers are out of order');
  const badA = world.sites.filter(s => { const d = dist(s.pos, s.approachPos); return d < 1.5 || d > 8; });
  check(badA.length === 0, 'every site has a usable approach mark', `approach marks out of range: ${badA.map(s => s.id).join(', ')}`);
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
  const lettered = ['verdigris.js', 'verdigris/terrain.js', 'verdigris/stations.js', 'verdigris/plant.js', 'verdigris/fort-plan.js'].filter(f => /placard\s*\(/.test(readFileSync(join(root, 'src/three', f), 'utf8')));
  check(lettered.length === 0, 'no sign stands in the fort (no module letters a placard)', `placards in: ${lettered.join(', ')}`);

  const sp = world.spawn.pos;
  const inProp = world.landmarks.find(l => l.asset !== 'landing-pad' && dist(sp, l.pos) < l.radius + 0.5);
  check(!inProp && plan.volumeAt(sp[0], sp[2])?.id === 'stage' && Math.abs(sp[1] - (DECK + 1.6)) < 1e-6, 'the player spawns on the landing stage, at the eye, inside nothing', `spawn is inside ${inProp?.asset || 'something other than the stage'}`);
  const nearest = Math.min(...world.sites.map(s => dist(sp, s.pos)));
  check(nearest < 60, `the first bench is ${nearest.toFixed(0)} m from the spawn`, `the nearest bench is ${nearest.toFixed(0)} m away: too far to find`);
  check(world.landmarks.some(l => l.asset === 'landing-pad'), 'the Avalon has a pad to land on', 'no landing-pad landmark');
}

/* ------------------------------------------------ the boss's ground agrees */

{
  const src = readFileSync(join(root, 'src/learn/engine/boss-arena.js'), 'utf8');
  const m = src.match(/'boss-leach':\s*\{([\s\S]*?)\}/);
  const num = re => (m?.[1].match(re)?.[1] || '').split(',').map(Number);
  const player = num(/playerPos:\s*\[([^\]]+)\]/), boss = num(/bossPos:\s*\[([^\]]+)\]/);
  const worldId = m?.[1].match(/worldId:\s*'(\w+)'/)?.[1];
  const species = m?.[1].match(/species:\s*'([^']+)'/)?.[1];
  const same = (a, b) => a.length === 3 && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  check(Boolean(m) && worldId === 'unit09' && species === 'the leach' && same(player, world.arena.player) && same(boss, world.arena.boss) && same(boss, ARENA.boss),
    `the Leach is fought where the world keeps its ground open (${world.arena.boss.join(', ')})`,
    `boss-arena.js puts the Leach at ${boss.join(',')} / player ${player.join(',')}, but the world opens ${world.arena.boss.join(',')} / ${world.arena.player.join(',')}`);
}

/* --------------------------------------------- the world as it is built */

{
  const { installDomShim } = await import('./lib/dom-shim.mjs');
  delete globalThis.document;
  delete globalThis.window;
  installDomShim({ tier: 'T4' });
  const THREE = await import('three');
  const { findOverlaps, collectBoxes, findBayIntrusions } = await import('./lib/overlap.mjs');
  const SHAPE = await import('./lib/world-shape-checks.mjs');
  const { consolidateStatic } = await import('../src/three/materials/pbr-kit.js');
  const { VerdigrisWorld, STATIC_MERGE } = await import('../src/three/verdigris.js');

  let built = null;
  try { built = new VerdigrisWorld(null); } catch (err) { fail(`VerdigrisWorld threw while building: ${err.stack || err.message}`); }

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
    {
      // The swamp lies under the water round the fort; the moat is deeper; the wooded rises stand far off.
      const swamp = built.plan.land(-120, 60), moat = built.plan.land(12, 46), far = built.plan.land(0, -700);
      check(swamp < WATER + 0.4 && moat < swamp && far > 10, `the swamp's bed lies ${(WATER - swamp).toFixed(1)} m under the water, the moat's ${(WATER - moat).toFixed(1)} m, the rises far off ${far.toFixed(0)} m over it`, `the land round the fort is wrong: swamp ${swamp.toFixed(2)}, moat ${moat.toFixed(2)}, far ${far.toFixed(1)}`);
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
      const buried = [];
      const EXEMPT = new Set(['ground', 'ambient', 'decal']);
      const tagOf = o => { for (let n = o; n; n = n.parent) if (n.userData?.phys) return n.userData.phys; return null; };
      const ownerName = o => { let n = o; while (n.parent && n.parent !== built.scene) n = n.parent; return n.name || n.type; };
      const test = (box, o) => {
        if (box.isEmpty() || box.getSize(new THREE.Vector3()).lengthSq() < 1e-8) return;
        const c = box.getCenter(new THREE.Vector3());
        const ground = built.getTerrainHeight(c.x, c.z);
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
      check(strangers.length === 0, `${lit.size} emissive material(s): the lamps' filament; nothing else in the fort is lit`, `${strangers.length} emissive material(s) that are not a lamp's filament`);
      let realLights = 0;
      built.scene.traverse(o => { if (o.isPointLight || o.isSpotLight) realLights++; });
      check(realLights === 3 && built.lamps.length >= 30, `${built.lamps.length} lamps share ${realLights} real lights`, `${built.lamps.length} lamps and ${realLights} real lights: the lamp pool is not what keeps the frame cheap`);
      check(opaqueNoDepth.size === 0, 'no opaque material leaves the depth buffer unwritten', `${opaqueNoDepth.size} opaque material(s) set depthWrite false`);
      check(built.M.swamp.transparent && !built.M.swamp.emissive.getHex(), 'the swamp\'s water is translucent and not lit', 'the water is solid or lit');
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
      const off = walk.cells.filter(c => !plan.volumeAt(c[0], c[1]));
      check(off.length === 0, `every reachable cell is on the walk: no water, no reed bed, no wall top, no tower, no cistern's bank can be stood on (the walk's walls are ${built.edgeColliders.length} colliders)`, `${off.length} reachable cell(s) off the walk, first at (${off[0]?.[0]}, ${off[0]?.[1]})`);
      // The water is never waded: a reachable cell below the water's level is in a cistern or its stair (dry, walled).
      const wet = walk.cells.filter(c => c[2] < WATER + 0.3 && !['room', 'stair'].includes(plan.volumeAt(c[0], c[1])?.kind));
      check(wet.length === 0, `no reachable cell stands in the water: under its level the walk is only the cisterns and their stairs`, `${wet.length} reachable cells are in the water, first at (${wet[0]?.[0]}, ${wet[0]?.[1]})`);
      const lost = plan.rooms.filter(r => !walk.reachable((r.vol.rect.minX + r.vol.rect.maxX) / 2, (r.vol.rect.minZ + r.vol.rect.maxZ) / 2, 4));
      check(lost.length === 0, `all ${plan.rooms.length} rooms are reached on foot`, `rooms nobody can walk into: ${lost.map(v => v.id).join(', ')}`);
    }
    const pad = world.landmarks.find(l => l.asset === 'landing-pad');
    check(walk.reachable(pad.pos[0], pad.pos[2], 6), 'the landing pad is joined to the rest of the ground', 'the landing pad is walled off from the spawn');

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
        const isDecal = o => { for (let n = o; n && n !== g; n = n.parent) if (n.userData?.phys === 'decal') return true; return false; };
        g.traverse(o => {
          // A stain on a wall is a mark on the room's surface, not a body standing in it (as `overlap.mjs` treats it).
          if (!o.isMesh || !o.geometry || isDecal(o)) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          const bx = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
          total.union(bx);
          if (bx.max.y > room.top + (room.shell === 'hall' ? 4.6 : 0.6) && !through) through = `${o.name || 'a part'} reaches ${(bx.max.y).toFixed(2)} m over the floor, through its roof`;
        });
        // Nothing of a host may pass its walls. `hostExtent` is where the walls' colliders stand, WALL_IN out from their faces: the room's great
        // fitting (`works/fittings.js`) is bolted to the face itself, so the face is the line.
        const [x0, x1, z0, z1] = hostExtent(p);
        let touched = 0;
        for (const [name, got, want, dir] of [['left', total.min.x, x0, -1], ['right', total.max.x, x1, 1], ['back', total.min.z, z0, -1], ['door', total.max.z, z1, 1]]) {
          if (dir * (got - want) > WALL_IN + 0.01) off.push(`${site.id} (${p.room}) stands ${(dir * (got - want)).toFixed(2)} m past its ${name}`);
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

    /* THE LEACH'S GROUND. */
    {
      const A = world.arena;
      check(walk.reachable(A.player[0], A.player[2], 1.0) && walk.reachable(A.boss[0], A.boss[2], 1.0), "the Leach's ground and the player's mark in front of it are walkable", "the boss's ground is sealed off");
      let clear = true;
      for (let a = 0; a < 16; a++) {
        const x = A.boss[0] + Math.cos(a / 16 * Math.PI * 2) * 7, z = A.boss[2] + Math.sin(a / 16 * Math.PI * 2) * 7;
        for (let t = 0; t <= 1; t += 0.1) if (walk.blocked(A.boss[0] + (x - A.boss[0]) * t, A.boss[2] + (z - A.boss[2]) * t)) clear = false;
      }
      check(clear, 'seven metres all round the Leach are open deck', 'something stands within seven metres of the Leach');
      const heights = [];
      for (let dx = -7; dx <= 7; dx += 1) for (let dz = -7; dz <= 7; dz += 1) heights.push(built.getTerrainHeight(A.boss[0] + dx, A.boss[2] + dz));
      check(plan.volumeAt(A.boss[0], A.boss[2])?.id === 'pump' && plan.volumeAt(A.player[0], A.player[2])?.id === 'pump' && Math.max(...heights) - Math.min(...heights) < 1e-6,
        'the Leach is fought on the pump stage, level for seven metres round', 'the arena is not on the pump stage, or not level');
      const bodies = SHAPE.bodiesOf(built);
      const ray = new THREE.Raycaster();
      const from = new THREE.Vector3(A.player[0], A.player[1], A.player[2]);
      const to = new THREE.Vector3(A.boss[0], A.boss[1] + 3, A.boss[2]);
      ray.set(from, to.clone().sub(from).normalize());
      ray.far = from.distanceTo(to) - 1;
      check(ray.intersectObjects(bodies, false).length === 0, 'nothing stands between the player\'s mark and the Leach', 'something blocks the view of the Leach');
    }

    /* WHAT MOVES: the swamp's skin and the pump's discharge. */
    {
      const fall = built.scene.getObjectByName('discharge-fall');
      const before = built.M.water.map?.offset.y ?? null;
      built.update(0.5, new THREE.Vector3(...SPAWN));
      const after = built.M.water.map?.offset.y ?? null;
      check(Boolean(fall) && fall.userData.noMerge && built.movers.length >= 1 && (before === null || after !== before), `${built.movers.length} mover(s): the pump's discharge pours into the moat; the swamp's skin drifts`, 'the discharge does not move, or was baked');
    }

    /* THE GREAT WORKS (`works/`): each held up from the bed or by the fort, each on its own plot, none on the walk, none in the parked ship. */
    {
      const { PLOTS } = await import('../src/three/verdigris/works/works-plan.js');
      const groups = built.works.all.flatMap(a => a.groups), parts = [], forts = plan.structures().map(s => s.rect);
      built.scene.updateMatrixWorld(true);
      for (const top of groups) top.traverse(o => { for (const [list, thin] of [[o.userData.partBoxes, false], [o.userData.linkBoxes, true]]) for (const pb of list || []) parts.push({ raw: pb.clone().applyMatrix4(o.matrixWorld), box: pb.clone().applyMatrix4(o.matrixWorld).expandByScalar(0.08), name: top.name, held: false, thin }); });
      const up = parts.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, grid = new Map(), CELL = 6;
      const meets = (b, r, g = 0.4) => b.max.x > r[0] - g && b.min.x < r[1] + g && b.max.z > r[2] - g && b.min.z < r[3] + g;
      parts.forEach((p, i) => {
        const b = p.box;
        // The bed or the water carries it (what floats is a hull, a raft or a cask); or it is built into the fort.
        if (b.min.y <= -0.2) p.held = true;
        else for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) if (b.min.y <= built.getTerrainHeight(x, z) + 0.12) p.held = true;
        if (forts.some(r => meets(b, r))) p.held = true;
        for (let gx = Math.floor(b.min.x / CELL); gx <= Math.floor(b.max.x / CELL); gx++) for (let gz = Math.floor(b.min.z / CELL); gz <= Math.floor(b.max.z / CELL); gz++) {
          const k = `${gx},${gz}`; if (!grid.has(k)) grid.set(k, []);
          for (const q of grid.get(k)) if (parts[q].box.intersectsBox(b)) up[find(q)] = find(i);
          grid.get(k).push(i);
        }
      });
      const held = new Set(parts.map((p, i) => (p.held ? find(i) : -1))), loose = new Map(), at = b => b.getCenter(new THREE.Vector3()).toArray().map(v => v.toFixed(1)).join(', ');
      parts.forEach((p, i) => { const q = find(i); if (!p.thin && !held.has(q) && !loose.has(q)) loose.set(q, `${p.name}: a part at (${at(p.box)}) touches nothing that stands`); });
      check(parts.length > 1500 && loose.size === 0, `nothing hangs in the air: ${parts.filter(p => !p.thin).length} solid parts of ${groups.length} great works, each held up by the bed, the water or the fort`, `${parts.length} parts, ${loose.size} loose:\n         ${[...loose.values()].slice(0, 30).join('\n         ')}`);
      const walkOn = [], decks = plan.volumes.filter(v => v.kind !== 'room');
      for (const p of parts) { if (p.thin) continue; const b = p.raw; for (const v of decks) { const f = v.floor, top = Math.max(f.y0, f.y1 ?? f.y0) + 2.4, low = Math.min(f.y0, f.y1 ?? f.y0) + 0.05; if (b.max.y > low && b.min.y < top && b.max.x > v.rect.minX + 0.02 && b.min.x < v.rect.maxX - 0.02 && b.max.z > v.rect.minZ + 0.02 && b.min.z < v.rect.maxZ - 0.02 && walkOn.length < 12) walkOn.push(`${p.name} at (${at(b)}) in ${v.id}`); } }
      check(walkOn.length === 0, 'no part of them is in the walk, or less than 2.4 m over it', `in the walk:\n         ${walkOn.join('\n         ')}`);
      const X = await import('../src/three/ship-exterior.js'), w = new VerdigrisWorld(null), pad = world.landmarks.find(l => l.asset === 'landing-pad').pos;
      const land = X.solveLanding(w, X.landingPrefsFor(w)), floor = w.getTerrainHeight(land.x, land.z);
      check(Math.hypot(land.x - pad[0], land.z - pad[2]) < 14, `the Avalon lands on her stage (${land.x.toFixed(1)}, ${land.z.toFixed(1)})`, `something with a collider has pushed the landing to (${land.x.toFixed(1)}, ${land.z.toFixed(1)})`);
      const hull = X.shipWorldColliders(land).filter(b => b.minX !== undefined).map(b => new THREE.Box3(new THREE.Vector3(b.minX, floor + 0.4, b.minZ), new THREE.Vector3(b.maxX, floor + 9, b.maxZ)));
      const met = parts.filter(p => !p.thin && hull.some(h => h.intersectsBox(p.raw))).map(p => `${p.name} at (${at(p.raw)})`);
      check(hull.length > 0 && met.length === 0, `nothing of the works stands in the parked ship (${Object.keys(PLOTS).length} plots)`, `drawn through the parked ship: ${met.slice(0, 8).join('; ')}`);
      w.dispose();
    }

    /* EVERY BENCH HOST HOLDS THE BAY, and the leaned-in view from each (plan bench-tabletop.md section 2.6). */
    {
      const BAY = await import('../src/three/bench-bay.js');
      const { planLeanIn, PLATE_ZONE } = await import('../src/learn/engine/lean.js');
      const { sightBlockers, behindCover } = await import('./lib/lean-check.mjs');
      const VIEWPORTS = [['ultrawide', 2560, 1080], ['16:9', 1920, 1080], ['16:10', 1680, 1050], ['3:2', 1440, 960], ['4:3', 1280, 960], ['phone landscape', 812, 375], ['small phone', 667, 375]];
      const proto = VerdigrisWorld.prototype;
      const baked = proto.bakeStatics;
      proto.bakeStatics = function () { /* bodies stay identifiable for this check */ };
      let w;
      try { w = new VerdigrisWorld(null); } finally { proto.bakeStatics = baked; }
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
      check(g.span >= 6, `bench ground runs from ${g.lo.toFixed(2)} to ${g.hi.toFixed(2)} m: a span of ${g.span.toFixed(2)} m`, `bench ground spans only ${g.span.toFixed(2)} m (the spec holds 6)`);
      const levels = new Set(g.heights.map(h => h.toFixed(1)));
      check(levels.size >= 6, `the benches stand on ${levels.size} different levels`, `the benches stand on only ${levels.size} levels`);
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
      // Out on the boardwalk, a few metres from each door: nothing is taken away.
      for (const id of ['w1', 'w3', 'w6', 'w10', 'w12', 'w14', 'w16', 'j4']) {
        const r = plan.byId.get(id).rect;
        const c = built.cover.at((r.minX + r.maxX) / 2, DECK + 1.6, (r.minZ + r.maxZ) / 2);
        if (c.sun > 0 || c.sky > 0) bad.push(`${id}: the boardwalk is covered`);
      }
      // Where a door faces the sun, the sun comes onto the floor just inside it.
      for (const o of spec.openings) {
        const r = plan.roomById.get(o.id.replace('-door', ''));
        const v = r.vol.rect, side = r.opening.side, mid = (r.opening.lo + r.opening.hi) / 2;
        const p = side === 'minX' ? [v.minX + 0.6, mid] : side === 'maxX' ? [v.maxX - 0.6, mid] : side === 'minZ' ? [mid, v.minZ + 0.6] : [mid, v.maxZ - 0.6];
        const inside = built.cover.at(p[0], r.level + 0.1, p[1]);
        if (inside.sun > 0.6) bad.push(`${r.id}: its door faces the sun, but no sun reaches the floor inside`);
      }
      const sp = world.spawn.pos;
      const out = built.cover.at(sp[0], sp[1], sp[2]);
      if (out.sun > 0 || out.sky > 0) bad.push('the spawn, on the landing stage, is covered');
      let unpatched = 0;
      built.scene.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial && !o.material.userData.worldCover && !o.material.userData.noWorldCover) unpatched++; });
      if (unpatched) bad.push(`${unpatched} meshes' materials never had the cover mask`);
      check(bad.length === 0, `the sun and most of the sky are taken out of every room, door, stair and the gate passage (${spec.boxes.length} boxes); the sun comes in at the ${spec.openings.length} doors that face it; the boardwalks keep all of it`, bad.join('\n         '));
    }

    /* THE WAY IS LED AND LIT. */
    {
      const edge = built.edgeColliders;
      const inEdge = (x, z) => edge.some(b => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
      const bad = [];
      const walkWay = (way, label, lit = true) => {
        let off = null, dark = null;
        for (let i = 0; i < way.length - 1; i++) {
          const [ax, az] = way[i], [bx, bz] = way[i + 1];
          const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
          for (let k = 0; k <= n; k++) {
            const x = ax + (bx - ax) * (k / n), z = az + (bz - az) * (k / n);
            if (!off && (!walk.reachable(x, z, 0.5) || inEdge(x, z))) off = [x, z];
            if (lit && !dark && !lampAt.some(q => Math.hypot(q.x - x, q.z - z) <= 12)) dark = [x, z];
          }
        }
        if (off) bad.push(`${label}: the guide's way leaves the walk at (${off.map(v => v.toFixed(1))})`);
        if (dark) bad.push(`${label}: dark at (${dark.map(v => v.toFixed(1))}): no lamp within 12 m of the way`);
      };
      for (const site of world.sites) {
        const way = built.routeTo(site.id, { x: world.spawn.pos[0], z: world.spawn.pos[2] });
        if (!way || way.length < 3) { bad.push(`${site.id}: the guide has no way through the fort`); continue; }
        walkWay(way, site.id);
        const end = way[way.length - 1];
        if (Math.hypot(end[0] - site.approachPos[0], end[1] - site.approachPos[2]) > 0.01) bad.push(`${site.id}: the way does not end at its approach mark`);
        const room = plan.roomById.get(site.room), o = room.opening, v = room.vol.rect;
        const doorAt = o.side === 'minX' ? [v.minX, (o.lo + o.hi) / 2] : o.side === 'maxX' ? [v.maxX, (o.lo + o.hi) / 2] : o.side === 'minZ' ? [(o.lo + o.hi) / 2, v.minZ] : [(o.lo + o.hi) / 2, v.maxZ];
        if (!way.some(p => Math.hypot(p[0] - doorAt[0], p[1] - doorAt[1]) < 0.05)) bad.push(`${site.id}: the way does not go in by the room's door`);
      }
      // And on: from each bench to the next, and from the last to the pump stage and back to the stage.
      for (let i = 0; i < world.sites.length; i++) {
        const s = world.sites[i], next = world.sites[i + 1];
        const way = next ? built.routeTo(next.id, { x: s.approachPos[0], z: s.approachPos[2] }) : plan.routeTo(s.approachPos[0], s.approachPos[2], world.arena.player[0], world.arena.player[2]);
        walkWay(way, `from ${s.id} ${next ? `to ${next.id}` : 'to the Leach'}`);
      }
      walkWay(plan.routeTo(world.arena.player[0], world.arena.player[2], SPAWN[0], SPAWN[2]), 'from the Leach back to the landing stage');
      check(bad.length === 0, 'the guide\'s way to every bench (and on to the next, to the Leach and back to the stage) stays on the walk, goes square through every doorway and in by the room\'s door, and no metre of it is more than 12 m from a lamp', bad.join('\n         '));
    }

    /* THE COST, as `tools/perf-worlds.mjs` counts it. */
    {
      const again = new VerdigrisWorld(null);
      consolidateStatic(again.scene, STATIC_MERGE);
      let draws = 0, tris = 0;
      again.scene.traverse(o => {
        if (!(o.isMesh || o.isLine || o.isPoints)) return;
        for (let n = o; n; n = n.parent) if (!n.visible) return;
        draws += Array.isArray(o.material) && o.geometry?.groups?.length ? o.geometry.groups.length : 1;
        const g = o.geometry;
        if (g) tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
      });
      check(draws <= 970 && tris <= 2100000, `the world costs ${draws} draws and ${Math.round(tris / 1000)}k triangles (the budget is 970 and 2100k)`, `over budget: ${draws} draws, ${Math.round(tris / 1000)}k triangles`);
      again.dispose();
    }
    built.dispose();
  }
}

/* ------------------------------------------------ the registry */

{
  const { world3dFor } = await import('../src/learn/worlds3d.js');
  const w3d = world3dFor('unit09');
  check(Boolean(w3d) && w3d.worldName === 'Verdigris' && w3d.key === 'verdigris', 'worlds3d.js registers unit09 as Verdigris', 'unit09 is not a walkable world in worlds3d.js');
  check(w3d && world.sites.every(s => w3d.siteForQuest(s.questId)?.id === s.id), 'every quest of the plan resolves to its site, live or not', 'a quest does not resolve to its site');
  check(w3d && w3d.siteForQuest('q9-nothing') === null && w3d.siteForQuest('boss-leach') === null, 'a quest with no site (the boss, or one not charted) resolves to null, not an error', 'siteForQuest is not tolerant of a quest with no site');
  const voyageSrc = readFileSync(join(root, 'src/three/voyage.js'), 'utf8');
  check(/key:\s*'verdigris',\s*name:\s*'Verdigris',\s*hash:\s*'#\/learn\/unit09'/.test(voyageSrc), 'the voyage has a destination for Verdigris, landing on its Learn road', 'voyage.js has no Verdigris destination');
  const stageSrc = readFileSync(join(root, 'src/three/stage.js'), 'utf8');
  check(/key === "verdigris"/.test(stageSrc) && /enterVerdigrisScene/.test(stageSrc) && /setVerdigrisSiteComplete/.test(stageSrc) && /w === this\.verdigrisWorld/.test(stageSrc), 'stage.js builds, enters, lights and recognises Verdigris', 'stage.js is missing part of Verdigris');
}

console.log(failures ? `\nVERDIGRIS FAILED (${failures})` : '\nVERDIGRIS OK');
process.exit(failures ? 1 : 0);
