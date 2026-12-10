#!/usr/bin/env node
/**
 * verify-ember-why.mjs — Ember Reach's particle pictures, held to the chemistry they show (docs/teaching-pass/ember-why-audit.md).
 *
 *   - Molecules (E5): every structure the reaction views draw has each atom's usual number of bond lines (H 1, O 2, N 3, C 4, Cl 1), so
 *     H₂O is H–O–H; a reaction regroups the same atoms; the bonds broken and formed sum to the bond table's own totals.
 *   - The water row (E5): one water molecule per bond, each cooled or warmed by its bond's enthalpy; none on a reaction with an ionic
 *     solid; a gated row stays hidden until the answer is placed (q4 5), and opens after.
 *   - The shared wall (E1): two joined blocks' edge atoms touch at the wall at the top of each lean; the marks fade at one temperature.
 *   - The cup (E2, E3): 100 g of iron is drawn as 6 atoms beside water's 18; units of a charge follow its moles (twice the moles, twice the
 *     units); a block's atoms never stand in the water's room.
 *   - The heating curve (E4): every neighbour is linked in the solid, none in the gas; melting breaks Lf ÷ (Lf + Lv) of the links and
 *     boiling the rest; on a flat the particles' shake stays the same.
 *   - The rungs (E6): a warmer sample reaches higher rungs and spreads over more of them.
 *   - Both sides (E7): the two bars are equal where ΔG = 0 and the surroundings' bar is the longer below it; the same heat costs cold
 *     surroundings more of their spread than warm ones.
 *   - The Hess strip (E8): the molecules drawn as made-and-used are the species the stack cancels.
 *
 *   node tools/verify-ember-why.mjs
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
const HEAT = await imp('src/learn/table/kits/heat.js');
const MOLS = await imp('src/learn/table/kits/heat-mols.js');
const RXN = await imp('src/learn/table/kits/heat-rxn.js');
const LINKS = await imp('src/learn/table/kits/heat-links.js');
const WAYS = await imp('src/learn/table/kits/heat-ways.js');
const MOTION = await imp('src/learn/table/kits/heat-motion.js');
const DRAW = await imp('src/learn/table/kits/heat-draw.js');
const { recordDots } = await imp('src/learn/table/kits/vessel-drive.js');
const { fixtureLayout } = await imp('src/learn/table/layout.js');
const { ledgerRead, cupRead, stackRead, cardTerms } = await imp('src/learn/table/kits/heat-read.js');

let failures = 0;
const check = (cond, okMsg, failMsg) => { if (cond) console.log(`  ok   ${okMsg}`); else { failures++; console.log(`  FAIL ${failMsg || okMsg}`); } };
const quest = async q => imp(`src/learn/quests/unit05/${q}.js`);
const tableOf = (mod, i, script = []) => RUNNER.stateFromScript(mod.STAGES[i], script).table;
const dotsOf = (table, fid, clock) => recordDots(MOTION.paintMotion, table.fixtures[fid], table, fixtureLayout(table.fixtures[fid]).box, clock);

/* ------------------------------------------------ E5: molecules and the water row */
{
  const VAL = { H: 1, O: 2, N: 3, C: 4, Cl: 1 };
  const species = ['H₂', 'O₂', 'N₂', 'Cl₂', 'HCl', 'NO', 'CO', 'H₂O', 'CO₂', 'NH₃', 'CH₄', 'CH₃OH', 'C₂H₅OH'];
  const bad = [];
  for (const sp of species) {
    const m = MOLS.moleculeOf(sp);
    const lines = m.atoms.map(() => 0);
    for (const [a, b, o] of m.bonds) { lines[a] += o; lines[b] += o; }
    // NO has an odd electron (N carries 2 lines); CO's triple bond gives each atom 3.
    m.atoms.forEach((el, i) => { const want = sp === 'NO' && el === 'N' ? 2 : sp === 'CO' ? 3 : VAL[el]; if (lines[i] !== want) bad.push(`${sp} ${el}${i}: ${lines[i]} lines`); });
    const counts = {}; for (const el of MOLS.atomsOf(sp)) counts[el] = (counts[el] || 0) + 1;
    const drawn = {}; for (const el of m.atoms) drawn[el] = (drawn[el] || 0) + 1;
    if (JSON.stringify(Object.entries(counts).sort()) !== JSON.stringify(Object.entries(drawn).sort())) bad.push(`${sp} draws the wrong atoms`);
  }
  check(!bad.length, `${species.length} molecules draw each atom with its usual bond lines (H₂O is H–O–H)`, `structures: ${bad.join('; ')}`);

  const cases = [
    { q: 'q4-bonds', i: 2, lhs: [[1, 'CH₄'], [2, 'O₂']], rhs: [[1, 'CO₂'], [2, 'H₂O']] },
    { q: 'q4-bonds', i: 4, lhs: [[1, 'N₂'], [1, 'O₂']], rhs: [[2, 'NO']] },
    { q: 'q4-bonds', i: 5, lhs: [[1, 'H₂'], [1, 'Cl₂']], rhs: [[2, 'HCl']] }
  ];
  for (const c of cases) {
    const mod = await quest(c.q);
    const sol = tableOf(mod, c.i, mod.SOLUTIONS[c.i]);
    const led = ledgerRead(sol, 'ledger');
    const f = sol.fixtures.atoms;
    check(Boolean(f && f.props.bath), `${c.q} stage ${c.i + 1}: the reaction stands on the bench with its water row`, `${c.q} stage ${c.i + 1}: no reaction with a water row`);
    const plan = RXN.rxnPlan(c.lhs, c.rhs, 44, 27, { bath: true });
    const sum = list => list.reduce((a, b) => a + b.dH, 0);
    check(plan.atoms.every(a => a.mol1 >= 0), `${c.q} stage ${c.i + 1}: every atom finds a place in a product`);
    check(sum(plan.before) === led.broken && sum(plan.after) === led.formed, `${c.q} stage ${c.i + 1}: bonds broken ${sum(plan.before)} kJ and formed ${sum(plan.after)} kJ, as the bond table sums them`, `${c.q} stage ${c.i + 1}: picture ${sum(plan.before)}/${sum(plan.after)} kJ, table ${led.broken}/${led.formed} kJ`);
    const row = plan.water.length === plan.before.length + plan.after.length
      && plan.water.every(w => Math.abs(w.T1 - (RXN.BATH_T0 + (w.side === 'broken' ? -1 : 1) * w.bond.dH * RXN.DEG_PER_KJ)) < 1e-9);
    check(row, `${c.q} stage ${c.i + 1}: one water molecule per bond, each cooled or warmed by that bond's enthalpy`);
    // Each water molecule touches its bond at the bond's moment.
    const hits = plan.water.every(w => { const fr = RXN.rxnFrame(plan, w.t); const me = fr.water[plan.water.indexOf(w)]; return me.touching; });
    check(hits, `${c.q} stage ${c.i + 1}: each water molecule strikes its bond at the moment the bond breaks or forms`);
  }
  check(!RXN.rxnPlan([[1, 'CaCO₃']], [[1, 'CaO'], [1, 'CO₂']], 50, 24, { bath: true }).bath, 'no water row is drawn on a reaction with an ionic solid (no bond-table figure for it)');
  // q4 5: before the answer is placed the row is hidden; after, it plays.
  const mod = await quest('q4-bonds');
  const open = tbl => dotsOf(tbl, 'atoms', 3.4).length;
  const before = tableOf(mod, 4, []);
  const after = tableOf(mod, 4, mod.SOLUTIONS[4]);
  check(open(after) > open(before), 'q4 stage 5: the water row appears only once the answer is placed', `q4 stage 5: ${open(before)} dots before the answer, ${open(after)} after`);
}

/* ------------------------------------------------ E1: the shared wall */
{
  const mod = await quest('q1-flow');
  const sol = tableOf(mod, 0, mod.SOLUTIONS[0]);
  const f = sol.fixtures.atoms;
  const lay = MOTION.latticeLayout(f, sol);
  const pair = lay.findIndex(q => q.contact.right);
  check(pair >= 0, 'q1 stage 1: the solution joins two blocks wall to wall in the particle view');
  if (pair >= 0) {
    // At the top of row 0's lean the two edge atoms stand a touch apart across the wall.
    const t = 0; // wallLean(0, 0) = 1
    check(Math.abs(MOTION.wallLean(t, 0) - 1) < 1e-9, 'the lean peaks once a cycle');
    const dots = dotsOf(sol, 'atoms', MOTION.WALL_HIT_S * 50);
    const wallX = fixtureLayout(f).box.x0 + lay[pair].x + lay[pair].w;
    const near = dots.filter(d => Math.abs(d.x - wallX) < 2.2);
    const touching = near.some(a => near.some(b => a !== b && Math.sign(a.x - wallX) !== Math.sign(b.x - wallX) && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 0.5));
    check(touching, 'q1 stage 1: at the top of a lean, atoms on either side of the shared wall touch', 'q1 stage 1: no two atoms meet across the shared wall');
  }
}

/* ------------------------------------------------ E2, E3: the cup */
{
  check(MOTION.cupMetalN(0.449) === 6 && MOTION.CUP_WATER_N === 18, '100 g of iron is drawn as 6 atoms beside 100 g of water\'s 18 molecules (moles from c by Dulong–Petit)');
  const mod = await quest('q3-enthalpy');
  const st = tableOf(mod, 1, mod.SOLUTIONS[1]);
  const f = st.fixtures[Object.keys(st.fixtures).find(k => st.fixtures[k].kind === 'cup')];
  const units = (f.props.molesList || []).map(m => MOTION.cupUnits(st, f, m));
  const prop = units.length > 1 && (f.props.molesList || []).every((m, k) => Math.abs(units[k] / units[0] - m / f.props.molesList[0]) < 1e-9);
  check(prop, `q3 stage 2: the charge's units follow its moles (${(f.props.molesList || []).join(', ')} mol → ${units.join(', ')} units)`, `q3 stage 2: units ${units.join(', ')} are not in step with the moles`);
  // A block in the cup stays above the water's room: its rings are higher than every water molecule.
  const q2 = await quest('q2-calorimetry');
  const s5 = tableOf(q2, 4, q2.SOLUTIONS[4]);
  const cupId = Object.keys(s5.fixtures).find(k => s5.fixtures[k].kind === 'cup');
  const r = cupRead(s5, cupId);
  if (r.item && r.item.kind === 'block') {
    const all = recordDots(MOTION.paintMotion, s5.fixtures[cupId], s5, fixtureLayout(s5.fixtures[cupId]).box, 30);
    const ringsY = all.rings.map(q => q.y); const waterY = all.filter(d => d.r > 0.5).map(d => d.y);
    check(ringsY.length > 0 && Math.max(...ringsY) < Math.min(...waterY) + 0.6, 'q2 stage 5: the hot fitting stays a block at the top of the water; the water molecules strike its face from below', 'q2 stage 5: the fitting\'s atoms stand among the water molecules');
  } else check(false, 'q2 stage 5: the solution puts the fitting in the cup');
}

/* ------------------------------------------------ E4: the heating curve's links */
{
  const grid = LINKS.gridPairs(6, 4);
  const N = 24;
  const at = (mode, mix = 0, kind = mode) => {
    const modes = Array(N).fill(mode);
    const thresh = Array.from({ length: N }, (_, i) => (i + 0.5) / N);
    const m = modes.map((x, i) => (kind === 'melt' ? (mix > thresh[i] ? 'liquid' : 'solid') : kind === 'boil' ? (mix > thresh[i] ? 'gas' : 'liquid') : x));
    const pos = Array.from({ length: N }, (_, i) => ({ x: (i % 6) * 3, y: Math.floor(i / 6) * 2.8 }));
    return LINKS.chamberLinks({ mode: m, thresh, mix, kind, grid, pos, liq: LINKS.liquidShare(334, 2260), maxD: 4.2 }).length;
  };
  const solid = at('solid'); const liquid = at('liquid'); const gas = at('gas');
  const want = Math.round(grid.length * LINKS.liquidShare(334, 2260));
  check(solid === grid.length && gas === 0, `the solid links all ${grid.length} neighbour pairs, the gas none`);
  check(Math.abs(liquid - want) <= 1, `the liquid keeps ${liquid} of ${grid.length} links (${Math.round(LINKS.liquidShare() * 100)} %): melting breaks a few, boiling the rest`, `the liquid keeps ${liquid} links, ${want} expected`);
  check(at('solid', 0.5, 'melt') < solid && at('solid', 0.5, 'melt') > liquid - 12 && at('liquid', 0.5, 'boil') < liquid, 'halfway through each flat, some links have gone and the rest remain');
  // On the melt's flat the sample's temperature, and so the particles' shake, does not change.
  const path = MOTION.curvePath({ m: 10, from: -20, to: 120 });
  const melt = path.list.find(q => q.kind === 'melt');
  const T0 = MOTION.curveAt(path, melt.u0 + 1e-6).T; const T1 = MOTION.curveAt(path, melt.u1 - 1e-6).T;
  check(Math.abs(T0 - T1) < 1e-9 && MOTION.vigour(T0) === MOTION.vigour(T1), 'on the melting flat the particles shake the same from start to end; only links break');
}

/* ------------------------------------------------ E6: rungs */
{
  const spread = T => { const r = DRAW.ladderRungs(T, 0); return { top: Math.max(...r), used: new Set(r).size, mean: r.reduce((a, b) => a + b, 0) / r.length }; };
  const cold = spread(10); const warm = spread(90);
  check(warm.top > cold.top && warm.used > cold.used && warm.mean > cold.mean, `the warm sample reaches rung ${warm.top} over ${warm.used} rungs; at 10 °C, rung ${cold.top} over ${cold.used}`);
  const mod = await quest('q6-entropy');
  check(Object.values(mod.STAGES[4].table.fixtures).some(f => f.kind === 'warm'), 'q6 stage 5 carries the warm sample and its ladder');
}

/* ------------------------------------------------ E7: both sides */
{
  const mod = await quest('q7-gibbs');
  for (const i of [2, 5]) {
    const st = tableOf(mod, i);
    const f = st.fixtures.ways;
    check(Boolean(f) && f.props.follows === 'plot', `q7 stage ${i + 1}: the arrangements view follows the plot's dial`);
    if (!f) continue;
    const Tx = (f.props.dH * 1000) / f.props.dS;
    const at = WAYS.waysBars(f, Tx); const below = WAYS.waysBars(f, Tx * 0.85); const above = WAYS.waysBars(f, Tx * 1.15);
    check(Math.abs(at.gained - at.lost) < 1e-9 && below.lost > below.gained && above.lost < above.gained, `q7 stage ${i + 1}: the bars meet at ${Math.round(Tx)} K, where ΔG = 0, and the surroundings' bar is the longer below it`);
  }
  check(Boolean(tableOf(mod, 1).fixtures.ways), 'q7 stage 2: the cold pack at 298 K, both sides');
  // The same heat taken costs cold surroundings more of their spread than warm ones (in the Boltzmann entropy per particle).
  const S = T => { const q = Math.exp(-WAYS.WAYS_RUNG_K / T); const n = q / (1 - q); return (1 + n) * Math.log(1 + n) - n * Math.log(Math.max(1e-12, n)); };
  const loss = T => S(T) - S(WAYS.tempAfter(T, WAYS.WAYS_Q));
  check(loss(150) > loss(350) && loss(350) > 0, `giving up the same energy costs the surroundings ${loss(150).toFixed(2)} k per particle at 150 K and ${loss(350).toFixed(2)} k at 350 K`);
}

/* ------------------------------------------------ E8: the Hess strip */
{
  const mod = await quest('q5-hess');
  const st = tableOf(mod, 4, mod.SOLUTIONS[4]);
  const r = stackRead(st, 'wanted');
  const made = {}; const used = {};
  for (const c of r.cards) { const t = cardTerms(c); for (const [n, s] of t.rhs) made[s] = (made[s] || 0) + n; for (const [n, s] of t.lhs) used[s] = (used[s] || 0) + n; }
  const mid = Object.keys(made).filter(s => used[s]);
  const cancelled = mid.every(s => Math.abs((r.net[s] || 0) - (made[s] - used[s])) < 1e-9) && mid.length > 0;
  check(cancelled, `q5 stage 5: the strip's made-and-used molecules (${mid.join(', ')}) are the species the stack cancels`);
  check(st.fixtures.wanted.size.h >= 40, 'q5 stage 5: the stack has room for its strip');
}

console.log('');
if (failures) { console.log(`EMBER WHY FAILED — ${failures} problem${failures === 1 ? '' : 's'}`); process.exit(1); }
console.log('EMBER WHY OK');
