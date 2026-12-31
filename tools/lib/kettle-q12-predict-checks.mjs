/**
 * kettle-q12-predict-checks.mjs — what `verify:learn` holds Kettle's q12-predict to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper from the solubility rules, the list of strong acids and the activity series, never
 * the code under test. Every vessel's particles are counted before and after: atoms and charge are kept.
 */

const METHOD = /\b(moles|divide|multiply|coefficients?|limiting|excess|theoretical|ratio|convert|rule|rules)\b/i;

export async function check() {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q12-predict.js');
  const { caseProblems, netOf } = await import('../../src/learn/table/kits/pot-predict.js');
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, worked by hand ${JSON.stringify(want)}`); };
  const C = q.CHECKS;

  for (const list of [C.ACIDS, C.WORDS, C.MARBLE, C.STRIPS, C.METHANOL, C.HOT]) for (const c of list) for (const m of caseProblems(c)) bad.push(`a vessel does not keep its atoms: ${m}`);

  // Stage 1: CaCO3 is a solid; MgCl2 and K2SO4 both dissolve; HBr with NaOH makes water; Cu(OH)2 is a solid.
  same('stage 1', C.PAIR_CARDS.map(c => c.is), ['solid', 'none', 'water', 'solid']);
  // Stage 2: three 2+ and two 3- cancel: Ca3(PO4)2.
  same('stage 2', C.UNIT, { Ca: 3, PO4: 2 });
  // Stage 3: nitric acid gives H+ + OH-; acetic acid stays whole.
  same('nitric acid', netOf(C.ACIDS[0]), { used: { 'H+': 1, 'OH-': 1 }, made: { H2O: 1 } });
  same('acetic acid', netOf(C.ACIDS[1]), { used: { CH3COOH: 1, 'OH-': 1 }, made: { 'CH3COO-': 1, H2O: 1 } });
  same('stage 4', netOf(C.WORDS[0]), { used: { 'H+': 1, 'F-': 1 }, made: { HF: 1 } });
  same('stage 5', netOf(C.MARBLE[0]), { used: { 'H+': 2, CaCO3: 1 }, made: { CO2: 1, 'Ca 2+': 1, H2O: 1 } });
  // Stage 6: Zn is above Cu, Cu below Zn, Al above Ag, Fe below Mg.
  same('stage 6', C.STRIP_CARDS.map(c => c.is), ['yes', 'no', 'yes', 'no']);
  C.STRIPS.forEach((s, i) => same(`strip ${s.name} in the vessel`, Object.keys(netOf(s).used).length > 0, C.STRIP_CARDS[i].is === 'yes'));
  // Stage 7: 2 CH3OH + 3 O2 -> 2 CO2 + 4 H2O, so 12 mol needs 18 mol; four molecules in the vessel use exactly six.
  same('stage 7', C.answers.oxygen, 18);
  same('stage 7, the run that comes out even', C.METHANOL.filter(m => m.left === 0 && m.spare === 0).map(m => m.oxygen), [6]);
  same('stage 8', C.HOT_SLOTS.map(s => s.f), ['MgO', 'CO2', 'Mg3N2']);
  same('stage 9', C.LAST.map(p => p.card), ['cPbSO4', 'cH2', 'cNone', 'cNH4', 'cAlCl3', 'cBurn']);

  q.STAGES.forEach((st, i) => { if (st.check(q.stateFor(i, {})).ok) bad.push(`stage ${i + 1}: a blank bench passes`); });
  q.MISSES.forEach((script, i) => {
    if (!script.length) return;
    const r = q.STAGES[i].check(q.stateFor(i, script));
    if (r.ok) bad.push(`stage ${i + 1}: the miss passes`);
    else if (!r.msg) bad.push(`stage ${i + 1}: the miss has no reason`);
    else if (METHOD.test(r.msg)) bad.push(`stage ${i + 1}: a refusal gives the method ("${r.msg}")`);
  });
  return bad;
}
