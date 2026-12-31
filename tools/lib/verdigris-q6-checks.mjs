/**
 * verdigris-q6-checks.mjs — hand-worked checks for q6-titrate (Titration Curves). Every expected value was worked on paper, never by the
 * code under test:
 *
 *   25.0 mL of 0.100 M HCl + 0.100 M NaOH (2.50 mmol acid):  12.5 mL  excess H₃O⁺ 1.25 mmol / 37.5 mL = 0.03333 M  pH 1.477
 *                                                              24.9 mL  0.01 mmol / 49.9 mL = 2.004e-4 M          pH 3.698
 *                                                              25.0 mL  equal amounts                              pH 7.000
 *                                                              25.1 mL  excess OH⁻ 0.01 mmol / 50.1 mL = 1.996e-4 pH 10.300
 *   acetic acid, same amounts (Ka 1.8e-5):  equivalence: 2.5 mmol acetate / 50 mL = 0.050 M, Kb = Kw/Ka = 5.556e-10,
 *                                           x = √(Kb c) = 5.270e-6, pOH 5.278, pH 8.722;   half way: pH = pKa + log(1.25/1.25) = 4.745
 *   formic acid 20.0 mL of 0.100 M (Ka 1.8e-4):  equivalence 2.0 mmol / 40 mL = 0.050 M, Kb = 5.556e-11, x = 1.667e-6, pH 8.222;
 *                                                half way (10.0 mL): pKa 3.745 plus the correction log((1 + h V/n)/(1 − h V/n)) = 0.0047 -> 3.749
 *   sulfurous acid 20.0 mL of 0.0500 M (Ka 1.5e-2, 6.4e-8):  first equivalence C = 1.00 mmol / 30 mL = 0.03333 M of HSO₃⁻,
 *        h = √(Ka1 (Ka2 C + Kw) / (Ka1 + C)) = 2.573e-5, pH 4.590;  second: 1.00 mmol / 40 mL = 0.025 M SO₃²⁻, Kb = 1.5625e-7, x = 6.25e-5, pH 9.796
 *   ammonia 25.0 mL of 0.100 M + 0.100 M HCl: 25.0 mL, NH₄⁺ 0.0500 M, x = √(5.556e-10 × 0.05) = 5.27e-6, pH 5.278
 *   unknown weak acid (Ka 7.0e-6, 0.0800 M): start x² + Ka x − Ka c = 0, x = 7.448e-4, pH 3.128;  equivalence 20.0 mL; half way pH 5.155 + 0.0002
 *   acetic acid 20.0 mL of 0.150 M (eq 30.0 mL): the buffer relation V = Veq r/(1 + r), r = 10^(pH − pKa):
 *        bromothymol blue starts at pH 6.0: r = 18.01, V = 28.42 mL;  phenolphthalein at pH 8.3: r = 3593, V = 29.992 mL
 */

import { installUiStub } from './ui-stub.mjs';

export async function checkVerdigrisQ6({ ok, fail }) {
  let bad = 0;
  const no = msg => { bad++; fail(`q6-titrate ${msg}`); };
  const near = (got, want, tol, label) => { if (Math.abs(got - want) <= tol) return; no(`${label}: got ${got}, expected ${want}`); };
  const holds = (cond, label) => { if (!cond) no(label); };

  installUiStub();
  const D = await import('../../src/learn/engine/phdata.js');
  const { curveRows } = await import('../../src/learn/table/kits/ph-curve.js');
  const { windowCounts } = await import('../../src/learn/table/kits/ph-flask-window.js');
  const Q = await import('../../src/learn/quests/unit09/q6-titrate.js');
  const { QUEST_STORY } = await import('../../src/story/quest-story.js');
  const { paintScene } = await import('../../src/ui/story-scenes.js');
  const run = (i, script) => Q.STAGES[i].check(Q.stateFor(i, script));
  const C = Q.CHECKS;
  const pH = (spec, v) => D.titrationML(spec, v);

  /* ---- the planner against the numbers worked by hand ---- */
  near(pH(C.HCL, 12.5), 1.477, 0.001, 'HCl at 12.5 mL'); near(pH(C.HCL, 24.9), 3.698, 0.001, 'HCl at 24.9 mL');
  near(pH(C.HCL, 25), 7.0, 0.001, 'HCl at 25.0 mL'); near(pH(C.HCL, 25.1), 10.300, 0.001, 'HCl at 25.1 mL');
  near(pH(C.ACETIC, 25), 8.722, 0.001, 'acetic equivalence'); near(pH(C.ACETIC, 12.5), 4.745, 0.001, 'acetic half way');
  near(pH(C.FORMIC, 20), 8.222, 0.001, 'formic equivalence'); near(pH(C.FORMIC, 10), 3.749, 0.001, 'formic half way');
  near(pH(C.SULFUROUS, 10), 4.590, 0.002, 'sulfurous first equivalence'); near(pH(C.SULFUROUS, 20), 9.796, 0.002, 'sulfurous second equivalence');
  near(pH(C.AMMONIA, 25), 5.278, 0.001, 'ammonia equivalence');
  near(pH(C.UNKNOWN_WEAK, 0), 3.128, 0.001, 'unknown weak start'); near(pH(C.UNKNOWN_WEAK, 10), 5.155, 0.002, 'unknown weak half way');
  near(D.equivalenceML(C.UNKNOWN_WEAK), 20.0, 1e-9, 'unknown weak equivalence'); near(D.equivalenceML(C.ACETIC_DYES), 30.0, 1e-9, 'dye flask equivalence');
  const bt = D.indicatorWindowML(C.ACETIC_DYES, D.INDICATORS.bromothymol); const pp = D.indicatorWindowML(C.ACETIC_DYES, D.INDICATORS.phenolphthalein);
  near(bt.from, 28.42, 0.01, 'bromothymol blue starts'); near(pp.from, 29.992, 0.003, 'phenolphthalein starts');
  holds(C.RIGHT_DYE.join() === 'phenolphthalein', 'the right dye is not phenolphthalein alone');
  ok('q6-titrate planner: every titration reading agrees with the values worked by hand');

  /* ---- a curve holds only what was poured, and its points are the planner's ---- */
  const pours = n => Array.from({ length: n }, () => ({ run: 'bur' }));
  const poured = Q.stateFor(2, pours(6)).table;
  const v = poured.fixtures.bur.dials.v.value;
  const rows = curveRows(poured, 'bur', 0);
  holds(rows.length > 0 && Q.stateFor(2, []).table.recorder.rows.length === 0, 'the plot holds readings before any pour, or none after one');
  holds(rows.every(r => Math.abs(r.y - pH(C.ACETIC, r.x)) < 0.011) && curveRows(poured, 'bur', 1).every(r => Math.abs(r.y - pH(C.HCL, r.x)) < 0.011), 'a point on a curve is not the planner reading');
  holds(v > 0 && Q.stateFor(2, pours(400)).table.fixtures.bur.dials.v.value === 500, 'the burette pours nothing, or past its 50 mL');
  holds([0, 12.5, 25].every(x => { const c = windowCounts({ places: 4, eqMl: 25 }, x); return c && Object.values(c).every(n => n >= 0 && n <= 8); }), 'the flask window counts leave their range');
  ok('q6-titrate burette and curve: only what was poured is plotted, at the planner reading');

  /* ---- every stage: the solution passes, a blank table waits, each slip is refused with a reading and without the rule ---- */
  Q.STAGES.forEach((st, i) => {
    holds(run(i, Q.SOLUTIONS[i]).ok, `stage ${i + 1} refuses its solution`);
    const blank = run(i, []); holds(!blank.ok && blank.notYet, `stage ${i + 1} does not wait on a blank table`);
  });
  const without = (i, last) => [...Q.SOLUTIONS[i].slice(0, -1), last];
  const pick = id => ({ place: { piece: id, to: 'slot:pick' } });
  const typed = (entry, value) => ({ type: { entry, value } });
  const LEAKS = { 2: /weak base|conjugate|acetate/i, 3: /equals|the same as/i, 6: /steep|loosely|tightly/i, 7: /polyprotic|gives up two/i, 8: /ammonium|NH4/i, 9: /half|equivalence/i };
  const slips = {
    0: ['12', '20', '30'].map(x => without(0, typed('v', x))),
    2: ['p-below', 'p-seven'].map(x => without(2, pick(x))),
    3: ['p-eq', 'p-seven'].map(x => without(3, pick(x))),
    6: ['methylOrange', 'methylRed', 'bromothymol'].map(x => without(6, { place: { piece: `c-${x}`, to: 'slot:dye' } })),
    7: ['p-one', 'p-three'].map(x => without(7, pick(x))),
    8: ['p-above', 'p-seven'].map(x => without(8, pick(x))),
    9: ['5.16', '3.13', '7.4e-4', '1e-9', '7e-5'].map(x => without(9, typed('ka', x)))
  };
  for (const [i, scripts] of Object.entries(slips)) for (const s of scripts) {
    const r = run(Number(i), s); const what = JSON.stringify(s.at(-1));
    if (r.ok) no(`stage ${Number(i) + 1} accepts ${what}`);
    else if (!r.msg || r.msg.length < 20) no(`stage ${Number(i) + 1} refuses ${what} without a reason`);
    else if (LEAKS[i]?.test(r.msg)) no(`stage ${Number(i) + 1}: a refusal carries the rule: "${r.msg}"`);
  }
  for (const x of ['7.0e-6', '6.9e-6', '6.3e-6', '7.5e-6']) holds(run(9, without(9, typed('ka', x))).ok, `stage 10 refused ${x}`);
  near(Math.pow(10, -pH(C.UNKNOWN_WEAK, 10)), 6.99e-6, 0.05e-6, 'stage 10 half way reading gives Ka');
  ok('q6-titrate stages: every solution passes, every slip is refused for a reason that leaves the rule to the player');

  /* ---- rewards and story print what was worked out ---- */
  const body = i => Q.STAGES[i].reward.body;
  holds(/25\.0 mL/.test(body(0)) && /25\.0 mL/.test(body(2)) && /8\.72/.test(body(2)), 'stage 1 or 3 reward misses 25.0 mL or 8.72');
  holds(/4\.75/.test(body(3)) && /3\.75/.test(body(3)) && /30\.0 mL/.test(body(6)), 'stage 4 or 7 reward misses 4.75, 3.75 or 30.0');
  holds(/10\.0 mL/.test(body(7)) && /20\.0 mL/.test(body(7)) && /5\.28/.test(body(8)), 'stage 8 or 9 reward misses 10.0, 20.0 or 5.28');
  const story = QUEST_STORY['unit09/q6-titrate'];
  holds(/8\.72/.test(story.beats[1].say), 'Vess does not give the 8.72 the bench read');
  const { stub } = await import('./ui-stub.mjs');
  for (const b of story.beats) try { paintScene(story.scene, stub(), 1280, 720, b.to, 0); } catch (e) { no(`the story scene throws at ${b.to}: ${e.message}`); }
  ok('q6-titrate rewards and story: the figures printed are the ones worked by hand');
  return bad;
}
