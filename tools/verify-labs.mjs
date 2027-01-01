#!/usr/bin/env node
/**
 * verify-labs.mjs — Every lab of Touchstone can be done, gives the right number when it is done well, and the wrong one when it is not.
 *
 *   node tools/verify-labs.mjs [l03 l12 ...]        some labs, or all sixteen
 *
 *   1. CHART    sixteen labs, their stage counts, which are beyond AP, `BUILDS_ON` naming real quests, no boss
 *   2. WORDS    prompts, hints, rewards and steps keep to the limits; the prompt asks before it tells
 *   3. SUMS     every calculated answer against a notebook typed in here and worked by hand
 *   4. GOOD     the scripted careful run fills every row and lands inside the lab's own tolerance, for three different samples
 *   5. FAULT    the scripted mistake comes out wrong, or is caught and said, for at least one of them
 *   6. HANDS    every act the script makes is offered for that pair of things on the bench, so a student can make it, by drag or by two taps
 *   7. FIRST    every kind of instrument on a bench has an introduction, and every introduction plays to its end
 *   8. PRACTICE the lesson before the first lab can be finished, and the bank holds a worked problem and 8 to 10 questions a lab
 *   9. CARRY    what is held stays under the finger, and what is let go or moved by taps is never in one place and then in another
 *  10. TOLD     a guided lab's table row comes out with its step, the tour names every stage, and Help is there to open the tour and the instruments again
 *  11. MADE     turned shapes face outward, the bench is drawn sharp, and its pictures are kept from the ship's housekeeping
 */
import { installMiniDom } from './lib/mini-dom.mjs';
import { readdirSync, readFileSync } from 'node:fs';

const { document } = installMiniDom(); document.compatMode = 'CSS1Compat';
const only = process.argv.slice(2); const bad = []; let count = 0; let where = '';
const ok = (yes, msg) => { count++; if (!yes) bad.push(`${where}${msg}`); return Boolean(yes); };
const near = (a, b, tol = 0.002) => Math.abs(a - b) <= Math.abs(b) * tol;

const { loadEngine } = await import('../src/learn/lab/engine.js'); await loadEngine();
const B = await import('../src/learn/lab/bench.js');
const { runAll } = await import('../src/learn/lab/hands.js');
const { INTROS, Show } = await import('../src/learn/lab/introduce.js');
const { modeFor, plainKeys } = await import('../src/learn/lab/gesture.js');
const { stripMath } = await import('../src/ui/math.js');
const { BY_HAND } = await import('./lib/lab-notebooks.mjs');
const { CURRICULUM, getWorld, getQuest } = await import('../src/learn/curriculum.js');

const DIR = new URL('../src/learn/quests/unit15/', import.meta.url);
const files = readdirSync(DIR).filter(f => /^l\d\d-.*\.js$/.test(f)).sort(); const chosen = files.filter(f => !only.length || only.some(o => f.startsWith(o)));
const labs = []; for (const f of chosen) labs.push({ f, n: Number(f.slice(1, 3)), ...(await import(new URL(f, DIR))) });

/* 1 ------------------------------------------------------------------ chart */
const world = getWorld('unit15'); const BEYOND = new Set([8, 10, 11, 13, 15, 16]);
ok(world, 'unit15 is not on the chart'); ok(!world?.boss, 'unit15 has a boss, and this world has none'); ok(files.length === 16 && world?.quests.length === 16, `${files.length} lab files and ${world?.quests.length} quests, expected 16 of each`);
const numeric = L => (L.calc || []).filter(c => !c.options).length + (L.rows || []).filter(r => r.dp !== undefined).length + (L.answer?.tol ? 1 : 0);
for (const { n, LAB, STAGES, BUILDS_ON } of labs) {
  where = `L${n}: `; const q = world.quests[n - 1];
  ok(q?.play === 'lab', 'its quest is not marked play: lab'); ok(q?.stageCount === STAGES.length, `the chart says ${q?.stageCount} stages and the file has ${STAGES.length}`); ok(STAGES.length === (n < 12 ? 5 : 4), `${STAGES.length} stages`);
  ok(Boolean(q?.optional && q?.beyondAp) === BEYOND.has(n), `its "beyond AP" flag is ${Boolean(q?.beyondAp)}`); ok(BUILDS_ON?.length > 0 && BUILDS_ON.every(b => getQuest(...b.split('/')) || getQuest(b.split('/')[1]) || CURRICULUM.some(w => w.quests?.some(x => `${w.id}/${x.id}` === b))), `BUILDS_ON names no real quest (${BUILDS_ON})`);
  ok(LAB.guide === (n < 5 ? 'guided' : n < 9 ? 'list' : n < 12 ? 'procedure' : 'own'), `its guidance is "${LAB.guide}"`); ok(numeric(LAB) >= 2 || LAB.answer?.vessel || LAB.answer?.slots, 'fewer than two numbers to work out or read');   // a buffer is graded by its pH and two changes of it; six bottles, by six names

  /* 2 words */
  const words = t => stripMath(t || '').split(/\s+/).filter(Boolean).length;
  STAGES.forEach((s, k) => {
    const at = `stage ${k + 1} (${s.kind}) `; ok(words(s.prompt) <= 25, `${at}prompt is ${words(s.prompt)} words`); ok(/[?:.]$/.test(s.prompt) && !/!/.test(s.prompt), `${at}prompt does not end as a question or a task`);
    if (s.hints) { ok(s.hints.length === 3, `${at}has ${s.hints.length} hints`); s.hints.forEach(h => ok(!/[.?] [A-Z]/.test(stripMath(h)), `${at}hint is more than one sentence: ${h}`)); }
    if (s.reward?.text) ok(words(s.reward.text) <= 40, `${at}reward is ${words(s.reward.text)} words`);
  });
}

/* 3 ------------------------------------------------------------------- sums: [rows, sample, { calc id or 'result': by hand }] */
for (const { n, LAB } of labs) {
  where = `L${n}: `; const [rows, sample, want] = BY_HAND[n] || []; if (!rows) { ok(!LAB.calc?.length, 'its sums have no hand-worked check'); continue; }
  for (const c of LAB.calc || []) ok(want[c.id] !== undefined || c.options, `"${c.id}" has no hand-worked check`);
  for (const [id, v] of Object.entries(want)) { const c = (LAB.calc || []).find(q => q.id === id); const got = id === 'result' ? LAB.result(rows, sample) : typeof c?.answer === 'function' ? c.answer(rows, sample) : c?.answer; ok(typeof v === 'number' ? near(got, v) : got === v, `"${id}" comes to ${got}, by hand ${v}`); }
}

/* 4, 5, 6 ------------------------------------------------------------- the scripts */
const DRAGS = { pour: 'pour', scoop: 'scoop', back: 'back', filter: 'filter', wash: 'wash', put: 'put', tap: 'tap', draw: 'draw', drain: 'drain' };
/** Is this act one the bench offers a student just now? */
function offered(s, a) {
  const pair = a.b ? B.keysFor(s, a.a, a.b) : []; const own = a.a ? B.keysOn(s, a.a) : []; const sub = a.b ? B.keysOn(s, a.b) : []; const all = [...pair, ...own, ...sub, ...Object.keys(s.tools).flatMap(t => B.keysOn(s, t)), ...(a.do === 'wait' ? Object.keys(s.items).flatMap(i => B.keysOn(s, i)) : [])];
  if ((a.do === 'rinse' && B.keysOn(s, a.a).every(k => k.id !== 'tap') && !(s.items[a.a].c.ml > 0)) || (a.do === 'home' && !s.items[a.a].on)) return true;   // nothing there to do, and nothing done
  if (all.some(k => k.id === a.do && (a.v === undefined || k.v === undefined || k.v === a.v))) return true;
  return Boolean(DRAGS[a.do] && a.b && modeFor(s, a.a, a.b, true) === DRAGS[a.do]);
}
const kinds = new Set(); const SEEDS = [7, 8, 9];
for (const { n, LAB } of labs) {
  where = `L${n}: `; let wrong = 0; const missing = new Map(); const said = new Set();
  for (const seed of SEEDS) for (const fault of [false, true]) {
    const p = LAB.sample(seed); let s0 = B.createBench(LAB.bench(p, { fault }), seed); for (const q of [...Object.values(s0.tools), ...Object.values(s0.items).filter(i => !i.bottle)]) kinds.add(B.kindOf(q));
    let h; const seen = (s, a) => { if (!fault && !offered(s0, a)) { const k = `${a.do} ${a.a || ''}${a.b ? ` > ${a.b}` : ''}`; missing.set(k, (missing.get(k) || 0) + 1); } s0 = s; };
    try { h = runAll(LAB, s0, p, { fault, seen }); } catch (e) { if (fault) { wrong++; said.add(e.message); } else ok(false, `the careful run stops with sample ${seed}: ${e.message}`); continue; }
    const r = LAB.result ? LAB.result(h.rows, p, h.s) : null; const T = LAB.truth(p, h.s, h.rows); const A = LAB.answer; let graded = null;
    if (A?.slots) graded = A.grade(Object.fromEntries(A.slots(p).map(({ id }) => [id, h.rows[id]])), p, h.s); else if (A?.vessel) graded = A.grade(h.s, p); else if (A?.options) graded = A.grade(h.named, p, h.s);
    const off = typeof r === 'number' && typeof T === 'number' ? Math.abs(r / T - 1) : 0; const note = LAB.quality?.(h.rows, p, h.s) || ''; const shown = LAB.shown ? LAB.shown(h.rows, p) : r;
    if (!fault) {
      for (const row of LAB.rows) ok(h.rows[row.id] !== undefined || row.optional || LAB.guide === 'own', `the careful run never fills "${row.id}"`);
      for (const row of LAB.rows) if (typeof h.rows[row.id] === 'number' && row.range) ok(h.rows[row.id] >= row.range[0] && h.rows[row.id] <= row.range[1], `"${row.id}" reads ${h.rows[row.id]}, outside what the table accepts`);
      ok(off <= (A?.tol ?? 0.05), `the careful run with sample ${seed} is ${(off * 100).toFixed(1)}% off`); ok(!note, `the careful run is told: ${note}`); if (graded) ok(graded.ok, `the careful answer is refused: ${graded.text}`); said.good = shown;
    } else if (graded ? !graded.ok : (off > Math.max(0.02, 0) || note || (typeof shown === 'number' && typeof said.good === 'number' && Math.abs(shown - said.good) > 0.02 * Math.abs(said.good)))) wrong++;
  }
  // Run 2 of the dye started its clock late: every time is off by the same minute, and the point of the stage is that the slope is not.
  if (n === 6) ok(wrong === 0, 'a late clock should leave the rate constant alone'); else ok(wrong > 0, 'the scripted mistake does no harm with any of the three samples');
  ok(!missing.size, `its script does what a student is never offered: ${[...missing.keys()].slice(0, 5).join('; ')}`);
}

/* 7 ------------------------------------------------------------------ introductions */
where = '';
const covered = k => INTROS[k] || Object.values(INTROS).some(i => i.covers?.includes(k));
for (const k of kinds) ok(covered(k), `nothing introduces a ${k}`);
if (!only.length) for (const [k, def] of Object.entries(INTROS)) {
  where = `introduction of ${k}: `; const show = new Show(k); let t = 0; while (!show.over && t < 30) { show.step(1 / 30); t += 1 / 30; }
  ok(show.over, 'never ends'); ok(t > 2, `over in ${t.toFixed(1)} s`); ok(!show.s.stop, `stops with: ${show.s.stop}`); ok(def.name && stripMath(def.use).split(/\s+/).length <= 40, 'needs a name and at most 40 words of use'); ok(kinds.has(k) || Object.keys(def).includes('covers') || [...kinds].some(q => q.startsWith(k)), 'is for nothing that stands on a bench');
}

/* 8 ------------------------------------------------------------------ the lesson, the bank */
if (!only.length) {
  where = 'practice bench: '; const { LAB } = (await import('../src/learn/lab/lesson.js')).LESSON; const high = new Set(); const b = B.createBench(LAB.bench(), 1);
  let at = 0; const climb = (s, rows) => { while (at < LAB.steps.length && LAB.steps[at].done(s, rows)) high.add(at++); };
  const h = runAll(LAB, b, {}, { seen: s => climb(s, {}) }); climb(h.s, h.rows); ok(high.size === LAB.steps.length, `its own hands finish ${high.size} of ${LAB.steps.length} steps; stuck at "${stripMath(LAB.steps[at]?.say || '')}"`);
  where = 'bank: '; const bank = JSON.parse(readFileSync(new URL('../src/learn/bank/unit15.json', import.meta.url))); 
  for (const q of world.quests) { const k = bank.bench[q.id]; ok(k?.problems?.length >= 8 && k.problems.length <= 10, `${q.id} has ${k?.problems?.length ?? 0} practice questions, 8 to 10 wanted`); ok(k?.worked, `${q.id} has no worked problem`); }
}

/* 9 ------------------------------------------------------------------ carrying */
if (!only.length) {
  where = 'carrying: '; const { Glides, carryStep } = await import('../src/learn/lab/carry.js'); const at = { x: 0, y: 0, z: 2, tilt: 0 }; let worst = 0; let t = 0;
  for (let n = 0; n < 240; n++) { const f = [30 * Math.sin(n / 30), 20 + 10 * Math.cos(n / 40)]; t += 1 / 60; carryStep(at, () => f, 1 / 60, t); if (t > 0.5) worst = Math.max(worst, Math.hypot(at.x - f[0], at.y - f[1])); }
  ok(worst < 0.3, `what is held trails the finger by ${worst.toFixed(2)} cm`);
  const g = new Glides(); const here = { x: 0, y: 0, z: 0, tilt: 0 }; const there = { x: 40, y: 6, z: 1, tilt: 0 }; g.place('a', here); let was = here; let most = 0; let n = 0; for (; n < 120; n++) { const p = g.place('a', there) || there; most = Math.max(most, Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)); was = p; if (!g.busy) break; g.step(1 / 60); }
  ok(most < 8, `a thing let go moves ${most.toFixed(1)} cm between two pictures`); ok(!g.busy && Math.hypot(was.x - there.x, was.y - there.y) < 0.01 && n > 8, 'a thing let go does not glide to where it belongs');
}

/* 10 ----------------------------------------------------------------- what a newcomer is told */
const { stopsFor, placeCard } = await import('../src/learn/lab/tour.js');
for (const { n, LAB, STAGES } of labs) {
  where = `L${n}: `; const stops = stopsFor(LAB, STAGES); ok(stops[0].list.length === STAGES.length && stops[0].list.every(Boolean), 'the tour does not say what one of its stages asks for'); ok(['card', 'bench', 'data', 'help', 'submit'].every(k => stops.some(s => s.id === k && s.text)), 'the tour leaves out a part of the screen');
  if (LAB.guide !== 'guided') continue; const filled = LAB.steps.flatMap(s => s.rows || []); for (const r of LAB.rows) ok(filled.filter(k => k === r.id).length === 1, `row "${r.id}" belongs to ${filled.filter(k => k === r.id).length} steps, so it ${filled.includes(r.id) ? 'comes out twice' : 'is never shown'}`); for (const k of filled) ok(LAB.rows.some(r => r.id === k), `a step fills "${k}", which is no row`);
}
if (!only.length) {
  where = 'practice bench: '; const { LAB } = (await import('../src/learn/lab/lesson.js')).LESSON; const spec = LAB.bench(); const all = [...spec.tools, ...spec.shelf.map(q => q.id), ...spec.glass.map(q => q.id)]; const used = LAB.steps.flatMap(s => s.point); for (const id of all) ok(used.includes(id), `"${id}" is never brought out`); for (const r of LAB.rows) ok(LAB.steps.some(s => s.rows?.includes(r.id)), `its row "${r.id}" is never shown`);
  ok(/A pipet is/.test(LAB.steps.map(s => s.why).join(' ')) && /A buret is/.test(LAB.steps.map(s => s.why).join(' ')), 'it uses a pipet or a buret without saying what one is');
  where = 'the tour: '; for (const [W, H, hole] of [[1440, 900, { l: 14, t: 130, w: 343, h: 400 }], [1440, 900, { l: 1080, t: 130, w: 343, h: 200 }], [1440, 900, { l: 100, t: 460, w: 60, h: 40 }]]) { const [x, y] = placeCard(hole, { w: 340, h: 200 }, W, H); ok(x >= 0 && y >= 0 && x + 340 <= W && y + 200 <= H && (x >= hole.l + hole.w || x + 340 <= hole.l || y >= hole.t + hole.h || y + 200 <= hole.t), 'its card covers what it is about, or runs off the glass'); }
  const mount = readFileSync(new URL('../src/learn/lab/mount.js', import.meta.url), 'utf8'); where = 'Help: '; ok(/b\('help', 'Help'\)/.test(mount) && /data-help="tour"/.test(mount) && /data-kit=/.test(mount), 'the key that opens the tour and the instruments again is gone');

  /* 11 made */
  where = 'the built bench: '; const { lathe } = await import('../src/learn/lab/shapes.js'); const profile = [[0.01, 0], [2, 0], [2, 3], [0.01, 3]];
  for (const [name, pts] of [['up', profile], ['down', [...profile].reverse()]]) { const g = lathe(pts, 24); const P = g.attributes.position; const I = g.index; let v = 0; const p = k => { const j = I.getX(k); return [P.getX(j), P.getY(j), P.getZ(j)]; }; for (let k = 0; k < I.count; k += 3) { const [a, b, c] = [p(k), p(k + 1), p(k + 2)]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } ok(v > 0, `a profile listed from the ${name === 'up' ? 'bottom' : 'top'} is turned inside out`); }
  const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); ok(/userData\.crisp = true/.test(src('learn/lab/view3d.js')), 'it is no longer drawn with four samples a pixel (gpu/post.js `enterCrisp`)'); ok(/userData\.keep = true/.test(src('learn/lab/room.js')) && /userData\?\.keep/.test(src('three/gpu/shared-textures.js')), 'its pictures can be thrown away by the ship\'s housekeeping again, which made it flicker');
}

if (bad.length) { for (const m of bad) console.error(`  FAIL ${m}`); console.error(`verify-labs: ${bad.length} of ${count} checks failed`); process.exit(1); }
console.log(`  ok   ${labs.length} labs worked with ${SEEDS.length} samples each, careful and careless; ${Object.keys(INTROS).length} introductions; ${count} checks`);
