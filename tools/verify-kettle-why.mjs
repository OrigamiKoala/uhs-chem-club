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
const { flaskAt, acidMoles } = await imp('src/learn/engine/reactdata-titrate.js');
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
  mod.STAGES.forEach(st => {
    for (const f of Object.values(st.table?.fixtures || {})) {
      if (f.kind !== 'titrator' || !f.props.window || f.props.mode === 'perm') continue;
      const p = f.props; let v = 0;
      if (p.amounts === false) {
        // A close-up: H⁺ in view exactly while acid is left, OH⁻ in view exactly once base is left over, whatever the presses.
        const rows = [];
        for (const step of [10, 5, 5, 2, 1, 0.5, 0.5, 0.5, 5, 10]) {
          if (v + step > 50) break;
          v += step; rows.push({ x: v });
          const c = TIT.closeUp(p, rows); const fl = flaskAt(p.sys, v);
          if ((c.rest.h > 0) !== (fl.acidLeft > 1e-12) || (c.rest.o > 0) !== (fl.baseLeft > 1e-12) || c.hA < 0) bad.push(`${st.id} close-up at ${v} mL: ${c.rest.h} H⁺ and ${c.rest.o} OH⁻ in view`);
          presses++;
        }
        continue;
      }
      for (const step of [5, 5, 2, 1, 0.5, 0.5, 10, 5, 10]) {
        const a = flaskAt(p.sys, v); const b = flaskAt(p.sys, v + step);
        const met = TIT.pieces(b.acidLeft / p.unit, a.acidLeft / p.unit).reduce((s, q) => s + q.b - q.a, 0);
        const spare = TIT.pieces(a.baseLeft / p.unit, b.baseLeft / p.unit).reduce((s, q) => s + q.b - q.a, 0);
        const dripped = (p.sys.base.M * (p.sys.base.nOH || 1) * step) / 1000 / p.unit;
        if (Math.abs(met + spare - dripped) > 1e-6) bad.push(`${st.id} at ${v + step} mL: ${met.toFixed(3)} met + ${spare.toFixed(3)} left ≠ ${dripped.toFixed(3)} dripped`);
        presses++; v += step;
        if (v + 10 > 50) break;
      }
      if (p.sys.acid.nH === 2 && Math.abs(acidMoles(p.sys) / p.unit / 2 - Math.round(acidMoles(p.sys) / p.unit / 2)) > 1e-6) bad.push(`${st.id}: an odd number of H⁺ circles for an acid that gives two`);
    }
  });
  check(!bad.length && presses > 0, `${presses} presses: every OH⁻ circle that drips in meets an H⁺ circle or stays, and nothing else changes`, bad.join('; '));
}

/* ------------------------------------------------ the gas cylinders */
{
  const f = GAS.gasLensFixture('g', { x: 0, y: 0 });
  const B = GAS.barrels(f);
  let out = 0;
  for (let t = 0; t < 60; t += 0.37) for (const [x, y] of GAS.gasScene(f, t)) if (!B.some(b => x >= b.x0 && x <= b.piston && y >= b.y0 && y <= b.y1)) out++;
  check(out === 0 && B.every(b => b.piston === B[0].piston), 'the two gases stay inside their barrels, and both pistons stand at one place', `${out} atom positions fall outside the barrels, or the pistons differ`);
}

/* ------------------------------------------------ the electron pairs */
{
  const bad = [];
  for (const [sp, P] of Object.entries(KINDS.PAIRS)) {
    const counts = parseFormula(sp);
    const charge = { CO2: 0, NO3: -1, SO4: -2 }[sp];
    const have = 2 * (P.bonds.reduce((a, b) => a + b, 0) + P.lone.reduce((a, b) => a + b, 0));
    const want = Object.entries(counts).reduce((a, [el, n]) => a + VALENCE[el] * n, 0) - charge;
    if (have !== want) bad.push(`${sp}: ${have} electrons drawn, ${want} in the species`);
    const H = KINDS.pairsHeld(sp); const on = oxNumbers(sp, charge);
    if (H.centre.valence - H.centre.held !== on[P.centre]) bad.push(`${sp}: the centre counts ${H.centre.valence - H.centre.held}, the rules give ${on[P.centre]}`);
    if (H.ends.some(e => e.valence - e.held !== on.O)) bad.push(`${sp}: an oxygen does not count ${on.O}`);
    if (P.bonds.length !== counts.O) bad.push(`${sp}: ${P.bonds.length} oxygens drawn, ${counts.O} in the formula`);
  }
  check(!bad.length, 'each electron-pair drawing holds the right electrons, and valence minus electrons held gives the rules\' numbers', bad.join('; '));
}

console.log('');
if (failures) { console.log(`KETTLE WHY FAILED — ${failures}`); process.exit(1); }
console.log('KETTLE WHY OK');
