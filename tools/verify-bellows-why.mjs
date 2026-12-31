#!/usr/bin/env node
/**
 * verify-bellows-why.mjs — Bellows' particle pictures, held to the stages and to the physics they show
 * (docs/teaching-pass/bellows-why-audit.md). Run by `verify:bellows`.
 *
 *   - Every stage the audit names still carries its picture (hit bars, the tube's molecules, the pull at the wall, particles to size),
 *     and the gas kit's flat vessels move at 3D Off.
 *   - W: the flat crowd's hits come from its own motion: half the room, twice the hits on each length of end wall; four times the
 *     kelvin temperature, twice the hits and twice the push per hit; equal counts of helium and carbon dioxide push equally.
 *   - D: neon's hits are the same, hit for hit, whether helium has joined it or not; in q4 3's mixture nitrogen makes about half the
 *     hits but 75% of the push (so the reward must not say "75% of the collisions").
 *   - R: the pull cuts each hit's push by the planner's share; cold ammonia is pulled harder than cold nitrogen, helium hardly at all.
 *   - V: over water the vapour's count holds while molecules go into the water and leave it.
 *   - E: the particles the planner no longer counts leave through the hole, flat and in 3D, and are gone a few seconds later.
 *   - H: the hit bars of q2 5 and q3 2 read the planner: cooling shrinks both bars and their product follows the kelvin temperature;
 *     helium hits more often and softer than carbon dioxide, and the products match.
 *   - T: in the tube, no ammonia molecule is past ammonia's front, no hydrogen chloride past its own, and the ammonium chloride specks
 *     appear only once the fronts have met, at the ring, and never before the prediction.
 *   - The gauge face: no rig's needle sits pinned at the stop at any setting.
 *
 *   node tools/verify-bellows-why.mjs
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const MODEL = await imp('src/learn/table/model.js');
const REG = await imp('src/learn/table/kits/registry.js');
const READ = await imp('src/learn/table/kits/gas-read.js');
const { FlatCrowd } = await imp('src/learn/engine/gas-flat.js');
const { ParticleField, speedQuantiles } = await imp('src/learn/engine/gas-particles.js');
const { GASES, planGas, leftAfter } = await imp('src/learn/engine/gasdata.js');
const { lensMolecules } = await imp('src/learn/table/kits/gas-tube-lens.js');

let failures = 0;
const check = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };
const quest = q => imp(`src/learn/quests/unit04/${q}.js`);
const opening = (mod, i) => MODEL.createTable(mod.STAGES[i - 1].table, mod.STAGES[i - 1].title);
const play = (t, steps) => { for (const step of steps) for (const a of MODEL.expandStep(t, step, 'direct')) t = MODEL.apply(t, a); return t; };
const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);

console.log('Bellows why pass\n');

/* ------------------------------------------------ every named stage carries its picture */
{
  const fx = async (q, i, id) => opening(await quest(q), i).fixtures[id];
  const q25 = await fx('q2-laws', 5, 'rig');
  check(q25.props.show.hits && q25.props.show.push, 'q2 stage 5: the sealed tank shows its wall hits and push per hit');
  for (const id of ['ra', 'rb']) { const f = await fx('q3-ideal', 2, id); check(f.props.show.hits && f.props.show.push, `q3 stage 2: cylinder ${id} shows its wall hits and push per hit`); }
  check((await fx('q5-speed', 5, 'tube')).props.lens, 'q5 stage 5: the tube shows its molecules');
  check((await fx('q6-real', 2, 'rig')).props.trueSize, 'q6 stage 2: helium is drawn to size');
  for (const i of [3, 4, 5]) check((await fx('q6-real', i, 'rig')).props.attractions, `q6 stage ${i}: the cylinders draw the pull at the wall`);
  const kit = REG.getKit('gas');
  for (const [q, i] of [['q1-knocks', 2], ['q1-knocks', 7], ['q4-mixtures', 2], ['q5-speed', 2]]) {
    const t = opening(await quest(q), i);
    check(kit.live(t) && !kit.live(t, { solid: true }), `${q} stage ${i}: the gas moves at 3D Off (the 3D field moves it at 3D On)`);
  }
}

/* ------------------------------------------------ W: hits from the motion */
const crowd = ({ W = 40, H = 10, gas = 'N2', T = 300, n = 24, pull = 0, extra = null }) => {
  const c = new FlatCrowd();
  const groups = [{ count: n, M: GASES[gas].M, speeds: speedQuantiles(gas, T, n) }];
  if (extra) groups.push({ count: extra.n, M: GASES[extra.gas].M, speeds: speedQuantiles(extra.gas, T, extra.n) });
  c.set({ room: { x0: 0, x1: W, y0: 0, y1: H }, radius: 0.5, groups, pull });
  return c;
};
const runFor = (c, secs = 60) => { c.reset(); const wall = { L: 0, R: 0, T: 0, B: 0 }; for (let t = 0; t < secs; t += 1 / 60) { const before = c.strikes.length; c.step(1 / 60); for (const s of c.strikes.slice(before)) wall[s.wall]++; } return { ...c.tallies(), wall }; };
{
  const wide = runFor(crowd({ W: 40 })); const narrow = runFor(crowd({ W: 20 }));
  const endW = r => (r.wall.L + r.wall.R) / 10; const sideW = (r, W) => (r.wall.T + r.wall.B) / (2 * W);
  check(near(endW(narrow) / endW(wide), 2, 0.12) && near(sideW(narrow, 20) / sideW(wide, 40), 2, 0.12), `half the room: ${(endW(narrow) / endW(wide)).toFixed(2)}× the hits on each length of end wall, ${(sideW(narrow, 20) / sideW(wide, 40)).toFixed(2)}× on the side walls`);
  const cold = runFor(crowd({ T: 300 }))[0]; const hot = runFor(crowd({ T: 1200 }))[0];
  check(near(hot.strikes / cold.strikes, 2, 0.08) && near((hot.push / hot.strikes) / (cold.push / cold.strikes), 2, 0.08), `four times the kelvin temperature: ${(hot.strikes / cold.strikes).toFixed(2)}× the hits, ${((hot.push / hot.strikes) / (cold.push / cold.strikes)).toFixed(2)}× the push per hit`);
  const he = runFor(crowd({ gas: 'He' }))[0]; const co2 = runFor(crowd({ gas: 'CO2' }))[0];
  check(near(he.push, co2.push, 0.08) && he.strikes > 2.8 * co2.strikes, `equal counts: helium ${(he.strikes / co2.strikes).toFixed(2)}× the hits of carbon dioxide, total push ${(he.push / co2.push).toFixed(3)}× (the same)`);
}

/* ------------------------------------------------ D: each gas its own crowd */
{
  const alone = runFor(crowd({ gas: 'Ne', n: 18 }))[0];
  const c = crowd({ gas: 'Ne', n: 18 });
  const mixed = runFor(crowd({ gas: 'Ne', n: 18, extra: { gas: 'He', n: 12 } }))[0];
  check(alone.strikes === mixed.strikes && Math.abs(alone.push - mixed.push) < 1e-6, `neon hits ${alone.strikes} times alone and ${mixed.strikes} times with helium in the tank`);
  // Helium joins a tank already holding neon: neon's crowd is not reset.
  c.step(0.5); const before = c.particles().filter(p => p.ki === 0).map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`).join('|');
  c.set({ room: c.room, radius: 0.5, groups: [{ count: 18, M: GASES.Ne.M, speeds: speedQuantiles('Ne', 300, 18) }, { count: 12, M: GASES.He.M, speeds: speedQuantiles('He', 300, 12) }] });
  check(before === c.particles().filter(p => p.ki === 0).map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`).join('|'), 'helium joining leaves every neon particle where it was');
  const mix = runFor(crowd({ gas: 'N2', n: 36, extra: { gas: 'He', n: 12 } }), 120);
  const hitShare = mix[0].strikes / (mix[0].strikes + mix[1].strikes); const pushShare = mix[0].push / (mix[0].push + mix[1].push);
  check(near(hitShare, 0.53, 0.08) && near(pushShare, 0.75, 0.05), `3 mol N₂ with 1 mol He: nitrogen makes ${(hitShare * 100).toFixed(0)} % of the hits and ${(pushShare * 100).toFixed(0)} % of the push`);
  const mod = await quest('q4-mixtures');
  check(!/collisions/i.test(mod.STAGES[2].reward.body), 'q4 stage 3: the reward does not say nitrogen makes 75% of the collisions');
}

/* ------------------------------------------------ R: the pull at the wall */
{
  const free = runFor(crowd({ gas: 'CO2', T: 250 }))[0];
  const share = planGas({ gas: 'CO2', n: 1, T: 250, V: 0.5, hold: 'V' }, {}).pullShare;
  const pulled = runFor(crowd({ gas: 'CO2', T: 250, pull: share }))[0];
  const ratio = (pulled.push / pulled.strikes) / (free.push / free.strikes);
  check(near(ratio, 1 - share, 0.04), `cold CO₂ (pull ${(share * 100).toFixed(0)} %): each hit pushes ${(ratio * 100).toFixed(0)} % as hard as without the pull`);
  const pullOf = gas => planGas({ gas, n: 1, T: 200, V: 2, hold: 'V' }, {}).pullShare;
  check(pullOf('NH3') > pullOf('N2') && pullOf('N2') > 10 * pullOf('He') && pullOf('He') < 0.005, `at 200 K the pull is ammonia ${(pullOf('NH3') * 100).toFixed(1)} %, nitrogen ${(pullOf('N2') * 100).toFixed(1)} %, helium ${(pullOf('He') * 100).toFixed(2)} % (too faint to draw)`);
}

/* ------------------------------------------------ V: water gives and takes */
{
  const c = new FlatCrowd();
  c.set({ room: { x0: 0, x1: 40, y0: 0, y1: 10 }, radius: 0.5, groups: [{ count: 31, M: 28, speeds: speedQuantiles('N2', 298, 31) }, { count: 1, M: 18, reenter: true, speeds: speedQuantiles('H2O', 298, 1) }] });
  let swaps = 0; let floorHitsByVapour = 0;
  for (let t = 0; t < 30; t += 1 / 60) { const s0 = c.swaps.length; const k0 = c.strikes.length; c.step(1 / 60); swaps += Math.max(0, c.swaps.length - s0); floorHitsByVapour += c.strikes.slice(k0).filter(s => s.ki === 1 && s.wall === 'B').length; }
  check(swaps > 0 && floorHitsByVapour === 0 && c.tallies()[1].n === 1, `over water: ${swaps / 2} molecules went into the water and as many left it; the vapour stays 1 of 32`);
}

/* ------------------------------------------------ E: out through the hole */
{
  const room = { x0: 0, x1: 20, y0: 0, y1: 12 }; const hole = { x: 20, y0: 4.8, y1: 7.2 };
  const c = new FlatCrowd();
  const set = n => c.set({ room, radius: 0.5, groups: [{ count: n, M: 4, speeds: speedQuantiles('He', 300, Math.max(1, n)) }], hole });
  set(24); c.step(0.1);
  const n4 = Math.round(24 * leftAfter('He', 4)); set(n4);
  check(c.leaving.length === 24 - n4 && c.particles().length === n4, `helium after 4 s: ${n4} stand, ${c.leaving.length} on their way out`);
  const xs = c.leaving.map(p => p.vx > 0);
  check(xs.every(Boolean), 'every one leaving heads for the hole');
  for (let t = 0; t < 4; t += 1 / 60) c.step(1 / 60);
  check(c.leaving.length === 0, 'a few seconds later they are all out');
  const f3 = new ParticleField({ own: m => m, kinds: [{ shape: 'circle', color: 0xffffff }], markUnit: 0.008 });
  const box = { x0: -0.1, x1: 0.1, y0: 0, y1: 0.05, z0: -0.05, z1: 0.05 };
  f3.set({ box, radius: 0.004, groups: [{ count: 24, speeds: speedQuantiles('He', 300, 24) }], hole: { x: 0.1, y: 0.025, z: 0 } });
  f3.tick(0.2); f3.set({ box, radius: 0.004, groups: [{ count: n4, speeds: speedQuantiles('He', 300, n4) }], hole: { x: 0.1, y: 0.025, z: 0 } });
  check(f3.counts()[0] === n4 && f3.kinds[0].shown === 24, `3D: ${n4} counted, the other ${24 - n4} still drawn on their way out`);
  for (let k = 0; k < 120; k++) f3.tick(1 / 30);
  check(f3.kinds[0].shown === n4, '3D: they are gone through the hole');
  check(f3.marks.length > 0, `3D: the walls carry ${f3.marks.length} fresh hit marks`);
}

/* ------------------------------------------------ H: the hit bars read the planner */
{
  const mod = await quest('q2-laws');
  let t = opening(mod, 5);
  const sc = READ.strikeScale(t);
  const at = v => { t = play(t, [{ setDial: { fixture: 'rig', dial: 'temp', value: v } }]); const q = READ.rigRead(t, 'rig')[0]; return { T: q.T, hits: q.knocks / sc.hits, push: READ.pushPerHit(q.gasKey, q.T) / sc.push }; };
  const warm = at(4); const cold = at(1);
  check(cold.hits < warm.hits && cold.push < warm.push && near((cold.hits * cold.push) / (warm.hits * warm.push), cold.T / warm.T, 0.01), `q2 stage 5: from ${Math.round(warm.T)} K to ${Math.round(cold.T)} K both bars shrink, and hits × push falls to ${((cold.hits * cold.push) / (warm.hits * warm.push)).toFixed(3)} (kelvin ratio ${(cold.T / warm.T).toFixed(3)})`);
  const m3 = await quest('q3-ideal');
  const t3 = opening(m3, 2); const s3 = READ.strikeScale(t3);
  const a = READ.rigRead(t3, 'ra')[0]; const b = READ.rigRead(t3, 'rb')[0];
  const pa = READ.pushPerHit(a.gasKey, a.T); const pb = READ.pushPerHit(b.gasKey, b.T);
  check(a.knocks > 3 * b.knocks && pb > 3 * pa && near(a.knocks * pa, b.knocks * pb, 0.01) && a.knocks <= s3.hits && pb <= s3.push, `q3 stage 2: helium hits ${(a.knocks / b.knocks).toFixed(2)}× as often, carbon dioxide ${(pb / pa).toFixed(2)}× as hard, on one scale`);
}

/* ------------------------------------------------ T: inside the tube */
{
  const mod = await quest('q5-speed');
  const t0 = opening(mod, 5);
  const f = t0.fixtures.tube;
  let bad = 0; let saltEarly = 0; let saltLate = 0; let saltOff = 0;
  for (let v = 1; v <= f.dials.time.max; v++) {
    const t = play(t0, [{ setDial: { fixture: 'tube', dial: 'time', value: v } }]);
    const r = READ.tubeRead(t, 'tube');
    for (const gated of [false, true]) {
      for (let k = 0; k < 40; k++) {
        const mols = lensMolecules({ ends: r.ends, fa: r.fronts[0], fb: r.fronts[1], L: r.length, ring: r.ringFromLeft, met: r.met, gated, clock: k * 0.13 });
        for (const m of mols) {
          if (m.kind === 'a' && m.u > r.fronts[0] / r.length + 1e-9) bad++;
          if (m.kind === 'b' && m.u < 1 - r.fronts[1] / r.length - 1e-9) bad++;
          if (m.kind === 'salt') { if (!r.met || gated) saltEarly++; else { saltLate++; if (Math.abs(m.u - r.ringFromLeft / r.length) > 0.01) saltOff++; } }
        }
      }
    }
  }
  check(bad === 0, 'no molecule of either gas is past its own front at any stopwatch setting');
  check(saltEarly === 0 && saltLate > 0 && saltOff === 0, `ammonium chloride appears only once the fronts have met and the prediction is in, at the ring (${saltLate} specks seen)`);
}

/* ------------------------------------------------ the gauge face is never pinned */
{
  for (const [q, i] of [['q6-real', 2], ['q6-real', 3], ['q6-real', 4], ['q6-real', 5], ['q1-knocks', 7], ['q2-laws', 7]]) {
    const t = opening(await quest(q), i);
    for (const f of Object.values(t.fixtures).filter(x => x.kind === 'rig')) {
      const top = READ.gaugeMax(t, f);
      let worst = 0;
      let combos = [{}];
      for (const [k, d] of Object.entries(f.dials)) combos = combos.flatMap(c => Array.from({ length: Math.round(d.max - d.min) + 1 }, (_, j) => ({ ...c, [k]: d.min + j })));
      for (const set of combos) for (const r of READ.rigAt(t, f.id, set)) worst = Math.max(worst, r.P);
      check(worst < top, `${q} stage ${i}: the highest pressure (${Math.round(worst)} kPa) stays under the gauge's stop (${top} kPa)`);
    }
  }
}

/* ------------------------------------------------ the close-up and sealed tanks */
{
  const DRAW = await imp('src/learn/table/kits/gas-draw.js');
  const t = opening(await quest('q6-real'), 2);
  const f = Object.values(t.fixtures).find(x => x.kind === 'rig' && x.props.closeUp != null);
  check(!!f, 'q6-real stage 2 has the enlarged close-up beside the cylinder');
  if (f) {
    const [k, d] = Object.entries(f.dials)[0];
    const rows = [];
    for (let v = d.min; v <= d.max; v++) {
      const q = READ.rigAt(t, f.id, { [k]: v })[0];
      rows.push({ V: q.V, n: DRAW.closeUpCrowd(f, q).count, raw: (q.dots * f.props.closeUp) / q.V });
    }
    const big = rows.filter(r => r.raw >= 4 && r.raw <= 56);
    const off = big.filter(r => Math.abs(r.n - r.raw) > 0.51).length;
    const least = rows.reduce((a, r) => (r.V < a.V ? r : a));
    check(big.length >= 2 && off === 0, `the close-up holds a number of particles ∝ 1/V (${rows.map(r => `${+r.V.toPrecision(2)} L: ${r.n}`).join(', ')})`);
    check(least.n >= 6, `squeezed hardest, the close-up holds ${least.n} particles, enough to see them crowd`);
  }
  let sealed = 0; let short = 0;
  for (const name of ['q1-knocks', 'q2-laws', 'q3-ideal', 'q4-mixtures', 'q5-speed', 'q6-real']) {
    const Q = await quest(name);
    for (let i = 1; i <= Q.STAGES.length; i++) {
      if (!Q.STAGES[i - 1].table) continue;
      const tt = opening(Q, i);
      for (const r of Object.values(tt?.fixtures || {}).filter(x => x.kind === 'rig')) {
        for (const c of r.props.cyls || []) {
          if (c.hold !== 'V') continue;
          sealed++;
          if (DRAW.barrelFill(c, c.V, r.props.vmax || 40) !== 1) short++;
        }
      }
    }
  }
  check(sealed > 0 && short === 0, `every sealed tank's gas fills its barrel to the end cap (${sealed} sealed cylinders, ${short} short)`);
}

console.log('');
if (failures) { console.log(`BELLOWS WHY FAILED — ${failures} problem${failures === 1 ? '' : 's'}`); process.exit(1); }
console.log('BELLOWS WHY OK');
