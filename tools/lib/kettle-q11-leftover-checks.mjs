/**
 * kettle-q11-leftover-checks.mjs — what `verify:learn` holds Kettle's q11-leftover to (loaded by `kettle-learn-checks.mjs`).
 *
 * Every expected value is a literal worked on paper from the volumes, molarities and masses on the table, never the code under test.
 */

const METHOD = /\b(divide|multiply|coefficients?|limiting|excess|theoretical|convert|subtract)\b/i;

export async function check() {
  const bad = [];
  const q = await import('../../src/learn/quests/unit07/q11-leftover.js');
  const { caseProblems } = await import('../../src/learn/table/kits/pot-predict.js');
  const { bendMass } = await import('../../src/learn/table/kits/pot-weigh.js');
  const near = (what, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) bad.push(`${what}: got ${got}, worked by hand ${want}`); };
  const C = q.CHECKS;

  for (const v of C.VESSELS) for (const m of caseProblems(v)) bad.push(`a vessel does not keep its atoms: ${m}`);
  near('stage 1', C.NA_M, 0.1, 1e-9);                 // 0.0300 mol in 0.3000 L
  near('stage 2', C.CL_M, 0.4, 1e-9);                 // 0.10 + 0.40 + 0.30 mol in 2.00 L
  near('stage 3', C.CU_LEFT, 0.05, 1e-9);             // 0.030 - 0.020 mol in 0.2000 L
  near('stage 4', C.GRAV_M, 0.02, 0.0001);            // 0.488 / 97.566 / 0.2500
  const ways = { A: 'low', B: 'high', C: 'high', D: 'high', E: 'right' };
  for (const f of C.FAULTS) {
    if (f.way !== ways[f.name]) bad.push(`mistake ${f.name} is filed ${f.way}, should be ${ways[f.name]}`);
    const shown = Math.sign(Math.round((C.gravM(0.488 + f.extra) - C.gravM(0.488)) * 1e4)); const want = { low: -1, right: 0, high: 1 }[f.way];
    if (shown !== want) bad.push(`mistake ${f.name}: the balance shows it going the wrong way`);
  }
  near('stage 6, solid at the bend', bendMass({ bendMl: C.BEND.mL, perMl: C.BEND_G }, 50), 0.6005, 0.001);   // 0.00600 mol of CaCO3
  near('stage 6', C.BEND_ANS, 0.12, 1e-9);            // 0.0300 x 0.200 / 0.0500
  near('stage 7', C.GAS_ML, 60, 0);                   // 40 mL of CO2 and 20 mL of O2
  near('stage 8', C.OH_MOL, 0.004, 1e-9);             // 2 x 0.0490 / 24.5
  near('stage 9', C.SULFATE_MM, 142.0, 0.1);          // Na2SO4 is 142.04

  q.STAGES.forEach((st, i) => { if (st.check(q.stateFor(i, {})).ok) bad.push(`stage ${i + 1}: a blank bench passes`); });
  q.MISSES.forEach((script, i) => {
    const r = q.STAGES[i].check(q.stateFor(i, script));
    if (r.ok || r.notYet) bad.push(`stage ${i + 1}: the miss is not refused as wrong`);
    else if (!r.msg) bad.push(`stage ${i + 1}: the miss has no reason`);
    else if (METHOD.test(r.msg)) bad.push(`stage ${i + 1}: a refusal gives the method ("${r.msg}")`);
  });
  return bad;
}
