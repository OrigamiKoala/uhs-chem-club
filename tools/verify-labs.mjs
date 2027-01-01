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
const fade = (k, a) => Array.from({ length: 13 }, (_, i) => [5 + 30 * i, a * Math.exp(-k * (5 + 30 * i))]);
const BY_HAND = {
  1: [{ empty: 65, salt: 2.5, full: 165.7 }, {}, { stock: 0.100124, thin: 0.0100124, molal: 0.101960 }],                     // 2.500/249.69 mol in 0.1000 L, and in 98.200 g of water
  2: [{ nm: 610, s1: 0.25, s2: 0.5, s3: 0.75, brass: 0.45 }, {}, { slope: 50, cell: 0.009, percent: 57.19 }],                // 0.00900 M × 5 × 0.1000 L × 63.546 / 0.500 g
  3: [{ mass: 0.8169, k0: 0, k1: 20, a0: 0, a1: 20, b0: 20, b1: 40 }, {}, { base: 0.20001, acid: 0.80003 }],                 // 0.8169/204.22 = 4.0001 mmol in 20.00 mL
  4: [{ ca0: 25, cam: 5, ca1: 40, mg0: 25, mgm: 5, mg1: 41, am0: 25, amm: 5, am1: 18 }, { ca: 1.38, mg: 3, am: 1 }, { cg: 0.6897, mg: 0.73568, cc: 2.0009, mc: 4.0779 }],   // 55.000 g × 4.18 × 15.0 = 3.4485 kJ
  5: [{ paper: 0.8, dry1: 1.267, dry2: 1.2668 }, {}, { mol: 0.0020001, conc: 1.92127 }],                                      // 0.4668/233.39, × 96.06 in 0.1000 L
  6: [{ a: fade(0.003, 0.65), b: fade(0.006, 0.65), strong: 0.04 }, {}, { ka: 0.003, kb: 0.006, k: 0.15 }],                   // 0.003/0.0200 and 0.006/0.0400
  7: [{ front: 7.5, red: 3, yellow: 4.8, blue: 6.9, d1: 3, d2: 4.8, dark: 100 }, {}, { rf1: 0.4, rf2: 0.64, pair: 'ry' }],
  8: [{ crude: 2, paper: 0.8, vol: 50, dry: 2.5, lo: 121, hi: 122 }, {}, { back: 85, lost: 0.085, pure: 'yes' }],             // 1.700/2.000, and 0.17 g in 100 mL
  9: [{ a0: 0, a1: 15, b0: 15, b1: 30 }, {}, { mol: 0.00075, conc: 0.75 }],                                                   // 15.00 mL × 0.0200 M × 5/2, ten times thinned, 10.00 mL of it
  10: [{ ta: 120, Ta: 25, tb: 240, tc: 240, td: 60, Td: 35 }, {}, { m: '1', n: 2, ea: 52.945 }],                              // 8.314 ln 2 / (1/298.15 - 1/308.15)
  11: [{ k0: 0, k1: 12, mass: 0.4, c0: 0, c1: 20 }, {}, { thio: 0.05, cu: 15.8865 }],                                         // 0.600 mmol in 12.00 mL; 1.000 mmol × 63.546 / 0.4000 g
  14: [{ k0: 0, k1: 8, mass: 0.32 }, { base: 0.5 }, { result: 93.834 }],                                                      // (10.0 - 4.0)/2 = 3.00 mmol × 100.09
  15: [{ mass: 2, paper: 0.8, dry: 1.8 }, {}, { result: 50 }],
  16: [{ m2: 0.265, k0: 0, k1: 50 }, {}, { result: 106 }]                                                                     // 5.00 mmol of acid, two for each carbonate
};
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

if (bad.length) { for (const m of bad) console.error(`  FAIL ${m}`); console.error(`verify-labs: ${bad.length} of ${count} checks failed`); process.exit(1); }
console.log(`  ok   ${labs.length} labs worked with ${SEEDS.length} samples each, careful and careless; ${Object.keys(INTROS).length} introductions; ${count} checks`);
