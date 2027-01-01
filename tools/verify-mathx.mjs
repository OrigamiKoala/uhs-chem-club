#!/usr/bin/env node
/**
 * verify-mathx.mjs — Math explainers (`src/ui/math-explainer.js`) on every live Learn stage.
 *
 * A math explainer is a worked calculation shown one line at a time, each line with one plain sentence saying what was done and why.
 * It sits in two places: the briefing's worked case (`briefing.worked`, a neighbouring case, before the stage) and the reward card
 * (`reward.math`, the stage's own numbers, after it is solved). This check holds:
 *
 *   1. Every `briefing.worked` is a math explainer spec, never the old list of strings.
 *   2. The reward card's explainer spot holds ONE thing: `reward.math`, or an animation/model (`reward.model` / `reward.anim`), or neither.
 *   3. A stage with a worked case in its briefing walks through its own numbers on the reward card (`reward.math`), unless that spot
 *      already holds an animation or model.
 *   4. Every spec reads easily for a student who struggles with algebra:
 *      - a `find` line of at most 16 words saying what the calculation is for;
 *      - 2 to 7 steps; every step after the first lights what changed (`\hl{...}`), so the eye knows where to look;
 *      - every reason (`say`) is at most two sentences and 32 words;
 *      - no `÷` and no `$` inside `tex` (it is already math), and every line renders with no KaTeX error.
 *   5. No quest source still writes `worked: [` (the retired string list), so a new stage cannot bring it back.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
globalThis.document = globalThis.document || { compatMode: 'CSS1Compat', addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, setAttribute: noop }) };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { allQuests } = await import('../src/learn/curriculum.js');
const { isMathSpec, texFor, mathExplainerHtml } = await import('../src/ui/math-explainer.js');
const { renderLatexRaw, renderMath } = await import('../src/ui/math.js');
const { BY_HAND } = await import('./lib/lab-notebooks.mjs');

let failures = 0;
const fail = msg => { console.log(`  FAIL ${msg}`); failures++; };
const get = (o, k) => { try { return o?.[k]; } catch { return undefined; } };
const words = s => String(s || '').replace(/\$[^$]*\$/g, 'x').trim().split(/\s+/).filter(Boolean).length;
const sentences = s => (String(s || '').replace(/\$[^$]*\$/g, 'x').match(/[.!?]+(?=\s|$)/g) || []).length;

function checkSpec(spec, where) {
  if (!isMathSpec(spec)) { fail(`${where}: not a math explainer spec ({ find, key?, steps: [{ tex, say }] } with at least 2 steps)`); return; }
  if (words(spec.find) > 16) fail(`${where}: "find" runs ${words(spec.find)} words (at most 16)`);
  if (spec.steps.length > 7) fail(`${where}: ${spec.steps.length} steps (at most 7: split the idea or drop a line)`);
  for (const e of spec.key || []) {
    if (!Array.isArray(e) || e.length < 2) { fail(`${where}: a key entry must be [symbol, words]`); continue; }
    if (/katex-error/.test(renderLatexRaw(e[0], false) + renderMath(e[1]))) fail(`${where}: key "${e[0]}" does not render`);
  }
  spec.steps.forEach((st, i) => {
    const at = `${where} step ${i + 1}`;
    if (/\$/.test(st.tex)) fail(`${at}: "tex" is already math; take out the $ signs`);
    if (/÷/.test(st.tex + st.say)) fail(`${at}: write a division as \\frac, never ÷`);
    if (i > 0 && !/\\hl\{/.test(st.tex)) fail(`${at}: light what changed with \\hl{...}`);
    for (const lit of [true, false]) {
      if (/katex-error/.test(renderLatexRaw(texFor(st.tex, lit), true))) fail(`${at}: tex does not render: ${st.tex}`);
    }
    if (/katex-error/.test(renderMath(st.say))) fail(`${at}: reason does not render`);
    if (sentences(st.say) > 2) fail(`${at}: reason is ${sentences(st.say)} sentences (at most 2)`);
    if (words(st.say) > 32) fail(`${at}: reason runs ${words(st.say)} words (at most 32)`);
  });
  for (let k = 1; k <= spec.steps.length; k++) {
    if (/katex-error/.test(mathExplainerHtml(spec, k))) fail(`${where}: the explainer with ${k} steps shown does not render`);
  }
}

let briefs = 0; let rewards = 0;
for (const q of allQuests().filter(x => x.status === 'live')) {
  const mod = await q.module().catch(() => null);
  const stages = mod && Array.isArray(mod.STAGES) ? mod.STAGES : [];
  stages.forEach((st, i) => {
    const where = `${q.key} stage ${i + 1}`;
    const worked = get(get(st, 'briefing'), 'worked');
    const reward = get(st, 'reward');
    let math = get(reward, 'math');
    // A lab works through the student's own readings, so here it gets a notebook filled in by hand.
    if (typeof math === 'function') { const [rows, sample] = BY_HAND[Number(q.id.slice(1, 3))] || []; try { math = rows ? math(rows, sample) : undefined; } catch (e) { fail(`${where} reward.math: ${e.message}`); math = undefined; } }
    const hasAnim = Boolean(get(reward, 'model') || get(reward, 'anim'));
    if (worked != null) { briefs++; checkSpec(worked, `${where} briefing.worked`); }
    if (math != null) {
      rewards++;
      checkSpec(math, `${where} reward.math`);
      if (hasAnim) fail(`${where}: the reward card holds both a math explainer and an animation; keep one`);
    }
    if (worked != null && math == null && !hasAnim) fail(`${where}: has a worked case in its briefing but no reward.math walking through its own numbers`);
  });
}

// 5. The retired string list, in source.
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(join(dir, d.name)) : d.name.endsWith('.js') ? [join(dir, d.name)] : []));
for (const f of walk(join(root, 'src/learn/quests'))) {
  const src = readFileSync(f, 'utf8');
  if (/\bworked:\s*\[/.test(src)) fail(`${f.slice(root.length + 1)}: "worked: [" is the retired string list; write a math explainer spec`);
}

if (failures) {
  console.log(`\nverify:mathx — ${failures} failure(s)`);
  process.exit(1);
}
console.log(`verify:mathx — ${briefs} briefing worked cases and ${rewards} reward math explainers hold the format`);
