#!/usr/bin/env node
/**
 * verify-words.mjs: no bench stage prints words over words, narrows them out of shape, or runs them off the glass,
 * and none is framed round a recorder nobody can see (which pushed the whole table to one side).
 *
 *   npm run verify:words            every live stage, as the drawn table (3D Off) shows it when it opens
 *   node tools/verify-words.mjs unit06 [--list]
 */
import { installUiStub } from './lib/ui-stub.mjs';
import { makeTextCtx, wordClashes } from './lib/text-boxes.mjs';

installUiStub();
const { allQuests } = await import('../src/learn/curriculum.js');
const MODEL = await import('../src/learn/table/model.js');
const { usedRect } = await import('../src/learn/table/audit.js');
const { getKit } = await import('../src/learn/table/kits/index.js');
const { attachChoice, viewOf } = await import('../src/learn/table/choice.js');
const { isParkedRecorder } = await import('../src/learn/table/recorder.js');
const { drawTable } = await import('../src/learn/engine/table2d.js');

/** The table's glass on a laptop at 3D Off, and the least a word may be narrowed to before its letters look wrong. */
const W = 1100;
const NARROWEST = 0.8;
const filter = process.argv.slice(2).find(a => !a.startsWith('--'));

// The check itself: it must see a planted overlap, and must pass a word on its own plate.
{
  const c = makeTextCtx(200, 50);
  c.font = '10px x'; c.fillText('one', 10, 20); c.fillText('two', 15, 20);
  const p = makeTextCtx(200, 50);
  p.font = '10px x'; p.fillText('one', 10, 20); p.fillStyle = '#000'; p.fillRect(22, 5, 60, 20); p.fillText('two', 24, 20);
  if (wordClashes(c.words).length !== 1 || wordClashes(p.words, { plates: p.plates }).length) { console.log('  FAIL the check does not see a planted overlap'); process.exit(1); }
}

let stages = 0;
const bad = [];
for (const q of allQuests().filter(q => q.status === 'live')) {
  if (filter && !q.key.startsWith(filter)) continue;
  const mod = await q.module();
  (mod.STAGES || []).forEach((st, i) => {
    let spec = st.table;
    if (typeof spec === 'function') { try { spec = spec(); } catch { return; } }
    if (!spec || typeof spec !== 'object') return;
    const t = MODEL.createTable(spec, st.title);
    if (st.choice) attachChoice(t, st.choice, `${q.key} s${i + 1}`);
    const view = viewOf(t);
    const H = Math.round(W * t.bounds.h / t.bounds.w);
    const ctx = makeTextCtx(W, H);
    drawTable(ctx, W, H, view, { frame: usedRect(view, getKit(t.kit), { pad: 5 }), shown: Object.fromEntries(Object.values(view.pieces).map(p => [p.id, p.at])), clock: 0.001 });
    stages++;
    const name = `${q.key} s${i + 1}`;
    if (view.recorder && isParkedRecorder(view.recorder)) {
      const [a, b] = [view, { ...view, recorder: null }].map(v => JSON.stringify(usedRect(v, getKit(t.kit))));
      if (a !== b) bad.push(`${name}: the frame counts a parked recorder nobody can see`);
    }
    const seen = new Set();
    const say = line => { if (!seen.has(line)) { seen.add(line); bad.push(`${name}: ${line}`); } };
    for (const [a, b] of wordClashes(ctx.words, { plates: ctx.plates })) say(`"${a.text}" is printed over "${b.text}"`);
    for (const w of ctx.words) {
      if (w.squeeze < NARROWEST) say(`"${w.text}" is narrowed to ${Math.round(w.squeeze * 100)}% of its width`);
      if (!w.clipped && (w.x0 < -1 || w.x1 > W + 1 || w.y0 < -1 || w.y1 > H + 1)) say(`"${w.text}" runs off the glass`);
    }
  });
}
for (const b of bad) console.log(`  FAIL ${b}`);
console.log(bad.length ? `\nverify:words: ${bad.length} fault(s) on ${stages} stages` : `verify:words: ok (${stages} stages)`);
process.exit(bad.length ? 1 : 0);
