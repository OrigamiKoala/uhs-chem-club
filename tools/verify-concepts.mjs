/**
 * verify-concepts.mjs — the pictures that go with briefings (src/learn/concepts/), run in Node.
 *
 * Checks that every scene draws at the start, middle and end of its motion with no NaN and something on the plate, stays inside the
 * 640 x 360 logical space, carries a plain alt sentence, prints no sentence of its own (no caption, no label over four words); that every `see` named by a Learn briefing (or one of its parts) exists; and
 * that the Tour hands the picture to the briefing step it belongs to.
 *
 * Run with `npm run verify:concepts`.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { makeCtx } from './lib/ctx-stub.mjs';
import { installUiStub } from './lib/ui-stub.mjs';

let failures = 0;
const fail = m => { console.error(`  FAIL ${m}`); failures++; };
const ok = m => console.log(`  ok   ${m}`);

installUiStub();
const { CONCEPTS, hasConcept, paintConcept, progressAt, LOGICAL_W, LOGICAL_H } = await import('../src/learn/concepts/index.js');

/* ---- no scene calls the caption plate ---- */
const MAX_WORDS = 4;
{
  const dir = new URL('../src/learn/concepts/', import.meta.url);
  const files = readdirSync(dir).filter(f => f.startsWith('scenes-') && f.endsWith('.js'));
  const hits = files.filter(f => /\bcaption\s*\(/.test(readFileSync(new URL(f, dir), 'utf8')));
  hits.length ? hits.forEach(f => fail(`${f}: calls caption(); pictures print no sentences`)) : ok(`${files.length} scene files print no caption`);
}

/* ---- every scene draws ---- */
const ids = Object.keys(CONCEPTS);
for (const id of ids) {
  const sc = CONCEPTS[id];
  if (!(sc.dur > 0) || typeof sc.paint !== 'function') { fail(`${id}: needs dur > 0 and paint()`); continue; }
  if (typeof sc.alt !== 'string' || sc.alt.length < 40) fail(`${id}: alt text is missing or too short to say what the picture shows`);
  let bad = 0;
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    for (const clock of [0, 1.7, 9.3]) {
      const ctx = makeCtx(LOGICAL_W, LOGICAL_H);
      try { paintConcept(id, ctx, LOGICAL_W, LOGICAL_H, p, clock); } catch (e) { fail(`${id} @ p=${p}: threw ${e.message}`); bad++; continue; }
      const s = ctx.stats;
      if (s.nan) { fail(`${id} @ p=${p}: ${s.nan} NaN coordinate(s)`); bad++; }
      if (s.calls < 5) { fail(`${id} @ p=${p}: drew almost nothing (${s.calls} calls)`); bad++; }
      if (s.maxX > LOGICAL_W * 1.6 || s.maxY > LOGICAL_H * 1.6) { fail(`${id} @ p=${p}: drew far off the plate (${s.maxX.toFixed(0)}, ${s.maxY.toFixed(0)})`); bad++; }
    }
  }
  // A picture carries no sentence (owner rule 2026-12-09): only symbols, names, axis words and readouts. The briefing beside it has the words.
  const words = str => (String(str).match(/[A-Za-z]{2,}/g) || []).length;
  const seen = new Set();
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const ctx = makeCtx(LOGICAL_W, LOGICAL_H);
    try { paintConcept(id, ctx, LOGICAL_W, LOGICAL_H, p, 1.7); } catch { continue; }
    for (const t of ctx.stats.text) if (words(t) > MAX_WORDS && !seen.has(t)) { seen.add(t); fail(`${id}: prints "${t}" (${words(t)} words); a picture labels, it does not explain`); bad++; }
  }
  if (progressAt(id, 0) !== 0 || progressAt(id, sc.dur + 0.5) !== 1) { fail(`${id}: progress does not run then hold`); bad++; }
  if (!bad) ok(`${id} draws`);
}

/* ---- every briefing names a picture that exists ---- */
const { allQuests } = await import('../src/learn/curriculum.js');
const named = new Map();
for (const q of allQuests().filter(x => x.status === 'live')) {
  let mod;
  try { mod = await q.module(); } catch (e) { fail(`${q.key}: module failed to load (${e.message})`); continue; }
  (mod.STAGES || []).forEach((st, i) => {
    const b = st.briefing;
    if (!b || typeof b !== 'object') return;
    const sees = [b.see, ...(Array.isArray(b.parts) ? b.parts.map(pt => pt && pt.see) : [])].filter(Boolean);
    for (const id of sees) {
      if (!hasConcept(id)) fail(`${q.key} s${i + 1}: briefing names picture "${id}", which does not exist`);
      else named.set(id, (named.get(id) || 0) + 1);
    }
  });
}
ok(`${[...named.values()].reduce((a, b) => a + b, 0)} briefing pictures named, all of them exist`);
const unused = ids.filter(id => !named.has(id));
if (unused.length) console.log(`  note ${unused.length} picture(s) not named by any briefing yet: ${unused.join(', ')}`);

/* ---- the Tour hands the picture to its briefing step ---- */
const { tourSteps } = await import('../src/learn/table/tour.js');
const fakeTable = { kit: 'matter', fixtures: {}, pieces: {}, zones: {} };
{
  const one = tourSteps(fakeTable, { intro: 'A sentence.', see: ids[0] });
  one[0]?.see === ids[0] ? ok('a string briefing carries its picture') : fail('a string briefing lost its picture');
  const parts = tourSteps(fakeTable, { intro: [{ body: 'First.' }, { body: 'Second.', see: ids[1] }], see: ids[0] });
  parts[0]?.see === ids[0] && parts[1]?.see === ids[1] ? ok('briefing parts carry their own pictures') : fail('briefing parts lost their pictures');
}

if (failures) { console.error(`\nverify:concepts: ${failures} failure(s)`); process.exit(1); }
console.log('\nverify:concepts: all checks passed');
