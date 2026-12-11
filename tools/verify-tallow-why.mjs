#!/usr/bin/env node
/**
 * verify-tallow-why.mjs — Tallow's particle pictures, held to the stages and to the physics they show
 * (docs/teaching-pass/tallow-why-audit.md). Run by `verify:tallow`.
 *
 *   - Every stage the audit names still carries its picture.
 *   - A: a firing plays every one of the planner's shots, each ending at the detector the planner sent it to; nothing flies before the
 *     first firing; the foil in 3D draws no nuclei (it would print the stage's answer).
 *   - B: switching on flies every particle the press sent; the charged ones curve toward the − plate and carry the pull arrow, the
 *     others fly straight with none; nothing leaves the gap between the plates.
 *   - C: the test close-up agrees with the planner for all 18 cards and the five q2 6 samples: a giver's electron ends on chlorine and
 *     the charges read +1 and −1, a taker gains sodium's, a full shell keeps all and shows the +0 shell; every core is the nucleus's
 *     charge less the inner electrons, and in every transfer the winning pull is the thicker one.
 *   - D: a card with shell rows draws one row per shell, the outer one bright.
 *   - E: magnesium's shells feel +12, +10, +2; chlorine's third +7; a ninth electron there feels −1.
 *   - F: a pour plays: atoms fly while it plays, the piles grow, and the counts are printed once all have landed.
 *   - G: equal counts of carbon and oxygen are the same number of tokens, oxygen's taller; a sealed pan has none.
 *   - H: no Tallow reward picture uses cyan, a face, or words inside the canvas.
 *
 *   node tools/verify-tallow-why.mjs
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const MODEL = await imp('src/learn/table/model.js');
const REG = await imp('src/learn/table/kits/registry.js');
const ATOMS = await imp('src/learn/table/kits/atoms.js');
const CARDS = await imp('src/learn/table/kits/cards.js');
const MASS = await imp('src/learn/table/kits/mass.js');
const CORE = await imp('src/learn/table/kits/core-scenes.js');
const TEST = await imp('src/learn/table/kits/test-closeup.js');
const { planBeam } = await imp('src/learn/engine/corebench.js');
const { zOf } = await imp('src/learn/engine/electrons.js');

let failures = 0;
const check = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };
const quest = q => imp(`src/learn/quests/unit01/${q}.js`);
const opening = (mod, i) => MODEL.createTable(mod.STAGES[i - 1].table, mod.STAGES[i - 1].title);
const play = (t, steps) => { for (const step of steps) for (const a of MODEL.expandStep(t, step, 'direct')) t = MODEL.apply(t, a); return t; };
const solved = (mod, i) => play(opening(mod, i), mod.SOLUTIONS[i - 1]);
const balls = shapes => shapes.filter(s => s.t === 'ball');

console.log('Tallow why pass\n');

/* ------------------------------------------------ every named stage carries its picture */
const q2 = await quest('q2-core'); const q3 = await quest('q3-catalogue'); const q4 = await quest('q4-ledger');
const q5 = await quest('q5-assay'); const q6 = await quest('q6-weigh'); const boss = await quest('boss-hopper');
{
  check(opening(q2, 2).fixtures.beam.props.detectors, 'q2 stage 2: the beam fires at three detectors (its shots fly)');
  check(opening(q2, 3).fixtures.field.kind === 'field', 'q2 stage 3: the plates fly what is in the bed');
  for (const [mod, i, name] of [[q2, 6, 'q2'], [q3, 4, 'q3']]) {
    const f = opening(mod, i).fixtures.tester;
    check(f?.props.runRect && f.size.w >= 60 && f.size.h >= 18, `${name} stage ${i}: the tester is wide enough for its close-up (${f?.size.w} × ${f?.size.h})`);
  }
  for (const i of [1, 2]) check(Object.values(opening(q3, i).pieces).filter(p => p.kind === 'element').some(p => p.props.rows), `q3 stage ${i}: the cards show their shells as rows`);
  for (const i of [5, 6]) check(Object.values(opening(q4, i).zones.trays).filter(t => t.orbit).every(t => t.orbit.pull), `q4 stage ${i}: every shell draws its pull spokes`);
  check(Object.values(opening(q5, 1).fixtures).some(f => f.kind === 'assay'), 'q5 stage 1: the spectrometer sorts');
  const bal = opening(q6, 3).fixtures.balance;
  check(bal.props.unit === 'g' && bal.props.counters?.L && bal.props.counters?.R, 'q6 stage 3: both pans count atoms, so both show tokens');
  const kit = REG.getKit('atoms');
  for (const [mod, i, name] of [[q2, 2, 'beam'], [q2, 3, 'plates'], [q2, 6, 'tester']]) {
    const t = opening(mod, i);
    check(kit.live(t) && !kit.live(t, { solid: true }), `q2 stage ${i}: the ${name} picture runs on the flat clock (its 3D dress runs its own)`);
  }
}

/* ------------------------------------------------ A: the shots */
{
  const t0 = opening(q2, 2);
  const f0 = t0.fixtures.beam;
  const mem = {};
  check(CORE.beamScene(f0, t0, 0, mem).length === 0 && CORE.beamScene(f0, t0, 1, mem).length === 0, 'A: nothing flies before the first firing');
  const t1 = play(t0, [{ run: 'beam' }]);
  const f1 = t1.fixtures.beam;
  let most = 0; let rare = 0;
  for (let s = 1.05; s < CORE.BEAM_PLAY; s += 0.05) {
    const shapes = CORE.beamScene(f1, t1, s, mem);
    most = Math.max(most, balls(shapes).length);
    rare = Math.max(rare, balls(shapes).filter(b => b.c !== '#d9cba8').length);
  }
  const plan = planBeam(f1.props.specimen);
  check(most > 10, `A: after a firing the shots fly (up to ${most} at once)`);
  check(rare >= 1 && rare <= plan.wide + plan.back, `A: only the planner's ${plan.wide + plan.back} turned shots are drawn as turned (${rare} at most at once)`);
  const o = { x: f1.at.x - f1.size.w / 2, y: f1.at.y - f1.size.h / 2 };
  const shots = CORE.beamShots(f1, t1);
  const near = (p, id) => Math.hypot(p.x + o.x - t1.pieces[id].at.x, p.y + o.y - t1.pieces[id].at.y) < 3.5;
  check(shots.filter(s => s.kind === 'back').every(s => near(s.at(1), 'detBack')), 'A: the shot sent back ends at the Back detector');
  check(shots.filter(s => s.kind === 'wide').every(s => near(s.at(1), 'detSide')), 'A: the shots turned aside end at the Side detector');
  check(shots.filter(s => s.kind === 'through').every(s => Math.abs(s.at(1).x + o.x - t1.pieces.detAhead.at.x) < 4), 'A: the shots that go through end at the Ahead detector');
  check(CORE.beamScene(f1, t1, 20, mem).length === 0, 'A: once they have all landed nothing is left flying');
  const src = readFileSync(join(root, 'src/learn/engine/lab-props.js'), 'utf8');
  const foil = src.slice(src.indexOf('export function buildScatterFoil'), src.indexOf('export function buildBeamSource'));
  check(!/SphereGeometry|bead/.test(foil), 'A: the 3D foil draws no nuclei (they would print the answer)');
}

/* ------------------------------------------------ B: between the plates */
{
  const steps = q2.SOLUTIONS[2];
  const runAt = steps.findIndex(s => s.run === 'field');
  const t0 = play(opening(q2, 3), steps.slice(0, runAt));
  const mem = {};
  const f = t0.fixtures.field;
  check(CORE.fieldScene(f, t0, 0, mem).length === 0, 'B: nothing flies before the plates are switched on');
  const t1 = play(t0, [{ run: 'field' }]);
  const g = CORE.fieldGeometry(f);
  const { list } = CORE.flyers(t1);
  check(list.length === 6, `B: the press sends all ${list.length} particles in the bed`);
  let inside = true; let arrowsOnStraight = 0; let arrowsOnBent = 0;
  for (let s = 0.05; s < CORE.FIELD_PLAY(list.length) + 0.2; s += 0.05) {
    const shapes = CORE.fieldScene(f, t1, s, mem);
    for (const b of balls(shapes)) if (b.y < g.top || b.y > g.bottom) inside = false;
    arrowsOnBent += shapes.filter(x => x.t === 'seg' && x.c === '#d99423').length;
  }
  check(inside, 'B: every particle stays between the plates');
  check(arrowsOnBent > 0, 'B: the charged particles carry the pull arrow');
  for (const p of list) {
    const lane = 10; const bent = p.props.deflect === 'bent';
    const end = CORE.flightAt(g, lane, bent, 1);
    if (bent ? !(end.y > lane + 3) : end.y !== lane) arrowsOnStraight++;
  }
  check(arrowsOnStraight === 0, 'B: charged particles end nearer the − plate; uncharged ones fly level');
}

/* ------------------------------------------------ C: the test, close up */
{
  const f = { size: { w: 97, h: 22 } };
  const coreOf = (z, shells) => z - shells.slice(0, -1).reduce((a, b) => a + b, 0);
  const syms = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'];
  let agree = 0; let thicker = 0; let cores = 0;
  for (const sym of syms) {
    const z = zOf(sym); const shells = ATOMS.shellsFor(z); const outcome = CARDS.tradeOf(sym);
    const P = TEST.testerPose(f, { z, shells, outcome }, 10);
    const [A, S, B] = P.atoms;
    if (S.core === coreOf(z, shells)) cores++;
    const q = P.charges;
    const ok = outcome === 'gives' ? q.S === 1 && q.B === -1
      : outcome === 'takes' ? q.S === -1 && q.A === 1
        : q.S === 0 && q.A === 0 && q.B === 0;
    if (ok) agree++;
    // The pull that wins a transfer is the thicker one: chlorine's +7 beats a giver's core, a taker's core beats sodium's +1.
    if (outcome === 'gives' ? S.core < B.core : outcome === 'takes' ? S.core > A.core : true) thicker++;
  }
  check(agree === syms.length, `C: the close-up ends as the test says for all ${syms.length} cards (${agree})`);
  check(cores === syms.length, 'C: every core is the nucleus\'s charge less the inner electrons');
  check(thicker === syms.length, 'C: in every transfer the winning pull is the thicker one');
  const ne = TEST.testerPose(f, { z: 10, shells: [2, 8], outcome: 'inert' }, 1.6);
  check(ne.marks.some(m => m.kind === 'shell') && ne.charges.S === 0, 'C: offered an electron, neon shows the new shell it would sit in (+0)');
  const t = solved(q2, 6);
  const kinds = ['s1', 's2', 's3'].map(id => t.pieces[id].props.tested);
  check(kinds.join() === 'gives,takes,inert', `C: q2 stage 6's tested samples are ${kinds.join(', ')}`);
  check(['s1', 's2', 's3'].every(id => t.pieces[id].props.tests >= 1), 'C: each press is numbered, so the close-up replays');
  const sc = TEST.makeTesterScene(() => ({ id: 'x', z: 3, shells: [2, 1], outcome: 'gives', n: 1 }));
  const mem = {};
  TEST.makeTesterScene(() => ({ id: 'x', z: 3, shells: [2, 1], outcome: null, n: 0 }))({ size: f.size }, {}, 0, mem);
  sc({ size: f.size }, {}, 1.5, mem);
  const mid = sc({ size: f.size }, {}, 3.0, mem);
  check(balls(mid).some(b => b.c === '#d99423'), 'C: the first press plays (an electron is seen crossing)');
}

/* ------------------------------------------------ D: shell rows */
{
  const rec = () => { const arcs = []; let fill = ''; return { arcs, ctx: new Proxy({}, { get(_, k) { if (k === 'arc') return (x, y) => arcs.push({ y: Math.round(y), fill }); if (k === 'measureText') return s => ({ width: String(s).length * 6 }); return () => {}; }, set(_, k, v) { if (k === 'fillStyle') fill = v; return true; } }) }; };
  const r = rec();
  CARDS.CARDS_KIT.paintPiece(r.ctx, { id: 'x', kind: 'element', props: { sym: 'Na', rows: true } }, { pieces: {} }, { x: 100, y: 100, sc: 8, r: 6 });
  const rows = [...new Set(r.arcs.map(a => a.y))];
  const bright = r.arcs.filter(a => a.fill !== r.arcs[0].fill);
  check(rows.length === 3 && r.arcs.length === 11 && bright.length === 1, `D: sodium's card draws rows of 2, 8 and 1, the last bright (${r.arcs.length} dots in ${rows.length} rows)`);
}

/* ------------------------------------------------ E: the pull on each shell */
{
  const t = opening(q4, 5);
  const felt = ['sh1', 'sh2', 'sh3'].map(id => ATOMS.orbitPulls(t.zones.trays[id], t).q);
  check(felt.join() === '12,10,2', `E: magnesium's shells are pulled by +${felt.join(', +')}`);
  const c = opening(q4, 6);
  check(ATOMS.orbitPulls(c.zones.trays.sh3, c).q === 7, 'E: chlorine\'s third shell is pulled by +7');
  const over = play(c, q4.MISSES[5]);
  const list = ATOMS.orbitPulls(over.zones.trays.sh3, over).list;
  check(list.length === 9 && list[8].q === -1, 'E: a ninth electron on chlorine\'s full third shell is pushed out (−1)');
  const done = solved(q4, 5);
  check(ATOMS.orbitPulls(done.zones.trays.sh3, done).list.length === 0 && ATOMS.orbitPulls(done.zones.trays.sh2, done).q === 10, 'E: once the outer two are off, the outermost electrons are held by +10');
}

/* ------------------------------------------------ F: the spectrometer sorting */
{
  const steps = q5.SOLUTIONS[0];
  const t0 = opening(q5, 1);
  const kit = REG.getKit('mass');
  const f = t0.fixtures.assay;
  const scope = `check-${Date.now()}`;
  const paint = (t, clock) => {
    let fills = 0; const texts = [];
    const ctx = new Proxy({}, { get(_, k) { if (k === 'arc') return () => { fills++; }; if (k === 'fillText') return s => texts.push(String(s)); if (k === 'measureText') return s => ({ width: String(s).length * 6 }); return () => {}; }, set() { return true; } });
    const lay = { box: { x0: f.at.x - f.size.w / 2, y0: f.at.y - f.size.h / 2, x1: f.at.x + f.size.w / 2, y1: f.at.y + f.size.h / 2 } };
    kit.paintFixture(ctx, t.fixtures.assay, t, { x0: lay.box.x0 * 6, y0: lay.box.y0 * 6, x1: lay.box.x1 * 6, y1: lay.box.y1 * 6, sc: 6, X: x => x * 6, Y: y => y * 6, lay, clock, scope });
    return { fills, texts };
  };
  paint(t0, 0);
  const tipAt = steps.findIndex(s => s.run === 'assay');
  const t1 = play(t0, steps.slice(0, tipAt + 1));
  const early = paint(t1, 0.3); const later = paint(t1, 1.8); const after = paint(t1, 9);
  check(kit.live(t1) && kit.live(t1, { solid: true }), 'F: while it sorts, the plate is repainted at both settings');
  check(early.fills < later.fills, `F: the piles grow as atoms land (${early.fills} drawn early, ${later.fills} later)`);
  check(!early.texts.includes('30') && after.texts.includes('30') && after.texts.includes('10'), 'F: the counts are printed once every atom has landed');
}

/* ------------------------------------------------ G: tokens on the pans */
{
  const t = solved(q6, 3);
  const L = MASS.panTokens(t, 'container:pan-l'); const R = MASS.panTokens(t, 'container:pan-r');
  check(L.length === 1 && R.length === 1 && L[0].n === R[0].n && L[0].n === 4, `G: 12 g of carbon and 16 g of oxygen are ${L[0]?.n} and ${R[0]?.n} tokens`);
  check(R[0].mass > L[0].mass, 'G: oxygen\'s tokens are taller (16 against 12)');
  const b = opening(boss, 5);
  check(!b.fixtures.balance.props.counters?.L, 'G: the boss\'s sealed drum has no counter, so it shows no tokens');
}

/* ------------------------------------------------ H: the reward pictures */
{
  const src = readFileSync(join(root, 'src/ui/tallow-explainers.js'), 'utf8');
  const tallowPart = src.slice(0, src.indexOf('/** 5. Absorption ladder'));
  check(!/7dd3fc|125, 211, 252|BLUE/.test(src), 'H: no cyan in any explainer of the file');
  check(!/smiley|Smiley/.test(tallowPart), 'H: no face on a nucleus');
  const mg = tallowPart.slice(tallowPart.indexOf('export function mountMgCation'));
  check(!/fillText/.test(mg), 'H: no words inside the magnesium picture');
  const ru = tallowPart.slice(tallowPart.indexOf('export function mountRutherfordBeam'), tallowPart.indexOf('/** 2. Charged plates'));
  check(/K \/ \(r \* r\)/.test(ru) && !/bounce/i.test(ru), 'H: the Rutherford shots are traced under the push, not bounced off');
}

console.log(failures ? `\n${failures} PROBLEM(S) FOUND` : '\nTALLOW WHY OK');
process.exit(failures ? 1 : 0);
