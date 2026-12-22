#!/usr/bin/env node
/**
 * bench-layout-report.mjs — how well each bench stage uses its table, measured without a browser.
 *
 *   node tools/bench-layout-report.mjs                    every live quest, one line per stage, worst first
 *   node tools/bench-layout-report.mjs unit09             one world
 *   node tools/bench-layout-report.mjs unit09/q1-handover --text     one bench, with every string the table paints
 *   node tools/bench-layout-report.mjs --json             machine-readable
 *
 * Per stage (on the table as the player sees it: choice cards and their slot hidden, `table/choice.js` `viewOf`):
 *   empty    nothing on the table at all (a predict-only stage): the player looks at a bare mat
 *   fill     share of the framed rectangle (`audit.js` `usedRect`, what the camera frames) covered by zones, fixtures and pieces
 *   screen   share of the free glass the framed rectangle covers at 1440x900, leaned in at the stage's pitch: a table much wider
 *            than the glass leaves bands of floor above and below it; a much deeper one, bands at the sides
 *   words    words painted on the table (every fillText of the 2D picture, piece labels included)
 *   score    fill x screen; 1 is a table whose things cover the whole glass
 *
 * Use it to find the benches to fix first and to check a re-layout; then look with `tools/bench-shots.mjs`.
 *
 * THE RATCHET (`npm run verify:layout`, part of `npm run verify`): `--ratchet` compares every stage with its floor in
 * `tools/layout-fill.json` and fails when a stage's score drops more than 3 points below it, or when a stage that was not empty
 * becomes a bare table. After improving a world, `node tools/bench-layout-report.mjs --write` raises the floors (it never lowers one
 * unless `--lower` is given, for a stage deliberately rebuilt).
 */
import { installUiStub } from './lib/ui-stub.mjs';
import { makeCtx } from './lib/ctx-stub.mjs';

installUiStub();
const { allQuests } = await import('../src/learn/curriculum.js');
const MODEL = await import('../src/learn/table/model.js');
const SNAP = await import('../src/learn/table/snap.js');
const { usedRect, pieceRect } = await import('../src/learn/table/audit.js');
const { labelRects } = await import('../src/learn/table/layout.js');
const { getKit } = await import('../src/learn/table/kits/index.js');
const { attachChoice, viewOf } = await import('../src/learn/table/choice.js');
const { isParkedRecorder } = await import('../src/learn/table/recorder.js');
const { drawTable } = await import('../src/learn/engine/table2d.js');
const { MAT } = await import('../src/learn/engine/table-surface.js');
const { LEAN } = await import('../src/learn/engine/lean.js');

const args = process.argv.slice(2);
const json = args.includes('--json');
const showText = args.includes('--text');
const filter = args.find(a => !a.startsWith('--'));
const ratchet = args.includes('--ratchet');
const write = args.includes('--write');
const lower = args.includes('--lower');

/** Free glass at 1440x900: HUD+strip on top, dock below (and the choice bar over it when the stage has one). */
const glassAspect = choice => 1408 / (900 - 130 - (choice ? 140 : 70));

function rects(view, kit) {
  const out = [];
  for (const [kind, zs, size] of [['tray', view.zones.trays, SNAP.SIZES.tray], ['slot', view.zones.slots, SNAP.SIZES.slot], ['container', view.zones.containers, SNAP.SIZES.container]]) {
    for (const z of Object.values(zs)) { if (z.invisible) continue; out.push(SNAP.rectOf(z, size)); out.push(...labelRects(view, kind, z)); }
  }
  if (view.zones.rail) out.push(SNAP.rectOf(view.zones.rail, SNAP.SIZES.rail));
  for (const f of Object.values(view.fixtures)) out.push(SNAP.rectOf(f, SNAP.SIZES.fixture));
  for (const f of Object.values(view.fetch)) if (f.at) out.push(SNAP.rectOf(f, SNAP.SIZES.site));
  if (view.recorder && !isParkedRecorder(view.recorder)) out.push(SNAP.rectOf(view.recorder.box, { w: 30, h: 18 }));
  for (const p of Object.values(view.pieces)) if (!p.hidden) out.push(pieceRect(kit, p));
  return out;
}

function coverage(rs, box) {
  // Rasterise at half a unit: the share of the framed box that something stands on.
  const step = 0.5;
  let hit = 0; let all = 0;
  for (let y = box.y0 + step / 2; y < box.y1; y += step) {
    for (let x = box.x0 + step / 2; x < box.x1; x += step) {
      all++;
      if (rs.some(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1)) hit++;
    }
  }
  return all ? hit / all : 0;
}

const rows = [];
for (const q of allQuests().filter(q => q.status === 'live')) {
  if (filter && !q.key.startsWith(filter)) continue;
  const mod = await q.module();
  (mod.STAGES || []).forEach((st, i) => {
    const row = { key: q.key, stage: i + 1, title: st.title };
    let spec = st.table;
    if (typeof spec === 'function') { try { spec = spec(); } catch { spec = null; } }
    if (!spec || typeof spec !== 'object') { row.note = st.widget?.type ? `no table (${st.widget.type})` : 'no table'; rows.push(row); return; }
    let t;
    try {
      t = MODEL.createTable(spec, st.title);
      if (st.choice) attachChoice(t, st.choice, `${q.key} s${i + 1}`);
    } catch (e) { row.note = `does not build: ${e.message}`; rows.push(row); return; }
    const kit = getKit(t.kit);
    const view = viewOf(t);
    const rs = rects(view, kit);
    const choice = Boolean(t.choice || t.prediction);
    row.empty = rs.length === 0;
    const u = usedRect(view, kit);
    const uw = u.x1 - u.x0; const uh = u.y1 - u.y0;
    row.bounds = `${t.bounds.w}x${t.bounds.h}`;
    row.framed = `${Math.round(uw)}x${Math.round(uh)}`;
    row.fill = row.empty ? 0 : coverage(rs, u);
    const pitch = (t.near ? LEAN.nearPitchDeg : LEAN.pitchDeg) * Math.PI / 180;
    const apparent = uw / (uh * Math.sin(pitch));
    const g = glassAspect(choice);
    row.screen = Math.min(apparent / g, g / apparent);
    row.shape = apparent > g * 1.15 ? 'too wide' : apparent < g / 1.15 ? 'too deep' : 'ok';
    const ctx = makeCtx(1024, 512);
    try { drawTable(ctx, 1024, Math.round(1024 * t.bounds.h / t.bounds.w), view, { look: 'mat', shown: Object.fromEntries(Object.values(view.pieces).map(p => [p.id, p.at])) }); } catch (e) { row.note = `does not draw: ${e.message}`; }
    // The mat prints each stencil word twice (a shadow pass in MAT.shadow, then the ink pass): skip the shadow pass.
    const strings = ctx.stats.textEntries
      .filter(e => e.fillStyle !== MAT.shadow)
      .map(e => e.text.trim())
      .filter(Boolean);
    row.words = strings.join(' ').split(/\s+/).filter(Boolean).length;
    if (showText) row.text = strings;
    row.score = row.empty ? 0 : row.fill * row.screen;
    rows.push(row);
  });
}

if (json) { console.log(JSON.stringify(rows, null, 1)); process.exit(0); }
if (ratchet || write) {
  const { readFileSync, writeFileSync, existsSync } = await import('node:fs');
  const file = new URL('./layout-fill.json', import.meta.url);
  const floors = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const id = r => `${r.key} s${r.stage}`;
  if (write) {
    for (const r of rows) {
      if (r.score == null) continue;
      const v = Math.round(r.score * 100) / 100;
      const k = id(r);
      floors[k] = lower || floors[k] == null ? v : Math.max(floors[k], v);
    }
    writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(floors).sort()), null, 1) + '\n');
    console.log(`layout floors written for ${rows.filter(r => r.score != null).length} stages`);
    process.exit(0);
  }
  let bad = 0;
  for (const r of rows) {
    if (r.score == null) continue;
    const f = floors[id(r)];
    if (f == null) { console.log(`  FAIL ${id(r)}: no layout floor (run node tools/bench-layout-report.mjs --write after laying it out)`); bad++; continue; }
    if (r.empty && f > 0) { console.log(`  FAIL ${id(r)}: the table is bare (nothing on it)`); bad++; continue; }
    if (r.score < f - 0.03) { console.log(`  FAIL ${id(r)}: layout score ${Math.round(r.score * 100)}% is below its floor ${Math.round(f * 100)}% (fill ${Math.round(r.fill * 100)}%, screen ${Math.round(r.screen * 100)}%, ${r.shape})`); bad++; }
  }
  if (bad) { console.log(`\nverify:layout — ${bad} stage(s) laid out worse than before`); process.exit(1); }
  console.log(`verify:layout — ok (${rows.filter(r => r.score != null).length} stages at or above their floors)`);
  process.exit(0);
}
const pct = x => (x == null ? '  - ' : `${String(Math.round(x * 100)).padStart(3)}%`);
const sorted = filter ? rows : rows.slice().sort((a, b) => (a.score ?? 2) - (b.score ?? 2));
console.log('stage                                   score  fill screen  shape     words  framed   bounds   ');
for (const r of sorted) {
  const name = `${r.key} s${r.stage}`.padEnd(38);
  if (r.note && r.score == null) { console.log(`${name}  ${r.note}`); continue; }
  console.log(`${name}  ${r.empty ? 'EMPTY' : pct(r.score)}  ${pct(r.fill)}  ${pct(r.screen)}  ${r.shape.padEnd(8)}  ${String(r.words).padStart(4)}  ${r.framed.padEnd(8)} ${r.bounds}${r.note ? '  ' + r.note : ''}`);
  if (r.text) console.log(`      ${r.text.map(s => JSON.stringify(s)).join(' ')}`);
}
if (!filter) {
  const real = rows.filter(r => r.score != null);
  const avg = k => real.reduce((a, r) => a + (r[k] || 0), 0) / real.length;
  console.log(`\n${real.length} stages: ${real.filter(r => r.empty).length} empty, mean fill ${pct(avg('fill'))}, mean screen ${pct(avg('screen'))}, mean score ${pct(avg('score'))}, ${real.filter(r => r.shape === 'too wide').length} too wide, ${real.filter(r => r.shape === 'too deep').length} too deep`);
}
