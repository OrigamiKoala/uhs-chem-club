#!/usr/bin/env node
/**
 * verify-npc.mjs — the crews (docs/plans/npc-plan.md). Headless: builds every Learn world that has a crew
 * (`src/npc/crews.js`) with no renderer, runs the same crew simulation the game runs (`src/npc/crew-sim.js`)
 * on each, and reads the built models. Checks 1-5 run per world.
 *
 *  1. Posts: clear ground on the main level, outside every bench's bay, off the boss arena, reachable
 *     from the spawn, and no two closer than 2 m.
 *  2. Every schedule leg has a walk.
 *  3. Ten world-minutes at 30 Hz with a player wandering among the posts: nobody stands in a collider, a
 *     bay, the arena or on ground steeper than the walk allows, no two people closer than their bodies allow (0.06 m tolerance, as tools/lib/overlap.mjs),
 *     nobody waits longer than 12 s at a stretch, everybody reaches every stop of their schedule.
 *     The same run drives each body's clip choice and blend (`src/npc/gait.js`): the clip weights always
 *     sum to one, a body that moves is playing a walk (no sliding), a body that has stood still past its
 *     stop fade shows no walk at all (no freezing mid-stride), and it only drops its walk after standing
 *     still for the stop delay (no flicker between clips on a one-frame stop), and every stop ends with the
 *     feet together (measured on the body through the stride). `NPC_STRIDE` matches the clip files.
 *  4. Lines: each at most 25 words; no digits; none of the words the story bible bans from narrative or
 *     that give an atom a motive.
 *  5. Tasks (worlds whose side leads are not built yet) and unlocks name real things: the giver, the item spot (clear and reachable), the benches
 *     (that world's quest ids) and clues (`CLUES`); every task's note resolves in the lore notebook;
 *     ids are unique across worlds.
 *  6. Nothing under src/npc or src/three/npc pays XP or grades.
 *  7. Models: every body and clip file exists; each body stands 1.5-2.0 m; every clip a member uses is
 *     there, binds to the body's bones, and keeps the ankles on the ground through a walk.
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { installDomShim } = await import('./lib/dom-shim.mjs');
installDomShim({ tier: 'T4' });
const { CREW_WORLDS, walkFor, keepOffFor, simPostsOf } = await import('../src/npc/crews.js');
const { allLines } = await import('../src/npc/talk.js');
const { NPC_MODELS, NPC_MODEL_DIR, npcModel } = await import('../src/npc/models.js');
const { CLUES } = await import('../src/story/saga.js');
const { getLore } = await import('../src/story/lore.js');
const { WORLDS } = await import('../src/learn/curriculum.js');
const { INBOX_INDEX } = await import('../src/npc/inbox-index.js');
const { INBOX_MESSAGES, INBOX_MESSAGE_LIST } = await import('../src/npc/messages/index.js');
const { loadNpcGlb, THREE } = await import('./lib/npc-gltf.mjs');

// Between grid cells the ground may read a little steeper than the grid's 0.3 m step (a mound's flank,
// 36° at worst); a terrace edge or a wall face reads over a metre. The walk checks allow 0.15 m over.
const STEP_TOL = 0.15;

let failures = 0;
const check = (cond, okMsg, failMsg) => {
  if (cond) console.log(`  ok   ${okMsg}`);
  else { failures++; console.log(`  FAIL ${failMsg}`); }
};

const only = process.argv[2] || null;
// World modules load before bench-bay.js: some worlds' station files sit in an import cycle with it.
const worlds = [];
for (const w of CREW_WORLDS) {
  if (only && w.key !== only) continue;
  const mod = await import(`../src/three/${w.module}.js`);
  worlds.push({ ...w, World: mod[w.className] });
}
const { bayBoxes } = await import('../src/three/bench-bay.js');
const { WalkGrid, CrewSim, bayRects, CREW_RADIUS } = await import('../src/npc/crew-sim.js');
const { Gait, ClipPlayer, isWalkClip, STOP_AFTER, FADE } = await import('../src/npc/gait.js');
const { NPC_STRIDE } = await import('../src/npc/models.js');

// Each skeleton's clips: their lengths, and for a walk how far apart the feet are (front to back, metres)
// through the stride, measured on the skeleton's first body. A stop must end with the feet together.
const STRIDE_N = 240;
const CLIPS = {};
for (const sk of ['m', 'f']) {
  const anims = (await loadNpcGlb(join(root, 'public/models/npc', `clips-${sk}.glb`))).animations;
  const durations = Object.fromEntries(anims.map(c => [c.name, c.duration]));
  const scene = (await loadNpcGlb(join(root, 'public/models/npc', `${NPC_MODELS.find(m => m.skeleton === sk).id}.glb`))).scene;
  const feet = {};
  scene.traverse(o => { const f = o.name.match(/^Bip01_([LR])_Foot$/); if (f) feet[f[1]] = o; });
  const L = new THREE.Vector3(), R = new THREE.Vector3();
  const apart = {};
  for (const name of ['walk', 'walkSlow']) {
    const clip = anims.find(c => c.name === name);
    const mixer = new THREE.AnimationMixer(scene);
    mixer.clipAction(clip).play();
    apart[name] = [];
    for (let i = 0; i < STRIDE_N; i++) {
      mixer.setTime(i / STRIDE_N * clip.duration);
      scene.updateMatrixWorld(true);
      feet.L.getWorldPosition(L); feet.R.getWorldPosition(R);
      apart[name].push(L.z - R.z);
    }
    mixer.stopAllAction(); mixer.uncacheRoot(scene);
  }
  const speeds = JSON.parse(readFileSync(join(root, 'public/models/npc/manifest.json'), 'utf8')).clips?.[sk] || {};
  CLIPS[sk] = { durations, apart, speedOf: name => speeds[name]?.speed || 0 };
}
const feetApart = (sk, name, phase) => Math.abs(CLIPS[sk].apart[name][Math.round((((phase % 1) + 1) % 1) * STRIDE_N) % STRIDE_N]);
/** How far apart the feet may be when a stop ends (m): standing clips keep them within about 6 cm. */
const FEET_TOGETHER = 0.12;

for (const W of worlds) {
const { crew: CREW, posts: POSTS, tasks: TASKS } = W;
const world = new W.World(null);
const bays = bayRects(world, bayBoxes);
const t0 = Date.now();
const grid = new WalkGrid(world, bays, walkFor(W.key, world));
const gridMs = Date.now() - t0;
const posts = simPostsOf(POSTS);
const sp = world.data.spawn.pos || world.data.spawn;
const spawn = [sp[0], sp[2]];
const KEEP_OFF = keepOffFor(world);
const inKeepOff = (x, z, pad = 0) => KEEP_OFF.some(k => Math.hypot(x - k.x, z - k.z) < k.radius + pad);
const where = `${W.key}: `;

console.log(`npc: ${W.key} posts (walk grid ${grid.NI}x${grid.NJ}, ${gridMs} ms)`);
{
  const bad = [];
  const ids = Object.keys(POSTS);
  for (const id of ids) {
    const [x, z] = POSTS[id].pos;
    if (grid.blockedAt(x, z, 0.6)) bad.push(`${id} is not clear ground (0.6 m) or not walkable`);
    if (inKeepOff(x, z, 1)) bad.push(`${id} is on the boss arena`);
    if (!grid.path(spawn, [x, z])) bad.push(`${id} cannot be reached from the spawn`);
  }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = POSTS[ids[i]].pos, b = POSTS[ids[j]].pos;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2) bad.push(`${ids[i]} and ${ids[j]} are under 2 m apart`);
  }
  check(!bad.length, `${where}${ids.length} posts clear, off the arena, reachable, spread out (${bays.length} bay volumes closed)`, where + bad.join('\n         '));
  const used = new Set(CREW.flatMap(c => c.schedule.map(s => s.post)));
  const unknown = [...used].filter(p => !POSTS[p]);
  check(!unknown.length, `${where}every schedule stop is a declared post`, `${where}unknown posts: ${unknown.join(', ')}`);
  const shared = CREW.flatMap(c => c.schedule.map(s => s.post)).filter((p, i, a) => a.indexOf(p) !== i);
  check(!shared.length, `${where}no post is in two schedules`, `${where}posts in two schedules: ${[...new Set(shared)].join(', ')}`);
}

console.log(`npc: ${W.key} legs`);
{
  const bad = [];
  let n = 0;
  for (const c of CREW) {
    for (let i = 0; i < c.schedule.length; i++) {
      const a = POSTS[c.schedule[i].post]?.pos, b = POSTS[c.schedule[(i + 1) % c.schedule.length].post]?.pos;
      if (!a || !b) continue;
      n++;
      const p = grid.path(a, b);
      if (!p) { bad.push(`${c.id}: ${c.schedule[i].post} -> ${c.schedule[(i + 1) % c.schedule.length].post}`); continue; }
      for (let k = 1; k < p.length; k++) if (!grid.clearLine(p[k - 1], p[k], CREW_RADIUS, STEP_TOL)) bad.push(`${c.id}: leg ${i} segment ${k} crosses a wall or bay`);
      for (const q of p) if (inKeepOff(q[0], q[1])) { bad.push(`${c.id}: leg ${i} crosses the boss arena`); break; }
    }
  }
  check(!bad.length, `${where}${n} schedule legs walk clear`, where + bad.join('\n         '));
}

console.log(`npc: ${W.key} ten minutes`);
{
  const sim = new CrewSim(grid, CREW, posts, { seed: 11 });
  const dt = 1 / 30;
  const player = { x: spawn[0], z: spawn[1] };
  const ppath = { pts: null, i: 0, pause: 3 };
  const postList = Object.values(POSTS).map(p => p.pos);
  let pick = 3;
  const reached = new Map(CREW.map(c => [c.id, new Set()]));
  const waits = new Map(CREW.map(c => [c.id, 0]));
  const problems = [];
  const note = msg => { if (problems.length < 12 && !problems.includes(msg)) problems.push(msg); };
  let worstGap = Infinity, maxWait = 0;
  const lastPos = new Map();
  // Each body's clip choice and blend, as the runtime runs them.
  let seedR = 5;
  const random = () => (seedR = (seedR * 16807) % 2147483647) / 2147483647;
  const anim = new Map(CREW.map(c => {
    const sk = npcModel(c.model)?.skeleton || 'm';
    const player = new ClipPlayer(CLIPS[sk].durations, NPC_STRIDE[sk], random);
    player.play('idle', 0);
    player.tick(0);
    return [c.id, { sk, gait: new Gait('idle'), player, still: 0, moving: 0 }];
  }));
  let stops = 0, worstStop = 0;
  const poseProblems = [];
  const poseNote = msg => { if (poseProblems.length < 8 && !poseProblems.includes(msg)) poseProblems.push(msg); };
  let switches = 0;
  // A stop shorter than this is the simulation's hitch at a corner or a give-way, not a pause: the walk must ride through it.
  const MIN_STAND = 0.15;
  for (let t = 0; t < 600; t += dt) {
    // The player walks post to post at 1.4 m/s and stands a few seconds at each.
    if (ppath.pause > 0) ppath.pause -= dt;
    else if (!ppath.pts) {
      pick = (pick * 7 + 3) % postList.length;
      const to = postList[pick];
      ppath.pts = grid.path([player.x, player.z], [to[0] + 1.2, to[1] + 1.2]);
      ppath.i = 1;
      if (!ppath.pts) ppath.pause = 1;
    } else {
      const tgt = ppath.pts[ppath.i];
      const dx = tgt[0] - player.x, dz = tgt[1] - player.z, d = Math.hypot(dx, dz);
      const go = Math.min(d, 1.4 * dt);
      if (d > 1e-6) { player.x += dx / d * go; player.z += dz / d * go; }
      if (d < 0.05 && ++ppath.i >= ppath.pts.length) { ppath.pts = null; ppath.pause = 2 + (pick % 5); }
    }
    sim.update(dt, player);
    for (const m of sim.members) {
      const prev = lastPos.get(m.id);
      if (!prev || prev[0] !== m.x || prev[1] !== m.z) {
        if (grid.blockedAt(m.x, m.z, CREW_RADIUS - 0.06, STEP_TOL)) note(`${m.id} stands in a wall, a bay or off the walk at [${m.x.toFixed(2)}, ${m.z.toFixed(2)}] (t=${t.toFixed(1)})`);
        if (prev) { prev[0] = m.x; prev[1] = m.z; } else lastPos.set(m.id, [m.x, m.z]);
      }
      if (m.state === 'act') reached.get(m.id).add(m.leg);
      const w = m.state === 'walk' && m.speed === 0 ? waits.get(m.id) + dt : 0;
      waits.set(m.id, w);
      maxWait = Math.max(maxWait, w);
      if (w > 12) note(`${m.id} has waited ${w.toFixed(1)} s at [${m.x.toFixed(1)}, ${m.z.toFixed(1)}]`);

      const an = anim.get(m.id);
      const before = an.gait.clip;
      const g = an.gait.step(m, dt, name => an.player.has(name));
      const moving = m.state === 'walk' && m.speed > 0.08;
      an.moving = moving ? an.moving + dt : 0;
      an.still = moving ? 0 : an.still + dt;
      if (g.changed) {
        switches++;
        if (isWalkClip(before) && !isWalkClip(g.clip) && m.state === 'walk' && !m.talking && an.still < MIN_STAND - 1e-6) {
          poseNote(`${m.id} dropped its walk after standing only ${an.still.toFixed(2)} s (t=${t.toFixed(1)})`);
        }
        if (isWalkClip(before) && isWalkClip(g.clip) && !moving) poseNote(`${m.id} changed stride while stopping (t=${t.toFixed(1)})`);
      }
      an.player.play(g.clip, g.fade);
      if (isWalkClip(g.clip)) an.player.setScale(g.clip, an.gait.timeScale(CLIPS[an.sk].speedOf(g.clip)));
      an.player.tick(dt);
      for (const [name, phase] of an.player.ended) {
        if (!isWalkClip(name) || isWalkClip(an.player.target)) continue;
        stops++;
        const gap = feetApart(an.sk, name, phase);
        worstStop = Math.max(worstStop, gap);
        if (gap > FEET_TOGETHER) poseNote(`${m.id} stopped with its feet ${gap.toFixed(2)} m apart (${name} faded out at ${phase.toFixed(3)} of its stride, t=${t.toFixed(1)})`);
      }
      const blend = an.player.blend;
      let sum = 0, walkW = 0;
      for (const [name, wt] of blend.weights) {
        if (!(wt >= 0 && wt <= 1)) poseNote(`${m.id}: clip ${name} at weight ${wt} (t=${t.toFixed(1)})`);
        sum += wt;
        if (isWalkClip(name)) walkW += wt;
      }
      if (Math.abs(sum - 1) > 1e-6) poseNote(`${m.id}: clip weights sum to ${sum.toFixed(4)}, so the body is pulled toward its bind pose (t=${t.toFixed(1)})`);
      if (moving && !isWalkClip(blend.target)) poseNote(`${m.id} moves while playing ${blend.target} (t=${t.toFixed(1)})`);
      if (an.moving > FADE.start + 0.05 && walkW < 1 - 1e-6) poseNote(`${m.id} has walked ${an.moving.toFixed(2)} s but its walk shows at ${walkW.toFixed(2)} (t=${t.toFixed(1)})`);
      if (an.still > STOP_AFTER + FADE.stop + 0.05 && walkW > 0) poseNote(`${m.id} has stood ${an.still.toFixed(2)} s still with its walk at ${walkW.toFixed(2)}: frozen mid-stride (t=${t.toFixed(1)})`);
    }
    for (let i = 0; i < sim.members.length; i++) for (let j = i + 1; j < sim.members.length; j++) {
      const a = sim.members[i], b = sim.members[j];
      const gap = Math.hypot(a.x - b.x, a.z - b.z);
      worstGap = Math.min(worstGap, gap);
      if (gap < 2 * CREW_RADIUS - 0.06) note(`${a.id} and ${b.id} overlap (${gap.toFixed(2)} m, t=${t.toFixed(1)})`);
    }
  }
  check(!problems.length, `${where}${CREW.length} people, 600 s: nobody in a wall or bay, closest pair ${worstGap.toFixed(2)} m, longest wait ${maxWait.toFixed(1)} s`, where + problems.join('\n         '));
  check(!poseProblems.length, `${where}clips: weights sum to one, walkers walk, standers stand, no flicker (${switches} clip changes), ${stops} stops end with the feet within ${worstStop.toFixed(2)} m`, where + poseProblems.join('\n         '));
  const missed = CREW.filter(c => reached.get(c.id).size < c.schedule.length).map(c => `${c.id} reached ${reached.get(c.id).size}/${c.schedule.length}`);
  check(!missed.length, `${where}everyone works every stop of their schedule`, where + missed.join(', '));
}

console.log(`npc: ${W.key} lines`);
{
  const BANNED = /\b(level|levels|button|game|games|quest|quests|menu|user|click|player|happy|wants?|wanted|xp|points)\b/i;
  const SCIFI_JARGON = /\b(dispatch|rig|rigs|rigged|rigging|off-world|off world|shuttle|shuttles|freighter|freighters|relay|relays|console|transmitter|beacon|beacons|clearance|transmitted|hull|hatch|bay|pad|pads|landing pad|skiff|skiffs|barge|barges|outpost|colony|headquarters|bunk|bunkhouse|sector|sub-zero|cistern|cisterns|dike|dikes|quay|bollard|gantry|sluice|manifold|impeller|flange|turnbuckle|turnbuckles|condensate|calipers|manifest|manifests|breaker|breakers|feeder|winch|winches|pylon|pylons|carapace|vessel|signal strip|signal hut|tally|tallyman)\b/i;
  const AWKWARD_COPY = /\b(from out of town|cargo cargo|walled building|lighthouse lamp tower|supply flight|benches?|crane cranes|stone stone|shipping shipping|boat boat)\b/i;
  const bad = [];
  const lines = allLines(CREW, TASKS);
  for (const { who, l } of lines) {
    const words = l.trim().split(/\s+/).length;
    if (words > 25) bad.push(`${who}: ${words} words: "${l}"`);
    if (/\d/.test(l)) bad.push(`${who}: a digit: "${l}"`);
    const m = l.match(BANNED);
    if (m) bad.push(`${who}: "${m[0]}" in "${l}"`);
    const jm = l.match(SCIFI_JARGON);
    if (jm) bad.push(`${who}: sci-fi jargon "${jm[0]}" in "${l}"`);
    const am = l.match(AWKWARD_COPY);
    if (am) bad.push(`${who}: awkward phrase "${am[0]}" in "${l}"`);
  }
  for (const c of CREW) {
    for (const set of c.talk?.default || []) if (set.length < 1 || set.length > 3) bad.push(`${c.id}: a line set of ${set.length}`);
    if (!c.name || !c.role) bad.push(`${c.id}: no name or role`);
  }
  check(!bad.length, `${where}${lines.length} lines, each at most 25 words, no digits, no banned words`, where + bad.join('\n         '));
}

console.log(`npc: ${W.key} tasks and unlocks`);
{
  const bad = [];
  const quests = new Set((WORLDS.find(x => x.id === W.worldId)?.quests || []).map(q => q.id));
  for (const s of world.data.sites) quests.add(s.questId);
  for (const c of CREW) {
    if (!c.bio || !c.bio.trim()) bad.push(`${c.id}: missing bio`);
    if (!Array.isArray(c.helpsWith) || !c.helpsWith.length) bad.push(`${c.id}: missing helpsWith`);
    for (const q of c.helpsWith || []) if (!quests.has(q)) bad.push(`${c.id}: helpsWith ${q} is not a quest here`);
    if (!Array.isArray(c.topics) || c.topics.length < 3) bad.push(`${c.id}: needs at least 3 topics`);
    const topicIds = new Set();
    for (const t of c.topics || []) {
      if (!t.id || topicIds.has(t.id)) bad.push(`${c.id}: duplicate or missing topic id "${t.id}"`);
      topicIds.add(t.id);
      if (!t.ask || !t.ask.trim()) bad.push(`${c.id}: topic ${t.id} missing ask`);
      if (!Array.isArray(t.say) || t.say.length < 1 || t.say.length > 3) bad.push(`${c.id}: topic ${t.id} needs 1 to 3 say lines`);
      if (t.when?.bench && !quests.has(t.when.bench)) bad.push(`${c.id}: topic ${t.id} when.bench ${t.when.bench} is not a quest here`);
      if (t.when?.beforeBench && !quests.has(t.when.beforeBench)) bad.push(`${c.id}: topic ${t.id} when.beforeBench ${t.when.beforeBench} is not a quest here`);
      if (t.when?.clue && !CLUES[t.when.clue]) bad.push(`${c.id}: topic ${t.id} when.clue ${t.when.clue} is not a clue`);
      if (t.when?.beforeClue && !CLUES[t.when.beforeClue]) bad.push(`${c.id}: topic ${t.id} when.beforeClue ${t.when.beforeClue} is not a clue`);
    }
    for (const q of Object.keys(c.talk?.afterBench || {})) if (!quests.has(q)) bad.push(`${c.id}: afterBench ${q} is not a bench here`);
    for (const k of Object.keys(c.talk?.afterClue || {})) if (!CLUES[k]) bad.push(`${c.id}: afterClue ${k} is not a clue`);
    if (c.task && !TASKS[c.task]) bad.push(`${c.id}: task ${c.task} undeclared`);
    if (!npcModel(c.model)) bad.push(`${c.id}: model ${c.model} undeclared`);
  }
  const models = CREW.map(c => c.model);
  const twice = models.filter((m, i) => models.indexOf(m) !== i);
  if (twice.length) bad.push(`the same body twice on one world: ${twice.join(', ')}`);
  for (const t of Object.values(TASKS)) {
    if (t.worldId !== W.worldId) bad.push(`${t.id}: worldId ${t.worldId}, expected ${W.worldId}`);
    const giver = CREW.find(c => c.id === t.giver);
    if (!giver || giver.task !== t.id) bad.push(`${t.id}: giver ${t.giver} does not hold it`);
    const [x, z] = t.item.pos;
    if (grid.blockedAt(x, z, 0.5)) bad.push(`${t.id}: item spot is not clear ground`);
    if (inKeepOff(x, z, 1)) bad.push(`${t.id}: item spot is on the boss arena`);
    if (!grid.path(spawn, [x, z])) bad.push(`${t.id}: item spot unreachable`);
    if (!getLore(`crew:${t.id}`)) bad.push(`${t.id}: crew:${t.id} does not resolve in story/lore.js`);
  }
  check(!bad.length, `${where}${Object.keys(TASKS).length} task(s) and every unlock name real things`, where + bad.join('\n         '));
}
world.dispose?.();
}

console.log('npc: across worlds');
{
  const bad = [];
  const ids = CREW_WORLDS.flatMap(w => w.crew.map(c => c.id));
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupIds.length) bad.push(`member ids used twice: ${dupIds.join(', ')}`);
  const tids = CREW_WORLDS.flatMap(w => Object.keys(w.tasks));
  const dupT = tids.filter((id, i) => tids.indexOf(id) !== i);
  if (dupT.length) bad.push(`task ids used twice: ${dupT.join(', ')}`);
  const names = CREW_WORLDS.flatMap(w => w.crew.map(c => c.name));
  const dupN = names.filter((n, i) => names.indexOf(n) !== i);
  if (dupN.length) bad.push(`names used twice: ${dupN.join(', ')}`);
  // Each world's errand: its old task in its crew file, or (once its side leads are built) the story lead that grew
  // out of it (`fromTask`); `verify:leads` checks the leads themselves.
  const { LEAD_WORLDS } = await import('../src/npc/leads.js');
  const errands = w => LEAD_WORLDS.find(l => l.key === w.key).leads.filter(l => l.fromTask).length;
  const withoutTask = CREW_WORLDS.filter(w => errands(w) !== 1 || Object.keys(w.tasks).length > 1).map(w => w.key);
  if (withoutTask.length) bad.push(`worlds without exactly one task or story lead grown from one: ${withoutTask.join(', ')}`);
  check(!bad.length, `${CREW_WORLDS.length} worlds, ${ids.length} people, unique ids, names and tasks`, bad.join('\n         '));
}

console.log('npc: no XP');
{
  const dirs = ['src/npc', 'src/three/npc'].map(d => join(root, d)).filter(existsSync);
  const bad = [];
  for (const d of dirs) for (const f of readdirSync(d, { recursive: true })) {
    if (!/\.m?js$/.test(f)) continue;
    const src = readFileSync(join(d, f), 'utf8');
    if (/addXp|gradeStage|completeQuest/.test(src)) bad.push(f);
  }
  check(!bad.length, 'nothing in the crew code pays XP or grades', `XP or grading in: ${bad.join(', ')}`);
}

console.log('npc: models');
{
  const dir = join(root, 'public', NPC_MODEL_DIR);
  const manifestPath = join(dir, 'manifest.json');
  const missing = [];
  for (const m of NPC_MODELS) for (const f of [`${m.id}.glb`, `${m.id}.lite.glb`]) if (!existsSync(join(dir, f))) missing.push(f);
  for (const f of ['clips-m.glb', 'clips-f.glb', 'manifest.json', 'LICENSE-rocketbox.txt']) if (!existsSync(join(dir, f))) missing.push(f);
  check(!missing.length, `${NPC_MODELS.length} bodies (desktop and handset), two clip files, manifest and licence present`, `missing: ${missing.join(', ')}`);
  if (!missing.length) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const used = new Set(['walk', 'walkSlow', 'talk', ...CREW_WORLDS.flatMap(w => w.crew.flatMap(c => c.schedule.map(s => s.act)))]);
    const clipFiles = {};
    for (const sk of ['m', 'f']) clipFiles[sk] = await loadNpcGlb(join(dir, `clips-${sk}.glb`));
    const bad = [];
    let heaviest = 0;
    for (const m of NPC_MODELS) {
      for (const f of [`${m.id}.glb`, `${m.id}.lite.glb`]) heaviest = Math.max(heaviest, statSync(join(dir, f)).size);
      const body = await loadNpcGlb(join(dir, `${m.id}.glb`));
      const scene = body.scene;
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene, true);
      const h = box.max.y - box.min.y;
      if (h < 1.5 || h > 2.0 || Math.abs(box.min.y) > 0.05) bad.push(`${m.id}: stands ${h.toFixed(2)} m from y ${box.min.y.toFixed(2)}`);
      const names = new Set();
      scene.traverse(o => names.add(o.name));
      const clips = clipFiles[m.skeleton].animations;
      for (const name of used) {
        const clip = clips.find(c => c.name === name);
        if (!clip) { bad.push(`${m.id}: clip ${name} missing from clips-${m.skeleton}`); continue; }
        const unbound = clip.tracks.filter(t => !names.has(t.name.split('.')[0]));
        if (unbound.length) bad.push(`${m.id}: ${unbound.length} tracks of ${name} bind to nothing`);
        if (!manifest.clips?.[m.skeleton]?.[name]) bad.push(`${m.id}: ${name} not in the manifest`);
      }
      // Every clip it plays, on this body: ankles on the ground, knees no more bent than a person's, and
      // standing clips with the head over the feet. A clip baked against the wrong rest skeleton fails here
      // (2026-12-17: idle, look and talk lifted one foot, bent that knee 60-80 degrees and hung the head
      // 0.2-0.4 m ahead of the feet).
      const mixer = new THREE.AnimationMixer(scene);
      const bone = {};
      scene.traverse(o => { if (/^Bip01_(L_Foot|R_Foot|L_Calf|R_Calf|L_Thigh|R_Thigh|Head)$/.test(o.name)) bone[o.name.slice(6)] = o; });
      const at = n => bone[n].getWorldPosition(new THREE.Vector3());
      const knee = s => { const c = at(`${s}_Calf`); return 180 - at(`${s}_Thigh`).sub(c).angleTo(at(`${s}_Foot`).sub(c)) * 180 / Math.PI; };
      if (Object.keys(bone).length !== 7) bad.push(`${m.id}: legs or head bones not found`);
      else for (const name of used) {
        const clip = clips.find(c => c.name === name);
        if (!clip) continue;
        const walking = isWalkClip(name);
        const a = mixer.clipAction(clip);
        a.reset().play();
        let lo = Infinity, hi = 0, bend = 0, lean = 0;
        const N = 24;
        for (let i = 0; i < N; i++) {
          a.time = i / N * clip.duration;
          mixer.update(0);
          scene.updateMatrixWorld(true);
          const l = at('L_Foot'), r = at('R_Foot'), h = at('Head');
          const low = Math.min(l.y, r.y);
          lo = Math.min(lo, low); hi = Math.max(hi, low);
          bend = Math.max(bend, knee('L'), knee('R'));
          lean = Math.max(lean, Math.hypot(h.x - (l.x + r.x) / 2, h.z - (l.z + r.z) / 2));
        }
        a.stop();
        if (lo < 0.03 || hi > 0.16) bad.push(`${m.id} ${name}: lowest ankle between ${lo.toFixed(3)} and ${hi.toFixed(3)} m (on the ground: 0.03-0.16)`);
        if (bend > (walking ? 90 : 35)) bad.push(`${m.id} ${name}: a knee bends ${bend.toFixed(0)} degrees (at most ${walking ? 90 : 35})`);
        if (!walking && lean > 0.15) bad.push(`${m.id} ${name}: head ${lean.toFixed(2)} m off the feet (standing: at most 0.15)`);
      }
      mixer.uncacheRoot(scene);
    }
    check(!bad.length, `every body stands 1.5-2.0 m, binds every clip it plays, and holds a human pose in each (ankles down, knees and head in range) (largest file ${(heaviest / 1048576).toFixed(1)} MB)`, bad.join('\n         '));
  }
}

console.log('npc: stride');
{
  // Where the feet pass in each walk clip, measured, against the table the runtime stops on.
  const bad = [];
  for (const sk of ['m', 'f']) for (const name of ['walk', 'walkSlow']) {
    const a = CLIPS[sk].apart[name];
    const found = [];
    for (let i = 0; i < STRIDE_N; i++) {
      const x = a[i], y = a[(i + 1) % STRIDE_N];
      if (Math.sign(x) !== Math.sign(y)) found.push((i + x / (x - y)) / STRIDE_N);
    }
    const table = NPC_STRIDE[sk]?.[name] || [];
    const off = table.length !== found.length || table.some((p, i) => Math.abs(p - found[i]) > 0.01);
    if (off) bad.push(`${sk} ${name}: NPC_STRIDE says [${table.join(', ')}], the clip's feet pass at [${found.map(p => p.toFixed(3)).join(', ')}]`);
  }
  check(!bad.length, 'NPC_STRIDE matches where the feet pass in every walk clip', bad.join('\n         '));
}

console.log('npc: inbox messages');
{
  const bad = [];
  const MSG_BANNED = /\b(xp|button|click|player|user|level|levels|game|games|quest|quests|menu)\b/i;
  const SCIFI_JARGON = /\b(dispatch|rig|rigs|rigged|rigging|off-world|off world|shuttle|shuttles|freighter|freighters|relay|relays|console|transmitter|beacon|beacons|clearance|transmitted|hull|hatch|bay|pad|pads|landing pad|skiff|skiffs|barge|barges|outpost|colony|headquarters|bunk|bunkhouse|sector|sub-zero|cistern|cisterns|dike|dikes|quay|bollard|gantry|sluice|manifold|impeller|flange|turnbuckle|turnbuckles|condensate|calipers|manifest|manifests|breaker|breakers|feeder|winch|winches|pylon|pylons|carapace|vessel|signal strip|signal hut|tally|tallyman)\b/i;
  const AWKWARD_COPY = /\b(from out of town|cargo cargo|walled building|lighthouse lamp tower|supply flight|benches?|crane cranes|stone stone|shipping shipping|boat boat)\b/i;
  const AI_TELLS = /\b(testament|tapestry|delve|pivotal|unwavering)\b/i;
  const NOT_JUST = /not (just|only|merely)\b.{1,60}\bbut\b/i;
  const EMOJI = /\p{Extended_Pictographic}/u;
  const allQ = WORLDS.flatMap(w => w.quests.map(q => ({ key: `${w.id}/${q.id}`, worldId: w.id, title: q.title })));
  const indexByKey = new Map(INBOX_INDEX.map(m => [m.questKey, m]));
  const allNpcs = CREW_WORLDS.flatMap(w => w.crew.map(c => c.id));
  const senders = new Set();

  if (INBOX_INDEX.length !== allQ.length) bad.push(`INBOX_INDEX has ${INBOX_INDEX.length} entries, expected ${allQ.length}`);
  if (INBOX_MESSAGE_LIST.length !== allQ.length) bad.push(`INBOX_MESSAGES has ${INBOX_MESSAGE_LIST.length} entries, expected ${allQ.length}`);

  for (const q of allQ) {
    const idx = indexByKey.get(q.key);
    const msg = INBOX_MESSAGES[q.key];
    if (!idx) { bad.push(`INBOX_INDEX missing ${q.key}`); continue; }
    if (!msg) { bad.push(`INBOX_MESSAGES missing ${q.key}`); continue; }
    for (const f of ['id', 'questKey', 'worldId', 'fromId', 'fromName', 'fromRole', 'subject']) {
      if (idx[f] !== msg[f]) bad.push(`${q.key}: index.${f} ("${idx[f]}") !== msg.${f} ("${msg[f]}")`);
    }
    const cw = CREW_WORLDS.find(c => c.worldId === msg.worldId);
    const npc = cw?.crew.find(c => c.id === msg.fromId);
    if (!npc) bad.push(`${q.key}: unknown sender ${msg.fromId}`);
    else {
      if (npc.name !== msg.fromName) bad.push(`${q.key}: sender name "${msg.fromName}" !== "${npc.name}"`);
      if (npc.role !== msg.fromRole) bad.push(`${q.key}: sender role "${msg.fromRole}" !== "${npc.role}"`);
      senders.add(npc.id);
    }
    if (!Array.isArray(msg.body) || msg.body.length < 2) bad.push(`${q.key}: needs at least 2 body paragraphs`);
    if (!msg.signoff || !msg.signoff.trim()) bad.push(`${q.key}: missing signoff`);
    const text = [msg.subject, ...(msg.body || []), msg.signoff || ''].join(' ');
    if (EMOJI.test(text)) bad.push(`${q.key}: contains emoji`);
    if (/—/.test(text)) bad.push(`${q.key}: contains em dash`);
    const m = text.match(MSG_BANNED);
    if (m) bad.push(`${q.key}: banned word "${m[0]}"`);
    const jm = text.match(SCIFI_JARGON);
    if (jm) bad.push(`${q.key}: sci-fi jargon "${jm[0]}"`);
    const am = text.match(AWKWARD_COPY);
    if (am) bad.push(`${q.key}: awkward phrase "${am[0]}"`);
    const ai = text.match(AI_TELLS);
    if (ai) bad.push(`${q.key}: AI tell word "${ai[0]}"`);
    if (NOT_JUST.test(text)) bad.push(`${q.key}: contains "not just ... but" pattern`);
  }
  const silent = allNpcs.filter(id => !senders.has(id));
  if (silent.length) bad.push(`NPCs with no inbox message: ${silent.join(', ')}`);
  check(!bad.length, `${allQ.length} inbox messages match index and curriculum; all ${allNpcs.length} NPCs write at least once; clean human voice`, bad.join('\n         '));
}

console.log(failures ? `\nverify:npc FAILED (${failures})` : '\nverify:npc passed');
process.exit(failures ? 1 : 0);
