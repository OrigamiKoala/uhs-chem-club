#!/usr/bin/env node
/**
 * verify-labview.mjs — The laboratory's built bench (3D On) can draw everything that happens on it.
 *
 *   node tools/verify-labview.mjs [intros lesson l03 l12 ...]        some parts, or all of them
 *
 * Not part of `npm run verify` (too slow for every run): run it after an edit to `src/learn/lab/` or a lab.
 *
 * `verify:labs` works the chemistry without a picture. Here the real 3D bench (`src/learn/lab/view3d.js`, without a graphics card) is given every state of every
 * introduction, of the practice bench and of all sixteen labs, careful and careless. It fails when the bench throws, or when something in a vessel has no color.
 * Found 2027-01-01: dry salt on the balance had none, and the bench stopped for good in the first demonstration a student sees.
 */
import { installMiniDom } from './lib/mini-dom.mjs';
import { readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { availableParallelism, setPriority } from 'node:os';
import { fileURLToPath } from 'node:url';

// All of it: each part in a process of its own, half the cores at most, behind whatever the person is doing.
if (process.argv.length < 3) {
  try { setPriority(10); } catch (e) { /* not permitted */ }
  const queue = ['l10', 'l09', 'l11', 'l12', 'intros', 'l01 l02', 'l03 l04', 'l05 l06', 'l07 l08', 'l13 l14', 'l15 l16', 'lesson']; let failed = 0;
  const one = part => new Promise(done => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...part.split(' ')], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', d => { out += d; }); c.on('close', code => { if (code) failed++; console.log(out.split('\n').filter(l => l && !/quirks mode/.test(l)).join('\n')); done(); }); });
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => { while (queue.length) await one(queue.shift()); }));
  process.exit(failed ? 1 : 0);
}
installMiniDom();
const { loadEngine } = await import('../src/learn/lab/engine.js'); await loadEngine();
const { View3D } = await import('../src/learn/lab/view3d.js');
const { Eye } = await import('../src/learn/lab/eye.js');
const { places } = await import('../src/learn/lab/layout.js');
const { createBench } = await import('../src/learn/lab/bench.js');
const { runAll } = await import('../src/learn/lab/hands.js');
const { INTROS, Show } = await import('../src/learn/lab/introduce.js');

const only = process.argv.slice(2); const wanted = k => !only.length || only.some(o => k.startsWith(o)); const bad = []; let drawn = 0; const parts = [];
const HAND = { held: null, over: null, tilt: 0, at: null, taps: {}, point: [] };
const isColor = c => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite);

/** Draws one state; the first fault of a part is enough to name it. */
function drawer(where) {
  const view = new View3D(new Eye(), {}); let over = false; const fail = t => { if (!over) bad.push(`${where}: ${t}`); over = true; };
  return { draw(s, hand, L) {
    if (over) return; drawn++;
    for (const i of Object.values(s.items)) for (const q of i.look?.solids || []) if (!isColor(q.rgb)) fail(`${q.id} in "${i.id}" has no color`);
    try { view.set(s, hand, L); } catch (e) { fail(String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
  }, end() { try { view.dispose(); } catch (e) { fail(`cannot be put away: ${e.message}`); } } };
}

if (wanted('intros')) { for (const k of Object.keys(INTROS)) { const d = drawer(`introduction of ${k}`); const show = new Show(k); for (let t = 0; !show.over && t < 30; t += 1 / 20) { show.step(1 / 20); d.draw(show.s, show.hand, show.L); } d.end(); } parts.push(`${Object.keys(INTROS).length} introductions`); }

function work(where, LAB, fault) {
  const d = drawer(`${where}${fault ? ', with its mistake' : ''}`); const sample = LAB.sample?.(1) ?? {}; const s0 = createBench(LAB.bench(sample, { fault }), 1); const L = places(s0, false); d.draw(s0, HAND, L);
  try { runAll(LAB, s0, sample, { fault, seen: s => d.draw(s, HAND, L) }); } catch (e) { if (!fault) bad.push(`${where}: the careful run stops: ${e.message}`); } d.end();
}
if (wanted('lesson')) { work('practice bench', (await import('../src/learn/lab/lesson.js')).LESSON.LAB, false); parts.push('the practice bench'); }
const DIR = new URL('../src/learn/quests/unit15/', import.meta.url); let labs = 0;
for (const f of readdirSync(DIR).filter(q => /^l\d\d-.*\.js$/.test(q)).sort()) if (wanted(f)) { const { LAB } = await import(new URL(f, DIR)); labs++; for (const fault of [false, true]) work(f.replace('.js', ''), LAB, fault); }
if (labs) parts.push(`${labs} labs`);

if (!drawn) bad.push(`nothing to draw in "${only.join(' ')}"`);
if (bad.length) { for (const m of bad) console.error(`  FAIL ${m}`); console.error('LABVIEW FAILED'); process.exit(1); }
console.log(`  ok   the built bench drew ${drawn} states of ${parts.join(', ')}`); process.exit(0);
