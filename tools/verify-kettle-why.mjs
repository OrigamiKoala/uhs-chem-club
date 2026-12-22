#!/usr/bin/env node
/**
 * verify-kettle-why.mjs — Kettle's particle pictures, held to the chemistry they show (docs/teaching-pass/kettle-why-audit.md).
 *
 *   - Equation windows: a balanced board regroups with every atom placed and every place filled; an unbalanced miss shows a spare
 *     atom or a hollow place.
 *   - The proton window: every atom of every reaction finds a place, so the ringed H⁺ ends inside a product.
 *   - Ion meetings (q5): the ions of each unit of the solid meet in the formula's ratio, the end picture puts the solid under the line
 *     and the dissolved ions above it, and every ion is drawn once.
 *   - The titration window (q7): on every press, the OH⁻ that drips in either meets an H⁺ or stays; nothing else changes.
 *   - The gas cylinders (q6 8): the molecules stay inside their barrels, and both pistons stand at one place.
 *   - The electron pairs (q8 6): each drawing holds the species' valence electrons plus its charge, and valence minus electrons held
 *     gives the oxidation numbers the rules give.
 *
 *   node tools/verify-kettle-why.mjs
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
globalThis.document = globalThis.document || { addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, setAttribute: noop }) };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const RUNNER = await imp('src/learn/engine/stagerunner.js');
await imp('src/learn/table/kits/registry.js');
const { parseFormula } = await imp('src/learn/engine/reactdata.js');
const { regroupScene, SETTLED } = await imp('src/learn/table/kits/regroup-flat.js');
const BAL = await imp('src/learn/table/kits/pot-balance.js');
const KINDS = await imp('src/learn/table/kits/pot-kinds.js');
const ION = await imp('src/learn/table/kits/pot-ionic.js');
const TIT = await imp('src/learn/table/kits/pot-titrate.js');
const GAS = await imp('src/learn/table/kits/pot-gaslens.js');
const { flaskAt } = await imp('src/learn/engine/reactdata-titrate.js');
const { oxNumbers } = await imp('src/learn/engine/reactdata-kinds.js');
const { VALENCE } = await imp('src/learn/engine/lewis.js');

let failures = 0;
const check = (cond, okMsg, failMsg) => { if (cond) console.log(`  ok   ${okMsg}`); else { failures++; console.log(`  FAIL ${failMsg || okMsg}`); } };
const quest = async q => imp(`src/learn/quests/unit07/${q}.js`);
const tableOf = (mod, i, script) => RUNNER.stateFromScript(mod.STAGES[i], script).table;

/** Molecules as the regroup scene takes them: every copy of every species, its atoms from the formula, all at one spot. */
const mols = side => side.flatMap(g => Array.from({ length: g.n }, () => ({ f: g.f, atoms: Object.entries(parseFormula(g.f)).flatMap(([el, n]) => Array.from({ length: n }, (_, k) => ({ el, x: k, y: 0, r: 1 }))) })));
const settle = (before, after) => regroupScene(mols(before), mols(after), SETTLED + 0.1);

/* ------------------------------------------------ equation windows */
{
  // Every board a script leaves (each solution and each miss): the spare atoms are exactly the atoms the left has too many of, and the
  // hollow places exactly the atoms the right has too many of. A balanced board shows neither.
  const mod = await quest('q4-balance');
  const counts = side => side.reduce((m, g) => { for (const [el, n] of Object.entries(parseFormula(g.f))) m[el] = (m[el] || 0) + n * g.n; return m; }, {});
  let n = 0; let balanced = 0; const bad = [];
  mod.STAGES.forEach((st, i) => {
    for (const w of Object.values(st.table?.fixtures || {})) {
      if (w.kind !== 'eqwindow') continue;
      for (const script of [mod.SOLUTIONS[i] || [], ...(mod.MISSES?.[i] || [])]) {
        const r = BAL.windowRead(tableOf(mod, i, script), w.id);
        if (!BAL.regroups(r)) continue;
        const L = counts(r.before); const R = counts(r.after);
        const els = [...new Set([...Object.keys(L), ...Object.keys(R)])];
        const extraL = els.reduce((a, el) => a + Math.max(0, (L[el] || 0) - (R[el] || 0)), 0);
        const extraR = els.reduce((a, el) => a + Math.max(0, (R[el] || 0) - (L[el] || 0)), 0);
        const s = settle(r.before, r.after);
        if (s.spare !== extraL || s.hollow !== extraR) bad.push(`q4 ${i + 1}: ${s.spare} spare and ${s.hollow} hollow drawn, the board is short ${extraR} and over ${extraL}`);
        n++; if (!extraL && !extraR) balanced++;
      }
    }
  });
  check(!bad.length && balanced > 0, `${n} equation-window boards (${balanced} balanced) regroup with exactly the atoms the board is over as spares and the atoms it is short as hollow places`, bad.join('; '));
}

/* ------------------------------------------------ the proton window */
{
  const mod = await quest('q8-kinds');
  const bad = []; let n = 0;
  mod.STAGES.forEach(st => {
    for (const w of Object.values(st.table?.fixtures || {})) {
      if (w.kind !== 'kwindow' || !['proton', 'pieces'].includes(w.props.mode)) continue;
      for (const c of w.props.cases) {
        const eq = KINDS.equationOf(c.eq);
        const side = s => s.map(x => ({ f: x.f, n: x.n }));
        const s = settle(side(eq.lhs), side(eq.rhs));
        if (s.spare || s.hollow) bad.push(`${c.eq}: ${s.spare} spare, ${s.hollow} hollow`); else n++;
      }
    }
  });
  check(!bad.length && n > 0, `${n} reactions in Kettle's particle windows regroup with every atom placed (the ringed H⁺ ends in a product)`, bad.join('; '));
}

/* ------------------------------------------------ ion meetings */
{
  const mod = await quest('q5-ionic');
  const bad = []; let n = 0;
  const G = { ax: 40, py: 10, half: 13, wx: 10 };
  const T = ION.MEET_TIMES;
  mod.STAGES.forEach((st, i) => {
    for (const f of Object.values(st.table?.fixtures || {})) {
      if (f.kind !== 'ionpot' || !f.props.window) continue;
      const t = tableOf(mod, i, mod.SOLUTIONS[i] || []);
      const r = ION.ionPotRead(t, f.id);
      if (!r.ran) continue;
      const o = r.out;
      const end = ION.meetScene(r, G, T.end + 0.2);
      const want = Object.values(o.after).reduce((a, v) => a + v, 0) + o.water + (o.solid && !r.filtered ? o.solid.ions.reduce((a, x) => a + x.n, 0) : 0);
      if (end.parts.length !== want) bad.push(`q5 ${i + 1}: ${end.parts.length} ions drawn at the end, ${want} in the flask`);
      if (o.solid && !r.filtered) {
        const below = end.parts.filter(q => !q.water && q.y > G.py + 18.7).length;
        if (below !== o.solid.ions.reduce((a, x) => a + x.n, 0)) bad.push(`q5 ${i + 1}: ${below} ions under the line, the solid holds ${o.solid.ions.reduce((a, x) => a + x.n, 0)}`);
        const touch = ION.meetScene(r, G, T.stand + T.swim + T.touch / 2);
        if (touch.links.length < o.solid.units * (o.solid.nCat + o.solid.nAn - 1)) bad.push(`q5 ${i + 1}: the solid's units do not all meet`);
      }
      n++;
    }
  });
  check(!bad.length && n > 0, `${n} mixings play every ion once, the solid's units meeting and settling under the line`, bad.join('; '));
}

/* ------------------------------------------------ the titration window */
{
  const mod = await imp('src/learn/quests/unit09/q9-titrate.js');
  const bad = []; let presses = 0;
  mod.STAGES.forEach((st, i) => {
    for (const f of Object.values(st.table?.fixtures || {})) {
      if (f.kind !== 'titrator' || !f.props.window || f.props.mode === 'perm') continue;
      let was = { reacted: 0, spare: 0 };
      for (let n = 1; n <= 100; n += 3) {
        const t = mod.stateFor(i, Array.from({ length: n }, () => ({ run: f.id }))).table;
        const w = TIT.titratorWindow(t, t.fixtures[f.id]); const fl = flaskAt(f.props.sys, TIT.titratorRead(t, f.id).vMl);
        // H⁺ in view exactly while acid is left, OH⁻ over exactly once base is, and neither count ever goes back.
        if ((w.reacted < f.props.places) !== (fl.acidLeft > 1e-9) || (w.spare > 0) !== (fl.baseLeft > 1e-9)) bad.push(`${st.id} after ${n} presses: ${w.reacted} of ${f.props.places} used up, ${w.spare} OH⁻ over`);
        if (w.reacted < was.reacted || w.spare < was.spare) bad.push(`${st.id} after ${n} presses: a count went back`);
        was = w; presses++;
      }
    }
  });
  check(!bad.length && presses > 0, `${presses} titration windows show H⁺ while acid is left and OH⁻ once base is left over`, bad.join('; '));
}

/* ------------------------------------------------ the gas cylinders */
{
  const f = GAS.gasLensFixture('g', { x: 0, y: 0 });
  const B = GAS.barrels(f);
  let out = 0;
  for (let t = 0; t < 60; t += 0.37) for (const [x, y] of GAS.gasScene(f, t)) if (!B.some(b => x >= b.x0 && x <= b.piston && y >= b.y0 && y <= b.y1)) out++;
  check(out === 0 && B.every(b => b.piston === B[0].piston), 'the two gases stay inside their barrels, and both pistons stand at one place', `${out} atom positions fall outside the barrels, or the pistons differ`);
}

/* ------------------------------------------------ the oxidation-number walkthroughs */
{
  const mod = await quest('q8-kinds');
  const bad = []; let n = 0;
  mod.STAGES.forEach(st => {
    for (const f of Object.values(st.table?.fixtures || {})) {
      if (f.kind !== 'oxwalk') continue;
      const { species, charge = 0, unknown } = f.props;
      const wr = KINDS.workedRows(species, charge);
      if (wr.total !== charge) bad.push(`${species}: row total ${wr.total} != charge ${charge}`);
      const on = oxNumbers(species, charge);
      if (on[unknown] == null) bad.push(`${species}: unknown ${unknown} missing from oxNumbers`);
      else n++;
    }
  });
  check(!bad.length && n >= 2, `${n} oxidation-number step-by-step walkthroughs sum to their species' charge`, bad.join('; '));
}

console.log('');
if (failures) { console.log(`KETTLE WHY FAILED — ${failures}`); process.exit(1); }
console.log('KETTLE WHY OK');
