/**
 * brinewire-q2-checks.mjs — hand-worked checks for Bench 2 (`q2-activity`: Balancing Redox in Acid & Base).
 *
 *   Zn -> Zn²⁺ + 2 e⁻;   Cu²⁺ + 2 e⁻ -> Cu
 *   2 Al + 3 Cu²⁺ -> 2 Al³⁺ + 3 Cu (6 e⁻ emitted = 6 e⁻ absorbed)
 *   NO₃⁻ + 4 H⁺ + 3 e⁻ -> NO + 2 H₂O
 *   MnO₄⁻ + 8 H⁺ + 5 e⁻ -> Mn²⁺ + 4 H₂O
 *   MnO₄⁻ + 8 H⁺ + 5 Fe²⁺ -> Mn²⁺ + 4 H₂O + 5 Fe³⁺ (charge +17 each side)
 *   MnO₄⁻ + 2 H₂O + 3 e⁻ -> MnO₂ + 4 OH⁻ (charge −4 each side)
 *   ClO⁻ + H₂O + 2 e⁻ -> Cl⁻ + 2 OH⁻ (charge −3 each side)
 */

import { installUiStub } from './ui-stub.mjs';
import { makeCtx } from './ctx-stub.mjs';

export async function checkBrinewireQ2({ ok, fail }) {
  let bad = 0;
  const no = msg => { bad++; fail(`q2-activity ${msg}`); };
  const holds = (cond, label) => { if (!cond) no(label); };
  const same = (got, want, label) => { if (JSON.stringify(got) !== JSON.stringify(want)) no(`${label}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };

  installUiStub();
  const Q = await import('../../src/learn/quests/unit10/q2-activity.js');
  await import('../../src/learn/table/kits/cell.js');
  const R = await import('../../src/learn/table/kits/cell-registry.js');
  const L = await import('../../src/learn/table/kits/cell-ledger.js');
  const X = await import('../../src/learn/engine/celldata-q1.js');
  const { QUEST_STORY } = await import('../../src/story/quest-story.js');
  const { BRINEWIRE_Q2_SCENES } = await import('../../src/ui/story-scenes-brinewire-q2-activity.js');
  const { default: bank } = await import('../../src/learn/bank/unit10/q2-activity.json', { with: { type: 'json' } });
  const run = (i, script) => Q.STAGES[i].check(Q.stateFor(i, script));
  const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });

  /* ---- planners for acid and base half-reactions ---- */
  same([X.HALF.zn().eRight, X.HALF.cu().eLeft, X.HALF.al().eRight, X.HALF.fe().eRight], [2, 2, 3, 1], 'simple halves');
  const no3 = X.HALF.no3();
  same([no3.left['H+'], no3.right.H2O, no3.eLeft], [4, 2, 3], 'nitrate in acid');
  const mn = X.HALF.mn();
  same([mn.left['H+'], mn.right.H2O, mn.eLeft], [8, 4, 5], 'permanganate in acid');
  const mnB = X.HALF.mnBase();
  same([mnB.left.H2O, mnB.right['OH-'], mnB.eLeft], [2, 4, 3], 'permanganate in base');
  const cloB = X.HALF.cloBase();
  same([cloB.left.H2O, cloB.right['OH-'], cloB.eLeft], [1, 2, 2], 'hypochlorite in base');
  const o2 = X.overall(X.HALF.fe(), 5, mn, 1);
  same([o2.charge.left, o2.charge.right], [17, 17], 'MnO₄⁻ + 5 Fe²⁺ overall charge');
  ok('q2-activity planners: every acid and base half-reaction agrees with hand-worked values');

  /* ---- Kettle-style ledger painter: no dials visible, draws reaction arrow, Reactants/Products, zero NaN ---- */
  const paint = (f, state) => {
    const ctx = makeCtx(900, 600);
    const h = R.fixtureHandler(f.kind);
    h.paint(ctx, f, state, { X: v => v, Y: v => v, sc: 1, lay: { box: { x0: 0, y0: 0 } } });
    return ctx.stats;
  };
  for (let i = 0; i < Q.STAGES.length; i++) {
    const t = Q.stateFor(i, []).table;
    for (const f of Object.values(t.fixtures)) {
      if (f.kind === 'cellledger') {
        const visibleDials = Object.keys(f.dials).filter(d => !f.props.hidden?.includes(d));
        holds(visibleDials.length === 0, `stage ${i + 1} ${f.id} still shows visible dials`);
        const s = paint(f, t);
        holds(s.nan === 0, `stage ${i + 1} ${f.id} paints NaN`);
        holds(s.text.includes('→') || s.text.some(tx => tx.includes('→')), `stage ${i + 1} ${f.id} does not draw a reaction arrow`);
        holds(!s.text.includes('Left') && !s.text.includes('Right'), `stage ${i + 1} ${f.id} still prints Left/Right instead of Reactants/Products`);
      }
    }
  }
  const t2 = Q.stateFor(2, Q.SOLUTIONS[2]).table;
  same([L.tallyRead(t2, 'tl').given, L.tallyRead(t2, 'tl').taken], [6, 6], 'stage 3 tally');
  ok('q2-activity Kettle-style boards: zero dials, full drawn reactions, Reactants/Products counts');

  /* ---- grading ---- */
  Q.STAGES.forEach((st, i) => {
    holds(run(i, Q.SOLUTIONS[i]).ok, `stage ${i + 1} refuses its own solution`);
    if (Q.MISSES[i].length) {
      const m = run(i, Q.MISSES[i]);
      holds(!m.ok && !m.notYet && Boolean(m.msg), `stage ${i + 1} accepts its miss or gives no message`);
    }
  });
  holds(run(0, []).notYet && run(0, Q.SOLUTIONS[0]).ok, 'stage 1 predict waits and accepts guess');
  holds(run(1, []).notYet && run(3, []).notYet && run(5, []).notYet && run(7, []).notYet && run(8, []).notYet, 'untouched balance stages wait for input');
  holds(/O row reads 4 on reactants and 0 on products/.test(run(5, [dial('hm', 'eL', 5)]).msg), 'stage 6 miss names unbalanced O row');
  ok('q2-activity grading: all 9 stages pass solutions and refuse misses cleanly');

  /* ---- story & bank ---- */
  const story = QUEST_STORY['unit10/q2-activity'];
  const beats = JSON.stringify(story.beats);
  for (const w of ['6 electrons emitted', '+17', 'OH⁻']) holds(beats.includes(w), `story missing "${w}"`);
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const ctx = makeCtx(960, 540);
    BRINEWIRE_Q2_SCENES['dip-order'](ctx, 960, 540, t);
    holds(ctx.stats.nan === 0, `story scene paints NaN at t = ${t.toFixed(2)}`);
  }
  holds(bank.problems.length === 2 && bank.worked.steps.filter(s => s.kind === 'number').every(s => Math.abs(eval(s.calc) - s.answer) <= s.tol), 'bank worked arithmetic');
  ok('q2-activity story and bank: verified');

  if (!bad) ok('Brinewire q2-activity: all checks passed');
  return bad;
}
