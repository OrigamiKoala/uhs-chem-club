/**
 * brinewire-q3-checks.mjs — hand-worked checks for Bench 3 (`q3-galvanic`: Activity Series & Galvanic Cells).
 *
 *   Activity series (3D dip beakers): Zn −0.76, Fe −0.44, Pb −0.126, Cu +0.34, Ag +0.80 V
 *     Ag⁺ coats both Zn and Cu; rank of [cu, zn, pb, fe] is [zn, fe, pb, cu]; Cu stays unchanged in Zn²⁺
 *   Galvanic cell: Zn|Cu loop current 0.50 A; wire-only drops to 0 at 3 s; salt bridge holds 0.50 A to 10 s;
 *     anode = Zn (atoms 6->4, Zn²⁺ 8->10), cathode = Cu (atoms 6->8, Cu²⁺ 8->6);
 *     negative bridge ions move toward anode; cell notation = Zn | Zn²⁺ || Cu²⁺ | Cu
 */

import { installUiStub } from './ui-stub.mjs';

export async function checkBrinewireQ3({ ok, fail }) {
  let bad = 0;
  const no = msg => { bad++; fail(`q3-galvanic ${msg}`); };
  const near = (got, want, tol, label) => { if (Math.abs(got - want) <= tol) return; no(`${label}: got ${got}, expected ${want}`); };
  const holds = (cond, label) => { if (!cond) no(label); };
  const same = (got, want, label) => { if (JSON.stringify(got) !== JSON.stringify(want)) no(`${label}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };

  installUiStub();
  const Q = await import('../../src/learn/quests/unit10/q3-galvanic.js');
  const A = await import('../../src/learn/engine/celldata-q2-activity.js');
  const G = await import('../../src/learn/engine/celldata-galvanic.js');
  const K = await import('../../src/learn/table/kits/cell-galv.js');
  const Dip = await import('../../src/learn/table/kits/cell-dip.js');
  const { QUEST_STORY } = await import('../../src/story/quest-story.js');
  const run = (i, script) => Q.STAGES[i].check(Q.stateFor(i, script));
  const put = (piece, to) => ({ place: { piece, to } });
  const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
  const go = fixture => ({ run: fixture });

  /* ---- planners ---- */
  same(Q.CHECKS.S1_ANSWER, 'ag', 'stage 1 answer');
  same(Q.CHECKS.S2_WANT, ['zn', 'fe', 'pb', 'cu'], 'stage 2 order');
  holds(A.coated('zn', 'cu') && !A.coated('cu', 'zn'), 'one-way displacement');
  near(G.loopCurrent('zn', 'cu'), 0.5, 1e-9, 'Zn|Cu loop current');
  holds(G.stopSecond(G.currentTrace(0.5, 'none')) === 3, 'wire-only stops at 3 s');
  holds(G.stopSecond(G.currentTrace(0.5, 'bridge')) === null, 'salt bridge sustains current');
  const c = G.windowCounts('zn', 'cu', { ran: true });
  holds(c.left.metal === 10 && c.right.metal === 6 && c.left.atoms === 4 && c.right.atoms === 8, 'window counts');
  holds(G.notationText('zn', 'cu') === 'Zn | Zn²⁺ || Cu²⁺ | Cu', 'cell notation');
  ok('q3-galvanic planners: activity series and galvanic cell figures agree with hand-worked values');

  /* ---- instruments & direct beaker selection ---- */
  const t1 = Q.stateFor(0, [put('s-zn', 'slot:dip.b2'), dial('dip', 'pick', 3)]).table;
  holds(Dip.triedIn(t1, 'dip', 'b2', 'zn')?.coats.join() === 'ag', 'zinc strip leaves silver coating mark');
  holds(t1.fixtures.dip.dials.pick.value === 3, 'direct beaker tap sets dip.pick');
  const tt = Q.stateFor(4, [put('tube', 'slot:rig.link'), go('rig')]).table;
  near(K.galvRead(tt, 'rig').I, 0.5, 1e-9, 'salt tube holds 0.50 A');
  ok('q3-galvanic instruments: 3D dip beakers and galvanic cell work through real actions');

  /* ---- grading ---- */
  Q.STAGES.forEach((st, i) => {
    holds(run(i, Q.SOLUTIONS[i]).ok, `stage ${i + 1} refuses its own solution`);
    if (Q.MISSES[i].length) {
      const m = run(i, Q.MISSES[i]);
      holds(!m.ok && !m.notYet && Boolean(m.msg), `stage ${i + 1} accepts its miss or gives no message`);
    }
  });
  holds(run(0, []).notYet && run(4, []).notYet && run(5, []).notYet && run(6, []).notYet, 'stages wait for input');
  holds(run(7, ['k0', 'k5', 'k2', 'k3', 'k4', 'k1', 'k6'].map((id, i) => put(id, `rail:${i}`))).ok, 'stage 8 treats both single bars identically');
  ok('q3-galvanic grading: all 8 stages pass solutions and refuse misses cleanly');

  /* ---- story ---- */
  const story = JSON.stringify(QUEST_STORY['unit10/q3-galvanic'].beats);
  for (const n of ['0.50 A', '3 s', '10 s', 'Zn²⁺ rose from 8 to 10', 'Cu²⁺ fell from 8 to 6', '4 electrons', 'Zn | Zn²⁺ || Cu²⁺ | Cu']) {
    holds(story.includes(n), `story missing "${n}"`);
  }
  ok('q3-galvanic story: every number Vess quotes matches planners');

  if (!bad) ok('Brinewire q3-galvanic: all checks passed');
  return bad;
}
