/**
 * verdigris-q8-checks.mjs — hand-worked checks for q8-capacity (pKa and Buffer Capacity). Every expected value was worked on paper, never by the
 * code under test. pKa(acetic acid) = -log 1.8e-5 = 4.74473. One molecule drawn is 0.010 mol, the flask 100 mL, one press 0.010 mol in 10 mL.
 *
 *   fraction as HA = 1/(1 + 10^(pH - pKa)):  acetic acid pH 3: 1/(1 + 0.01800) = 0.9823 -> 98 %;  pH 6: 1/(1 + 18.00) = 0.0526 -> 5 %
 *   methyl red (pKa 5.1):  pH 4.5: 0.7992 -> 80;  pH 5.0: 0.5575 -> 56;  pH 5.5: 0.2847 -> 28
 *   the sealed acids at pH 4.5:  X (HF, pKa 3.1675) 0.0444 -> 4;  Y (acetic) 0.6372 -> 64;  Z (HCN, pKa 9.3098) -> 100
 *   two pours into 1 : 1:  the acetate is gone and 0.010 mol of H₃O⁺ is left in 0.120 L = 0.0833 M: pH 1.08
 *   two pours into 3 : 3:  5 acid, 1 acetate: pKa + log(1/5) = 4.046 -> 4.05
 *   the tank: 0.30 M x 2.0 L = 0.60 mol of acetate
 *   one pour into 6 molecules:  3:3 -> 4:2: 4.7447 -> 4.4437 (0.30);  4:2 -> 5:1: 4.4437 -> 4.0458 (0.40);
 *     5:1 -> 6:0: 4.0458 -> 0.060 mol acetic acid in 0.110 L = 0.545 M, x = 3.12e-3, pH 2.505 (1.54)
 *   one OH⁻ takes one H⁺, so 2 H₃O⁺ free one Mg²⁺ from Mg(OH)₂;  Cl⁻ takes none
 */

import { installUiStub, stub } from './ui-stub.mjs';

export async function checkVerdigrisQ8({ ok, fail }) {
  let bad = 0;
  const no = msg => { bad++; fail(`q8-capacity ${msg}`); };
  const near = (got, want, tol, label) => { if (!(Math.abs(got - want) <= tol)) no(`${label}: got ${got}, expected ${want}`); };
  const holds = (cond, label) => { if (!cond) no(label); };

  installUiStub();
  const P = await import('../../src/learn/engine/phdata.js');
  const { stripRead, mixRead } = await import('../../src/learn/table/kits/ph.js');
  const { solidAfter } = await import('../../src/learn/table/kits/ph-solid.js');
  const Q = await import('../../src/learn/quests/unit09/q8-capacity.js');
  const { QUEST_STORY } = await import('../../src/story/quest-story.js');
  const { paintScene } = await import('../../src/ui/story-scenes.js');
  const run = (i, script) => Q.STAGES[i].check(Q.stateFor(i, script));
  const dial = v => ({ setDial: { fixture: 'st', dial: 'ph', value: v } });
  const pick = id => ({ place: { piece: id, to: 'slot:pick' } });
  const pour = f => ({ run: f });
  const read = (i, id, n) => mixRead(Q.stateFor(i, Array.from({ length: n }, () => pour(id))).table, id);

  /* ---- the strip ---- */
  const C = Q.CHECKS; const pKa = -Math.log10(1.8e-5);
  near(P.fractions(pKa, 3).HA, 0.9823, 0.0002, 'acetic acid at pH 3'); near(P.fractions(pKa, 6).HA, 0.0526, 0.0002, 'acetic acid at pH 6');
  near(P.fractions(5.1, 4.5).HA, 0.7992, 0.0002, 'methyl red at 4.5'); near(P.fractions(5.1, 5.0).HA, 0.5575, 0.0002, 'methyl red at 5.0'); near(P.fractions(5.1, 5.5).HA, 0.2847, 0.0002, 'methyl red at 5.5');
  holds(C.pct(C.ACETIC, 3).join() === '98,2' && C.pct(C.ACETIC, 6).join() === '5,95', 'the acetic acid percentages are not 98/2 and 5/95');
  holds(C.SEALED.map(a => C.pct(a, 4.5)[0]).join() === '4,64,100', 'the sealed acids at pH 4.5 are not 4, 64 and 100 percent acid form');
  const r1 = stripRead(Q.stateFor(1, [dial(3)]).table, 'st');
  holds(r1.pH === 3 && r1.pctHA === 98, 'the strip at pH 3 does not read 98');
  ok('q8-capacity strip: every percentage agrees with 1/(1 + 10^(pH - pKa)) worked by hand');

  /* ---- the flasks ---- */
  near(read(3, 'fd', 2).pH, 1.079, 0.005, '0.10 M after two pours'); near(read(3, 'fc', 2).pH, 4.046, 0.005, '0.30 M after two pours');
  near(read(5, 'r1', 1).pH, 4.444, 0.005, '1:1 after a pour'); near(read(5, 'r2', 1).pH, 4.046, 0.005, '2:1 after a pour'); near(read(5, 'r3', 1).pH, 2.505, 0.01, '5:1 after a pour');
  near(C.TANK_MOL, 0.60, 1e-9, 'the tank');
  holds(read(4, 'f1', 3).A === 0 && read(4, 'f1', 2).A === 1, 'three pours do not use up three acetate');
  for (let n = 1; n <= 4; n++) { const a = solidAfter({ salt: 'AgCl', basic: false, n }); const a0 = solidAfter({ salt: 'AgCl', basic: false, n: 0 }); holds(a.left === a0.left && a.freed === 0, `AgCl dissolves after ${n} pours`); }
  { const m0 = solidAfter({ salt: 'Mg_OH_2', basic: true, n: 0 }); const m1 = solidAfter({ salt: 'Mg_OH_2', basic: true, n: 1 }); holds(m1.left < m0.left && m1.freed === m0.left - m1.left, 'Mg(OH)2 does not dissolve as its hydroxide is taken'); }
  ok('q8-capacity flasks and solids: every reading and count agrees with the values worked by hand');

  /* ---- every stage ---- */
  Q.STAGES.forEach((st, i) => {
    holds(run(i, Q.SOLUTIONS[i]).ok, `stage ${i + 1} refuses its solution`);
    const b = run(i, []); holds(!b.ok && b.notYet, `stage ${i + 1} does not wait on a blank table`);
  });
  const lead = i => Q.SOLUTIONS[i].slice(0, -1);
  const typed = (i, entry, v) => [...lead(i), { type: { entry, value: v } }];
  const others = (i, right) => Q.STAGES[i].choice.options.filter(id => id !== right).map(id => [...lead(i), pick(id)]);
  const LEAKS = { 1: /pKa|p\}K/i, 2: /pKa|p\}K|half of/i, 3: /capacity|more concentrated/i, 5: /near equal|equal amounts/i, 6: /pKa|p\}K|closest/i, 7: /conjugate/i };
  const slips = {
    1: others(1, 'p-right'), 2: ['5.5', '4.5', '7', '12'].map(v => typed(2, 'pka', v)), 3: others(3, 'p-strong'),
    4: ['0.03', '0.3', '3', '0.06', '6'].map(v => typed(4, 'n', v)), 5: others(5, 'p-r1'), 6: others(6, 'p-y'), 7: others(7, 'p-mg')
  };
  for (const [i, scripts] of Object.entries(slips)) {
    holds(scripts.length > 1, `stage ${Number(i) + 1} has no slips to try`);
    for (const s of scripts) {
      const r = run(Number(i), s); const what = JSON.stringify(s.at(-1));
      if (r.ok) no(`stage ${Number(i) + 1} accepts ${what}`);
      else if (!r.msg || r.msg.length < 15) no(`stage ${Number(i) + 1} refuses ${what} without a reason`);
      else if (LEAKS[i]?.test(r.msg)) no(`stage ${Number(i) + 1}: a refusal carries the rule: "${r.msg}"`);
    }
  }
  for (const v of ['5.1', '5.0', '5.2']) holds(run(2, typed(2, 'pka', v)).ok, `stage 3 refused ${v}`);
  for (const v of ['0.60', '0.6', '.6']) holds(run(4, typed(4, 'n', v)).ok, `stage 5 refused ${v}`);
  ok('q8-capacity stages: every solution passes, every slip is refused for a reason that leaves the rule to the player');

  /* ---- rewards and story ---- */
  const body = i => Q.STAGES[i].reward.body;
  holds(/4\.74/.test(body(1)) && /5\.1/.test(body(2)) && /1\.08/.test(body(3)) && /4\.05/.test(body(3)) && /0\.60/.test(body(4)) && /0\.30/.test(body(5)) && /0\.40/.test(body(5)) && /1\.54/.test(body(5)) && /64%/.test(body(6)) && /36%/.test(body(6)), 'a reward misses its figure');
  const story = QUEST_STORY['unit09/q8-capacity'];
  holds(/0\.60/.test(story.pin), 'the Case Pin does not give the 0.60 mol the tank can take');
  for (const b of story.beats) try { paintScene(story.scene, stub(), 1280, 720, b.to, 0); } catch (e) { no(`the story scene throws at ${b.to}: ${e.message}`); }
  ok('q8-capacity rewards and story: the figures printed are the ones worked by hand');
  return bad;
}
