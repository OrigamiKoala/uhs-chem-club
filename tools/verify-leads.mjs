#!/usr/bin/env node
/**
 * verify-leads.mjs — side leads (docs/plans/side-leads-plan.md), headless. `npm run verify:leads [world]`.
 *
 *  1. Data: unique ids; each lead sits in its own world's file; its giver and every talk/deliver person is on that
 *     world's crew; every step is a known kind and names what it needs (a prop with a known look, an item, a field
 *     check module, options with exactly one right answer); `requires` names real benches and clues.
 *  2. Spots: every prop and item passes `tools/lib/lead-spots.mjs` (clear, reachable, off bays, the arena, the
 *     landing, benches, posts, problem props and each other), stands on ground flat to 0.08 m under its footprint,
 *     and with every prop standing as a wall every crew post is still reachable and every schedule leg still walks.
 *  3. Copy: every line at most 25 words and two sentences; none of the narrative words the bible bans or that give
 *     an atom a motive; digits only in codes (DC-7, 30-A); story words gated by the clue or bench that earns them
 *     (bible §9 gating table), and every glossary term only after the bench that defines it.
 *  4. Threads: every piece is filed by exactly the lead `threads.js` names (pieces on worlds not built yet are
 *     listed as pending); every thread has a beat (two sentences at most) and an epilogue shot.
 *  5. The step machine: every lead reaches `done` from every order the player can try things in, never moves a step
 *     whose `requires` are not met, is not offered before its own `requires`, and an old task's flags carry over.
 *  6. Field checks: one stage; a prompt of one sentence and at most 25 words; three one-sentence hints; a reward of
 *     at most 40 words; the solution passes and every miss is refused with a reason; it builds on its gating bench,
 *     which the lead requires; none of the gating bench's typed answers appears in it, and its answer is none of them.
 *  7. Nothing under src/npc, src/three/npc or the field-check overlay pays XP or grades.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { installDomShim } = await import('./lib/dom-shim.mjs');
installDomShim({ tier: 'T4' });
const { leadWorld, spotProblems, leadThings } = await import('./lib/lead-spots.mjs');
const { CREW_WORLDS, simPostsOf, walkFor } = await import('../src/npc/crews.js');
const { LEAD_WORLDS, ALL_LEADS } = await import('../src/npc/leads.js');
const LS = await import('../src/npc/lead-state.js');
const { talkFor } = await import('../src/npc/talk.js');
const { PIECES, THREADS, THREAD_BEATS, EPILOGUE, piecesOf } = await import('../src/story/threads.js');
const { CLUES } = await import('../src/story/saga.js');
const { WORLDS, allQuests } = await import('../src/learn/curriculum.js');
const { LEAD_LOOKS } = await import('../src/three/npc/lead-props.js');
const { makeKit } = await import('../src/three/mystery/props.js');
const { collectBoxes } = await import('./lib/overlap.mjs');
const THREE = await import('three');
const { bayBoxes } = await import('../src/three/bench-bay.js');
const { WalkGrid, bayRects, CREW_RADIUS } = await import('../src/npc/crew-sim.js');

let failures = 0;
let pendingNote = [];
const check = (cond, okMsg, failMsg) => {
  if (cond) console.log(`  ok   ${okMsg}`);
  else { failures++; console.log(`  FAIL ${failMsg}`); }
};
const only = process.argv[2] || null;
const QUEST_KEYS = new Set(allQuests().map(q => q.key));
const questOrder = key => {
  const [wid, qid] = key.split('/');
  const w = WORLDS.find(x => x.id === wid);
  return { w: WORLDS.indexOf(w), q: w ? w.quests.findIndex(q => q.id === qid) : -1 };
};
const builtWorlds = LEAD_WORLDS.filter(w => !w.stub && (!only || w.key === only));

/* ---------------------------------------------------------------- copy rules */

const BANNED = /\b(quests?|levels?|buttons?|games?|menus?|users?|xp|side quests?|click|players?|happy|wants?|wanted|points)\b/i;
const CODE = /\b[A-Z]{1,3}-\d+[A-Z]?\b|\b\d+-[A-Z]\b/g;
const sentences = l => l.split(/(?<=[.!?])["”']?\s+(?=[A-Z"“])/).filter(Boolean).length;
const words = l => l.trim().split(/\s+/).length;

/** Story words and what earns them (bible §9). A line passes when its lead's requirements so far meet one option. */
const GATED = [
  { re: /\bcatalyst\b/i, any: [{ clues: ['clue_quicklight_flare'] }] },
  { re: /\b(nuclear|radiation|radioactive)\b/i, any: [{ clues: ['clue_thornmere_carapace'] }, { benches: ['unit14/q1-still-warm'] }] },
  { re: /\bhalf-li(fe|ves)\b/i, any: [{ benches: ['unit14/q5-half-gone'] }] },
  { re: /\b(reactor|uranium|fission)\b/i, any: [{ benches: ['unit14/q6-shortfall'] }] }
];

/** Every glossary term, with the bench that defines it. */
const GLOSSARY = [];
for (const w of CREW_WORLDS) {
  const g = await import(`../src/learn/glossary/${w.key}.js`);
  for (const t of g.TERMS || []) if (t.re && t.quest) GLOSSARY.push({ re: t.re, term: t.term, worldId: w.worldId, key: `${w.worldId}/${t.quest}` });
}

/** A bench key in `have`, or a later bench on the same world, earns `key`. */
function benchEarned(key, have) {
  const k = questOrder(key);
  return [...have].some(h => { const o = questOrder(h); return o.w === k.w && o.q >= k.q; });
}

/**
 * `worldId` is the lead's world: its own glossary's terms must follow the bench that defines them (as
 * `verify:teaching` holds a bench's copy). Another world's term may be that world's everyday word here ("salt" on a
 * salt refinery); those are read line by line, not matched.
 */
function copyProblems(text, req, worldId) {
  const bad = [];
  const n = words(text);
  if (n > 25) bad.push(`${n} words`);
  if (sentences(text) > 2) bad.push('more than two sentences');
  const m = text.match(BANNED);
  if (m) bad.push(`"${m[0]}"`);
  if (/\d/.test(text.replace(CODE, ''))) bad.push('a digit outside a code');
  for (const g of GATED) {
    if (!g.re.test(text)) continue;
    const ok = g.any.some(o => (o.clues || []).every(c => req.clues.has(c)) && (o.benches || []).every(b => benchEarned(b, req.benches)));
    if (!ok) bad.push(`"${text.match(g.re)[0]}" before what earns it`);
  }
  for (const t of GLOSSARY) {
    if (t.worldId !== worldId || !t.re.test(text)) continue;
    if (!benchEarned(t.key, req.benches)) bad.push(`"${t.term}" before ${t.key} defines it`);
  }
  return bad;
}

/** What has been required by the time step `i` is open (the lead's own, plus every step's up to and including `i`). */
function reqUpTo(lead, i) {
  const benches = new Set(lead.requires?.benches || []);
  const clues = new Set(lead.requires?.clues || []);
  for (let k = 0; k <= i && k < lead.steps.length; k++) {
    for (const b of lead.steps[k].requires?.benches || []) benches.add(b);
    for (const c of lead.steps[k].requires?.clues || []) clues.add(c);
  }
  return { benches, clues };
}

/* ---------------------------------------------------------------- 1. data */

console.log('leads: data');
{
  const bad = [];
  const ids = LEAD_WORLDS.flatMap(w => w.leads.map(l => l.id));
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) bad.push(`lead ids used twice: ${dup.join(', ')}`);
  for (const w of builtWorlds) {
    const crew = new Set(CREW_WORLDS.find(c => c.key === w.key).crew.map(c => c.id));
    for (const lead of w.leads) {
      const at = `${w.key}/${lead.id}`;
      if (lead.worldId !== w.worldId) bad.push(`${at}: worldId ${lead.worldId}, expected ${w.worldId}`);
      if (!['story', 'check'].includes(lead.kind)) bad.push(`${at}: kind ${lead.kind}`);
      if (!crew.has(lead.giver)) bad.push(`${at}: giver ${lead.giver} is not on this world's crew`);
      if (!lead.steps?.length || lead.steps.length > 4) bad.push(`${at}: ${lead.steps?.length || 0} steps (2 to 4)`);
      if (lead.steps?.[0]?.do !== 'talk' || lead.steps[0].who !== lead.giver) bad.push(`${at}: the first step is not the giver's ask`);
      if (!lead.note?.title || !lead.note?.text) bad.push(`${at}: no field note`);
      if (!lead.pieces?.length) bad.push(`${at}: files no piece`);
      const reqs = [lead.requires, ...lead.steps.map(s => s.requires)].filter(Boolean);
      for (const r of reqs) {
        for (const b of r.benches || []) if (!QUEST_KEYS.has(b)) bad.push(`${at}: requires ${b}, not a quest`);
        for (const c of r.clues || []) if (!CLUES[c]) bad.push(`${at}: requires ${c}, not a clue`);
      }
      for (const [pid, p] of Object.entries(lead.props || {})) {
        if (!LEAD_LOOKS[p.look]) bad.push(`${at}: prop ${pid} has no look "${p.look}" in lead-props.js`);
        if (!p.label) bad.push(`${at}: prop ${pid} has no label`);
      }
      lead.steps.forEach((s, i) => {
        const where = `${at} step ${i + 1}`;
        if (!LS.STEP_KINDS.includes(s.do)) bad.push(`${where}: unknown step "${s.do}"`);
        if (s.do === 'talk' && !crew.has(s.who)) bad.push(`${where}: ${s.who} is not on this world's crew`);
        if (s.do === 'deliver' && !crew.has(s.to)) bad.push(`${where}: ${s.to} is not on this world's crew`);
        if ((s.do === 'talk' || s.do === 'deliver' || s.do === 'inspect' || s.do === 'choose') && !s.say?.length) bad.push(`${where}: says nothing`);
        if ((s.do === 'inspect' || s.do === 'check') && !lead.props?.[s.prop]) bad.push(`${where}: prop ${s.prop} undeclared`);
        if (s.do === 'find' && (!s.item?.id || !s.item?.label || !s.item?.pos)) bad.push(`${where}: item needs id, label and pos`);
        if (s.do === 'deliver' && !lead.steps.slice(0, i).some(x => x.do === 'find')) bad.push(`${where}: delivers before anything is found`);
        if (s.do === 'choose') {
          if ((s.options || []).filter(o => o.right).length !== 1) bad.push(`${where}: needs exactly one right option`);
          for (const o of s.options || []) {
            if (!lead.props?.[o.prop]) bad.push(`${where}: option prop ${o.prop} undeclared`);
            if (!o.right && !o.miss) bad.push(`${where}: option ${o.prop} has no miss reason`);
          }
        }
        if (s.do === 'check' && !existsSync(join(root, `src/npc/checks/${s.check}.js`))) bad.push(`${where}: no field check src/npc/checks/${s.check}.js`);
        if (i > 0 && s.do !== 'talk' && !(s.do === 'deliver' && s.to === lead.giver) && !s.remind) bad.push(`${where}: the giver has no reminder while it is open`);
        if (s.requires && !s.wait) bad.push(`${where}: gated, but the giver has no line saying why it waits`);
      });
      if (lead.kind === 'check' && !lead.steps.some(s => s.do === 'check')) bad.push(`${at}: a check lead with no check step`);
    }
  }
  check(!bad.length, `${builtWorlds.length} built world(s), ${Object.keys(ALL_LEADS).length} leads (old tasks included): every name and step is real`, bad.join('\n         '));
}

/* ---------------------------------------------------------------- 2. spots */

for (const w of builtWorlds) {
  console.log(`leads: ${w.key} spots`);
  const W = await leadWorld(w.key);
  const bad = [];
  for (const t of W.things) {
    const [x, z] = t.pos;
    for (const p of spotProblems(W, x, z, t.r, `${t.lead}/${t.id}`, { item: t.kind === 'item' })) bad.push(`${t.lead}/${t.id}: ${p}`);
    // Flat enough under the footprint that nothing floats or sinks at a corner.
    const hs = [];
    for (let a = 0; a < 8; a++) hs.push(W.world.getTerrainHeight(x + Math.cos(a * Math.PI / 4) * t.r, z + Math.sin(a * Math.PI / 4) * t.r));
    hs.push(W.world.getTerrainHeight(x, z));
    const span = Math.max(...hs) - Math.min(...hs);
    if (span > 0.08) bad.push(`${t.lead}/${t.id}: ground varies ${span.toFixed(2)} m under it (sinks or floats)`);
  }
  check(!bad.length, `${w.key}: ${W.things.length} prop(s) and item(s) on clear, flat, reachable ground, off bays, benches, posts, the arena and the landing`, bad.join('\n         '));

  // Built and stood in the world, no prop passes through anything the world draws. The props' parts are thin
  // (boards, plates), which overlap.mjs reads as contact, so each prop is tested as its whole box, shrunk by the same
  // 0.06 m tolerance, against every body the world draws (ground, sky and decals exempt, as there).
  {
    const kit = makeKit();
    const worldBoxes = collectBoxes(W.world.scene, { tolerance: 0.06, label: o => o.name || `${o.type}#${o.id}` });
    const hits = [];
    let n = 0;
    for (const lead of w.leads) for (const [pid, p] of Object.entries(lead.props || {})) {
      n++;
      const { group } = LEAD_LOOKS[p.look](kit);
      group.position.set(p.pos[0], W.world.getTerrainHeight(p.pos[0], p.pos[1]), p.pos[1]);
      group.rotation.y = p.yaw || 0;
      group.updateMatrixWorld(true);
      const box = new THREE.Box3();
      for (const b of group.userData.partBoxes || []) box.union(b.clone().applyMatrix4(group.matrixWorld));
      group.traverse(o => { if (o.isMesh) box.union(new THREE.Box3().setFromObject(o)); });
      box.expandByScalar(-0.06);
      for (const wb of worldBoxes) if (wb.box.intersectsBox(box)) hits.push(`${lead.id}/${pid} passes through ${wb.name}`);
    }
    check(!hits.length, `${w.key}: ${n} lead prop(s) pass through nothing the world draws`, [...new Set(hits)].join('\n         '));
  }

  // With the props standing as walls, the crew still reach every post and walk every leg.
  const props = W.things.filter(t => t.kind === 'prop').map(t => ({ x: t.pos[0], z: t.pos[1], radius: t.r }));
  const base = [...W.world.colliders];
  W.world.colliders = [...base, ...props];
  const grid = new WalkGrid(W.world, bayRects(W.world, bayBoxes), walkFor(w.key, W.world));
  W.world.colliders = base;
  const cfg = CREW_WORLDS.find(c => c.key === w.key);
  const posts = simPostsOf(cfg.posts);
  const walk = [];
  for (const [id, p] of Object.entries(posts)) if (!grid.path(W.spawn, p.pos)) walk.push(`post ${id} is cut off`);
  for (const c of cfg.crew) for (let i = 0; i < c.schedule.length; i++) {
    const a = posts[c.schedule[i].post].pos, b = posts[c.schedule[(i + 1) % c.schedule.length].post].pos;
    if (!grid.path(a, b)) walk.push(`${c.id}: leg ${i} is cut off`);
  }
  for (const t of W.things) if (!grid.path(W.spawn, t.pos) && t.kind === 'item') walk.push(`${t.lead}/${t.id} is cut off`);
  check(!walk.length, `${w.key}: with the props standing, every post is reachable and every schedule leg walks`, walk.join('\n         '));
  W.world.dispose?.();
}

/* ---------------------------------------------------------------- 3. copy */

console.log('leads: copy');
{
  const bad = [];
  let n = 0;
  for (const w of builtWorlds) for (const lead of w.leads) {
    lead.steps.forEach((s, i) => {
      const req = reqUpTo(lead, i);
      for (const l of [...(s.say || []), ...(s.remind || []), ...(s.wait || []), ...(s.options || []).map(o => o.miss).filter(Boolean)]) {
        n++;
        for (const p of copyProblems(l, req, lead.worldId)) bad.push(`${lead.id} step ${i + 1}: ${p}: "${l}"`);
      }
    });
    const all = reqUpTo(lead, lead.steps.length);
    for (const l of [lead.note.text, lead.note.title, ...Object.values(lead.props || {}).map(p => p.label)]) {
      n++;
      for (const p of copyProblems(l, all, lead.worldId)) bad.push(`${lead.id} note: ${p}: "${l}"`);
    }
    for (const pid of lead.pieces || []) {
      if (!PIECES[pid]) continue;
      n++;
      for (const p of copyProblems(PIECES[pid].line, all, lead.worldId)) bad.push(`piece ${pid}: ${p}: "${PIECES[pid].line}"`);
    }
  }
  check(!bad.length, `${n} lead lines: at most 25 words and two sentences, no banned word, no stray digit, every gated word earned`, bad.join('\n         '));
}

/* ---------------------------------------------------------------- 4. threads */

console.log('leads: threads');
{
  const bad = [];
  const pending = [];
  const threadIds = new Set(THREADS.map(t => t.id));
  for (const [pid, p] of Object.entries(PIECES)) {
    if (!threadIds.has(p.thread)) bad.push(`piece ${pid}: unknown thread ${p.thread}`);
    const lw = LEAD_WORLDS.find(w => w.worldId === p.world);
    if (!lw) { bad.push(`piece ${pid}: unknown world ${p.world}`); continue; }
    if (lw.stub) { pending.push(pid); continue; }
    const lead = ALL_LEADS[p.lead];
    if (!lead) bad.push(`piece ${pid}: lead ${p.lead} is not on ${lw.key}`);
    else if (!(lead.pieces || []).includes(pid)) bad.push(`piece ${pid}: lead ${p.lead} does not file it`);
  }
  for (const lead of Object.values(ALL_LEADS)) for (const pid of lead.pieces || []) {
    if (!PIECES[pid]) bad.push(`${lead.id} files ${pid}, which threads.js does not list`);
    else if (PIECES[pid].lead !== lead.id) bad.push(`${lead.id} files ${pid}, which threads.js gives to ${PIECES[pid].lead}`);
  }
  for (const t of THREADS) {
    if (!piecesOf(t.id).length) bad.push(`thread ${t.id} has no pieces`);
    const beat = THREAD_BEATS[t.id];
    if (!beat) bad.push(`thread ${t.id} has no beat`);
    else {
      if (sentences(beat) > 2) bad.push(`thread ${t.id}: beat is more than two sentences`);
      for (const s of beat.split(/(?<=[.!?])\s+/)) if (words(s) > 25) bad.push(`thread ${t.id}: a beat sentence over 25 words`);
    }
    if (!EPILOGUE.shots[t.id]) bad.push(`thread ${t.id} has no epilogue shot`);
  }
  for (const s of [...EPILOGUE.baseline, ...Object.values(EPILOGUE.shots)]) if (s.say && words(s.say) > 25) bad.push(`epilogue line over 25 words: "${s.say}"`);
  pendingNote = pending;
  check(!bad.length, `${Object.keys(PIECES).length} pieces in ${THREADS.length} threads, each filed by the lead threads.js names; every thread has a beat and an epilogue shot (${pending.length} pieces on worlds not built yet)`, bad.join('\n         '));
}

/* ---------------------------------------------------------------- 5. the step machine */

console.log('leads: step machine');
{
  const bad = [];
  let runs = 0;
  // A small seeded shuffle, so every run of the check tries the same orders.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const lead of Object.values(ALL_LEADS)) {
    const crew = CREW_WORLDS.find(c => c.worldId === lead.worldId).crew;
    const allReq = { benches: new Set(), clues: new Set() };
    for (const r of [lead.requires, ...lead.steps.map(s => s.requires)].filter(Boolean)) {
      for (const b of r.benches || []) allReq.benches.add(b);
      for (const c of r.clues || []) allReq.clues.add(c);
    }
    const full = { cleared: allReq.benches, clues: allReq.clues };
    // One try: talk to anyone, work any target, at random, until done or 400 tries.
    const play = ctx => {
      let raw = null;
      for (let k = 0; k < 400 && !LS.isDone(lead, raw); k++) {
        const targets = LS.leadTargets(lead, raw, ctx);
        const pick = Math.floor(rnd() * (crew.length + targets.length));
        if (pick < crew.length) {
          const res = talkFor(crew[pick], { leads: [{ lead, raw }], leadCtx: ctx });
          if (res.lead) raw = res.lead.next;
        } else {
          const t = targets[pick - crew.length];
          const res = LS.targetAction(lead, raw, t.ref, ctx);
          if (res?.openCheck) raw = LS.advance(lead, raw);   // the check passed
          else if (res?.next !== undefined) raw = res.next;
        }
      }
      return raw;
    };
    for (let r = 0; r < 25; r++) { runs++; if (!LS.isDone(lead, play(full))) { bad.push(`${lead.id}: did not reach done on a random order`); break; } }
    // Without its own requirements it is never offered; without a step's, that step never moves.
    if ((lead.requires?.benches?.length || lead.requires?.clues?.length)) {
      const raw = play({ cleared: new Set(), clues: new Set() });
      if (LS.stepsDone(lead, raw) > 0) bad.push(`${lead.id}: began before its requirements were met`);
    }
    lead.steps.forEach((s, i) => {
      if (!s.requires) return;
      const ctx = { cleared: new Set([...full.cleared].filter(b => !(s.requires.benches || []).includes(b))), clues: new Set([...full.clues].filter(c => !(s.requires.clues || []).includes(c))) };
      const raw = play(ctx);
      if (LS.stepsDone(lead, raw) > i) bad.push(`${lead.id}: step ${i + 1} moved without its requirements`);
    });
    if (lead.fromTask) {
      const want = { asked: 1, carrying: 2, done: 3 };
      for (const [flag, n] of Object.entries(want)) if (LS.stepsDone(lead, LS.migrateTask(lead, flag)) !== Math.min(n, lead.steps.length)) bad.push(`${lead.id}: an old "${flag}" task flag does not carry over as ${n} steps`);
      if (lead.steps[1]?.do !== 'find' || lead.steps[2]?.do !== 'deliver') bad.push(`${lead.id}: grew from a task but its steps 2-3 are not the find and the return`);
    }
  }
  check(!bad.length, `${Object.keys(ALL_LEADS).length} leads reach done from ${runs} random orders; gates hold; old task flags carry over`, bad.join('\n         '));
}

/* ---------------------------------------------------------------- 6. field checks */

console.log('leads: field checks');
// The bench runner needs the UI stub, which would trip the worlds' canvas shims: install it only now.
const { installUiStub } = await import('./lib/ui-stub.mjs');
installUiStub();
const RUNNER = await import('../src/learn/engine/stagerunner.js');
{
  const bad = [];
  let n = 0;
  for (const w of builtWorlds) for (const lead of w.leads) for (const s of lead.steps) {
    if (s.do !== 'check') continue;
    n++;
    const mod = await import(`../src/npc/checks/${s.check}.js`);
    const at = `field check ${s.check}`;
    if (mod.STAGES?.length !== 1) { bad.push(`${at}: ${mod.STAGES?.length} stages (one)`); continue; }
    const st = mod.STAGES[0];
    if (sentences(st.prompt) !== 1 || words(st.prompt) > 25 || st.prompt.includes('!')) bad.push(`${at}: the prompt must be one sentence of at most 25 words, no "!"`);
    if (st.hints?.length !== 3 || st.hints.some(h => sentences(h) !== 1)) bad.push(`${at}: needs exactly three one-sentence hints`);
    if (!st.reward?.body || words(st.reward.body) > 40) bad.push(`${at}: reward missing or over 40 words`);
    const gate = mod.meta?.gate;
    if (!gate || !QUEST_KEYS.has(gate)) bad.push(`${at}: meta.gate must name its gating bench`);
    if (!(mod.BUILDS_ON || []).includes(gate)) bad.push(`${at}: BUILDS_ON must list ${gate}`);
    const req = reqUpTo(lead, lead.steps.indexOf(s));
    if (!req.benches.has(gate)) bad.push(`${at}: lead ${lead.id} does not require ${gate} by this step`);
    // Words: every glossary term in the check is earned by what the lead requires.
    for (const text of [st.prompt, ...st.hints, st.reward.title, st.reward.body]) for (const p of copyProblems(text, req, lead.worldId).filter(x => x.includes('before'))) bad.push(`${at}: ${p}: "${text}"`);
    // Solution passes; every miss is refused with a reason.
    const ok = st.check(RUNNER.stateFromScript(st, mod.SOLUTIONS[0]));
    if (!ok.ok) bad.push(`${at}: the solution is refused (${ok.msg})`);
    for (const miss of [...(mod.MISSES || []), ...(mod.MORE_MISSES || [])]) {
      const r = st.check(RUNNER.stateFromScript(st, miss));
      if (r.ok || r.notYet || !r.msg) bad.push(`${at}: a miss is not refused with a reason (${JSON.stringify(miss)})`);
    }
    // A new case: the gating bench's typed answers do not appear, and the answer is none of them.
    const [gw, gq] = gate.split('/');
    const gmodPath = join(root, `src/learn/quests/${gw}/${gq}.js`);
    if (existsSync(gmodPath)) {
      const gmod = await import(gmodPath);
      const typed = (gmod.SOLUTIONS || []).flat().filter(a => a?.type).map(a => String(a.type.value));
      const answer = (mod.SOLUTIONS[0] || []).filter(a => a?.type).map(a => String(a.type.value));
      for (const a of answer) if (typed.includes(a)) bad.push(`${at}: its answer ${a} is also an answer on ${gate}`);
      // Only what the player reads: the prompt, hints, reward, and every label, note and plate line on the table.
      const shown = [];
      const collect = o => {
        if (Array.isArray(o)) { o.forEach(collect); return; }
        if (!o || typeof o !== 'object') return;
        for (const [k, v] of Object.entries(o)) {
          if (['label', 'note', 'title', 'first', 'last'].includes(k) && typeof v === 'string') shown.push(v);
          else if (k === 'lines' && Array.isArray(v)) shown.push(...v.map(String));
          else collect(v);
        }
      };
      collect(st.table);
      const text = [st.prompt, ...st.hints, st.reward.body, ...shown].join(' | ');
      for (const v of typed) if (v.length > 1 && new RegExp(`(^|[^\\d.])${v.replace('.', '\\.')}([^\\d.]|$)`).test(text)) bad.push(`${at}: ${gate}'s answer ${v} appears in it`);
    }
  }
  check(!bad.length, `${n} field check(s): one stage, prompt, three hints, reward, solution and misses, a case new to its gating bench`, bad.join('\n         '));
}

/* ---------------------------------------------------------------- 7. no XP */

console.log('leads: no XP');
{
  const files = [];
  const walk = d => { for (const f of readdirSync(join(root, d), { withFileTypes: true })) f.isDirectory() ? walk(`${d}/${f.name}`) : f.name.endsWith('.js') && files.push(`${d}/${f.name}`); };
  walk('src/npc');
  walk('src/three/npc');
  files.push('src/ui/field-check.js');
  const hits = files.filter(f => /\b(addXp|gradeStage|completeQuest|recordProgress)\b/.test(readFileSync(join(root, f), 'utf8')));
  check(!hits.length, `${files.length} files: nothing pays XP or grades`, `pays XP or grades: ${hits.join(', ')}`);
}

if (pendingNote.length) console.log(`\n  pending: ${pendingNote.length} pieces wait for their worlds' leads (side-leads phase 2)`);
if (failures) { console.log(`\nverify:leads FAILED (${failures})`); process.exit(1); }
console.log('\nverify:leads passed');
