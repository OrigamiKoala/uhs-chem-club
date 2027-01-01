/**
 * kettle-ion-bench.mjs — what every one of Kettle's four descriptive benches (q13 to q16) is held to, whatever its chemistry.
 */

/** A refusal says what the bench shows; it never hands over the method. */
const METHOD = /\b(coefficients?|limiting|theoretical|convert)\b/i;

export function benchProblems(q, { typed, predict = [] }) {
  const bad = [];
  if (q.STAGES.length !== 8) bad.push(`has ${q.STAGES.length} stages, not 8`);
  const asks = q.STAGES.map((s, i) => (s.entry ? i + 1 : 0)).filter(Boolean);
  if (JSON.stringify(asks) !== JSON.stringify(typed)) bad.push(`stages ${asks.join(', ')} ask for a number, not ${typed.join(', ')}`);
  q.STAGES.forEach((s, i) => {
    const n = i + 1, blank = s.check(q.stateFor(i, [])), right = s.check(q.stateFor(i, q.SOLUTIONS[i]));
    if (blank.ok || !blank.notYet) bad.push(`stage ${n}: an untouched bench is not refused as unfinished`);
    if (!right.ok) bad.push(`stage ${n}: the scripted answer is refused (${right.msg})`);
    if (predict.includes(n)) { if (!s.predict) bad.push(`stage ${n}: should be a prediction`); return; }
    const miss = s.check(q.stateFor(i, q.MISSES[i]));
    if (miss.ok || miss.notYet || !miss.msg) bad.push(`stage ${n}: the scripted miss is not refused with a reason`);
    else if (METHOD.test(miss.msg)) bad.push(`stage ${n}: the refusal carries the method ("${miss.msg}")`);
    // Every wrong card of a choice bar has its own reason, and none of them passes.
    for (const id of s.choice?.options || []) {
      const got = s.check(q.stateFor(i, [{ place: { piece: id, to: 'slot:ans' } }])), want = q.SOLUTIONS[i].some(a => a.place?.piece === id);
      if (got.ok !== want) bad.push(`stage ${n}: the card "${id}" is ${got.ok ? 'taken' : 'refused'}`);
      if (!want && !got.msg) bad.push(`stage ${n}: the card "${id}" is refused with no reason`);
    }
    for (const t of [s.prompt, ...s.hints]) if (/beyond the exam|olympiad/i.test(t)) bad.push(`stage ${n}: the text talks about an exam`);
  });
  return bad;
}
