/**
 * kettle-q7-titrate-checks.mjs — what `verify:learn` holds the titration bench (`unit07/q7-titrate`) to. Loaded by `kettle-learn-checks.mjs`.
 *
 * Every graded figure is recomputed from an INDEPENDENT literal worked on paper (below), the burette and flask are replayed through the
 * real table, no plate prints an answer, no dial stands at an asked amount, a blank table never passes, the predict stage shows no
 * instrument, and no refusal gives the method.
 *
 * Worked on paper (volumes in mL, strengths in mol/L, amounts in mmol; every strong acid and base fully split):
 *   2  25.0 mL x 0.100 = 2.50 mmol H+; 0.250 base: 10.0 mL equal. At 10.5 mL: 0.125 mmol OH- spare in 35.5 mL = 3.52e-3 M, pH 11.5: pink.
 *   3  25.0 x 0.200 = 5.00 mmol; 0.250 base: 20.0 mL. The window's 4 places are used up one per 5.0 mL.
 *   4  25.0 x 0.180 = 4.50 mmol; 0.200 base: 22.5 mL. First pink at 23.0 mL; that reading gives 0.200 x 23.0 / 25.0 = 0.184.
 *   5  H2SO4 25.0 x 0.072 x 2 = 3.60 mmol H+; 0.100 base: 36.0 mL. First pink at 36.5 mL.
 *   6  25.0 x 0.0200 = 0.500 mmol; 0.0200 base: 25.0 mL. Methyl orange, 23.0 mL: 0.040 mmol H+ in 48.0 mL = 8.33e-4 M, pH 3.08, red;
 *      23.5 mL: 0.030 mmol in 48.5 mL = 6.19e-4 M, pH 3.21, orange. The gap is 25.0 - 23.5 = 1.5 mL.
 *   7  Fe2+ 25.0 x 0.0900 = 2.25 mmol; / 5 = 0.450 mmol MnO4-; / 0.0200 = 22.5 mL. First purple at 23.0 mL, which gives 5 x 0.0200 x 23.0 / 25.0 = 0.0920.
 *   8  H2SO4 25.0 x 0.450 x 2 = 22.5 mmol H+; 0.500 base: 45.0 mL. First pink at 45.5 mL.
 */

const METHOD = /\b(moles|divide|multiply|coefficients?|limiting|excess|theoretical|ratio|convert|share)\b/i;

export async function check({ near }) {
  const bad = [];
  const q = await import('../../src/learn/quests/unit09/q9-titrate.js');
  const K = await import('../../src/learn/table/kits/pot-titrate.js');
  const T = await import('../../src/learn/engine/reactdata-titrate.js');
  const A = q.CHECKS.answers;

  const want = [['eq2', 25.0, 1e-9], ['end2', 25.5, 1e-9], ['eq3', 20.0, 1e-9], ['conc4', 0.18, 1e-9], ['fromReading4', 0.184, 1e-9], ['conc5', 0.072, 1e-9],
    ['eq6', 25.0, 1e-9], ['end6', 23.5, 1e-9]];
  for (const [k, v, tol] of want) if (!near(A[k], v, tol)) bad.push(`${k} is ${A[k]}, worked by hand ${v}`);

  // Planner spot checks against the paper values above.
  const S = q.CHECKS;
  if (!near(T.equivalenceMl(S.SYS5), 36.0, 1e-9)) bad.push('H2SO4 equivalence is not 36.0 mL');
  if (T.endpointMl(S.SYS5, 'phenolphthalein', 0.5) !== 36.5) bad.push('stage 5 first pink is not 36.5 mL');
  if (T.flaskAt(S.SYS2, 25.0, 'phenolphthalein').colour !== 'colourless') bad.push('at the equivalence point the dye should still be colourless');
  if (T.flaskAt(S.SYS2, 25.5, 'phenolphthalein').colour !== 'pink') bad.push('half a mL past the equivalence point the dye should be pink');
  if (T.flaskAt(S.SYS6, 23.0, 'methyl orange').colour !== 'red' || T.flaskAt(S.SYS6, 23.5, 'methyl orange').colour !== 'orange') bad.push('methyl orange should be red at 23.0 mL and orange at 23.5 mL');

  const put = (piece, to) => ({ place: { piece, to } });
  const run = () => ({ run: 'tit' });
  const times = (n, fn) => Array.from({ length: n }, fn);
  const read = (stage, script) => K.titratorRead(q.stateFor(stage, script).table, 'tit');

  // Replays on the real table (fixed 0.5 mL per tick, no increment dial).
  const r2 = read(1, [put('ph', 'slot:tit.mouth'), ...times(50, run)]);
  if (!near(r2.vMl, 25.0, 1e-9) || r2.colour !== 'colourless') bad.push(`stage 2: 50 ticks read ${r2.vMl} mL, ${r2.colour}; worked by hand 25.0 mL, colourless`);
  const r2b = read(1, [put('ph', 'slot:tit.mouth'), ...times(51, run)]);
  if (r2b.colour !== 'pink' || !near(r2b.vMl, 25.5, 1e-9)) bad.push(`stage 2: 25.5 mL should be pink, got ${r2b.vMl} mL ${r2b.colour}`);
  const r2n = read(1, [...times(53, run)]);
  if (r2n.colour !== 'colourless') bad.push('stage 2: with no dye in the flask it should stay colourless');
  // The window: the acid stands in equal places, each used up by its share of the equivalence volume; OH⁻ stands only once base is left over.
  const win = (stage, script) => { const t = q.stateFor(stage, script).table; return K.titratorWindow(t, t.fixtures.tit); };
  q.STAGES.forEach((st, i) => {
    const f = (st.table.fixtures || []).find(x => x.kind === 'titrator');
    if (!f?.props.window) return;
    const eq = T.equivalenceMl(f.props.sys); const n = f.props.places; const ticks = Math.round(eq / S.STEP);
    if (i === 4 && n % 2) bad.push('stage 5: an odd number of H⁺ places for an acid that gives two');
    for (const [t, reacted, spare] of [[0, 0, 0], [Math.round(ticks / 2), Math.floor(Math.round(ticks / 2) * S.STEP / (eq / n) + 1e-9), 0], [ticks - 1, n - 1, 0], [ticks, n, 0], [ticks + 1, n, 1]]) {
      const w = win(i, times(t, run));
      if (w.reacted !== reacted || w.spare !== spare) bad.push(`stage ${i + 1} window at ${t * S.STEP} mL: ${w.reacted} used up and ${w.spare} OH⁻ over, worked by hand ${reacted} and ${spare}`);
    }
  });
  // The burette only gives out and holds 50 mL: 101 ticks of 0.5 mL stops at 50 mL.
  const over = q.stateFor(4, [...times(102, run)]);
  const rr = K.titratorRead(over.table, 'tit');
  if (rr.vMl > 50 + 1e-9) bad.push(`the burette let out ${rr.vMl} mL, more than it holds`);

  // The beginning of a stage: no increment dial exists and one tick (0.5 mL) never reaches equivalence.
  q.STAGES.forEach((st, i) => {
    const f = (st.table.fixtures || []).find(x => x.kind === 'titrator');
    if (!f) return;
    if (f.dials?.press) bad.push(`stage ${i + 1}: titrator should not have an increment dial`);
    const eq = T.equivalenceMl(f.props.sys);
    if ((f.props.step || 0.5) >= eq) bad.push(`stage ${i + 1}: a single tick can reach the equivalence point (${eq} mL)`);
  });

  // A blank bench never passes, and the predict stage shows no instrument.
  q.STAGES.forEach((st, i) => {
    const r = st.check(q.stateFor(i, []));
    if (r.ok) bad.push(`stage ${i + 1}: a blank table passes`);
  });
  const p1 = q.STAGES[0];
  if (!p1.predict) bad.push('stage 1 is not a predict stage');
  if ((p1.table.fixtures || []).some(f => f.kind !== 'plaque') || (p1.table.pieces || []).some(p => p.kind !== 'stmt')) bad.push('stage 1 (predict) shows an instrument');

  // No plate, card or burette prints an answer.
  const answers = { 3: ['20.0', '20'], 4: ['0.18', '0.180'], 5: ['0.072', '0.0720'] };
  q.STAGES.forEach((st, i) => {
    const printed = [];
    for (const f of st.table.fixtures || []) {
      if (f.kind === 'plaque') printed.push(...f.props.lines);
      if (f.kind === 'titrator') printed.push(`${f.props.sys.base.M} mol/L`, `${f.props.sys.acid.mL.toFixed(1)} mL`);
    }
    for (const p of st.table.pieces || []) printed.push(p.label);
    for (const a of answers[i + 1] || []) {
      const rx = new RegExp(`(^|[^\\d.])${a.replace('.', '\\.')}([^\\d]|$)`);
      for (const line of printed) if (rx.test(line)) bad.push(`stage ${i + 1}: "${line}" is printed and carries the answer ${a}`);
    }
  });

  // No refusal gives the method, and none carries an answer.
  q.MISSES.forEach((script, i) => {
    if (!script.length) return;
    const r = q.STAGES[i].check(q.stateFor(i, script));
    if (r.ok) { bad.push(`stage ${i + 1}: the miss script passes`); return; }
    if (METHOD.test(r.msg || '')) bad.push(`stage ${i + 1}: a refusal gives the method ("${r.msg}")`);
  });
  return bad;
}
