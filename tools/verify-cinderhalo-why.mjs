#!/usr/bin/env node
/**
 * verify-cinderhalo-why.mjs — Cinder Halo's particle close-ups, held to the stages and to the physics they show
 * (docs/teaching-pass/cinderhalo-why-audit.md). Run by `verify:cinderhalo`.
 *
 *   - Every stage the audit names carries its close-up (N1–N9), so a rebuilt stage cannot drop one unnoticed.
 *   - N1: the counter draws tracks in step with the grams (1 g, 2 g, 3 g: 1 : 2 : 3), and none for iron ore.
 *   - N2: bumps between atoms rise with temperature; the nuclei decay exactly as often at −40 °C as at 300 °C.
 *   - N3: a particle in the shield close-up stops exactly when the counter's planner stops it; alpha never passes paper; alpha ionizes
 *     more densely than beta, and gamma makes no ions on its way through.
 *   - N4: extra neutrons spread the push: lead-208's push per nucleon is below what it would be with 82 neutrons.
 *   - N8: helium-4's nucleons each touch 3 others; the average rises with size and levels off below 12.
 *   - N9: the split keeps every proton: 92 protons are drawn before, during and after.
 *   - N5: the decaying grids name what a decayed nucleus became, except the unlabelled vial, whose daughter would name the isotope.
 *
 *   node tools/verify-cinderhalo-why.mjs
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
globalThis.document = globalThis.document || { addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, setAttribute: noop }) };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const MODEL = await imp('src/learn/table/model.js');
const COUNT = await imp('src/learn/table/kits/nuke-count.js');
const WHY = await imp('src/learn/table/kits/nuke-why.js');
const PACK = await imp('src/learn/table/kits/nuke-pack.js');
const SPLIT = await imp('src/learn/table/kits/nuke-split.js');
const { C } = await imp('src/learn/table/kits/nuke-draw.js');
const { tracksOf } = await imp('src/learn/engine/nucdata.js');
const { hasConcept } = await imp('src/learn/concepts/index.js');

let failures = 0;
const check = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };
const quest = async q => imp(`src/learn/quests/unit14/${q}.js`);
const fixturesOf = st => (typeof st.table === 'function' ? [] : st.table.fixtures);
const play = (t, steps) => { for (const step of steps) for (const a of MODEL.expandStep(t, step, 'direct')) t = MODEL.apply(t, a); return t; };

console.log('Cinder Halo close-ups\n');

// Every named stage carries its close-up.
const NEED = [
  ['q1-still-warm', 5, f => f.kind === 'nheat', 'N2 atoms close up'],
  ['q2-what-comes-off', 4, f => f.kind === 'nstop', 'N3 inside the shield'],
  ['q2-what-comes-off', 6, f => f.kind === 'nstop', 'N3 inside the shield'],
  ['q4-stability', 3, f => f.kind === 'nnuc' && f.props.follow, 'N4 pushes and holds'],
  ['q6-shortfall', 2, f => f.kind === 'njoin', 'N7 joining'],
  ['q6-shortfall', 3, f => f.kind === 'njoin', 'N7 joining'],
  ['q6-shortfall', 4, f => f.kind === 'nnbr', 'N8 neighbours'],
  ['q6-shortfall', 5, f => f.kind === 'nchain' && f.props.mode === 'split', 'N9 the split'],
  ['q5-half-gone', 1, f => f.kind === 'ndecay' && f.props.daughter, 'N5 daughters named'],
  ['q5-half-gone', 3, f => f.kind === 'ndecay' && f.props.daughter, 'N5 daughters named'],
  ['q5-half-gone', 4, f => f.kind === 'ndecay' && f.props.daughter, 'N5 daughters named'],
  ['q5-half-gone', 6, f => f.kind === 'ndecay' && f.props.daughter, 'N5 daughters named']
];
for (const [q, n, test, what] of NEED) {
  const st = (await quest(q)).STAGES[n - 1];
  check(fixturesOf(st).some(test), `${q} ${n} carries ${what}`);
}
{
  const st = (await quest('q5-half-gone')).STAGES[5];
  check(st.briefing?.see === 'carbon-clock' && hasConcept('carbon-clock'), 'q5-half-gone 6 briefs with the carbon-clock picture (N6)');
  const vial = fixturesOf((await quest('q5-half-gone')).STAGES[6]).find(f => f.kind === 'ndecay');
  check(vial && !/technetium|xenon|oxygen/i.test(`${vial.props.parent} ${vial.props.daughter}`) && !vial.props.emit, 'q5-half-gone 7: the vial names no daughter and shows no emission (either would name the isotope)');
}

// N1.
{
  const one = COUNT.tracksPerSecond('oreU', 1); const two = COUNT.tracksPerSecond('oreU', 2); const three = COUNT.tracksPerSecond('oreU', 3);
  check(Math.abs(two / one - 2) < 1e-9 && Math.abs(three / one - 3) < 1e-9, `the counter draws ore tracks in step with the grams (${one.toFixed(1)}, ${two.toFixed(1)}, ${three.toFixed(1)} a second)`);
  check(COUNT.tracksPerSecond('oreFe', 1) === 0, 'iron ore fires no tracks');
}

// N2.
{
  const st = (await quest('q1-still-warm')).STAGES[4];
  let t = play(MODEL.createTable(st.table, st.title), [{ place: { piece: 'ore', to: 'slot:rig.sample' } }]);
  const f = t.fixtures.heat;
  const run = temp => {
    const tt = play(t, [{ setDial: { fixture: 'rig', dial: 'temp', value: [-40, 20, 300].indexOf(temp) } }]);
    const mem = {};
    let bumps = 0; let decays = 0;
    for (let s = 0.1; s <= 120.01; s += 0.1) {
      WHY.heatScene(f, tt, s, mem);
      if (Math.abs(s / 10 - Math.round(s / 10)) < 1e-6 && s > 1) { const k = WHY.heatTally(mem.heat, s, true); bumps += k.bumps; decays += k.decays; }
    }
    return { bumps, decays };
  };
  const cold = run(-40); const hot = run(300);
  check(hot.bumps > cold.bumps * 1.2, `atoms bump more when hot (${cold.bumps} at −40 °C, ${hot.bumps} at 300 °C, over 120 s)`);
  check(cold.decays === hot.decays && cold.decays > 0, `the nuclei decay exactly as often at −40 °C as at 300 °C (${cold.decays} each)`);
}

// N3.
{
  const st = (await quest('q2-what-comes-off')).STAGES[3];
  const f = st.table.fixtures.find(x => x.kind === 'nstop');
  for (const [src, label] of [['po210', 'alpha'], ['sr90', 'beta'], ['co60s', 'gamma']]) {
    for (const shield of ['paper', 'aluminium', 'lead']) {
      const pass = tracksOf(src, shield)[0].pass;
      let through = 0; let agree = 0; const n = 400;
      for (let i = 0; i < n; i++) { const p = WHY.stopPlan(f, src, shield, i); if (p.stopCol == null) through++; if ((p.stopCol == null) === p.passes) agree++; }
      check(agree === n && Math.abs(through / n - pass) < 0.06, `${label} through ${shield}: the close-up lets ${through} of ${n} through, the counter's planner ${Math.round(pass * n)}`);
    }
  }
  const dens = (src, shield) => { let ions = 0; let cols = 0; for (let i = 0; i < 200; i++) { const p = WHY.stopPlan(f, src, shield, i); ions += p.ions.length; cols += (p.stopCol ?? (WHY.SLAB[shield].cols - 1)) + 1; } return ions / cols; };
  const a = dens('po210', 'paper'); const b = dens('sr90', 'paper');
  check(a > b * 2, `alpha ionizes more densely than beta in paper (${a.toFixed(2)} against ${b.toFixed(2)} ions a column)`);
  const g = WHY.stopPlan(f, 'co60s', 'aluminium', 0);
  check([...Array(200).keys()].every(i => { const p = WHY.stopPlan(f, 'co60s', 'aluminium', i); return p.stopCol == null ? p.ions.length === 0 : p.ions.length === 1; }) && g, 'a gamma ray makes no ions on its way through, and one where it is taken');
}

// N4.
{
  const real = PACK.dropPerNucleon(82, 126); const even = PACK.dropPerNucleon(82, 82);
  check(real.push < even.push, `extra neutrons spread lead's push (${real.push.toFixed(2)} MeV per nucleon with 126 neutrons, ${even.push.toFixed(2)} with 82)`);
}

// N8.
{
  const m = A => PACK.meanTouching(A);
  check(m(4) === 3, 'helium-4: each nucleon touches the other three');
  check(m(4) < m(16) && m(16) < m(56) && m(56) < m(238) && m(238) < 12 && m(238) - m(141) < 1, `touching neighbours rise with size and level off (${[4, 16, 56, 141, 238].map(A => m(A).toFixed(1)).join(', ')})`);
}

// N9.
{
  const st = (await quest('q6-shortfall')).STAGES[4];
  const f = st.table.fixtures.find(x => x.kind === 'nchain');
  const protons = u => SPLIT.splitShapes(f, u, 0).filter(s => s.t === 'ball' && s.c === C.proton).length;
  const counts = [-1, 1.2, 2.2, 3.0, 5].map(protons);
  check(counts.every(c => c === 92), `the split keeps every proton (${counts.join(', ')} drawn before, during and after)`);
}

console.log(failures === 0 ? '\nALL CLOSE-UP CHECKS PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
