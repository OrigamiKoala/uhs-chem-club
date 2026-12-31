/**
 * kits/graph-draw.js — the flat parts the optional olympiad benches share across kits (Quicklight, Mirrowen, Teeter): rows of tap cells, one
 * plain graph with ticks, and a dark window with a crowd of particles in it.
 *
 * Nothing here knows any chemistry. A fixture passes in the numbers its planner worked out; a graph stays flat on the plate at 3D On (a
 * standing graph reads as wrong), and a window's particles are left out at 3D On, where the kit stands real glass over the window.
 */

import { colourOf, countsOf } from '../../engine/molecules3d.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { say } from './matter-draw.js';

export const INKS = Object.freeze({ text: PLATE_COLORS.text, dim: PLATE_COLORS.dim, dust: PLATE_COLORS.dust, amber: PLATE_COLORS.amber, steel: PLATE_COLORS.steel, blue: '#6f8fb0', teal: '#628786', rust: '#b5694a', plot: '#141922', axis: '#8a96a6' });

/* ------------------------------------------------------------------ tap cells */

/**
 * Rows of tap cells. `rows`: [{ dial, label?, labels: [...], x0, x1, y, h?, lead? }] in fixture units; `lead` is the room the row's name takes at
 * its left. Each cell sets its dial to 1, 2, 3...
 */
export function cellsOf(rows) {
  const out = [];
  for (const r of rows) {
    const gap = r.gap ?? 1.2; const start = r.x0 + (r.lead || 0); const n = r.labels.length;
    const cw = (r.x1 - start - gap * (n - 1)) / n;
    r.labels.forEach((label, i) => out.push({ dial: r.dial, value: i + 1, label, x0: start + i * (cw + gap), x1: start + i * (cw + gap) + cw, y0: r.y, y1: r.y + (r.h ?? 6) }));
  }
  return out;
}

export const zonesOf = rows => cellsOf(rows).map(({ x0, x1, y0, y1, dial, value }) => ({ x0, x1, y0, y1, dial, value }));

export function paintCells(ctx, F, f, rows) {
  for (const r of rows) if (r.label) say(ctx, r.label, F.x(r.x0 + (r.lead || 0) - 1.4), F.y(r.y + (r.h ?? 6) / 2), F.size(1.9, 5), { align: 'right', color: INKS.text, weight: 700, maxW: F.len((r.lead || 8) - 1.4) });
  for (const c of cellsOf(rows)) {
    const on = Math.round(f.dials[c.dial]?.value ?? 1) === c.value;
    ctx.fillStyle = on ? 'rgba(229,155,36,0.28)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
    ctx.strokeStyle = on ? INKS.amber : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = on ? 2 : 1;
    ctx.strokeRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
    ctx.lineWidth = 1;
    say(ctx, c.label, F.x((c.x0 + c.x1) / 2), F.y((c.y0 + c.y1) / 2), F.size(2.05, 5.2), { align: 'center', color: on ? INKS.amber : INKS.text, weight: 700, maxW: F.len(c.x1 - c.x0 - 0.8) });
  }
}

/** A dial picked with cells: whole steps from 1, no control of its own. */
export const cellDial = (label, labels, value = 1) => ({ min: 1, max: labels.length, step: 1, value, label, labels: labels.map(t => String(t).replace(/\$|\\[a-z]+|[{}]/g, '')) });
export const dialAt = (f, id, fallback = 1) => Math.round(f.dials[id]?.value ?? fallback);

/* ------------------------------------------------------------------ the graph */

/**
 * One plain graph. `g`: { x, y, w, h (the plot area, fixture units), xr: [min, max], yr: [min, max], xTicks, yTicks: [number | [number, label]],
 * xLabel, yLabel, curves: [{ pts: [[x, y]...], color, dash, lw }], points: [{ x, y, r?, color?, label?, dx?, dy?, align? }],
 * vlines: [{ x, color, dash, label }], hlines: [{ y, color, dash, label }] }. Returns { toX, toY } in fixture units.
 */
export function paintGraph(ctx, F, g) {
  const toX = v => g.x + ((v - g.xr[0]) / (g.xr[1] - g.xr[0])) * g.w;
  const toY = v => g.y + g.h - ((v - g.yr[0]) / (g.yr[1] - g.yr[0])) * g.h;
  ctx.fillStyle = INKS.plot; ctx.fillRect(F.x(g.x), F.y(g.y), F.len(g.w), F.len(g.h));
  const tick = t => (Array.isArray(t) ? t : [t, String(t)]);
  ctx.strokeStyle = 'rgba(138,150,166,0.22)'; ctx.lineWidth = 1;
  for (const [v] of (g.xTicks || []).map(tick)) { ctx.beginPath(); ctx.moveTo(F.x(toX(v)), F.y(g.y)); ctx.lineTo(F.x(toX(v)), F.y(g.y + g.h)); ctx.stroke(); }
  for (const [v] of (g.yTicks || []).map(tick)) { ctx.beginPath(); ctx.moveTo(F.x(g.x), F.y(toY(v))); ctx.lineTo(F.x(g.x + g.w), F.y(toY(v))); ctx.stroke(); }
  ctx.strokeStyle = INKS.axis;
  ctx.beginPath(); ctx.moveTo(F.x(g.x), F.y(g.y)); ctx.lineTo(F.x(g.x), F.y(g.y + g.h)); ctx.lineTo(F.x(g.x + g.w), F.y(g.y + g.h)); ctx.stroke();
  for (const [v, t] of (g.xTicks || []).map(tick)) say(ctx, t, F.x(toX(v)), F.y(g.y + g.h + 2.2), F.size(1.7, 4.6), { align: 'center', color: INKS.text });
  for (const [v, t] of (g.yTicks || []).map(tick)) say(ctx, t, F.x(g.x - 1.9), F.y(toY(v)), F.size(1.7, 4.6), { align: 'right', color: INKS.text });
  if (g.xLabel) say(ctx, g.xLabel, F.x(g.x + g.w / 2), F.y(g.y + g.h + 5.2), F.size(1.9, 5), { align: 'center', color: INKS.dust, weight: 700, maxW: F.len(g.w) });
  if (g.yLabel) say(ctx, g.yLabel, F.x(g.yLabelX ?? g.x + 1.2), F.y(g.yLabelY ?? g.y - 2.1), F.size(1.9, 5), { align: g.yLabelAlign || 'left', color: INKS.dust, weight: 700, maxW: F.len(g.w * 0.8) });
  const clip = (x, y) => [Math.max(g.x, Math.min(g.x + g.w, x)), Math.max(g.y, Math.min(g.y + g.h, y))];
  const line = (o, a, b) => {
    ctx.strokeStyle = o.color || INKS.axis; ctx.lineWidth = Math.max(1.2, F.len(0.22)); ctx.setLineDash(o.dash === false ? [] : [4, 3]);
    ctx.beginPath(); ctx.moveTo(F.x(a[0]), F.y(a[1])); ctx.lineTo(F.x(b[0]), F.y(b[1])); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  };
  for (const v of g.vlines || []) {
    line(v, [toX(v.x), g.y], [toX(v.x), g.y + g.h]);
    if (v.label) say(ctx, v.label, F.x(toX(v.x) + (v.align === 'right' ? -1 : 1)), F.y(g.y + (v.at ?? 2.4)), F.size(1.8, 4.8), { align: v.align || 'left', color: v.color || INKS.text, weight: 700 });
  }
  for (const h of g.hlines || []) {
    line(h, [g.x, toY(h.y)], [g.x + g.w, toY(h.y)]);
    if (h.label) say(ctx, h.label, F.x(h.align === 'left' ? g.x + 1.2 : g.x + g.w - 1), F.y(toY(h.y) - 1.8), F.size(1.8, 4.8), { align: h.align || 'right', color: h.color || INKS.text, weight: 700 });
  }
  for (const c of g.curves || []) {
    if (!c.pts?.length) continue;
    ctx.strokeStyle = c.color || INKS.blue; ctx.lineWidth = Math.max(2, F.len(c.lw || 0.38)); ctx.setLineDash(c.dash ? [5, 4] : []);
    ctx.beginPath();
    c.pts.forEach(([x, y], i) => { const [cx, cy] = clip(toX(x), toY(y)); if (i) ctx.lineTo(F.x(cx), F.y(cy)); else ctx.moveTo(F.x(cx), F.y(cy)); });
    ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    if (c.label) { const [lx, ly] = c.labelAt || c.pts[c.pts.length - 1]; say(ctx, c.label, F.x(toX(lx) + (c.dx ?? 1)), F.y(toY(ly) + (c.dy ?? 0)), F.size(1.9, 5), { align: c.align || 'left', color: c.color || INKS.blue, weight: 700 }); }
  }
  for (const p of g.points || []) {
    ctx.fillStyle = p.color || INKS.text; ctx.beginPath(); ctx.arc(F.x(toX(p.x)), F.y(toY(p.y)), Math.max(3, F.len(p.r || 0.7)), 0, Math.PI * 2); ctx.fill();
    if (p.label) say(ctx, p.label, F.x(toX(p.x) + (p.dx ?? 1.4)), F.y(toY(p.y) + (p.dy ?? -2)), F.size(1.8, 4.8), { align: p.align || 'left', color: p.color || INKS.text, weight: 700 });
  }
  return { toX, toY };
}

/** `n + 1` points of a function across a range. */
export const sample = (fn, a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (i / n) * (b - a); return [x, fn(x)]; });

/* ------------------------------------------------------------------ the window */

const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const tri = (v, L) => { const m = ((v % (2 * L)) + 2 * L) % (2 * L); return m <= L ? m : 2 * L - m; };

export function paintWindow(ctx, F, win, tint = null) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(win.x), F.y(win.y), F.len(win.w), F.len(win.h));
  if (tint) { ctx.globalAlpha = tint.alpha ?? 0.6; ctx.fillStyle = tint.color; ctx.fillRect(F.x(win.x), F.y(win.y + win.h * (1 - (tint.level ?? 1))), F.len(win.w), F.len(win.h * (tint.level ?? 1))); ctx.globalAlpha = 1; }
  ctx.strokeStyle = INKS.steel; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(win.x)) + 0.5, Math.round(F.y(win.y)) + 0.5, Math.round(F.len(win.w)), Math.round(F.len(win.h)));
}

/** A crowd bouncing in a box: `list` [{ color, r, y0?, y1? (share of the height it keeps to), v? (speed, units a second) }]. */
export function paintCrowd(ctx, F, win, list, clock) {
  list.forEach((p, i) => {
    const r = p.r || 1.1; const a = hash(i * 7 + 1) * Math.PI * 2; const v = p.v ?? 5;
    const top = win.y + win.h * (p.y0 ?? 0); const tall = win.h * ((p.y1 ?? 1) - (p.y0 ?? 0));
    const iw = win.w - 2 * r - 0.6; const ih = Math.max(0.1, tall - 2 * r - 0.6);
    const x = win.x + 0.3 + r + tri(hash(i * 7 + 2) * iw * 2 + Math.cos(a) * v * clock, iw);
    const y = top + 0.3 + r + tri(hash(i * 7 + 3) * ih * 2 + Math.sin(a) * v * clock, ih);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.8, F.len(r)), 0, Math.PI * 2); ctx.fill();
  });
}

/**
 * The key's entries at 3D On, where the glass holds molecules built of atoms: an entry that names its molecule (`f`) gives way to the
 * elements in it, in the colors the atoms wear. An entry without one (a dye's color) stays.
 */
function atomItems(list) {
  const els = [...new Set(list.flatMap(it => (it.f ? Object.keys(countsOf(it.f)) : [])))];
  return [...list.filter(it => !it.f), ...els.map(el => ({ color: colourOf(el), label: el }))];
}

/** What each ink in a window is: [{ color, label }], left to right under it. */
export function paintKey(ctx, F, list, x, y, w, b = null) {
  const items = b?.bodies ? atomItems(list) : list;
  const each = w / items.length;
  items.forEach((it, i) => {
    ctx.fillStyle = it.color; ctx.beginPath(); ctx.arc(F.x(x + i * each + 1), F.y(y), Math.max(2, F.len(0.8)), 0, Math.PI * 2); ctx.fill();
    say(ctx, it.label, F.x(x + i * each + 2.6), F.y(y), F.size(1.8, 4.8), { color: INKS.text, maxW: F.len(each - 3) });
  });
}

/** Mix two #rrggbb colours. */
export function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16); const pb = parseInt(b.slice(1), 16); const t = Math.max(0, Math.min(1, k));
  const ch = s => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${[16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('')}`;
}
