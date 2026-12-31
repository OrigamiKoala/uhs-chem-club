/**
 * ember-learn-checks.mjs — what `verify:learn` holds Ember Reach (unit05) to, beyond the rules every quest keeps.
 *
 * Every graded figure is recomputed from the real tables (`thermodata.js` through the heat kit), every claim a stage teaches is
 * checked on the table that teaches it, and every refusal is searched for the discriminating feature of its stage (a miss may name what
 * the table shows, never the rule that reads it).
 *
 * Called once from `verify-learn.mjs` with the shared helpers:
 *   { TABLE, getQuest, fail, ok, sentenceLiterals }
 */

import { stripMath } from '../../src/ui/math.js';
import { mathText } from '../../src/ui/math-explainer.js';

/** Words a refusal may not carry on a stage: the rule or the answer the stage is asking the player to find. Per quest, per stage (1-based). */
const LEAKS = {
  'boss-crucible': {
    2: [/\bsubtract|minus/i, /\bpays? back|gives? back/i],
    5: [/\b1100\b/, /zero/i]
  },
  'q7-gibbs': {
    3: [/\b238\b/, /zero/i, /equal/i],
    4: [/cross/i, /flips?/i],
    5: [/32\.7/, /\b59\.3\b/, /convert/i],
    6: [/\b273\b/, /zero/i, /divid/i]
  },
  'q6-entropy': {
    2: [/outnumber/i, /\bmost\b/i, /\bspread\b/i, /\b70\b|\b68\b/],
    4: [/\bgas\b/i, /\bmoles?\b/i, /room/i],
    6: [/room|faster|motion|streak/i],
    9: [/\b160\b/, /subtract|minus|less/i, /\bproducts?\b.*\breactants?\b/i]
  },
  'q5-hess': {
    2: [/state function/i, /\bsame total\b/i, /path|route.*(cannot|never)/i],
    3: [/\bflip|turn|double|scale|larger/i, /cancel/i],
    5: [/products? (less|minus)/i, /\bsubtract/i, /elements/i]
  },
  'q4-bonds': {
    // The meter prints the 436 kJ/mol by design (2026-11-11): the stage asks what forming the bond does, so a refusal may not say that.
    2: [/gives? (it )?(out|back)/i, /\bsame\b/i, /backwards|reverse/i],
    3: [/starting/i, /reactant/i, /product/i],
    5: [/larger|bigger|greater/i, /\bcool/i, /\bsubtract|minus/i],
    6: [/\b184\b/, /\bsubtract|minus/i]
  },
  'q3-enthalpy': {
    1: [/\b160\b/, /divid/i, /per mole.*8,?000/i],
    2: [/\b48\b/, /six|6 ?×|times/i, /proportion/i],
    4: [/\b858\b|\b860\b/, /1\.5/, /times/i, /coefficient/i],
    6: [/per gram/i, /weigh/i, /lightest/i, /\bmass\b/i]
  },
  'q2-calorimetry': {
    2: [/tenth|ninth/i, /less energy/i, /\bsmaller\b/i, /needs? (a )?(smaller|lower)/i],
    3: [/2,?510/i, /multipl/i, /three times/i],
    4: [/multipl/i, /4\.184/, /502\d/i],
    5: [/multipl/i, /4\.184/, /\bmass\b/i],
    6: [/\bcopper\b/i, /\bc\b.*\b0\.\d/i, /\bmass\b/i],
    7: [/\b334\b/, /fusion/i, /\bmelting (takes|costs)/i],
    8: [/30\.1/, /\badd\b/i, /2260/]
  },
  'q1-flow': {
    1: [/halfway/i, /\baverage\b/i, /\bmiddle\b/i],
    3: [/\bmass\b/i, /\bweight\b/i, /particles/i, /amount/i, /\btank\b.*\b(more|most)\b/i],
    // The two terms are taught in the stage's briefing and printed on its trays (2026-11-11), so a refusal may name a tray; it may not say which way the heat went.
    4: [/\bgave\b|\btook\b/i, /fizz/i]
  }
};

export async function checkEmber({ TABLE, getQuest, fail, ok, sentenceLiterals }) {
  let bad = 0;
  const f = msg => { bad++; fail(msg); };
  const HK = await import('../../src/learn/table/kits/heat.js');
  const TD = await import('../../src/learn/engine/thermodata.js');
  const get = async id => { const q = getQuest('unit05', id); return q && q.status === 'live' ? q.module() : null; };
  const ids = ['q1-flow', 'q2-calorimetry', 'q3-enthalpy', 'q4-bonds', 'q5-hess', 'q6-entropy', 'q7-gibbs', 'boss-crucible'];
  const mods = Object.fromEntries(await Promise.all(ids.map(async id => [id, await get(id)])));
  const near = (a, b, tol, what) => { if (!(Math.abs(a - b) <= tol)) f(`${what}: graded ${a}, the real figure is ${Number(b).toFixed(4)}`); };
  const same = (a, b, what) => { if (String(a) !== String(b)) f(`${what}: graded ${a}, the real answer is ${b}`); };
  const holds = (cond, what) => { if (!cond) f(what); };
  const typed = (t, id) => Number(t.entries?.[id]);
  const start = (q, i) => TABLE.createTable(q.STAGES[i].table, q.STAGES[i].title);
  const done = (q, i) => TABLE.runScript(start(q, i), q.SOLUTIONS[i], { strict: true });
  const run = (t, script) => TABLE.runScript(t, script);

  /* ---- the tables themselves ---- */
  near(TD.SPECIFIC_HEAT_WATER, 4.184, 1e-9, 'thermodata: the specific heat of water');
  near(TD.equilibriumTemp(100, 0.449, 80, 100, 0.449, 20), 50, 1e-9, 'thermodata: equal blocks meet halfway');
  near(TD.bondEnthalpySum([{ bond: 'C-H', count: 4 }, { bond: 'O=O', count: 2 }], [{ bond: 'C=O', count: 2 }, { bond: 'O-H', count: 4 }]).net, -802, 1e-9, 'thermodata: the methane ledger');
  near(TD.gibbsFreeEnergy(-100, -200, 300), -40, 1e-9, 'thermodata: ΔG at 300 K');
  near(TD.crossingTemperature(6.01, 22.0), 273.2, 0.2, 'thermodata: ice melts at 273 K');

  /* ---- every refusal is searched for the feature of its stage ---- */
  for (const [qid, byStage] of Object.entries(LEAKS)) {
    const q = mods[qid];
    if (!q) continue;
    for (const [n, rxs] of Object.entries(byStage)) {
      const i = Number(n) - 1;
      const st = q.STAGES[i];
      const texts = new Set(sentenceLiterals(st.check));
      const miss = st.check(q.stateFor(i, q.MISSES[i] || []));
      if (miss?.msg) texts.add(miss.msg);
      const blank = st.check(q.stateFor(i, {}));
      if (blank?.msg) texts.add(blank.msg);
      for (const t of texts) for (const rx of rxs) if (rx.test(t)) f(`unit05/${qid} stage ${n}: a refusal carries the rule the stage is asking for (${rx}) in "${t.slice(0, 80)}"`);
    }
  }

  /* ---- q1-flow ---- */
  const e1 = mods['q1-flow'];
  if (e1) {
    const q = 'unit05/q1-flow';
    // Four stages since 2026-11-11: Unequal Blocks needed specific heat capacity, which q2 teaches (archive/2026-11-11/ember).
    holds(e1.STAGES.length === 4, `${q} should have four stages`);
    {
      // Exactly one pair of the four blocks finishes at 50 degrees, and it is the solution.
      const t = start(e1, 0);
      const ids4 = ['a', 'b', 'c', 'd'];
      const pairs = [];
      for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) {
        const u = run(t, [{ place: { piece: ids4[x], to: `piece:${ids4[y]}` } }]);
        if (Math.abs(HK.blockRead(u, ids4[x]).T - 50) < 0.5) pairs.push(ids4[x] + ids4[y]);
      }
      same(pairs.join(), 'ab', `${q} stage 1 (the pairs that finish at 50)`);
      const all = run(t, ids4.slice(1).map(id => ({ place: { piece: id, to: 'piece:a' } })));
      holds(Math.abs(HK.blockRead(all, 'a').T - 50) > 0.5, `${q} stage 1: all four blocks also finish at 50`);
      holds(e1.STAGES[0].check(e1.stateFor(0, e1.SOLUTIONS[0])).ok, `${q} stage 1: the solution does not pass`);
    }
    {
      const t = start(e1, 1);
      holds(e1.STAGES[1].predict === true && !Object.values(t.fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 2: the predict stage shows an instrument`);
    }
    {
      // The spark is far the hotter body, the tank holds far the more energy, and the valve is warmed by the tank only.
      const t = start(e1, 2);
      const cap = id => t.pieces[id].props.m * t.pieces[id].props.c;
      holds(t.pieces.spark.props.T > 10 * t.pieces.tank.props.T, `${q} stage 3: the spark is not the far hotter body`);
      holds(cap('tank') * (t.pieces.tank.props.T - t.pieces.valve.props.T) > 1e4 * cap('spark') * (t.pieces.spark.props.T - t.pieces.valve.props.T), `${q} stage 3: the tank does not hold far more energy than the spark`);
      const withSpark = run(t, [{ place: { piece: 'valve', to: 'piece:spark' } }]);
      holds(HK.blockRead(withSpark, 'valve').T < 1, `${q} stage 3: the spark warms the valve by more than a degree`);
      holds(HK.blockRead(done(e1, 2), 'valve').T >= 30, `${q} stage 3: the tank does not warm the valve`);
    }
    {
      // Two tins warm the bath and two cool it, and the fizzing tablet is one that cools it.
      const dT = id => HK.cupRead(run(start(e1, 3), [{ place: { piece: id, to: 'slot:cup.mouth' } }]), 'cup').dT;
      holds(dT('warmer') > 0.5 && dT('lime') > 0.5 && dT('cold') < -0.5 && dT('fizz') < -0.5, `${q} stage 4: the tins do not split two and two`);
      const t = done(e1, 3);
      holds(['warmer', 'cold', 'fizz', 'lime'].every(id => t.pieces[id].props.rise != null), `${q} stage 4: a tin that has been in the cup does not keep its reading`);
      holds(t.pieces.fizz.props.rise < 0, `${q} stage 4: the fizzing tablet does not cool the bath`);
    }
  }

  /* ---- q2-calorimetry ---- */
  const e2 = mods['q2-calorimetry'];
  if (e2) {
    const q = 'unit05/q2-calorimetry';
    // Ten stages: proportional scaling stage 3 builds q = m c ΔT before the first typed stage.
    holds(e2.STAGES.length === 10, `${q} should have ten stages`);
    {
      const t = done(e2, 1);
      near(HK.cupRead(t, 'iron').dT, HK.cupRead(t, 'water').dT, 0.1, `${q} stage 2 (equal rises)`);
      holds(HK.cupRead(t, 'iron').joules < HK.cupRead(t, 'water').joules / 5, `${q} stage 2: the iron does not need far less heat than the water`);
      // The wrong model is on the table: the same heat in both cups raises the iron far further than the water.
      const s0 = start(e2, 1);
      holds(HK.cupRead(s0, 'iron').dT > 5 * HK.cupRead(s0, 'water').dT, `${q} stage 2: at the same heat the iron does not rise far further than the water`);
      holds(Boolean(e2.STAGES[0].predict) && !Object.values(start(e2, 0).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 1: the predict stage shows an instrument`);
    }
    {
      // Stage 3 (index 2): building q = m c ΔT from 100 g (+1.0 °C = 418 J) to 200 g (+3.0 °C = 2,510 J).
      const t = done(e2, 2);
      near(HK.cupRead(start(e2, 2), 'w100').dT, 1.0, 0.05, `${q} stage 3 (100 g at 418 J rises 1.0 °C)`);
      near(e2.CHECKS.BUILD_HEAT.answer, Math.round(TD.heatTransfer(200, TD.SPECIFIC_HEAT_WATER, 3)), 1, `${q} stage 3 (200 g rising 3.0 °C)`);
      same(e2.STAGES[2].check(e2.stateFor(2, e2.SOLUTIONS[2])).ok, true, `${q} stage 3 (the solution)`);
      same(e2.STAGES[2].check(e2.stateFor(2, e2.MISSES[2])).ok, false, `${q} stage 3 (the miss)`);
    }
    {
      // The first typed stage: its briefing works a different bath, and the figure graded is the bench's own.
      const t = done(e2, 3);
      const r = HK.cupRead(t, 'water');
      near(e2.CHECKS.Q_BATH, TD.heatTransfer(r.mWater, TD.SPECIFIC_HEAT_WATER, r.dT), 1, `${q} stage 4 (the heat the bath took in)`);
      near(typed(t, 'joules'), e2.CHECKS.Q_BATH, 50, `${q} stage 4 (the figure typed)`);
      same(e2.STAGES[3].check(e2.stateFor(3, e2.SOLUTIONS[3])).ok, true, `${q} stage 4 (the solution)`);
      const w = e2.STAGES[3].briefing?.worked;
      holds((w?.steps?.length || 0) >= 3, `${q} stage 4: the first typed stage has no worked case in its briefing`);
      holds(!/\b150\b|\b8(\.0)? °C|502\d/.test(mathText(w)), `${q} stage 4: the worked case is the bench's own bath`);
      near(50 * 4.184 * 4, 837, 0.5, `${q} stage 4 (the worked case's own arithmetic)`);
    }
    {
      const t = run(start(e2, 4), [{ place: { piece: 'mix', to: 'slot:cup.mouth' } }]);
      near(e2.CHECKS.Q_STAGE4, HK.cupRead(t, 'cup').q, 1, `${q} stage 5 (the heat the bath caught)`);
      near(typed(done(e2, 4), 'joules'), HK.cupRead(t, 'cup').q, 35, `${q} stage 5 (the figure typed)`);
    }
    {
      // The fitting is copper: the c the bath's rise gives is the listed copper value, and no other metal on the plate is as near.
      const t = run(start(e2, 7), [{ place: { piece: 'fitting', to: 'slot:cup.mouth' } }]);
      const r = HK.cupRead(t, 'cup'); const b = t.pieces.fitting.props;
      const c = TD.blockSpecificHeat(b.m, b.T, r.mWater, r.T0, r.Tf);
      const list = { al: TD.SPECIFIC_HEATS.aluminum.c, fe: TD.SPECIFIC_HEATS.iron.c, cu: TD.SPECIFIC_HEATS.copper.c, ag: TD.SPECIFIC_HEATS.silver.c };
      const nearest = Object.keys(list).sort((x, y) => Math.abs(list[x] - c) - Math.abs(list[y] - c))[0];
      same(nearest, 'cu', `${q} stage 8 (the metal the measured c names)`);
      holds(Math.abs(list.fe - c) > 0.04, `${q} stage 8: iron is too near copper to tell apart`);
      holds(Boolean(t.pieces.fitting.props.trial), `${q} stage 8: a block that has been in the bath does not keep its trial`);
      same(e2.STAGES[7].check(e2.stateFor(7, e2.SOLUTIONS[7])).ok, true, `${q} stage 8 (the solution)`);
    }
    {
      // The heat of fusion is measured on the curve (starting at -20 °C): the flat melting plateau absorbs 334 J/g.
      const M = await import('../../src/learn/table/kits/heat-motion.js');
      const { MELT, L_ICE } = e2.CHECKS;
      const path = M.curvePath({ m: MELT.m, from: MELT.from, to: MELT.to });
      const meltSeg = path.list.find(x => x.kind === 'melt');
      near(meltSeg.heat / MELT.m, L_ICE, 1, `${q} stage 9 (the heat read across the melting plateau, for each gram)`);
      const k = 1 + Math.round(meltSeg.u1 * (MELT.steps - 1));
      holds(M.curveAt(path, (k - 1) / (MELT.steps - 1)).T <= 1 && M.curveAt(path, Math.min(1, (k + 1) / (MELT.steps - 1))).T > 2, `${q} stage 9: the temperature does not start to rise after melting`);
      const f = start(e2, 8).fixtures.heating;
      holds(f.props.readout === 'both' && f.dials.heat.max === MELT.steps, `${q} stage 9: the curve does not print the heat added`);
      same(e2.STAGES[8].check(e2.stateFor(8, e2.SOLUTIONS[8])).ok, true, `${q} stage 9 (the solution)`);
      same(e2.STAGES[8].check(e2.stateFor(8, e2.MISSES[8])).ok, false, `${q} stage 9 (the miss)`);
    }
    {
      // Ice at 0 degrees to steam at 100: melt, warm, boil. The curve prints the temperature only, never the heat.
      near(e2.CHECKS.Q_CURVE, (10 * 334 + 10 * 4.184 * 100 + 10 * 2260) / 1000, 1e-9, `${q} stage 10 (the heat for the whole path)`);
      holds(start(e2, 9).fixtures.heating.props.readout === 'temp', `${q} stage 10: the curve prints the heat it asks for`);
      same(e2.STAGES[9].check(e2.stateFor(9, e2.SOLUTIONS[9])).ok, true, `${q} stage 10 (the solution)`);
      same(e2.STAGES[9].check(e2.stateFor(9, e2.MISSES[9])).ok, false, `${q} stage 10 (the miss)`);
      same(e2.STAGES[9].check(e2.stateFor(9, {})).notYet, true, `${q} stage 10 (an empty field)`);
    }
    {
      // Stages 6 and 7: 0.0500 mol of CaCl2 at 81.3 kJ/mol is 4065 J; 4065 / (105.55 x 4.184) = 9.2 °C, and 105.55 x 4.184 x 9.2 / 5.55 = 732 J/g.
      const C = e2.CHECKS;
      same(C.SOAK_READS.map(r => r[1]).join(), '20,23.9,26.4,28,28.9,29.2,29.2,29.2', `${q} stage 6 (the readings)`);
      same(C.SOAK_READS[C.SOAK_DONE][0], 150, `${q} stage 6 (the first reading at the final temperature)`);
      near(C.SOAK_CARE.dT, 9.2, 0.051, `${q} stage 7 (the careful rise)`); near(C.SOAK_CARE.perG, 732, 1, `${q} stage 7 (the careful answer)`);
      // By hand: 10 % of the heat lost; 4.75 of 5.55 g; 85 g of water; read at 40 s; stirred faster.
      same(C.SOAK_FAULTS.map(x => x.way).join(), 'small,small,big,small,same', `${q} stage 7 (the trays)`);
      for (const x of C.SOAK_FAULTS) same(x.perG > C.SOAK_CARE.perG + 3 ? 'big' : x.perG < C.SOAK_CARE.perG - 3 ? 'small' : 'same', x.way, `${q} stage 7 (mistake ${x.name} moves the answer the way its tray says)`);
      near(C.SOAK_FAULTS[2].dT, 4065 / (90.55 * 4.184), 0.06, `${q} stage 7 (85 g of water)`);
    }
  }

  /* ---- q3-enthalpy ---- */
  const e3 = mods['q3-enthalpy'];
  if (e3) {
    const q = 'unit05/q3-enthalpy';
    // Six stages since 2026-11-11, in the order diagram, more powder, final temperature, per equation, predict fuel, ten grams. Limiting
    // reactant (Kettle's) and activation energy (a unit not built) are retired (archive/2026-11-11/ember).
    holds(e3.STAGES.length === 7, `${q} should have seven stages`);
    {
      // The cup caught 8 kJ from 0.05 mol: 160 kJ for every mole, and the chart that is right drops by exactly that.
      const t = run(start(e3, 0), [{ place: { piece: 'powder', to: 'slot:cup.mouth' } }]);
      const r = HK.cupRead(t, 'cup');
      near(-r.q / 1000 / r.moles, -160, 0.5, `${q} stage 1 (ΔH from the bath's gain)`);
      near(HK.shelvesRead(done(e3, 0), 'chart').dH, -r.q / 1000 / r.moles * -1 * -1, 0.5, `${q} stage 1 (the chart set)`);
      holds(Boolean(e3.CHECKS.AFTER.includes(-160)) && HK.shelvesRead(done(e3, 0), 'chart').down, `${q} stage 1: the chart set does not drop`);
    }
    {
      // The prediction's cards print heat per mole, and the biggest per mole is not the biggest per gram.
      const perMole = id => -TD.FUELS[id].dHc;
      const perGram = id => -TD.FUELS[id].dHc / TD.FUELS[id].molarMass;
      const ids = e3.CHECKS.FUEL_IDS;
      const top = f => [...ids].sort((x, y) => f(y) - f(x))[0];
      same(top(perMole), 'methane', `${q} stage 7 (the biggest figure per mole)`);
      same(top(perGram), 'hydrogen', `${q} stage 7 (the biggest figure per gram)`);
      holds(e3.CHECKS.BY_GRAM.join() === [...ids].sort((x, y) => perGram(x) - perGram(y)).join(), `${q} stage 7 (the order by the gram)`);
      holds(e3.CHECKS.BY_GRAM.join() !== [...ids].sort((x, y) => perMole(x) - perMole(y)).join(), `${q} stage 7: the order by the gram is the order by the mole`);
      holds(Boolean(e3.STAGES[5].predict) && !Object.values(start(e3, 5).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 6: the predict stage shows an instrument`);
      // Each tin's reading in the tank is the planner's, and the tank stays on the thermometer's scale.
      let t = start(e3, 6);
      for (const id of ids) {
        t = run(t, [{ place: { piece: id, to: 'slot:cup.mouth' } }]);
        const r = HK.cupRead(t, 'cup');
        near(t.pieces[id].props.rise, r.dT, 0.06, `${q} stage 7 (${id}'s reading kept on its tin)`);
        near(r.dT, e3.CHECKS.riseOf(id), 0.01, `${q} stage 7 (${id}'s rise)`);
        holds(r.Tf < 100, `${q} stage 7: ${id} takes the thermometer off its scale`);
      }
      const hi = HK.cupRead(run(start(e3, 6), [{ place: { piece: 'hydrogen', to: 'slot:cup.mouth' } }]), 'cup').dT;
      holds(hi > 2 * e3.CHECKS.riseOf('methanol'), `${q} stage 7: the readings are too close to rank by eye`);
      same(done(e3, 6).zones.rail.order.join(), e3.CHECKS.BY_GRAM.join(), `${q} stage 7 (the rail)`);
    }
    {
      // Heat scales with the moles: three settings of the dial, and the marker's answer is the same ΔH times 0.30 mol.
      let t = run(start(e3, 1), [{ place: { piece: 'powder', to: 'slot:cup.mouth' } }]);
      const hs = e3.CHECKS.SCALE_MOLES.map((n, k) => { const u = run(t, [{ setDial: { fixture: 'cup', dial: 'moles', value: k + 1 } }]); return HK.cupRead(u, 'cup'); });
      near(hs[1].q / hs[0].q, 2, 1e-9, `${q} stage 2 (twice the moles, twice the heat)`);
      near(hs[2].q / hs[0].q, 4, 1e-9, `${q} stage 2 (four times the moles, four times the heat)`);
      holds(0.3 > Math.max(...e3.CHECKS.SCALE_MOLES), `${q} stage 2: the asked amount is on the dial`);
      near(e3.CHECKS.Q_ASKED, 0.3 * hs[0].q / 1000 / hs[0].moles, 1e-6, `${q} stage 2 (the graded kJ)`);
      same(e3.STAGES[1].check(e3.stateFor(1, e3.SOLUTIONS[1])).ok, true, `${q} stage 2 (the solution)`);
    }
    {
      near(e3.CHECKS.Q_EQN, (6 / 2.0 / 2) * -e3.CHECKS.EQN_DH, 1e-9, `${q} stage 4 (the heat for the amount burned)`);
      holds(Math.abs(e3.CHECKS.Q_EQN - 6 / 2.016 * -TD.FUELS.hydrogen.dHc) < 10, `${q} stage 4: the equation's ΔH is not twice hydrogen's heat of combustion`);
      same(e3.STAGES[3].check(e3.stateFor(3, e3.SOLUTIONS[3])).ok, true, `${q} stage 4 (the solution)`);
      same(e3.STAGES[3].check(e3.stateFor(3, e3.MISSES[3])).ok, false, `${q} stage 4 (the miss)`);
    }
    {
      // A forward prediction: the bath's rise grows with the moles, and the answer sits past the dial.
      const t = start(e3, 2);
      const rise = k => HK.cupRead(run(run(t, [{ place: { piece: 'powder', to: 'slot:cup.mouth' } }]), [{ setDial: { fixture: 'cup', dial: 'moles', value: k } }]), 'cup').dT;
      near(rise(2) / rise(1), 2, 1e-9, `${q} stage 3 (twice the moles, twice the rise)`);
      near(e3.CHECKS.T_FINAL, 20 + 5 * rise(1), 1e-6, `${q} stage 3 (the temperature asked for)`);
      same(e3.STAGES[2].check(e3.stateFor(2, e3.SOLUTIONS[2])).ok, true, `${q} stage 3 (the solution)`);
      same(e3.STAGES[2].check(e3.stateFor(2, e3.MISSES[2])).ok, false, `${q} stage 3 (the miss)`);
    }
  }

  /* ---- q4-bonds ---- */
  const e4 = mods['q4-bonds'];
  if (e4) {
    const q = 'unit05/q4-bonds';
    holds(e4.STAGES.length === 7, `${q} should have seven stages`);
    {
      const t = run(start(e4, 1), [{ setDial: { fixture: 'crank', dial: 'pull', value: 7 } }]);
      near(HK.wellRead(t, 'crank').E, TD.BOND_ENTHALPIES['H-H'].dH, 1e-9, `${q} stage 2 (the cost of H–H)`);
      same(e4.CHECKS.FORM_OPTIONS[HK.dialAt(done(e4, 1), 'after', 'value') - 1], `Releases ${TD.BOND_ENTHALPIES['H-H'].dH} kJ/mol`, `${q} stage 2 (what forming the bond does)`);
      same(e4.STAGES[1].check(e4.stateFor(1, e4.MISSES[1])).ok, false, `${q} stage 2 (the miss)`);
      same(e4.STAGES[1].check(e4.stateFor(1, [{ setDial: { fixture: 'after', dial: 'value', value: e4.CHECKS.FORM_RIGHT } }])).ok, false, `${q} stage 2: the answer passes before the bond has been pulled apart`);
      const fall = run(start(e4, 1), []);
      holds(fall.fixtures.crank.props.forming !== true, `${q} stage 2: the crank is the falling one`);
      const back = TABLE.createTable({ ...e4.STAGES[1].table, fixtures: [{ ...e4.STAGES[1].table.fixtures[0], props: { ...e4.STAGES[1].table.fixtures[0].props, forming: true } }] }, 'x');
      near(HK.wellRead(run(back, [{ setDial: { fixture: 'crank', dial: 'pull', value: 7 } }]), 'crank').released, TD.BOND_ENTHALPIES['H-H'].dH, 1e-9, `${q}: falling back gives out what pulling took in`);
      holds(Boolean(e4.STAGES[0].predict) && !Object.values(start(e4, 0).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 1: the predict stage shows an instrument`);
    }
    {
      const t = done(e4, 2);
      near(HK.ledgerRead(t, 'ledger').net, e4.CHECKS.CH4_SUMS.net, 1e-9, `${q} stage 3 (the sorted ledger's net)`);
      near(e4.CHECKS.CH4_SUMS.net, -802, 1e-9, `${q} stage 3 (burning methane)`);
      holds(HK.ledgerRead(t, 'ledger').formed > HK.ledgerRead(t, 'ledger').broken, `${q} stage 3: the new bonds do not pay back more than the old cost`);
    }
    {
      const t = start(e4, 4);
      const r = HK.ledgerRead(t, 'ledger');
      near(r.net, e4.CHECKS.NO_SUMS.net, 1e-9, `${q} stage 5 (the ledger as laid)`);
      holds(r.net > 0 && r.broken > r.formed, `${q} stage 5: the reaction in air does not climb`);
      same(e4.STAGES[4].check(e4.stateFor(4, e4.SOLUTIONS[4])).ok, true, `${q} stage 5 (the solution)`);
      holds(Boolean(e4.STAGES[3].predict) && !Object.values(start(e4, 3).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 4: the predict stage shows an instrument`);
      // Stage 6: the ledger the player fills, and the estimate it gives for the formation of hydrogen chloride.
      const hc = done(e4, 5);
      near(HK.ledgerRead(hc, 'ledger').net, e4.CHECKS.HCL_SUMS.net, 1e-9, `${q} stage 6 (the ledger as laid)`);
      near(e4.CHECKS.HCL_SUMS.net, -184, 1e-9, `${q} stage 6 (H₂ + Cl₂ → 2 HCl)`);
      near(Number(hc.entries.dH), e4.CHECKS.HCL_SUMS.net, 2, `${q} stage 6 (the typed ΔH)`);
    }
  }

  /* ---- q5-hess ---- */
  const e5 = mods['q5-hess'];
  if (e5) {
    const q = 'unit05/q5-hess';
    // Since 2026-11-11 the stack prints its own total and is the whole answer (the answer dial was a second decision).
    holds(Boolean(e5.STAGES[0].predict) && !Object.values(start(e5, 0).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 1: the predict stage shows an instrument`);
    {
      const t = done(e5, 1);
      const A = HK.stackRead(t, 'routeA'); const B = HK.stackRead(t, 'routeB');
      holds(A.matches && B.matches, `${q} stage 2: a route does not add up to the reaction wanted`);
      near(A.dH, B.dH, 1e-9, `${q} stage 2: the two routes do not share a total`);
      near(A.dH, TD.FORMATION_TABLE['CO2(g)'].dHf, 0.05, `${q} stage 2 (the total is the formation of CO2)`);
      holds(A.cards.length !== B.cards.length, `${q} stage 2: the two routes use the same number of steps`);
      holds(Boolean(t.fixtures.routeA.props.ladder) && JSON.stringify(t.fixtures.routeA.props.ladder) === JSON.stringify(t.fixtures.routeB.props.ladder), `${q} stage 2: the two energy ladders are not drawn to one scale`);
    }
    {
      const t = done(e5, 2);
      const r = HK.stackRead(t, 'wanted');
      holds(r.matches, `${q} stage 3: the solution's stack does not add up to the reaction wanted`);
      near(r.dH, TD.FORMATION_TABLE['CH4(g)'].dHf, 0.1, `${q} stage 3 (building methane)`);
      holds(!t.fixtures.answer, `${q} stage 3: a second decision (an answer dial) is back on the bench`);
      same(e5.STAGES[2].check(e5.stateFor(2, e5.MISSES[2])).ok, false, `${q} stage 3 (the miss)`);
      const c2Copies = Object.values(t.pieces).filter(p => !p.hidden && (p.id === 'c2' || p.props?.cloneOf === 'c2')).reduce((s, p) => s + (p.props.scale || 1), 0);
      holds(t.pieces.c3.props.flipped && c2Copies === 2, `${q} stage 3: the solution does not turn one card and duplicate another`);
    }
    {
      const t = done(e5, 4);
      const r = HK.stackRead(t, 'wanted');
      holds(r.matches, `${q} stage 5: the solution's stack does not add up to the reaction wanted`);
      near(r.dH, TD.standardReactionChange([{ id: 'CaO(s)' }, { id: 'CO2(g)' }], [{ id: 'CaCO3(s)' }], 'dHf'), 0.05, `${q} stage 5 (products less reactants)`);
      same(e5.STAGES[4].check(e5.stateFor(4, e5.MISSES[4])).ok, false, `${q} stage 5 (the miss)`);
    }
  }

  /* ---- q6-entropy ---- */
  const e6 = mods['q6-entropy'];
  if (e6) {
    const q = 'unit05/q6-entropy';
    const P = await import('../../src/learn/table/kits/heat-parts.js');
    holds(Boolean(e6.STAGES[0].predict) && !Object.values(start(e6, 0).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 1: the predict stage shows an instrument`);
    {
      // After many shakes of 2 boxes (4 particles, 16 microstates), particles are spread across both boxes far more often than all in one.
      const t = run(start(e6, 1), Array.from({ length: 60 }, () => ({ run: 'chamber' })));
      const counts = [0, 0, 0, 0, 0];
      for (const sh of HK.shakesOf(t, 'chamber')) counts[sh.filter(c => c === 1).length]++;
      holds(counts[2] > counts[4] && counts[2] > counts[0] && counts[1] + counts[2] + counts[3] >= 44, `${q} stage 2: the shakes do not favour the spread-out arrangements (${counts.join(' ')})`);
      near(e6.CHECKS.TOTAL_WAYS, 16, 0, `${q} stage 2 (the 16 arrangements of four in two boxes)`);
      holds(e6.STAGES[1].check(e6.stateFor(1, e6.SOLUTIONS[1])).ok === true, `${q} stage 2: the solution does not pass`);
    }
    {
      // Stage 4 (index 3): The gas decides: the equations on the cards, counted.
      const gas = eq => (eq.match(/\(g\)/g) || []).length;
      const t = start(e6, 3);
      holds(gas('CaO(s) + CO₂(g)') > gas('CaCO₃(s)') && gas('2 NH₃(g)') < gas('N₂(g) + 3 H₂(g)'), `${q} stage 4: the gas count does not decide the signs`);
      const dots = (c, side, ph) => c.props[side].filter(([x]) => x === ph).reduce((n, [, k]) => n + k, 0);
      holds(dots(t.pieces.lime, 'after', 'gas') > dots(t.pieces.lime, 'before', 'gas') && dots(t.pieces.haber, 'after', 'gas') < dots(t.pieces.haber, 'before', 'gas'), `${q} stage 4: the particles drawn on the cards are not the ones the equations count`);
      holds(t.pieces.melt.props.before[0][0] === 'solid' && t.pieces.melt.props.after[0][0] === 'liquid' && t.pieces.dew.props.before[0][0] === 'gas' && t.pieces.dew.props.after[0][0] === 'liquid', `${q} stage 4: the melting and condensing cards do not draw the phases they name`);
      holds(TD.standardReactionChange([{ id: 'CaO(s)' }, { id: 'CO2(g)' }], [{ id: 'CaCO3(s)' }], 'S0') > 0 && TD.standardReactionChange([{ id: 'NH3(g)', n: 2 }], [{ id: 'N2(g)' }, { id: 'H2(g)', n: 3 }], 'S0') < 0, `${q} stage 4: the entropy table disagrees with the gas count`);
    }
    {
      // Stage 6 (index 5): The four boxes are ranked by the room each particle has and by its motion, and the real entropies agree.
      const t = done(e6, 5);
      same(t.zones.rail.order.join(), 'ice,cold,hot,steam', `${q} stage 6`);
      const vol = (ph, T) => { const d = P.phaseDots(ph, T); const span = k => Math.max(...d.map(p => p[k])) - Math.min(...d.map(p => p[k])); return span('u') * span('v') * span('w'); };
      holds(vol('solid', -10) < vol('liquid', 10) && vol('liquid', 10) < vol('gas', 110), `${q} stage 6: the boxes do not give more room from solid to liquid to gas`);
      holds(P.phaseDots('liquid', 10)[0].tail < P.phaseDots('liquid', 80)[0].tail, `${q} stage 6: the hot water's particles do not move faster than the cold water's`);
      holds(P.phaseDots('solid', -10).length === 12 && P.phaseDots('gas', 110).length === 12, `${q} stage 6: the boxes do not hold the same twelve particles`);
      const S = TD.FORMATION_TABLE;
      holds(S['H2O(s)'].S0 < S['H2O(l)'].S0 && S['H2O(l)'].S0 < S['H2O(g)'].S0, `${q} stage 6: the entropy table disagrees with the order`);
      holds(TD.entropyOfHeating(100, 4.184, 10, 80) > 0, `${q} stage 6: warming does not raise the entropy`);
    }
    {
      near(e6.CHECKS.DS_LIME, TD.standardReactionChange([{ id: 'CaO(s)' }, { id: 'CO2(g)' }], [{ id: 'CaCO3(s)' }], 'S0'), 1e-9, `${q} stage 9 (ΔS from the table)`);
      same(e6.STAGES[8].check(e6.stateFor(8, e6.SOLUTIONS[8])).ok, true, `${q} stage 9 (the solution)`);
      same(e6.STAGES[8].check(e6.stateFor(8, e6.MISSES[8])).ok, false, `${q} stage 9 (the miss)`);
    }
  }

  /* ---- q7-gibbs ---- */
  const e7 = mods['q7-gibbs'];
  if (e7) {
    const q = 'unit05/q7-gibbs';
    const { SALT, ICE, T_ICE, GF_DG } = e7.CHECKS;
    holds(e7.STAGES.length === 8, `${q} should have eight stages`);
    holds(Boolean(e7.STAGES[0].predict) && !Object.values(start(e7, 0).fixtures).filter(f => f.kind !== 'lead').length, `${q} stage 1: the predict stage shows an instrument`);
    {
      // Stage 3 (index 2): The salt takes heat in at every setting, and still ΔG goes below zero once it is warm enough; one setting stands where it is zero.
      const t = start(e7, 2);
      const dGs = SALT.Ts.map((T, k) => HK.plotAt(t, 'plot', k + 1));
      holds(dGs.every(r => r.dH > 0), `${q} stage 3: the salt does not take heat in at every setting`);
      holds(dGs[0].dG > 0 && dGs[dGs.length - 1].dG < 0, `${q} stage 3: ΔG does not change sign across the dial`);
      holds(dGs.filter(r => Math.abs(r.dG) < 0.05).length === 1, `${q} stage 3: not exactly one setting reads zero`);
      near(HK.plotRead(done(e7, 2), 'plot').T, TD.crossingTemperature(SALT.dH, SALT.dS), 0.5, `${q} stage 3 (the setting placed)`);
      const brief2 = Array.isArray(e7.STAGES[1].briefing?.body) ? e7.STAGES[1].briefing.body.join(' ') : String(e7.STAGES[1].briefing?.body || '');
      holds(Boolean(brief2) && /ΔG = ΔH [−-] TΔS/.test(stripMath(brief2)), `${q} stage 2: the equation is not taught before the stage`);
      same(e7.STAGES[2].check(e7.stateFor(2, e7.MISSES[2])).ok, false, `${q} stage 3 (the miss)`);
    }
    {
      const t = start(e7, 3);
      for (const [id, want] of Object.entries({ 'both-help': 'always', 'both-oppose': 'never', 'high-t': 'high', 'low-t': 'low' })) {
        const { dH, dS } = t.pieces[id].props;
        const lo = TD.gibbsFreeEnergy(dH, dS, 100) < 0; const hi = TD.gibbsFreeEnergy(dH, dS, 600) < 0;
        same(lo && hi ? 'always' : !lo && !hi ? 'never' : hi ? 'high' : 'low', want, `${q} stage 4 (${id})`);
      }
    }
    {
      // Stage 5 (index 4): ΔG at 298 K from ΔH and ΔS in different units.
      const { HABER } = e7.CHECKS;
      const dG = HABER.dH - HABER.T * HABER.dS / 1000;
      near(dG, -32.7, 0.1, `${q} stage 5 (ΔG at 298 K)`);
      near(Number(done(e7, 4).entries.dg), dG, 0.1, `${q} stage 5 (the figure typed)`);
      near(HABER.dH + HABER.T * HABER.dS / 1000, -151.3, 0.1, `${q} stage 5 (the sign slip)`);
      near(HABER.dH - HABER.T * HABER.dS, 59210, 1, `${q} stage 5 (the unit slip)`);
      same(e7.STAGES[4].check(e7.stateFor(4, e7.SOLUTIONS[4])).ok, true, `${q} stage 5 (the solution)`);
      same(e7.STAGES[4].check(e7.stateFor(4, e7.MISSES[4])).ok, false, `${q} stage 5 (the miss)`);
    }
    {
      near(T_ICE, 273, 1, `${q} stage 6 (the melting point)`);
      near(Number(done(e7, 5).entries.T), T_ICE, 2, `${q} stage 6 (the figure typed)`);
      holds(!ICE.Ts.includes(273) && ICE.Ts.some(T => T < 273) && ICE.Ts.some(T => T > 273), `${q} stage 6: the dial hands over the melting point, or does not straddle it`);
      same(e7.STAGES[5].check(e7.stateFor(5, e7.MISSES[5])).ok, false, `${q} stage 6 (the miss)`);
    }
    {
      const want = TD.FORMATION_TABLE['CO2(g)'].dGf + 2 * TD.FORMATION_TABLE['H2O(l)'].dGf - (TD.FORMATION_TABLE['CH4(g)'].dGf + 2 * TD.FORMATION_TABLE['O2(g)'].dGf);
      near(GF_DG, want, 0.1, `${q} stage 7 (ΔG° from ΔGf°)`);
      near(Number(done(e7, 6).entries.dgf), want, 0.1, `${q} stage 7 (the figure typed)`);
      same(e7.STAGES[6].check(e7.stateFor(6, e7.SOLUTIONS[6])).ok, true, `${q} stage 7 (the solution)`);
      same(e7.STAGES[6].check(e7.stateFor(6, e7.MISSES[6])).ok, false, `${q} stage 7 (the miss)`);
    }
    {
      // Stage 8 (index 7): coupled reactions (CED 9.6).
      const want = -TD.FORMATION_TABLE['Fe2O3(s)'].dGf + 3 * (TD.FORMATION_TABLE['CO2(g)'].dGf - TD.FORMATION_TABLE['CO(g)'].dGf);
      near(e7.CHECKS.COUPLE_DG, want, 0.1, `${q} stage 8 (net ΔG° of coupled pair)`);
      same(e7.STAGES[7].check(e7.stateFor(7, e7.SOLUTIONS[7])).ok, true, `${q} stage 8 (the solution)`);
      same(e7.STAGES[7].check(e7.stateFor(7, e7.MISSES[7])).ok, false, `${q} stage 8 (the miss)`);
      near(HK.stackRead(done(e7, 7), 'coupled').dH, want, 0.1, `${q} stage 8 (stack net ΔG°)`);
      const missStack = HK.stackRead(run(start(e7, 7), e7.MISSES[7]), 'coupled');
      holds(missStack.dH > 0, `${q} stage 8: distractor pair should stay positive`);
    }
  }

  /* ---- boss-crucible ---- */
  const eb = mods['boss-crucible'];
  if (eb) {
    const q = 'unit05/boss-crucible';
    const num = label => Number(String(label).replace('−', '-').replace('+', '').replace(/ kJ.*$/, ''));
    const picked = (t, id = 'answer') => num(t.fixtures[id].props.options[Math.round(t.fixtures[id].dials.value.value) - 1]);
    near(Number(done(eb, 0).entries.kj), TD.heatTransfer(500, TD.SPECIFIC_HEAT_WATER, 20) / 1000, 1.1, `${q} phase 1 (the jacket)`);
    near(HK.cupRead(start(eb, 0), 'jacket').dT, 20, 0.01, `${q} phase 1: the jacket does not rise 20 degrees`);
    near(HK.ledgerRead(start(eb, 1), 'ledger').net, -93, 1e-9, `${q} phase 2 (ammonia's ledger, as laid)`);
    near(Number(done(eb, 1).entries.dH), -93, 1e-9, `${q} phase 2 (the estimate typed)`);
    {
      const t = done(eb, 2);
      holds(HK.stackRead(t, 'wanted').matches, `${q} phase 3: the stack does not add up to the splitting`);
      near(HK.stackRead(t, 'wanted').dH, 824.2, 0.05, `${q} phase 3 (the slag)`);
      holds(!t.fixtures.answer, `${q} phase 3: a second decision (an answer dial) is back on the bench`);
      same(eb.STAGES[2].check(eb.stateFor(2, eb.MISSES[2])).ok, false, `${q} phase 3 (the miss)`);
    }
    near(Number(done(eb, 3).entries.dS), 2 * TD.FORMATION_TABLE['H2(g)'].S0 + TD.FORMATION_TABLE['O2(g)'].S0 - 2 * TD.FORMATION_TABLE['H2O(g)'].S0, 0.1, `${q} phase 4 (the entropy change of splitting steam)`);
    near(Number(done(eb, 4).entries.T), TD.crossingTemperature(176, 160), 15, `${q} phase 5 (the seal)`);
    holds(!start(eb, 4).fixtures.plot.props.Ts.includes(1100), `${q} phase 5: the dial hands over the temperature asked for`);
    for (let i = 0; i < 5; i++) same((eb.STAGES[i].foes || []).length, 1, `${q} phase ${i + 1} (its foes)`);
    // The five phases are five different tools, one decision each, and none asks for a prediction.
    const kinds = eb.STAGES.map((st, i) => Object.values(start(eb, i).fixtures).map(f => f.kind).filter(k => !['plaque', 'marker', 'selector'].includes(k)).sort().join('+'));
    same(new Set(kinds).size, 5, `${q} (five distinct tools: ${kinds.join(' | ')})`);
    holds(eb.STAGES.every(st => !st.predict), `${q}: a boss phase asks for a prediction`);
  }

  void bad;
  return bad;
}
