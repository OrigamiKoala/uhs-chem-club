/**
 * verdigris-q7-checks.mjs — hand-worked checks for q7-buffer (Buffers). Every expected value was worked on paper, never by the code under test.
 * One molecule drawn is 0.010 mol, the flask is 100 mL, one press pours 0.010 mol in 10 mL. pKa(acetic acid) = -log 1.8e-5 = 4.7447.
 *
 *   water + 1 acid:              0.010 / 0.110 = 0.0909 M                       pH 1.041
 *   2 acid + 2 acetate:          log(2/2) = 0                                   pH 4.745
 *     + 1 acid pour              3 acid, 1 acetate: log(1/3) = -0.4771          pH 4.268
 *     + 1 base pour              1 acid, 3 acetate                              pH 5.222
 *   3 acid + 3 acetate, 1 pour:  log(2/4) = -0.3010                             moves 0.301 either way (< 0.50)
 *   2 acid : 1 acetate:          log(1/2) = -0.3010                             pH 4.444
 *   4 acetic acid + 2 OH⁻:       2 acid, 2 acetate                              pH 4.745
 *   4 acetic acid + 3 OH⁻:       1 acid, 3 acetate                              pH 5.222
 *   ammonium : ammonia 1 : 1:    pKa = 14 - 4.7447                              pH 9.255
 */

import { installUiStub, stub } from './ui-stub.mjs';

export async function checkVerdigrisQ7({ ok, fail }) {
  let bad = 0;
  const no = msg => { bad++; fail(`q7-buffer ${msg}`); };
  const near = (got, want, tol, label) => { if (!(Math.abs(got - want) <= tol)) no(`${label}: got ${got}, expected ${want}`); };
  const holds = (cond, label) => { if (!cond) no(label); };

  installUiStub();
  const { mixRead } = await import('../../src/learn/table/kits/ph.js');
  const { mixCells } = await import('../../src/learn/table/kits/ph-mix-window.js');
  const Q = await import('../../src/learn/quests/unit09/q7-buffer.js');
  const { QUEST_STORY } = await import('../../src/story/quest-story.js');
  const { paintScene } = await import('../../src/ui/story-scenes.js');
  const run = (i, script) => Q.STAGES[i].check(Q.stateFor(i, script));
  const read = (i, id, script) => mixRead(Q.stateFor(i, script).table, id);
  const set = (ha, a) => [{ setDial: { fixture: 'fb', dial: 'ha', value: ha } }, { setDial: { fixture: 'fb', dial: 'a', value: a } }];
  const pour = (f, p) => ({ run: p ? { fixture: f, pour: p } : f });
  const pick = id => ({ place: { piece: id, to: 'slot:pick' } });
  const typed = v => [{ type: { entry: 'ph', value: v } }];

  /* ---- the flasks against the paper ---- */
  near(read(1, 'fw', [pour('fw')]).pH, 1.041, 0.002, 'water after a pour');
  near(read(1, 'fm', []).pH, 4.745, 0.005, 'the mixture'); near(read(1, 'fm', [pour('fm')]).pH, 4.268, 0.005, 'the mixture after acid');
  near(read(2, 'fm', [pour('fm', 'base')]).pH, 5.222, 0.005, 'the mixture after base');
  near(read(6, 'fm', [pour('fm'), pour('fm')]).pH, 4.745, 0.005, '4 acetic acid after 2 base'); near(read(6, 'fm', [pour('fm'), pour('fm'), pour('fm')]).pH, 5.222, 0.005, '4 acetic acid after 3 base');
  near(read(7, 'fb', []).pH, 9.255, 0.005, 'ammonium and ammonia'); near(Q.CHECKS.ph(2, 1), 4.444, 0.005, '2 acid to 1 acetate'); near(Q.CHECKS.ph(1, 3), 5.222, 0.005, '1 acid to 3 acetate');
  ok('q7-buffer flasks: every pH agrees with the ratios worked by hand');

  /* ---- the window: each pour changes one molecule, and none is made or lost ---- */
  for (const [ha, a] of [[2, 2], [4, 0], [1, 3], [0, 3], [3, 0]]) for (const e of ['acid', 'base']) {
    const n = k => cells => cells.filter(c => c.kind === k).length;
    const c0 = mixCells({ ha, a }, []); const c1 = mixCells({ ha, a }, [e]);
    const [HA, A] = [n('HA')(c1) - n('HA')(c0), n('A')(c1) - n('A')(c0)];
    const want = e === 'acid' ? (a ? [1, -1] : [0, 0]) : (ha ? [-1, 1] : [0, 0]);
    holds(HA === want[0] && A === want[1], `one pour of ${e} into ${ha}:${a} changes the counts by ${HA}, ${A}`);
  }
  holds(read(1, 'fm', Array.from({ length: 12 }, () => pour('fm'))).pours < 12, 'a flask can be poured into without end');
  const reset = read(5, 'fb', [...set(2, 1), ...set(1, 1)]);
  holds(reset.pours === 0 && reset.HA === 1 && reset.A === 1, 'moving a dial does not start a new flask');
  ok('q7-buffer window: one pour changes one molecule, and the count of acid and base together stays');

  /* ---- every stage ---- */
  Q.STAGES.forEach((st, i) => {
    holds(run(i, Q.SOLUTIONS[i]).ok, `stage ${i + 1} refuses its solution`);
    const b = run(i, []); holds(!b.ok && (b.notYet || b.msg), `stage ${i + 1} passes or says nothing on a blank table`);
  });
  const both = Q.SOLUTIONS[1].slice(0, 2); const s4 = Q.SOLUTIONS[3].slice(0, 2); const s8 = Q.SOLUTIONS[7].slice(0, 2);
  const LEAKS = { 1: /buffer|acetate/i, 3: /both|equal|conjugate/i, 4: /Henderson|log/i, 5: /twice|ratio|log/i, 6: /half|equal/i, 7: /conjugate/i };
  const slips = {
    1: ['p-mix', 'p-same'].map(p => [...both, pick(p)]),
    2: [[...Q.SOLUTIONS[2].slice(0, 2), { place: { piece: 'c-acid', to: 'slot:acid' } }, { place: { piece: 'c-acetate', to: 'slot:base' } }]],
    3: ['p-r51', 'p-r15'].map(p => [...s4, pick(p)]),
    4: ['4.27', '4.74', '3', '14'].map(typed),
    5: [set(1, 2), set(1, 1), set(3, 1)],
    6: [[pour('fm')], [pour('fm'), pour('fm'), pour('fm')]],
    7: Q.STAGES[7].choice.options.filter(id => id !== 'p-fb').map(p => [...s8, pick(p)])
  };
  for (const [i, scripts] of Object.entries(slips)) for (const s of scripts) {
    const r = run(Number(i), s); const what = JSON.stringify(s.slice(-2));
    if (r.ok) no(`stage ${Number(i) + 1} accepts ${what}`);
    else if (!r.msg || r.msg.length < 15) no(`stage ${Number(i) + 1} refuses ${what} without a reason`);
    else if (LEAKS[i]?.test(r.msg)) no(`stage ${Number(i) + 1}: a refusal carries the rule: "${r.msg}"`);
  }
  for (const v of ['5.22', '5.2', '5.23']) holds(run(4, typed(v)).ok, `stage 5 refused ${v}`);
  holds(run(5, set(4, 2)).ok, 'stage 6 refuses 4 to 2, the same ratio');
  holds(Object.keys(Q.stateFor(4, []).table.fixtures).length === 1 && Q.stateFor(4, []).table.fixtures.fm?.props.meter === 'unknown', 'stage 5 must show one flask with pH: ???');
  ok('q7-buffer stages: every solution passes, every slip is refused for a reason that leaves the rule to the player');

  /* ---- rewards and story ---- */
  const body = i => Q.STAGES[i].reward.body;
  holds(/1\.04/.test(body(1)) && /4\.27/.test(body(1)) && /Le Chatelier/i.test(body(1)) && /Le Chatelier/i.test(body(2)) && /Henderson/i.test(Q.STAGES[4].briefing.body) && /Henderson/i.test(body(4)) && /5\.22/.test(body(4)) && /4\.44/.test(body(5)) && /4\.74/.test(body(6)) && /9\.26/.test(body(7)), 'a reward or briefing misses its figure or principle');
  const story = QUEST_STORY['unit09/q7-buffer'];
  holds(/9\.26/.test(story.beats[3].say), 'Vess does not give the 9.26 the bench read');
  for (const b of story.beats) try { paintScene(story.scene, stub(), 1280, 720, b.to, 0); } catch (e) { no(`the story scene throws at ${b.to}: ${e.message}`); }
  ok('q7-buffer rewards and story: the figures printed are the ones worked by hand');
  return bad;
}
