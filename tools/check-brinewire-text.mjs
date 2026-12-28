#!/usr/bin/env node
/**
 * check-brinewire-text.mjs — Brinewire's close-ups (the why-pass, `docs/teaching-pass/brinewire-why-audit.md`), read for the defects a
 * student sees first: two printed lines on top of each other, a line that runs out of its instrument, and two instruments (or an instrument
 * and a slot) standing on each other. Adapted from `check-teeter-text.mjs`.
 *
 * Every close-up of every Brinewire stage is painted at its opening and solved states, at a phone scale (2.4 px a unit) and a desk scale
 * (6 px a unit), at several moments of its animation. Instruments are checked for standing on each other on every table. `ALLTEXT=1`
 * reads every instrument's text, not only the close-ups'.
 *
 *   node tools/check-brinewire-text.mjs [quest]
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const memory = new Map(); const noop = () => {};
globalThis.localStorage = { getItem: k => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k), clear: () => memory.clear() };
globalThis.window = globalThis.window || { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
globalThis.document = globalThis.document || { addEventListener: noop, removeEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => null, setAttribute: noop }) };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(join(root, p)));
const RUNNER = await imp('src/learn/engine/stagerunner.js');
const REG = await imp('src/learn/table/kits/registry.js');
const T2D = await imp('src/learn/engine/table2d.js');
const { UNIT_10 } = await imp('src/learn/worlds/unit10-electrochemistry.js');
const CLOSE = new Set(['cellface', 'cellpair', 'cellcharge', 'cellladder', 'cellmno4']);
const ALLTEXT = process.env.ALLTEXT === '1';

const only = process.argv[2] || null;
let failures = 0; let warnings = 0;

/** A context that keeps every printed line as a box in table units. */
function textCtx(sc) {
  const out = [];
  const st = { font: '10px x', textAlign: 'left', textBaseline: 'alphabetic' };
  const ctx = new Proxy({}, {
    get(_, k) {
      if (k === 'fillText') return (s, x, y, maxW) => {
        const px = Number((/(\d+(?:\.\d+)?)px/.exec(st.font) || [0, 10])[1]);
        let w = String(s).length * px * 0.6;
        if (maxW != null && maxW > 0) w = Math.min(w, maxW);
        let x0 = x; if (st.textAlign === 'center') x0 = x - w / 2; else if (st.textAlign === 'right' || st.textAlign === 'end') x0 = x - w;
        let y0 = y - px / 2; if (st.textBaseline === 'top') y0 = y; else if (st.textBaseline === 'alphabetic' || st.textBaseline === 'bottom') y0 = y - px * 0.8;
        if (String(s).trim()) out.push({ s: String(s), x0: x0 / sc, y0: y0 / sc, x1: (x0 + w) / sc, y1: (y0 + px * 0.9) / sc, squeezed: maxW != null && String(s).length * px * 0.6 > maxW * 1.35 });
      };
      if (k === 'measureText') return s => ({ width: String(s).length * Number((/(\d+(?:\.\d+)?)px/.exec(st.font) || [0, 10])[1]) * 0.6 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop: noop });
      if (k in st) return st[k];
      return noop;
    },
    set(_, k, v) { st[k] = v; return true; }
  });
  return { ctx, out };
}

const overlap = (a, b) => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0); const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
};

function paintText(kit, f, table, sc, clock) {
  const lay = T2D.fixtureLayout(f);
  const { ctx, out } = textCtx(sc);
  kit.paintFixture(ctx, f, table, { x0: lay.box.x0 * sc, y0: lay.box.y0 * sc, x1: lay.box.x1 * sc, y1: lay.box.y1 * sc, sc, X: x => x * sc, Y: y => y * sc, lay, bodies: false, clock, scope: `chk${sc}` });
  return { out, box: lay.box };
}

const seen = new Set();
const report = (kind, msg) => { if (seen.has(msg)) return; seen.add(msg); if (kind === 'FAIL') failures++; else warnings++; console.log(`  ${kind} ${msg}`); };

for (const q of UNIT_10.quests) {
  if (only && q.id !== only) continue;
  const mod = await q.module();
  for (let i = 0; i < mod.STAGES.length; i++) {
    const st = mod.STAGES[i];
    if (!st.table) continue;
    const name = `${q.id}:${i + 1}`;
    const states = [RUNNER.stateFromScript(st, []).table];
    try { states.push(RUNNER.stateFromScript(st, mod.SOLUTIONS?.[i] ?? []).table); } catch { /* no solution */ }
    const kit = REG.getKit(states[0].kit);
    // Instruments and slots on the table: none on another, none off the table.
    const t0 = states[0];
    const rects = [
      ...Object.values(t0.fixtures).map(f => ({ id: f.id, x0: f.at.x - f.size.w / 2, y0: f.at.y - f.size.h / 2, x1: f.at.x + f.size.w / 2, y1: f.at.y + f.size.h / 2, f })),
      ...Object.values(t0.zones?.slots || {}).filter(z => z.size && z.id !== st.choice?.slot).map(z => ({ id: `slot ${z.id}`, x0: z.at.x - z.size.w / 2, y0: z.at.y - z.size.h / 2, x1: z.at.x + z.size.w / 2, y1: z.at.y + z.size.h / 2 }))
    ];
    for (let a = 0; a < rects.length; a++) {
      const A = rects[a];
      if (A.f && (A.x0 < -0.5 || A.y0 < -0.5 || A.x1 > t0.bounds.w + 0.5 || A.y1 > t0.bounds.h + 0.5)) report('FAIL', `${name}: ${A.id} runs off the table (${A.x0.toFixed(1)},${A.y0.toFixed(1)})–(${A.x1.toFixed(1)},${A.y1.toFixed(1)}) on ${t0.bounds.w}×${t0.bounds.h}`);
      for (let b = a + 1; b < rects.length; b++) {
        const B = rects[b];
        // A slot that belongs to an instrument stands inside it on purpose (the test vessel's seat, the ratio board's places).
        if (B.id.startsWith('slot ') && A.f && B.id.slice(5).startsWith(`${A.id}.`)) continue;
        if (A.id.startsWith('slot ') && B.f && A.id.slice(5).startsWith(`${B.id}.`)) continue;
        const w = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0); const h = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
        if (w > 0.3 && h > 0.3) report('FAIL', `${name}: ${A.id} and ${B.id} stand on each other (${w.toFixed(1)} × ${h.toFixed(1)})`);
      }
    }
    for (const table of states) for (const f of Object.values(table.fixtures).filter(fx => ALLTEXT || CLOSE.has(fx.kind))) {
      for (const sc of [2.4, 6]) for (const clock of [0, 0.7, 2.3, 4.1, 9]) {
        let res;
        try { res = paintText(kit, f, table, sc, clock); } catch (err) { report('FAIL', `${name} ${f.id}: painting throws ${err.message}`); continue; }
        const { out, box } = res;
        const pad = 0.6;
        for (const t of out) {
          if (t.x0 < box.x0 - pad || t.x1 > box.x1 + pad || t.y0 < box.y0 - 2.2 || t.y1 > box.y1 + pad) report('WARN', `${name} ${f.id} @${sc}: "${t.s}" runs out of the instrument`);
          if (t.squeezed) report('WARN', `${name} ${f.id} @${sc}: "${t.s}" is squeezed to fit`);
        }
        for (let a = 0; a < out.length; a++) for (let b = a + 1; b < out.length; b++) {
          if (out[a].s === out[b].s && Math.abs(out[a].x0 - out[b].x0) < 0.01 && Math.abs(out[a].y0 - out[b].y0) < 0.01) continue;
          const o = overlap(out[a], out[b]);
          if (o > 0.25) report(o > 0.5 ? 'FAIL' : 'WARN', `${name} ${f.id} @${sc}: "${out[a].s}" and "${out[b].s}" overlap (${Math.round(o * 100)}%)`);
        }
      }
    }
  }
}
console.log(`\n${failures} failure(s), ${warnings} warning(s)`);
process.exit(failures ? 1 : 0);
