/**
 * kettle-q10-formula-checks.mjs — what `verify:learn` holds Kettle's q10-formula to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper from the masses on the table, never the code under test. Each formula is also refused
 * in every other ratio of small whole numbers, so no wrong formula can pass.
 */

const METHOD = /\b(divide|multiply|coefficients?|limiting|excess|theoretical|convert|subtract)\b/i;

export async function check() {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q10-formula.js');
  const { burnMasses } = await import('../../src/learn/table/kits/pot-weigh.js');
  const near = (what, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) bad.push(`${what}: got ${got}, worked by hand ${want}`); };
  const C = q.CHECKS;

  // Stage 1: C10H8 is 128.16 g/mol, so 1.282 g is 0.01000 mol: 0.1000 mol of CO2 and 0.0400 mol of H2O.
  const tar = burnMasses(C.TAR.formula, C.TAR.grams); near('stage 1 CO2', tar.co2, 4.402, 0.001); near('stage 1 H2O', tar.h2o, 0.721, 0.001);
  // Stage 2: H2C2O4 is 90.04 g/mol, so 0.900 g gives 0.0200 mol of CO2 and 0.0100 mol of H2O.
  const acid = burnMasses(C.ACID.formula, C.ACID.grams); near('stage 2 CO2', acid.co2, 0.88, 0.001); near('stage 2 H2O', acid.h2o, 0.18, 0.001);
  near('stage 3', C.GAS.g / (0.098 / 24.5), 58.12, 0.3);                         // C4H10
  near('stage 4', ((C.GREEN.wet - C.GREEN.dry) / 18.02) / (C.GREEN.dry / 151.91), 7, 0.02);
  near('stage 5', C.CHLORIDE.g / (C.CHLORIDE.agcl / 143.32 / 2) - 70.9, 40.08, 0.2);   // calcium
  near('stage 6, red', (C.COPPER.A.metal / 63.55) / ((C.COPPER.A.oxide - C.COPPER.A.metal) / 16), 2, 0.01);
  near('stage 6, black', (C.COPPER.B.metal / 63.55) / ((C.COPPER.B.oxide - C.COPPER.B.metal) / 16), 1, 0.01);
  near('stage 7', C.FLUX_PCT, 80.05, 0.1);                                        // 0.880 / 44.01 x 100.09 / 2.500
  near('stage 8', ((C.DUST.oxide - C.DUST.metal) / 16) / (C.DUST.metal / 55.85), 4 / 3, 0.005);

  const right = { 0: '5,4', 1: '1,1,2', 2: '4,10', 7: '3,4' };
  for (const [i, want] of Object.entries(right)) {
    const st = q.STAGES[i]; const els = want.split(',').length; const top = i === '2' ? 10 : 6;
    const runs = q.SOLUTIONS[i].filter(a => a.setDial?.fixture !== 'f'); const names = q.SOLUTIONS[i].filter(a => a.setDial?.fixture === 'f').map(a => a.setDial.dial);
    const walk = n => {
      if (n.length < els) { for (let k = 1; k <= top; k++) walk([...n, k]); return; }
      const ok = st.check(q.stateFor(+i, [...runs, ...n.map((k, j) => ({ setDial: { fixture: 'f', dial: names[j], value: k } }))])).ok;
      if (ok !== (n.join() === want)) bad.push(`stage ${+i + 1}: ${n.join()} is ${ok ? 'accepted' : 'refused'}`);
    };
    walk([]);
  }

  q.STAGES.forEach((st, i) => { if (st.check(q.stateFor(i, {})).ok) bad.push(`stage ${i + 1}: a blank bench passes`); });
  q.MISSES.forEach((script, i) => {
    const r = q.STAGES[i].check(q.stateFor(i, script));
    if (r.ok || r.notYet) bad.push(`stage ${i + 1}: the miss is not refused as wrong`);
    else if (!r.msg) bad.push(`stage ${i + 1}: the miss has no reason`);
    else if (METHOD.test(r.msg)) bad.push(`stage ${i + 1}: a refusal gives the method ("${r.msg}")`);
  });
  return bad;
}
