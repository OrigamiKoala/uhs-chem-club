/**
 * brinewire-q1-checks.mjs — hand-worked checks for Bench 1 (`q1-halves`: Oxidation Numbers & Redox).
 *
 *   oxidation numbers (O = −2, H = +1, pure element = 0, sum = overall charge):
 *     CO₂: C + 2(−2) = 0 -> C = +4
 *     SO₄²⁻: S + 4(−2) = −2 -> S = +6
 *     MnO₄⁻: Mn + 4(−2) = −1 -> Mn = +7
 *     Zn 0 -> Zn²⁺ +2;  Cu²⁺ +2 -> Cu 0;  Mg 0 -> Mg²⁺ +2;  Fe²⁺ +2 -> Fe 0
 *   reactions A–D: A (Zn + CuSO₄) redox; B (AgNO₃ + NaCl) not redox; C (Mg + 2 HCl) redox; D (NaOH + HCl) not redox
 */

import { installUiStub } from './ui-stub.mjs';
import { makeCtx } from './ctx-stub.mjs';

export async function checkBrinewireQ1({ ok, fail }) {
  let bad = 0;
  const no = msg => { bad++; fail(`q1-halves ${msg}`); };
  const holds = (cond, label) => { if (!cond) no(label); };
  const same = (got, want, label) => { if (JSON.stringify(got) !== JSON.stringify(want)) no(`${label}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };

  installUiStub();
  const Q = await import('../../src/learn/quests/unit10/q1-halves.js');
  await import('../../src/learn/table/kits/cell.js');
  const R = await import('../../src/learn/table/kits/cell-registry.js');
  const D = await import('../../src/learn/engine/celldata.js');
  const X = await import('../../src/learn/engine/celldata-q1.js');
  const { QUEST_STORY } = await import('../../src/story/quest-story.js');
  const { BRINEWIRE_Q1_SCENES } = await import('../../src/ui/story-scenes-brinewire-q1.js');
  const run = (i, script) => Q.STAGES[i].check(Q.stateFor(i, script));
  const put = (piece, to) => ({ place: { piece, to } });
  const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
  const typed = (entry, value) => ({ type: { entry, value: String(value) } });

  /* ---- oxidation numbers against values worked by hand ---- */
  const ox = [
    ['CO2', 'C', 4], ['CO2', 'O', -2], ['SO4', 'S', 6], ['MnO4', 'Mn', 7], ['MnO2', 'Mn', 4],
    ['NO3', 'N', 5], ['NO', 'N', 2], ['ClO-', 'Cl', 1], ['Cl-', 'Cl', -1],
    ['Zn', 'Zn', 0], ['Zn2+', 'Zn', 2], ['Cu2+', 'Cu', 2], ['Cu', 'Cu', 0],
    ['Mg', 'Mg', 0], ['Mg2+', 'Mg', 2], ['Fe2+', 'Fe', 2], ['Fe3+', 'Fe', 3]
  ];
  for (const [sp, el, n] of ox) same(D.oxNumber(sp, el), n, `oxidation number of ${el} in ${sp}`);
  same(['a', 'b', 'c', 'd'].map(id => X.isRedox(id)), [true, false, true, false], 'stage 8 redox flags');
  ok('q1-halves oxidation numbers: every species used agrees with values worked by hand');

  /* ---- painters: micro viewer and pick grid render cleanly with zero NaN ---- */
  const paint = (f, state) => {
    const ctx = makeCtx(900, 600);
    const h = R.fixtureHandler(f.kind);
    h.paint(ctx, f, state, { X: v => v, Y: v => v, sc: 1, lay: { box: { x0: 0, y0: 0 } } });
    return ctx.stats;
  };
  for (const idx of [0, 1, 2, 3, 5, 6, 7]) {
    const st = Q.stateFor(idx, []).table;
    for (const f of Object.values(st.fixtures)) {
      const h = R.fixtureHandler(f.kind);
      if (!h?.paint) continue;
      const res = paint(f, st);
      holds(res.nan === 0, `stage ${idx + 1} fixture ${f.id} painted NaN`);
    }
  }
  const agentsSt = Q.stateFor(5, []).table;
  const agPaint = paint(agentsSt.fixtures.micro, agentsSt);
  for (const lbl of ['Loses electrons', 'Is oxidized', 'Reducing agent', 'Gains electrons', 'Is reduced', 'Oxidizing agent']) {
    holds(agPaint.text.includes(lbl), `stage 6 agents diagram missing "${lbl}"`);
  }
  ok('q1-halves painters: microscopic viewer, agents diagram, and selector grids paint cleanly');

  /* ---- every stage passes its solution and refuses its miss ---- */
  Q.STAGES.forEach((st, i) => {
    holds(run(i, Q.SOLUTIONS[i]).ok, `stage ${i + 1} refuses its own solution`);
    if (Q.MISSES[i].length) {
      const r = run(i, Q.MISSES[i]);
      holds(!r.ok && !r.notYet && Boolean(r.msg), `stage ${i + 1} accepts its miss or gives no message`);
    }
  });
  holds(run(1, [typed('ox', '+4')]).ok && !run(1, [typed('ox', '-4')]).ok, 'stage 2 CO₂ grading');
  holds(run(2, [typed('ox', '+7')]).ok && !run(2, [typed('ox', '8')]).ok, 'stage 3 MnO₄⁻ grading');
  holds(run(3, []).notYet && run(7, []).notYet, 'stages 4 and 8 wait for a selection');
  holds(!run(7, [dial('pick', 'c2', 1)]).ok && /Reaction A/.test(run(7, [dial('pick', 'c2', 1)]).msg), 'stage 8 partial miss names missing reaction');
  ok('q1-halves grading: every stage passes its solution and refuses slips with specific readings');

  /* ---- Vess debrief carries OIL RIG and the agents diagram ---- */
  const story = QUEST_STORY['unit10/q1-halves'];
  const beats = JSON.stringify(story.beats);
  for (const w of ['OIL RIG', '+4', '+7', 'reducing agent', 'oxidizing agent']) holds(beats.includes(w), `story is missing "${w}"`);
  const paintScene = t => { const ctx = makeCtx(960, 540); BRINEWIRE_Q1_SCENES['half-join'](ctx, 960, 540, t); return ctx.stats; };
  const s3 = paintScene(0.68);
  for (const w of ['Loses electrons', 'Is oxidized', 'Reducing agent', 'Gains electrons', 'Is reduced', 'Oxidizing agent']) {
    holds(s3.text.includes(w), `debrief beat 3 agents diagram missing "${w}"`);
  }
  for (let t = 0; t <= 1.0001; t += 0.05) holds(paintScene(t).nan === 0, `story scene paints NaN at t = ${t.toFixed(2)}`);
  holds(Math.abs(story.beats.at(-1).to - 0.94) < 1e-9 && typeof story.pin === 'string' && story.pin.length > 0, 'story ends at 0.94 with a Case Pin');
  ok('q1-halves story: OIL RIG and agent electron-transfer diagram verified');

  /* ---- the bank ---- */
  const bank = (await import('../../src/learn/bank/unit10/q1-halves.json', { with: { type: 'json' } })).default;
  same(bank.problems.map(p => p.id), ['q1-halves#b1', 'q1-halves#b2'], 'bank ids');
  holds(bank.problems[1].options.find(o => o.id === bank.problems[1].answer).label === `+${D.oxNumber('MnO4', 'Mn')}`, 'bank b2 answer is +7');
  holds(bank.worked.id === 'q1-halves#w' && bank.worked.steps.length === 6, 'worked problem shape');
  ok('q1-halves bank: verified');

  if (!bad) ok('Brinewire q1-halves: all checks passed');
  return bad;
}
