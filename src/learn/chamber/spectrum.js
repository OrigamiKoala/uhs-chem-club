/**
 * chamber/spectrum.js — The spectra of a molecule on chart paper: mass, infrared, carbon and hydrogen (proton) NMR, and a card of typical ranges.
 * A site that uses it imports this file in its `index.js`.
 *
 *   spectrum { of: 'SMILES', open?: 'ir', tables?: ['ir', 'c13', 'h1', 'j', 'u'], ring?: [ids], notes?: { id: 'text' }, letters?: false, ... }
 *     mass  { peaks: '43:100 57:8 72:25', show?: [57], range?: [30, 80], noIon?: true }        m/z : percent of the tallest
 *     ir    { bands: [[1715, 0.95, 14], ...], after?: [[...]] }                                 wavenumber, depth (0 to 1), half width; `after` replaces them once answered
 *     c13   [[27.8, 'C1'], [205.9, 'C2'], ...]                                                  chemical shift, the carbons it comes from
 *     h1    [[1.05, 'C4', { j: 7.3 }], ...]                                                     chemical shift, the atoms whose hydrogens it comes from.
 *           The area and the lines are worked out from the structure (`spectra.js`). `j` in Hz, or [[2, 7.1], [1, 1.5]] for two groups of neighbors; `broad`, `blur`,
 *           `mixed: true` for sets that overlap into one signal (the hydrogens of a ring with one group on it)
 *     plain: true     no enlarged signals over the sheet (before splitting is taught)     hz: true    the line spacing printed under each one
 *     unit: 4.5       areas printed as step heights, this much for each hydrogen          apart: true two hydrogens of one CH2 that do not match
 *   `of` is never shown. `verify:chamber` checks each sheet against it, and once the stage is answered its atoms and their signals carry the same letters.
 *
 *   panel: 'spectrum'   stands the sheets beside a stage or a lead card whose answer is given some other way
 *                       `panelAfter: 'spectrum'` keeps them back until the stage is answered, for a stage that asks what they will show
 *   kind: 'spectrum'    the answer is given on the sheet: tap peaks          answer { marks: ['m86'] }        payload { marks }
 *                       with `ask: 'place'`, a pencil line set on the axis   answer { at: 2253, tol: 120 }    payload { at }
 *   Peak ids: 'm86', 'i1715', 'c27.8', 'h1.05': the sheet's letter and the number as it is typed in the data.
 */
import { addKind } from './grade.js';
import { addPanel } from './chamber.js';
import { readSpectrum, peakOf } from './spectra.js';
import { paintSheet, sheetBox, pencilRing, INK, PENCIL, PEN2 } from './paper.js';
import { renderMath } from '../../ui/math.js';
import { esc } from '../../ui/layout.js';

const NAMES = { mass: 'Mass', ir: 'Infrared', c13: '$\\ce{^{13}C}$', h1: '$\\ce{^{1}H}$', table: 'Table' };
const PLAIN = { mass: 'Mass spectrum', ir: 'Infrared spectrum', c13: 'Carbon NMR spectrum', h1: 'Hydrogen NMR spectrum', table: 'Table of typical ranges' };
const AXIS = { mass: 'm/z', ir: 'Wavenumber, cm\u207b\u00b9', c13: 'Chemical shift, ppm', h1: 'Chemical shift, ppm' };
const MHZ = 300; const LETTERS = 'abcdefghijk';

/** Typical ranges, rounded as the usual tables give them. */
export const TABLES = {
  ir: ['Infrared, $\\text{cm}^{-1}$', [['$\\ce{O-H}$, alcohol', '3200 to 3600, broad'], ['$\\ce{N-H}$', '3300 to 3500'], ['$\\ce{O-H}$, carboxylic acid', '2500 to 3300, very broad'], ['$\\ce{C-H}$, carbon in a double bond or a benzene ring', '3000 to 3100'], ['$\\ce{C-H}$, other carbons', '2850 to 3000'], ['$\\ce{C#N}$', '2210 to 2260'], ['$\\ce{C=O}$', '1650 to 1820'], ['$\\ce{C=C}$', '1580 to 1680'], ['$\\ce{C-O}$', '1000 to 1300']]],
  c13: ['$\\ce{^{13}C}$ NMR, ppm', [['Carbon with only $\\ce{C}$ and $\\ce{H}$ beside it', '5 to 45'], ['Carbon beside $\\ce{C=O}$', '20 to 50'], ['Carbon on $\\ce{N}$, $\\ce{Cl}$ or $\\ce{Br}$', '25 to 65'], ['Carbon on $\\ce{O}$', '50 to 90'], ['$\\ce{C=C}$ and benzene rings', '100 to 165'], ['$\\ce{C=O}$ with $\\ce{O}$ or $\\ce{N}$ on it', '160 to 185'], ['$\\ce{C=O}$ with only $\\ce{C}$ or $\\ce{H}$ on it', '190 to 220']]],
  h1: ['$\\ce{^{1}H}$ NMR, ppm', [['$\\ce{H}$ on a carbon with only $\\ce{C}$ and $\\ce{H}$ beside it', '0.8 to 1.8'], ['$\\ce{H}$ on a carbon beside $\\ce{C=O}$ or a benzene ring', '2.0 to 3.0'], ['$\\ce{H}$ on a carbon with $\\ce{N}$', '2.3 to 3.0'], ['$\\ce{H}$ on a carbon with $\\ce{Cl}$ or $\\ce{Br}$', '3.0 to 4.5'], ['$\\ce{H}$ on a carbon with $\\ce{O}$', '3.2 to 5.0'], ['$\\ce{H}$ on $\\ce{C=C}$', '4.6 to 7.7'], ['$\\ce{H}$ on a benzene ring', '6.5 to 8.3'], ['$\\ce{CH=O}$', '9.4 to 10.0'], ['$\\ce{O-H}$, alcohol', '1 to 5']]],
  u: ['Mass of one atom, u', [['$\\ce{^{1}H}$', '1.0078'], ['$\\ce{^{12}C}$', '12.0000'], ['$\\ce{^{14}N}$', '14.0031'], ['$\\ce{^{16}O}$', '15.9949']]],
  j: ['Line spacing, Hz', [['Neighbors in a chain that turns freely', 'about 7'], ['Neighbors on a benzene ring, ortho', '7 to 9'], ['Across a double bond, on the same side', '6 to 13'], ['Across a double bond, on opposite sides', '14 to 18']]]
};

addKind('spectrum', {
  ask: 'Give your answer on the spectrum first.',
  blank: p => !(p?.marks?.length || Number.isFinite(p?.at)),
  solution: stage => (stage.ask === 'place' ? { at: stage.answer.at } : { marks: [...stage.answer.marks] }),
  grade(stage, scene, p) {
    if (stage.ask === 'place') return Math.abs(p.at - stage.answer.at) <= stage.answer.tol ? { ok: true } : { ok: false, generic: true, msg: 'It does not stand there. Think again about which way it moves, and how far.' };
    const want = stage.answer.marks; const right = p.marks.filter(m => want.includes(m)).length;
    if (right === want.length && p.marks.length === want.length) return { ok: true };
    if (right === p.marks.length) return { ok: false, msg: 'What you have marked is right, but there are more.', generic: false };
    return { ok: false, generic: true, msg: p.marks.length > want.length ? 'Some of those do not fit. There are fewer than you have marked.' : 'That is not the peak the question asks about.' };
  }
});

/** Places along a line moved apart until each has `gap` of room, kept within `lo` and `hi`. */
export function spread(xs, gap, lo, hi) {
  const order = xs.map((x, k) => [x, k]).sort((a, b) => a[0] - b[0]); const room = order.length > 1 ? Math.min(gap, (hi - lo) / (order.length - 1)) : gap; const at = order.map(o => Math.max(lo, Math.min(hi, o[0])));
  for (let it = 0; it < 80; it++) { let moved = false; for (let k = 1; k < at.length; k++) { const d = room - (at[k] - at[k - 1]); if (d > 0.05) { at[k - 1] -= d / 2; at[k] += d / 2; moved = true; } } if (at[0] < lo) { at[0] = lo; moved = true; } if (at[at.length - 1] > hi) { at[at.length - 1] = hi; moved = true; } if (!moved) break; }
  const out = []; order.forEach((o, k) => { out[o[1]] = at[k]; }); return out;
}
/** The enlarged signals of a hydrogen sheet: where each stands and how many pixels one hertz takes, the same for all of them. */
export function enlarged(peaks, xOf, l, r) {
  const wide = p => (p.lines[p.lines.length - 1][0] - p.lines[0][0]) + (p.broad ? 26 : 12); const gap = 9; const sum = peaks.reduce((s, p) => s + wide(p), 0); const hz = Math.max(0.2, Math.min(2.6, (r - l - gap * (peaks.length - 1)) / sum));
  const boxes = peaks.map(p => ({ p, w: wide(p) * hz, x: xOf(p.at) })).sort((a, b) => a.x - b.x); let from = l; for (const b of boxes) { b.l = Math.max(from, b.x - b.w / 2); from = b.l + b.w + gap; }
  let to = r; for (const b of [...boxes].reverse()) { if (b.l + b.w > to) b.l = to - b.w; to = b.l - gap; } return { hz, boxes };
}
const noise = k => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v) - 0.5; };
const show = (kind, v) => (kind === 'h1' ? v.toFixed(2) : kind === 'c13' ? v.toFixed(1) : String(v));

addPanel('spectrum', (host, stage, onChange) => {
  const S = stage.spectrum; let read = readSpectrum(S); const mine = stage.kind === 'spectrum'; const placing = mine && stage.ask === 'place'; const kinds = ['mass', 'ir', 'c13', 'h1'].filter(k => read[k]); const tabs = [...kinds, ...(S.tables ? ['table'] : [])];
  let on = S.open || kinds[0] || 'table'; let marks = []; let at = null; let locked = false; let told = false; let names = null; let W = 0; let H = 0; let spots = []; let base = null; let baseKey = ''; let axis = null;
  host.classList.add('is-over');
  host.innerHTML = `<div class="ch-spectrum">
    <div class="ch-sheet-keys"><div class="ch-sheet-tabs" role="tablist">${tabs.map(k => `<button type="button" role="tab" class="btn-secondary quest-btn-sm" data-sheet="${k}">${renderMath(NAMES[k])}${k === 'c13' || k === 'h1' ? '<span class="ch-sheet-nmr"> NMR</span>' : ''}</button>`).join('')}</div>${mine ? `<div class="ch-sheet-step"><button type="button" class="btn-secondary quest-btn-sm" data-step="-1" aria-label="${placing ? 'Move the line left' : 'Peak to the left'}">\u25c2</button><output aria-live="polite"></output><button type="button" class="btn-secondary quest-btn-sm" data-step="1" aria-label="${placing ? 'Move the line right' : 'Peak to the right'}">\u25b8</button></div>` : ''}</div>
    <div class="ch-sheet"><canvas role="img"></canvas><div class="ch-sheet-table hidden${(S.tables || []).length === 1 ? ' is-short' : ''}">${(S.tables || []).map(t => `<table><caption>${renderMath(TABLES[t][0])}</caption><tbody>${TABLES[t][1].map(([a, b]) => `<tr><td>${renderMath(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`).join('')}</div></div>
  </div>`;
  const q = s => host.querySelector(s); const canvas = q('canvas'); const box = q('.ch-sheet'); const out = q('output');
  const peaks = () => read[on] || []; const lit = id => marks.includes(id);

  /* ---------------------------------------------------------------- the axis of a sheet */

  function scaleOf(kind, inner) {
    const L = inner.x + (kind === 'ir' ? 16 : 14); const R = inner.x + inner.w - 12; const ps = read[kind]; let a; let b; let major; let minor;
    if (kind === 'mass') { const [lo, hi] = S.mass.range || [Math.floor((Math.min(...ps.map(p => p.at)) - 4) / 10) * 10, Math.ceil((Math.max(...ps.map(p => p.at)) + 4) / 10) * 10]; a = lo; b = hi; major = hi - lo > 90 ? 20 : 10; minor = major / 2; }
    else if (kind === 'ir') { a = 3800; b = 550; major = 500; minor = 100; } else if (kind === 'c13') { a = 225; b = 0; major = 20; minor = 10; } else { a = S.top || Math.ceil(Math.max(...ps.map(p => p.at)) + 0.5); b = 0; major = 1; minor = 0.5; }
    const x = v => L + (R - L) * (v - a) / (b - a); const v = px => a + (px - L) / (R - L) * (b - a); const lo = Math.min(a, b); const hi = Math.max(a, b); const ticks = []; for (let t = Math.ceil(lo / major - 1e-9) * major; t <= hi + 1e-9; t += major) ticks.push(Math.round(t * 100) / 100);
    if ((R - L) / ticks.length < 30) for (let k = ticks.length - 1; k >= 0; k--) if (k % 2 !== (kind === 'mass' ? 0 : 0)) ticks.splice(k, 1);
    const lines = []; for (let t = Math.ceil(lo / minor - 1e-9) * minor; t <= hi + 1e-9; t += minor) lines.push(t); return { kind, L, R, x, v, a, b, ticks, lines, major };
  }

  /* ---------------------------------------------------------------- what is printed on it */

  let bottom = 0; // where a line set by hand ends: over the printed numbers
  function paint() {
    if (!W) return; const c = canvas.getContext('2d'); const d = Math.min(2, window.devicePixelRatio || 1); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); spots = [];
    const key = `${W}|${H}|${on}`; const b = sheetBox(W, H); const inner = b.in; if (on === 'table') q('.ch-sheet-table').style.inset = `${Math.round(inner.y + (H < 230 ? 1 : 12))}px ${Math.round(W - inner.x - inner.w + (H < 230 ? 14 : 34))}px ${Math.round(H - inner.y - inner.h + 2)}px ${Math.round(inner.x + (H < 230 ? 14 : 28))}px`; const small = H < 230; const foot = small ? 15 : 30; axis = on === 'table' ? null : scaleOf(on, inner);
    if (base && baseKey === key && base.width) c.drawImage(base, 0, 0, W, H); else {
      const lines = axis ? { x: axis.lines.map(axis.x), y: [], major: new Set(axis.ticks.map(axis.x)) } : null; if (axis) for (let k = 0; k <= 10; k++) { const y = inner.y + (inner.h - foot) * k / 10; lines.y.push(y); if (k % 5 === 0) lines.major.add(y); }
      base = document.createElement('canvas'); base.width = Math.round(W * d); base.height = Math.round(H * d); baseKey = key; const x = base.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); paintSheet(x, W, H, lines); c.drawImage(base, 0, 0, W, H);
    }
    if (!axis) return;
    const T = inner.y; const B = inner.y + inner.h - foot; bottom = B; const size = small ? 10 : 12; const x = c;
    x.fillStyle = INK; x.font = `600 ${size}px Quantico, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (const t of axis.ticks) { const px = axis.x(t); x.fillRect(Math.round(px), B, 1, 4); x.fillText(String(t), px, B + (small ? 12 : 16)); }
    if (!small) { x.textAlign = 'right'; x.fillText(AXIS[on], axis.R, B + 29); }
    x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.moveTo(axis.L - 6, B + 0.5); x.lineTo(axis.R + 6, B + 0.5); x.stroke();
    x.save(); x.shadowColor = 'rgba(27,32,48,0.35)'; x.shadowBlur = 0.8; ({ mass: massSheet, ir: irSheet, c13: carbonSheet, h1: protonSheet })[on](x, T, B, size, small); x.restore();
    if (placing && at !== null && on === 'ir') { const px = axis.x(at); x.strokeStyle = PENCIL; x.lineWidth = 2.2; x.beginPath(); for (let k = 0; k <= 20; k++) x[k ? 'lineTo' : 'moveTo'](px + noise(k) * 1.1, T + 14 + (bottom - T - 14) * k / 20); x.stroke(); tag(x, String(Math.round(at)), px, T + 10, size + 1, PENCIL); }
    for (const s of spots) { const hit = lit(s.id) || S.ring?.includes(s.id); if (hit && s.main) pencilRing(x, s.x, s.y, s.rx || 11, s.ry || 12, s.at); const note = S.notes?.[s.id]; if (note && s.main) { x.font = `italic 700 ${size + 1}px Quantico, sans-serif`; const wide = x.measureText(note).width; const right = s.x + 16 + wide < axis.R + 8; x.fillStyle = PENCIL; x.textAlign = right ? 'left' : 'right'; x.textBaseline = 'middle'; x.fillText(note, s.x + (right ? 16 : -16), s.y + (s.ny || 0)); } }
  }
  function tag(x, text, px, py, size, col = INK) { x.font = `700 ${size}px Quantico, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(text).width + 6; x.save(); x.shadowColor = 'transparent'; x.fillStyle = 'rgba(236,229,212,0.86)'; x.fillRect(px - w / 2, py - size * 0.62, w, size * 1.2); x.restore(); x.fillStyle = col; x.fillText(text, px, py + 0.5); }
  /** A number printed on its side, as plotters do over a peak. */
  function upright(x, text, px, py, size, col = INK) { x.save(); x.translate(px, py); x.rotate(-Math.PI / 2); x.font = `600 ${size}px Quantico, sans-serif`; x.fillStyle = col; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(text, 0, 0); x.restore(); }
  const letter = id => (told && names ? names.get(id) : null);

  function massSheet(x, T, B, size) {
    const top = T + size * 2.1; const y = h => B - (B - top) * h; const wide = Math.max(1.6, Math.min(4, (axis.R - axis.L) / Math.abs(axis.b - axis.a) * 0.5)); const placed = [];
    for (const p of peaks()) { const px = axis.x(p.at); x.fillStyle = INK; x.fillRect(px - wide / 2, y(p.h), wide, B - y(p.h)); spots.push({ id: p.id, at: p.at, main: true, x: px, y: y(p.h), rx: 12, ry: 11 }); }
    const first = p => (lit(p.id) || S.mass.show?.includes(p.at) || S.ring?.includes(p.id) ? 2 : 0) + p.h;
    for (const p of [...peaks()].sort((a, b) => first(b) - first(a))) { if (p.h < 0.05 && first(p) < 1) continue; const px = axis.x(p.at); const text = String(p.at); const w = text.length * size * 0.6 + 4; const py = y(p.h) - size * 0.8; const r = { l: px - w / 2, r: px + w / 2, t: py - size * 0.6, b: py + size * 0.6 }; const blocked = placed.some(o => o.l < r.r && o.r > r.l && o.t < r.b && o.b > r.t) || peaks().some(o => o !== p && Math.abs(axis.x(o.at) - px) < w / 2 && y(o.h) < r.b); if (blocked && !(lit(p.id) || S.ring?.includes(p.id))) continue; placed.push(r); tag(x, text, px, lit(p.id) || S.ring?.includes(p.id) ? py - 9 : py, size, lit(p.id) ? PENCIL : INK); }
  }
  function irSheet(x, T, B, size, small) {
    const top = T + (B - T) * 0.06; const low = B - (small ? 30 : 42); const bands = peaks(); const y = v => low - (low - top) * v; const curve = v => { let t = 0.965 - 0.02 * Math.sin(v / 640) + 0.004 * noise(Math.round(v)); for (const p of bands) { const k = Math.abs(v - p.at) / p.wide; t *= 1 - Math.min(0.985, p.h) * (p.wide > 45 ? Math.exp(-0.69 * k * k) : 1 / (1 + k ** 2.3)); } return Math.max(0.01, t); };
    x.strokeStyle = INK; x.lineJoin = 'round'; x.lineWidth = 1.5; x.beginPath(); const n = Math.round((axis.R - axis.L) * 2); for (let k = 0; k <= n; k++) { const px = axis.L + (axis.R - axis.L) * k / n; x[k ? 'lineTo' : 'moveTo'](px, y(curve(axis.v(px)))); } x.stroke();
    const xs = spread(bands.map(p => axis.x(p.at)), size + 2, axis.L + 4, axis.R - 2); const base = B - 3;
    bands.forEach((p, k) => { const px = axis.x(p.at); let deepest = curve(p.at); for (let v = p.at - 12; v <= p.at + 12; v += 3) deepest = Math.min(deepest, curve(v)); const tip = y(deepest); x.strokeStyle = 'rgba(27,32,48,0.4)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(px, tip + 2); x.lineTo(px, low + 2); x.lineTo(xs[k], base - size * 2.6); x.stroke(); bottom = Math.min(bottom, base - size * 2.8); upright(x, String(p.at), xs[k], base, size, lit(p.id) ? PENCIL : INK); spots.push({ id: p.id, at: p.at, main: true, x: px, y: tip, rx: p.wide > 45 ? 22 : 10, ry: 14, ny: -8 }, { id: p.id, x: xs[k], y: base - size }); });
  }
  function carbonSheet(x, T, B, size, small) {
    const top = T + size * (small ? (told ? 5.2 : 4.4) : 5.6); const tall = B - 4 - top; x.strokeStyle = INK; x.lineWidth = 1.3; x.beginPath(); const y = v => B - 4 - v; const n = Math.round((axis.R - axis.L) * 1.5); const ps = peaks(); const max = Math.max(...ps.map(p => p.h));
    for (let k = 0; k <= n; k++) { const px = axis.L + (axis.R - axis.L) * k / n; x[k ? 'lineTo' : 'moveTo'](px, y(noise(k + 3) * 2)); } x.stroke(); const xs = spread(ps.map(p => axis.x(p.at)), size + 2, axis.L + 6, axis.R - 4);
    ps.forEach((p, k) => { const px = axis.x(p.at); const h = tall * p.h / max; x.strokeStyle = INK; x.lineWidth = 1.7; x.beginPath(); x.moveTo(px - 1.6, y(0)); x.lineTo(px, y(h)); x.lineTo(px + 1.6, y(0)); x.stroke(); x.strokeStyle = 'rgba(27,32,48,0.4)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(px, y(h) - 2); x.lineTo(px, top - 6); x.lineTo(xs[k], top - 13); x.stroke(); const l = letter(p.id); upright(x, l ? `${show('c13', p.at)} ${l}` : show('c13', p.at), xs[k], top - 15, size, lit(p.id) || l ? PENCIL : INK); spots.push({ id: p.id, at: p.at, main: true, x: px, y: y(h), rx: 10, ry: 12 }, { id: p.id, x: xs[k], y: top - 26 }); });
  }
  function protonSheet(x, T, B, size, small) {
    const ps = peaks(); const areas = B - (small ? 14 : 20); const big = !S.plain; const tight = big && B - T <= 120; /* no room for both views on a small sheet: only the enlarged one */ const roof = big ? T + (areas - T) * 0.46 : T + size * (small ? 2 : 2.4); const shape = p => ({ s: p.broad ? 9 : p.blur ? p.blur / 2.4 : 0.9 });
    const lines = ps.flatMap(p => p.lines.map(([hz, share]) => ({ at: p.at + hz / MHZ, k: share * p.n * (p.broad ? 0.12 : p.blur ? 0.35 : 1), s: shape(p).s / MHZ }))); const f = v => lines.reduce((s, l) => s + l.k / (1 + ((v - l.at) / l.s) ** 2), 0); const n = Math.round((axis.R - axis.L) * 5); const ys = Array.from({ length: n + 1 }, (_, k) => f(axis.v(axis.L + (axis.R - axis.L) * k / n))); const max = Math.max(...ys); const room = areas - 5 - roof - (big ? 6 : 0);
    x.strokeStyle = INK; x.lineWidth = 1.4; x.lineJoin = 'round'; if (!tight) { x.beginPath(); ys.forEach((v, k) => x[k ? 'lineTo' : 'moveTo'](axis.L + (axis.R - axis.L) * k / n, areas - 5 - room * v / max + noise(k) * 0.7)); x.stroke(); }
    const unit = S.unit || 1; const total = ps.reduce((s, p) => s + p.n, 0); const high = p => { const px = axis.x(p.at); let m = 0; for (let k = Math.max(0, Math.round((px - axis.L) * 5) - 40); k <= Math.min(n, Math.round((px - axis.L) * 5) + 40); k++) m = Math.max(m, ys[k]); return areas - 5 - room * m / max; };
    // The step line: it climbs over each signal by as much as the signal's area.
    if (S.steps) { let sum = 0; const y = v => areas - 8 - (areas - 8 - roof) * 0.92 * v / total; x.strokeStyle = PEN2; x.lineWidth = 1.5; x.beginPath(); x.moveTo(axis.L, y(0)); for (const p of [...ps].sort((a, b) => b.at - a.at)) { const px = axis.x(p.at); x.lineTo(px - 9, y(sum)); const from = sum; sum += p.n; x.bezierCurveTo(px - 2, y(from), px + 2, y(sum), px + 9, y(sum)); } x.lineTo(axis.R, y(sum)); x.stroke(); }
    // The area of each signal, bracketed under it.
    const ax = spread(ps.map(p => axis.x(p.at)), size * (unit === 1 ? 1.5 : 2.6), axis.L + 6, axis.R - 6); ps.forEach((p, k) => { const px = axis.x(p.at); x.strokeStyle = PEN2; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px - 7, areas - 2); x.lineTo(px - 7, areas + 1); x.lineTo(px + 7, areas + 1); x.lineTo(px + 7, areas - 2); x.stroke(); x.font = `700 ${size}px Quantico, sans-serif`; x.fillStyle = PEN2; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(unit === 1 ? String(p.n) : (p.n * unit).toFixed(1), ax[k], areas + (small ? 8 : 11)); });
    const word = p => { const l = letter(p.id); return l ? `${show('h1', p.at)} ${l}` : show('h1', p.at); };
    if (!big) { const xs = spread(ps.map(p => axis.x(p.at)), size * 3.1, axis.L + size * 1.5, axis.R - size * 1.4); ps.forEach((p, k) => { const px = axis.x(p.at); const y = high(p); x.strokeStyle = 'rgba(27,32,48,0.35)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(px, y - 3); x.lineTo(px, roof - 4); x.lineTo(xs[k], roof - 9); x.stroke(); tag(x, word(p), xs[k], roof - 9 - size * 0.7, size, lit(p.id) || letter(p.id) ? PENCIL : INK); spots.push({ id: p.id, at: p.at, main: true, x: px, y, rx: 13, ry: 13 }, { id: p.id, x: xs[k], y: roof - 16 }); }); return; }
    // Each signal enlarged over its place, all at one scale, so a spacing in one can be laid against a spacing in another.
    const E = enlarged(ps, axis.x, axis.L + 2, axis.R - 2); const lift = T + size * 1.9; const floor = tight ? areas - 11 - (S.hz ? size * 1.2 : 0) : T + (areas - T) * 0.36 - (S.hz ? size * 1.3 : 0);
    for (const b of E.boxes) {
      const p = b.p; const mid = b.l + b.w / 2; const most = Math.max(...p.lines.map(l => l[1])); const w = shape(p).s; const g = hz => p.lines.reduce((s, [o, k]) => s + (k / most) / (1 + ((hz - o) / w) ** 2), 0); x.strokeStyle = INK; x.lineWidth = 1.4; x.beginPath(); const m = Math.round(b.w * 2.5); let peak = 0; for (let k = 0; k <= m; k++) peak = Math.max(peak, g((k / m - 0.5) * b.w / E.hz));
      for (let k = 0; k <= m; k++) { const hz = (0.5 - k / m) * b.w / E.hz; const foot = Math.min(1, Math.min(k, m - k) / (m * 0.22)); const ease = foot * foot * (3 - 2 * foot); x[k ? 'lineTo' : 'moveTo'](b.l + b.w * k / m, floor - (floor - lift - 6) * (p.broad ? 0.45 : 1) * g(hz) * ease / peak); } x.stroke();
      x.strokeStyle = 'rgba(27,32,48,0.35)'; x.lineWidth = 0.8; x.beginPath(); if (!tight) { x.moveTo(mid, floor + (S.hz ? size * 1.7 : 3)); x.lineTo(axis.x(p.at), Math.min(high(p) - 3, areas - 14)); } else { x.moveTo(mid, floor + 2); x.lineTo(axis.x(p.at), areas - 2); } x.stroke();
      const wide = x.measureText(word(p)).width; b.tx = mid; b.tw = wide; spots.push({ id: p.id, at: p.at, main: true, x: mid, y: (lift + floor) / 2, rx: Math.max(13, b.w / 2 + 3), ry: (floor - lift) / 2 + 3 }, { id: p.id, x: axis.x(p.at), y: tight ? areas : high(p) });
      if (S.hz && !p.mixed && p.groups.length && p.lines.length > 1) { x.font = `600 ${size - 1}px Quantico, sans-serif`; x.fillStyle = PEN2; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.groups.filter(([k]) => k).map(([, j]) => j.toFixed(1)).join(', '), mid, floor + size * (tight ? 0.7 : 1.05)); }
    }
    const tx = spread(E.boxes.map(b => b.tx), size * (told ? 3.5 : 2.9), axis.L + size * 1.2, axis.R - size * 1.2); E.boxes.forEach((b, k) => tag(x, word(b.p), tx[k], T + size * 0.7, size, lit(b.p.id) || letter(b.p.id) ? PENCIL : INK));
  }

  /* ---------------------------------------------------------------- touch */

  const hit = (px, py) => { let win = null; for (const s of spots) { const dx = Math.max(0, Math.abs(px - s.x) - (s.rx > 14 ? s.rx - 14 : 0)); const d = dx + Math.abs(py - s.y) * 0.12; if (dx < 26 && (!win || d < win.d)) win = { d, id: s.id }; } return win?.id || null; };
  const put = v => { at = Math.max(Math.min(axis.a, axis.b), Math.min(Math.max(axis.a, axis.b), Math.round(v / 10) * 10)); tell(); };
  function toggle(id) { const k = marks.indexOf(id); if (k >= 0) marks.splice(k, 1); else if (stage.one || stage.answer?.marks?.length === 1) marks = [id]; else marks.push(id); tell(); }
  function tell() { if (out) { const p = marks.length ? peakOf(read, marks[marks.length - 1]) : null; out.textContent = placing ? (at === null ? '' : String(at)) : p ? show(kinds.find(k => read[k].includes(p)), p.at) : ''; } paint(); onChange(); }
  let held = false; const where = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => { if (!mine || locked || on === 'table') return; const [px, py] = where(e); if (placing) { held = true; canvas.setPointerCapture?.(e.pointerId); put(axis.v(px)); } else { const id = hit(px, py); if (id) toggle(id); } });
  canvas.addEventListener('pointermove', e => { if (held) put(axis.v(where(e)[0])); }); canvas.addEventListener('pointerup', () => { held = false; }); canvas.addEventListener('pointercancel', () => { held = false; });
  function step(d) {
    if (locked || on === 'table') return; if (placing) { put((at ?? (axis.a + axis.b) / 2) + d * 10 * Math.sign(axis.b - axis.a)); return; }
    const list = [...peaks()].sort((a, b) => axis.x(a.at) - axis.x(b.at)); const last = marks[marks.length - 1]; const k = list.findIndex(p => p.id === last); let n = k < 0 ? (d > 0 ? 0 : list.length - 1) : k + d; while (list[n] && lit(list[n].id)) n += d; if (!list[n]) return; if (k >= 0) marks.pop(); marks.push(list[n].id); tell();
  }
  for (const b of host.querySelectorAll('[data-step]')) b.addEventListener('click', () => step(Number(b.dataset.step)));
  function turn(k) { on = k; for (const b of host.querySelectorAll('[data-sheet]')) { const yes = b.dataset.sheet === k; b.setAttribute('aria-selected', String(yes)); b.classList.toggle('is-on', yes); } q('.ch-sheet-table').classList.toggle('hidden', k !== 'table'); canvas.setAttribute('aria-label', words(k)); paint(); }
  /** The sheet in words, for a screen reader. */
  const words = k => (k === 'table' ? PLAIN.table : `${PLAIN[k]}. ${read[k].map(p => (k === 'mass' ? `${p.at}, ${Math.round(p.h * 100)} percent` : k === 'h1' ? `${show(k, p.at)}, area ${Number((p.n * (S.unit || 1)).toFixed(1))}${S.plain ? '' : `, ${p.mixed ? 'many' : p.lines.length} line${p.lines.length === 1 && !p.mixed ? '' : 's'}`}` : show(k, p.at))).join('; ')}`);
  for (const b of host.querySelectorAll('[data-sheet]')) b.addEventListener('click', () => turn(b.dataset.sheet));
  function size() { const r = box.getBoundingClientRect(); const w = Math.max(200, Math.round(r.width || 0)); const h = Math.max(96, Math.round(Math.min(r.height || 0, 900))); if (w === W && h === H) return; W = w; H = h; const d = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); paint(); }
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null; watch?.observe(box); turn(on); size(); document.fonts?.ready?.then(() => { if (!gone) paint(); }); let gone = false;

  return {
    payload: () => (!mine ? {} : placing ? { at: at === null ? NaN : at } : { marks: [...marks] }),
    set(p) { if (Number.isFinite(p.at)) { turn('ir'); at = p.at; } else { marks = [...p.marks]; const k = kinds.find(n => read[n].some(z => z.id === marks[0])); if (k && k !== on) turn(k); } tell(); },
    clear() { marks = []; at = null; tell(); },
    lock(v) { locked = v; for (const b of host.querySelectorAll('[data-step]')) b.disabled = v; },
    /** Once answered: the letters go on, and any band that was held back. Returns { atom id: letter } for the molecule. */
    reveal() {
      told = true; if (S.ir?.after) read = { ...read, ...readSpectrum({ ...S, ir: { bands: S.ir.after } }), mass: read.mass }; const by = {};
      if (S.letters !== false && !S.plain) for (const kind of S.h1 ? ['h1'] : S.c13 ? ['c13'] : []) { names = names || new Map(); [...read[kind]].sort((a, b) => b.at - a.at).forEach((p, k) => { names.set(p.id, LETTERS[k]); for (const id of p.atoms) by[id.replace(/h\d+$/, '')] = by[id.replace(/h\d+$/, '')] ? `${by[id.replace(/h\d+$/, '')]}, ${LETTERS[k]}` : LETTERS[k]; }); }
      paint(); return by;
    },
    /** For the checks: where a finger goes to mark this peak. */
    spot(id) { const k = kinds.find(n => read[n].some(p => p.id === id)); if (k !== on) turn(k); return spots.find(s => s.id === id && s.main) || null; }, hit,
    dispose() { gone = true; watch?.disconnect(); host.classList.remove('is-over'); }
  };
}, { area: 'glass' });
