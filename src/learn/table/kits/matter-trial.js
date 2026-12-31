/**
 * kits/matter-trial.js — two general instruments, used by single stages of several worlds (a stage may stand on any kit's table).
 *
 *   trace   a graph that a run draws. `runs`: `{ name, words?, pts: [[x, y], ...], dots?, before?, after?, reads?: [[label, text], ...] }`. The dial
 *           picks a run, the key draws it, and every run already made stays on the graph, so a changed run is seen beside the first one. With
 *           `before` and `after` (particle lists, as `particle-panel.js` takes them) a view beside the graph plays the same run in particles,
 *           and a mark travels along the curve in step with it: what the particles do is why the curve goes where it goes.
 *           `stepwise`: one run whose key takes the next reading instead.
 *   boxes   particle views side by side, one letter each: `[{ name, parts, note? }]`.
 *
 * The graph is flat because graphs are flat; the particles stand up as balls at `3D On` (`solid-claims.js`).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './matter-registry.js';
import { frameOf, say } from './matter-draw.js';
import { dialAt } from './heat-read.js';
import { box } from './glass-shapes.js';
import { layoutPanel, inkOf } from './particle-panel.js';
import { regroupScene, playClock, paintRegroup, SETTLED, CYCLE } from './regroup-flat.js';

const { amber: AMBER, dust: DUST, steel: STEEL } = PLATE_COLORS;
/** The small labels beside a reading: `PLATE_COLORS.dim` is too dark to read at this size. */
const DIM = '#8f8778';
const GRID = '#322f2a';

/* ------------------------------------------------------------------
   THE GRAPH THAT RUNS DRAW
   ------------------------------------------------------------------ */

/**
 * `x`, `y`: `{ min, max, step, label, dp? }`; `also` on a run: more curves drawn with it, `[{ pts, tag?, at?, dash? }]`; `always`: `[{ pts, tag?, at?, dash?, dots? }]`, curves there from the start; `lines`: `[{ x } | { y }]`, dashed
 * guides with an optional `tag` (`below` puts it under the line); a run marked `alone` is not left on the graph when another is picked; `view`: width of the particle view (0 for none); `reads`: width of the readings column (0 for none).
 */
export function traceFixture(id, at, { runs, x, y, always = [], lines = [], dialLabel = 'Run', title = 'Graph', runLabel = 'Run', stepwise = false, view = 0, reads = 0, w = 120, h = 64, gate = null, gateMsg = '' }) {
  const dials = runs.length > 1 ? { pick: { min: 1, max: runs.length, step: 1, value: 1, label: dialLabel, labels: runs.map(r => r.name) } } : {};
  const words = runs.some(r => r.words);
  return {
    id, kind: 'trace', label: title, at: { ...at }, size: { w, h }, dials, runLabel,
    props: {
      backdrop: true, live: true, runs, x, y, always, lines, stepwise, view, reads, words, ctop: (runs.length > 1 ? 18 : 9) + (words ? 5 : 0),
      ...(gate ? { gate, gateMsg } : {}), ...(runs.length > 1 ? { grab: { pick: 3.4 }, dialIndent: 5 } : {})
    }
  };
}
/** Which run is picked, whether it and every run have been made, and (stepwise) how many readings have been taken. */
export function traceRead(state, fid) {
  const f = state.fixtures[fid]; const i = f.dials.pick ? dialAt(state, fid, 'pick') - 1 : 0; const rows = state.recorder.rows;
  const did = k => rows.some(r => r.label === `${fid}|${k}`);
  return { f, i, run: f.props.runs[i], did, ran: did(i), all: f.props.runs.every((_, k) => did(k)), taken: rows.filter(r => String(r.label).startsWith(`${fid}|t`)).length };
}
/** A curve's height at `x`, between its points. */
export function heightAt(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / ((b[0] - a[0]) || 1); }
  return pts[pts.length - 1][1];
}
/** `fn` sampled from `a` to `b`. */
export const sample = (fn, a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, fn(x)]; });

const dpOf = step => Math.max(0, Math.min(4, Math.ceil(-Math.log10(step) - 1e-9)));

registerFixture('trace', {
  run(state, fid) {
    const r = traceRead(state, fid);
    if (!r.f.props.stepwise) return { x: 1000 * (r.i + 1), y: 1000 * (r.i + 1), label: `${fid}|${r.i}` };
    if (r.taken >= r.run.pts.length) return { noop: 'Every reading has been taken.' };
    return { x: r.taken + 1, y: r.taken + 1, label: `${fid}|t${r.taken}` };
  },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = traceRead(state, f.id); const top = p.ctop; const H = f.size.h - top - 9; const W = f.size.w; const shown = p.stepwise ? r.taken > 0 : r.ran;
    if (p.words && r.run.words) say(ctx, r.run.words, F.x(3), F.y(top - 2.6), F.size(2.3, 6.4), { color: DUST, weight: 700, maxW: F.len(W - 6) });
    let x0 = 2.5;
    let u = 1;
    if (p.view) {
      box(ctx, F, x0, top, p.view, H);
      if (r.run.before) {
        const a = layoutPanel(r.run.before, p.view, H - 1); const z = r.run.after && shown ? layoutPanel(r.run.after, p.view, H - 1) : null;
        const t = z ? playClock(`${f.id}|trace`, `${r.i}|${shown}`, b.clock || 0) : 0; if (z) u = Math.min(1, t / SETTLED);
        const scene = z ? regroupScene(a.mols, z.mols, t) : { atoms: a.mols.flatMap(m => m.atoms) };
        paintRegroup(ctx, { hollows: [], ...scene }, { X: v => F.x(x0 + v), Y: v => F.y(top + 0.5 + v), L: F.len, ink: inkOf, ring: AMBER });
        for (const n of (z && u >= 1 ? z : a).names) if (!z || u >= 1) say(ctx, n.text, F.x(x0 + n.x), F.y(top + 0.5 + n.y), F.size(1.9, 5.6), { align: 'center', color: DIM, maxW: F.len(n.w) });
      }
      x0 += p.view + 2;
    }
    const gw = W - x0 - 2.5 - (p.reads ? p.reads + 2 : 0); box(ctx, F, x0, top, gw, H, '#100f0c', STEEL);
    const gx = x0 + 11.5; const gy = top + 6.4; const pw = gw - 15.5; const ph = H - 17; const X = v => gx + (pw * (v - p.x.min)) / (p.x.max - p.x.min); const Y = v => gy + ph * (1 - (v - p.y.min) / (p.y.max - p.y.min));
    ctx.strokeStyle = GRID; ctx.lineWidth = 1; ctx.beginPath();
    const ticks = ax => { const n = Math.round((ax.max - ax.min) / ax.step); return Array.from({ length: n + 1 }, (_, i) => ax.min + i * ax.step); };
    for (const v of ticks(p.x)) { ctx.moveTo(F.x(X(v)), F.y(gy)); ctx.lineTo(F.x(X(v)), F.y(gy + ph)); }
    for (const v of ticks(p.y)) { ctx.moveTo(F.x(gx), F.y(Y(v))); ctx.lineTo(F.x(gx + pw), F.y(Y(v))); } ctx.stroke();
    const num = (v, ax) => v.toFixed(ax.dp ?? dpOf(ax.step)).replace('-', '−');
    if (!p.x.bare) for (const v of ticks(p.x)) say(ctx, num(v, p.x), F.x(X(v)), F.y(gy + ph + 2.6), F.size(1.9, 5.5), { align: 'center', color: DIM });
    if (!p.y.bare) for (const v of ticks(p.y)) say(ctx, num(v, p.y), F.x(gx - 1.2), F.y(Y(v)), F.size(1.9, 5.5), { align: 'right', color: DIM });
    say(ctx, p.x.label, F.x(gx + pw / 2), F.y(gy + ph + 6.6), F.size(2.1, 5.9), { align: 'center', color: DUST, maxW: F.len(gw - 4) }); say(ctx, p.y.label, F.x(x0 + 1.6), F.y(top + 2.8), F.size(2.1, 5.9), { color: DUST, maxW: F.len(gw - 4) });
    for (const l of p.lines) {
      ctx.strokeStyle = STEEL; ctx.setLineDash?.([4, 4]); ctx.beginPath();
      if (l.x != null) { ctx.moveTo(F.x(X(l.x)), F.y(gy)); ctx.lineTo(F.x(X(l.x)), F.y(gy + ph)); } else { ctx.moveTo(F.x(gx), F.y(Y(l.y))); ctx.lineTo(F.x(gx + pw), F.y(Y(l.y))); }
      ctx.stroke(); ctx.setLineDash?.([]);
      if (l.tag) say(ctx, l.tag, F.x(l.x != null ? X(l.x) + 1.2 : gx + pw - 1), F.y(l.x != null ? gy + 2.4 : Y(l.y) + (l.below ? 2.4 : -2)), F.size(2, 5.7), { align: l.x != null ? 'left' : 'right', color: DUST });
    }
    const curve = (pts, ink, width, dash, dots, upTo = 1) => {
      const list = upTo >= 1 ? pts : [...pts.filter(q => q[0] <= p.x.min + 1e-9 + (pts[pts.length - 1][0] - pts[0][0]) * upTo + (pts[0][0] - p.x.min)), (v => [v, heightAt(pts, v)])(pts[0][0] + (pts[pts.length - 1][0] - pts[0][0]) * upTo)];
      if (dots !== 'only') { ctx.strokeStyle = ink; ctx.lineWidth = width; if (dash) ctx.setLineDash?.([6, 4]); ctx.beginPath(); list.forEach(([a, c], i) => (i ? ctx.lineTo(F.x(X(a)), F.y(Y(c))) : ctx.moveTo(F.x(X(a)), F.y(Y(c))))); ctx.stroke(); ctx.setLineDash?.([]); ctx.lineWidth = 1; }
      if (dots) for (const [a, c] of pts.slice(0, list.length)) { ctx.fillStyle = ink; const q = F.len(1.3); ctx.fillRect(F.x(X(a)) - q / 2, F.y(Y(c)) - q / 2, q, q); }
    };
    const name = (text, pt, ink, side = 0) => say(ctx, text, F.x(Math.min(gx + pw - 0.5, X(pt[0]) + (side ? 0 : 1.2))), F.y(Y(pt[1]) - 2.1), F.size(2, 5.7), { color: ink, weight: 700, align: X(pt[0]) > gx + pw * 0.8 ? 'right' : 'left' });
    for (const c of p.always) { curve(c.pts, DUST, 1.4, c.dash, c.dots); if (c.tag) name(c.tag, c.at || c.pts[c.pts.length - 1], DUST); }
    if (p.stepwise) { const pts = r.run.pts.slice(0, r.taken); if (pts.length) curve(pts, AMBER, 1.4, true, true); }
    else {
      p.runs.forEach((q, i) => { if (q.alone || i === r.i || !r.did(i)) return; curve(q.pts, '#8c8375', 1.2, true, q.dots); if (q.tag !== '') name(q.tag || q.name, q.at || q.pts[q.pts.length - 1], '#8c8375'); });
      if (r.ran) {
        for (const c of r.run.also || []) { curve(c.pts, DUST, 1.6, c.dash, c.dots, u); if (u >= 1 && c.tag) name(c.tag, c.at || c.pts[c.pts.length - 1], DUST); }
        curve(r.run.pts, AMBER, 2, false, r.run.dots, u); if (u >= 1 && r.run.tag !== '') name(r.run.tag || r.run.name, r.run.at || r.run.pts[r.run.pts.length - 1], AMBER);
        if (r.run.dots !== 'only' && r.run.pts.length > 2) { const P = r.run.pts; const loop = u < 1 ? u : ((b.clock || 0) % CYCLE) / CYCLE; const v = P[0][0] + (P[P.length - 1][0] - P[0][0]) * loop; ctx.fillStyle = '#fff3da'; const q = F.len(1.5); ctx.fillRect(F.x(X(v)) - q / 2, F.y(Y(heightAt(P, v))) - q / 2, q, q); }
      }
    }
    if (p.reads) {
      const rx = W - 2.5 - p.reads; box(ctx, F, rx, top, p.reads, H);
      const list = p.stepwise ? r.run.pts.slice(0, r.taken).map(q => [`${num(q[0], p.x)} ${p.x.unit || ''}`, `${q[1].toFixed(p.y.read ?? 1)} ${p.y.unit || ''}`]) : r.run.reads || [];
      const row = Math.min(p.stepwise ? 5 : 10.4, (H - 3) / Math.max(1, p.stepwise ? r.run.pts.length : list.length));
      list.forEach(([k, v], i) => {
        const yy = top + 3 + i * row;
        if (p.stepwise) { say(ctx, k, F.x(rx + 1.6), F.y(yy), F.size(2.1, 5.9), { color: DIM }); say(ctx, v, F.x(rx + p.reads - 1.6), F.y(yy), F.size(2.1, 5.9), { align: 'right', color: i === list.length - 1 ? AMBER : DUST, weight: 700 }); return; }
        say(ctx, k, F.x(rx + 1.6), F.y(yy), F.size(1.9, 5.6), { color: DIM, maxW: F.len(p.reads - 3) }); if (r.ran) say(ctx, v, F.x(rx + 1.6), F.y(yy + 3.7), F.size(2.4, 6.4), { color: AMBER, weight: 700, maxW: F.len(p.reads - 3) });
      });
    }
  }
});

/* ------------------------------------------------------------------
   PARTICLE VIEWS SIDE BY SIDE
   ------------------------------------------------------------------ */

/** `list`: `[{ name, parts: [[species, n, phase], ...], note? }]`; `cols` views to a row. */
export function boxesFixture(id, at, list, { w = 120, h = 34, cols = list.length, title = 'What is in the solution' } = {}) {
  return { id, kind: 'boxes', label: title, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { backdrop: true, live: true, hideLabel: !title, list, cols, ctop: title ? 7 : 2.5 } };
}
registerFixture('boxes', {
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const rows = Math.ceil(p.list.length / p.cols); const bw = (f.size.w - 5 - (p.cols - 1) * 2) / p.cols; const bh = (f.size.h - p.ctop - 2.5 - (rows - 1) * 2) / rows; const t = b.clock || 0;
    p.list.forEach((q, i) => {
      const x = 2.5 + (i % p.cols) * (bw + 2); const y = p.ctop + Math.floor(i / p.cols) * (bh + 2); box(ctx, F, x, y, bw, bh);
      if (q.name) say(ctx, q.name, F.x(x + 1.6), F.y(y + 2.8), F.size(2.6, 7), { color: DUST, weight: 700, maxW: F.len(bw - 3) }); if (q.note) say(ctx, q.note, F.x(x + bw - 1.6), F.y(y + 2.8), F.size(2.1, 5.8), { align: 'right', color: DIM, maxW: F.len(bw * 0.7) });
      const head = q.name || q.note ? 4.6 : 0.4; const lay = layoutPanel(q.parts, bw, bh - head - 0.6);
      const atoms = lay.mols.flatMap((m, k) => { const wob = m.phase === 's' ? 0 : 0.35; const dx = wob * Math.sin(t * 1.7 + k * 2.3 + i); const dy = wob * Math.cos(t * 1.3 + k * 1.9); return m.atoms.map(a => ({ ...a, x: a.x + dx, y: a.y + dy })); });
      paintRegroup(ctx, { hollows: [], atoms }, { X: v => F.x(x + v), Y: v => F.y(y + head + v), L: F.len, ink: inkOf, ring: AMBER });
      for (const n of lay.names) say(ctx, n.text, F.x(x + n.x), F.y(y + head + n.y), F.size(1.9, 5.6), { align: 'center', color: DIM, maxW: F.len(n.w) });
    });
  }
});
