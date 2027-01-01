/**
 * kits/panel-draw.js — more flat parts for the optional olympiad benches (`graph-draw.js` has the graph, the tap cells and the window).
 *
 *   panelFixture   a fixture worked only by its tap cells: `rows` are its cells, `props` whatever its painter reads
 *   paintRows      a short table of readings: a name on the left, a figure on the right
 *   paintBars      bars standing on one line, up or down from it, each with its name and its figure
 *   paintLevels    energy levels joined in order, each step named beside its arrow
 *   panelHandler   a whole instrument from one pure function, `view(f, state)`: what glass stands on it and what is in it, its key, its
 *                  rows, its graph, its bars. The flat picture and the 3D glass are both made from that one answer, so they always agree.
 *
 * Nothing here knows any chemistry. Graphs, bars and words stay flat on the plate at 3D On; the glass stands up (`vessel-dress.js`).
 */

import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { drivenDress } from './vessel-drive.js';
import { INKS, cellDial, zonesOf, paintCells, dialAt, paintGraph, paintWindow, paintCrowd, paintKey } from './graph-draw.js';

/**
 * `cells`: [{ dial, name, labels, plain?, value?, label?, lead?, x0, x1, y, h?, gap? }]. `clear`: how far across the plate the apparatus reaches. At 3D On
 * it stands up in front of the top row, so that row starts past it, as wide as it was or as the plate lets it be.
 */
export function panelFixture(kind, id, at, { title, cells: asked = [], clear = 0, w = 120, h = 64, runLabel = null, ...props }) {
  const cells = asked.map(c => { const x0 = Math.max(c.x0, clear); return clear && c.y < 4 && x0 > c.x0 ? { ...c, x0, x1: Math.min(w - 3, x0 + c.x1 - c.x0) } : c; });
  const dials = Object.fromEntries(cells.map(c => [c.dial, cellDial(c.name, c.plain || c.labels, c.value ?? 1)]));
  return { id, kind, label: title, at: { ...at }, size: { w, h }, ...(runLabel ? { runLabel } : { noRun: true }), dials, props: { title, cells, hidden: Object.keys(dials), hideLabel: true, ...props } };
}
/** The cells of a fixture that are up now (`when`: { dial, is: [values] } leaves a row out until it means something). */
export const rowsUp = f => f.props.cells.filter(c => !c.when || c.when.is.includes(dialAt(f, c.when.dial)));
export const panelZones = f => zonesOf(rowsUp(f));
export const paintPanelCells = (ctx, F, f) => paintCells(ctx, F, f, rowsUp(f));

/** rows: [[name, figure, color?]]. */
export function paintRows(ctx, F, rows, { x, y, w, step = 6.2, size = 2.3, split = 0.6 }) {
  rows.forEach(([name, figure, color], i) => {
    const cy = y + i * step;
    if (i) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(F.x(x), F.y(cy - step / 2), F.len(w), 1); }
    say(ctx, name, F.x(x), F.y(cy), F.size(size * 0.9, 5.2), { color: INKS.text, maxW: F.len(w * split - 0.6) });
    say(ctx, figure, F.x(x + w), F.y(cy), F.size(size, 5.6), { align: 'right', color: color || INKS.amber, weight: 700, maxW: F.len(w * (1 - split)) });
  });
}

/** bars: [{ v, name, figure?, color? }]; `max` is the size that fills the space above the line (and below it, when any bar is negative). */
export function paintBars(ctx, F, bars, { x, y, w, h, max, zero = null, size = 2.1 }) {
  const down = bars.some(b => b.v < 0); const base = zero ?? (down ? y + h / 2 : y + h); const tall = down ? h / 2 : h;
  const each = w / bars.length; const bw = Math.min(each * 0.56, 12);
  ctx.strokeStyle = INKS.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(base)); ctx.lineTo(F.x(x + w), F.y(base)); ctx.stroke();
  bars.forEach((b, i) => {
    const cx = x + each * (i + 0.5); const len = Math.min(1, Math.abs(b.v) / max) * (tall - 4);
    ctx.fillStyle = b.color || INKS.blue; ctx.fillRect(F.x(cx - bw / 2), F.y(b.v < 0 ? base : base - len), F.len(bw), Math.max(1, F.len(len)));
    // A bar too tall for the picture is cut near its end, so its figure is read and not its height.
    if (Math.abs(b.v) > max) { ctx.fillStyle = '#14110f'; ctx.fillRect(F.x(cx - bw / 2 - 1), F.y(b.v < 0 ? base + len - 6 : base - len + 4.6), F.len(bw + 2), Math.max(2, F.len(1.4))); }
    if (b.figure != null) say(ctx, b.figure, F.x(cx), F.y(b.v < 0 ? base + len + 2.4 : base - len - 2.2), F.size(size, 5.2), { align: 'center', color: b.color || INKS.blue, weight: 700, maxW: F.len(each - 0.6) });
    if (b.name) say(ctx, b.name, F.x(cx), F.y(b.v < 0 ? base - 2.4 : base + 2.8), F.size(size * 0.92, 5), { align: 'center', color: INKS.text, maxW: F.len(each - 0.6) });
  });
}

/**
 * levels: [{ E, name }] left to right in steps: { label, color?, dash? } from each level to the next. `range` [low, high] in the levels' unit.
 */
export function paintLevels(ctx, F, levels, steps, { x, y, w, h, range, size = 2 }) {
  const toY = E => y + h - ((E - range[0]) / (range[1] - range[0])) * h;
  const each = w / levels.length; const mid = i => x + each * (i + 0.5); const half = each * 0.42;
  levels.forEach((L, i) => {
    ctx.strokeStyle = L.color || INKS.text; ctx.lineWidth = Math.max(2, F.len(0.4));
    ctx.beginPath(); ctx.moveTo(F.x(mid(i) - half), F.y(toY(L.E))); ctx.lineTo(F.x(mid(i) + half), F.y(toY(L.E))); ctx.stroke(); ctx.lineWidth = 1;
    if (L.name) say(ctx, L.name, F.x(mid(i)), F.y(toY(L.E) + (L.over ? -2.2 : 2.5)), F.size(size, 5), { align: 'center', color: L.color || INKS.text, weight: 700, maxW: F.len(each * 1.05) });
  });
  steps.forEach((s, i) => {
    const a = levels[s.from ?? i]; const b = levels[s.to ?? i + 1]; const ax = mid(s.to ?? i + 1) - half + 1.2 + (s.dx || 0);
    const y0 = toY(a.E); const y1 = toY(b.E); const dir = Math.sign(y1 - y0) || 1;
    ctx.strokeStyle = s.color || INKS.amber; ctx.lineWidth = Math.max(1.6, F.len(0.3)); ctx.setLineDash(s.dash ? [4, 3] : []);
    ctx.beginPath(); ctx.moveTo(F.x(ax), F.y(y0)); ctx.lineTo(F.x(ax), F.y(y1)); ctx.moveTo(F.x(ax - 0.9), F.y(y1 - dir * 1.5)); ctx.lineTo(F.x(ax), F.y(y1)); ctx.lineTo(F.x(ax + 0.9), F.y(y1 - dir * 1.5)); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    if (s.label) say(ctx, s.label, F.x(ax + 1.4), F.y((y0 + y1) / 2), F.size(size, 5), { color: s.color || INKS.amber, weight: 700, maxW: F.len(s.maxW ?? each * 0.95) });
  });
  return { toY, mid, half };
}

/* ------------------------------------------------------------------ a whole instrument from one view */

/** Gas under a piston. `piston` is the share of the glass below it, `speed` how fast the gas flies. The 3D glass reads these same dots. */
function paintUnderPiston(ctx, F, g, b) {
  const { win } = g; const y0 = win.y + win.h * (1 - g.piston);
  if (!b.bodies) {
    ctx.fillStyle = '#767c84'; ctx.fillRect(F.x(win.x), F.y(y0 - 2.2), F.len(win.w), F.len(2.2)); ctx.fillRect(F.x(win.x + win.w / 2 - 1.2), F.y(win.y - 1), F.len(2.4), F.len(y0 - win.y));
    for (let i = 0; i < (g.weights || 0); i++) { ctx.fillStyle = '#9a8a5f'; ctx.fillRect(F.x(win.x + win.w / 2 - 5.5), F.y(y0 - 4.8 - i * 2.8), F.len(11), F.len(2.4)); }
  }
  if (!b.bodies) paintCrowd(ctx, F, win, g.contents.flatMap(c => Array.from({ length: c.n }, () => ({ color: c.color, r: c.r || 1.2, v: g.speed ?? 8, y0: 1 - g.piston + 0.02, y1: 1 }))), b.clock);
}

/** How a glass's flat window is filled: gases fly through all of it, a dissolved or liquid particle keeps under the surface, a solid is a bed on the floor. */
function paintGlass(ctx, F, g, b) {
  const { win } = g; const level = g.level ?? (g.contents.some(c => c.phase === 'l' || c.phase === 'aq') ? 0.82 : 0);
  paintWindow(ctx, F, win, !b.bodies && level ? { color: g.tint || '#7fa3bf', alpha: g.alpha ?? 0.3, level } : null);
  if (g.name) say(ctx, g.name, F.x(win.x + win.w / 2), F.y(win.y - 2.4), F.size(2.1, 5.2), { align: 'center', color: INKS.dust, weight: 700, maxW: F.len(win.w + 6) });
  if (g.piston != null) { paintUnderPiston(ctx, F, g, b); return; }
  if (b.bodies || g.flat === false) return;
  const loose = []; const bed = [];
  for (const c of g.contents) for (let i = 0; i < c.n; i++) (c.phase === 's' ? bed : loose).push(c);
  const across = Math.max(1, Math.floor((win.w - 2) / 2.6));
  bed.forEach((c, i) => { ctx.fillStyle = c.color; const r = Math.min(1.25, c.r || 1.25); ctx.beginPath(); ctx.arc(F.x(win.x + 1.8 + (i % across) * 2.6 + (Math.floor(i / across) % 2) * 1.2), F.y(win.y + win.h - 1.6 - Math.floor(i / across) * 2.3), Math.max(2, F.len(r)), 0, Math.PI * 2); ctx.fill(); });
  // Mixed before they are placed, so two kinds of particle never stand in two blocks.
  const order = loose.map((c, i) => [((i * 7919) % 1009) + i / 1e4, c]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  paintCrowd(ctx, F, win, order.map(c => ({ color: c.color, r: c.r || 1.3, v: c.phase === 'g' ? 8 : 2.4, y0: c.phase === 'g' ? 0 : 1 - level, y1: c.phase === 'g' && level ? 1 - level : 1 })), b.clock);
}

function drawView(ctx, F, v, b) {
  for (const g of v.glass || []) paintGlass(ctx, F, g, b);
  if (v.key) paintKey(ctx, F, v.key.list, v.key.x, v.key.y, v.key.w, b);
  if (v.rows) paintRows(ctx, F, v.rows.list, v.rows);
  if (v.graph) paintGraph(ctx, F, v.graph);
  if (v.bars) paintBars(ctx, F, v.bars.list, v.bars);
  if (v.levels) paintLevels(ctx, F, v.levels.list, v.levels.steps, v.levels);
  for (const [text, x, y, size = 2.4, color = INKS.text, o = {}] of v.lines || []) say(ctx, text, F.x(x), F.y(y), F.size(size, 5.4), { align: 'center', weight: 700, color, ...o, ...(o.maxW ? { maxW: F.len(o.maxW) } : {}) });
}

/** Several solids on one instrument, kept in step as one. */
function together(THREE, parts) {
  const g = new THREE.Group(); parts.forEach(p => g.add(p));
  for (const k of ['update', 'sync', 'tick', 'dispose']) if (parts.some(p => p.userData[k])) g.userData[k] = (...a) => parts.reduce((r, p) => p.userData[k]?.(...a) || r, undefined);
  return g;
}

/**
 * view(f, state) -> { glass, key, rows, graph, bars, levels, lines }. A glass: { key, win: { x, y, w, h } (its flat window), shape, name?, tint?, level?,
 * sealed?, tempC?, h? (its height at 3D On), sig? , contents: [{ f, phase, n, color, r? }] }. `draw(ctx, F, f, b, state)` adds what no list can
 * say, and `build(f, state, c)` returns any solid that is not a glass. A glass with `piston` (0 to 1) is a cylinder of gas under a piston; `flat: false` leaves
 * the flat window's particles to `draw`.
 */
export function panelHandler(view, { draw = null, settle = null, run = null, live = true, build = null } = {}) {
  const pistons = drivenDress({ windows: (f, state) => (view(f, state).glass || []).filter(g => g.piston != null).map(g => ({ key: g.key, ...g.win, view: 'side', shape: 'jar', depth: g.win.w, real: true, piston: g.piston, weights: g.weights, clearPiston: true, species: d => (g.contents.find(c => c.color === d.color) || g.contents[0]).f, spin: () => 0.6 })) });
  const dress = vesselDress((f, state) => (view(f, state).glass || []).filter(g => g.solid !== false && g.piston == null).map(g => {
    const round = g.shape && g.shape !== 'tank'; const side = Math.min(g.win.w, g.win.h) - 2;
    return {
      key: g.key, shape: g.shape || 'tank', real: true, sealed: Boolean(g.sealed), x: g.win.x + g.win.w / 2, y: g.win.y + g.win.h / 2 + (g.dy ?? 1), w: g.w ?? (round ? side : g.win.w - 4), d: g.d ?? (round ? side : g.win.h - 6), h: g.h ?? 14, fit: g.fit,
      sig: g.sig || g.contents.map(c => `${c.f}${c.phase}${c.n}`).join('|'), tempC: g.tempC, solvent: g.solvent, unit: g.unit, ...(g.level || g.tint ? { liquid: { level: g.level ?? 0.82, tint: g.tint, deep: g.deep } } : {}),
      contents: g.contents.filter(c => c.f && c.n > 0).map(({ f: sp, phase, n }) => ({ f: sp, phase, n }))
    };
  }));
  return {
    paint(ctx, f, state, b) { const F = frameOf(b); paintPanelCells(ctx, F, f); drawView(ctx, F, view(f, state), b); draw?.(ctx, F, f, b, state); },
    live: (f, state) => live && (Boolean(draw) || (view(f, state || {}).glass || []).length > 0),
    tapZones: panelZones, ...(settle ? { settle } : {}), ...(run ? { run } : {}),
    dress3d: (f, state, c) => {
      const glass = view(f, state).glass || [];
      const parts = [glass.some(g => g.piston != null) && pistons(f, state, c), glass.some(g => g.piston == null && g.solid !== false) && dress(f, state, c), build?.(f, state, c)].filter(Boolean);
      return parts.length > 1 ? together(c.THREE, parts) : parts[0] || null;
    }
  };
}
