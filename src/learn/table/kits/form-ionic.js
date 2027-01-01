/**
 * kits/form-ionic.js — the instruments of Ligar's q14-ionic beside its unit cells (`form-cells.js`).
 *
 *   HOLES (`fmholes`)     the same small ion in the hole between four, six and eight larger ones
 *   FORMULA (`fmcount`)   a unit cell, and a row of counts for each element in it
 *   X-RAYS (`fmxray`)     a crystal on its turntable between an X-ray tube and a detector, with the peak it gives
 *   LINES (`fmlines`)     a powder's first four lines against what each cubic cell allows
 */

import { defineForm, TURN_CELLS, turnRow, yawAt, tx } from './form-parts.js';
import { instrumentFixture, column, table } from './instrument.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { cellModel, SITES, inkOf } from '../../engine/crystal-cells.js';
import { HOLES, ZN, KCL, ALLOWED, LINES } from '../../engine/structdata-cells.js';
import { addTourText } from '../tour.js';

const CM = 100;

/* ------------------------------------------------------------------ holes */

/** Anions touching round a hole, and in it a cation of the real size beside them. */
function holeModel(n, ratio) {
  const at = n === 4 ? [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(q => q / Math.sqrt(3))) : n === 6 ? [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] : SITES.corner.map(p => p.map(v => (v * 2 - 1) / Math.sqrt(3)));
  const touch = { 4: Math.sqrt(3 / 2), 6: Math.SQRT2, 8: Math.sqrt(3) }[n]; const far = Math.max(touch, 1 + ratio); const s = 1 / far;
  // The anions nearest the reader are left as a ring of wire would hide nothing: the whole set is drawn a little open, at three quarters of its size.
  const k = 0.74; return { balls: [...at.map(p => ({ p, r: s * k, color: inkOf('S') })), { p: [0, 0, 0], r: s * ratio * k, color: '#b5694a' }], rods: at.map(p => ({ a: [0, 0, 0], b: p, r: 0.02, color: '#aeb2b3' })), box: null, reach: 1 + s * k };
}
export const fmholesFixture = (id, at, title = 'Holes between ions') => instrumentFixture('fmholes', id, at, { title, cells: { ...TURN_CELLS } });
defineForm('fmholes', {
  rows: () => [turnRow(36, 84, 57.6, 9)],
  models: f => HOLES.map((h, i) => ({ key: `h${h.n}`, x: 3 + i * 39, y: 2, w: 36, h: 31, model: holeModel(h.n, ZN.cation / ZN.anion), yaw: yawAt(f) })),
  draw(ctx, F) {
    HOLES.forEach((h, i) => { const x = 21 + i * 39; tx(ctx, F, `Between ${['four', 'six', 'eight'][i]}`, x, 36.4, 2.4); tx(ctx, F, `Touches all: $\\frac{r_+}{r_-} \\ge ${h.min}$`, x, 42, 2.1, INKS.amber, 'center', 36); });
    tx(ctx, F, `$\\ce{Zn^{2+}}$: radius ${ZN.cation} pm`, 34, 51.4, 2.5); tx(ctx, F, `$\\ce{S^{2-}}$: radius ${ZN.anion} pm`, 86, 51.4, 2.5);
  }
});

/* ------------------------------------------------------------------ counting a formula */

export const COUNTS = Object.freeze([1, 2, 3, 4, 6, 8, 12]);
export const fmcountFixture = (id, at, { cell, els, key, title = 'Unit cell' }) => instrumentFixture('fmcount', id, at, {
  title, cell, els, key, cells: { view: ['See', ['Opened out', 'Cut at faces']], ...Object.fromEntries(els.map(e => [e, [e, COUNTS.map(String)]])), ...TURN_CELLS }
});
defineForm('fmcount', {
  rows: f => [{ dial: 'view', labels: f.dials.view.labels, x0: 3, x1: 56, y: 1.6, h: 6 }, turnRow(8, 50, 57.4, 9), ...f.props.els.map((e, i) => ({ dial: e, label: e, lead: 7, labels: COUNTS.map(String), x0: 60, x1: 117, y: 24 + i * 10.4, h: 7.4 }))],
  models: f => [{ key: 'cell', x: 4, y: 9.5, w: 50, h: 46, model: cellModel(f.props.cell, dialAt(f, 'view') === 2 ? 'cut' : 'open'), yaw: yawAt(f) }],
  draw(ctx, F, f) {
    tx(ctx, F, 'Atoms that belong to one cell', 90, 18, 2.4);
    f.props.els.forEach((e, i) => { const x = 72 + i * 18; ctx.fillStyle = inkOf(e); ctx.beginPath(); ctx.arc(F.x(x - 3), F.y(8), F.len(2), 0, Math.PI * 2); ctx.fill(); tx(ctx, F, e, x + 2, 8, 2.5, INKS.text, 'center'); });
  }
});

/* ------------------------------------------------------------------ X-rays */

export const fmxrayFixture = (id, at, title = 'X-ray diffraction') => instrumentFixture('fmxray', id, at, { title });
/** The diffractometer from above at 3D Off: tube, crystal on its circle, detector. */
function flatXray(ctx, F) {
  const cx = 29; const cy = 36; const R = 17; const t = (KCL.theta * Math.PI) / 180; const line = (a, b, color, w = 0.35) => { ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.3, F.len(w)); ctx.beginPath(); ctx.moveTo(F.x(a[0]), F.y(a[1])); ctx.lineTo(F.x(b[0]), F.y(b[1])); ctx.stroke(); ctx.lineWidth = 1; };
  ctx.strokeStyle = INKS.steel; ctx.lineWidth = Math.max(1, F.len(0.3)); ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), F.len(R), 0, Math.PI * 2); ctx.stroke();
  const a = [cx - Math.cos(t) * 21, cy - Math.sin(t) * 21]; const b = [cx + Math.cos(t) * 21, cy - Math.sin(t) * 21]; line(a, [cx, cy], INKS.amber); line([cx, cy], b, INKS.amber);
  ctx.fillStyle = '#8f9396'; for (const p of [a, b]) ctx.fillRect(F.x(p[0] - 3), F.y(p[1] - 2), F.len(6), F.len(4)); ctx.fillStyle = '#c9c4ba'; ctx.fillRect(F.x(cx - 5), F.y(cy), F.len(10), F.len(3.4));
}
const peaks = x => 4 + 90 * Math.exp(-(((x - KCL.theta) / 0.35) ** 2));
defineForm('fmxray', {
  /** A tube housing with its window, a brass circle with a divided limb, a crystal on a goniometer head, a detector on its arm. */
  rig: ({ L, M, piece, std }) => {
    const salt = std({ color: '#dcd9d0', roughness: 0.2, transparent: true, opacity: 0.86 }); const enamel = std({ color: '#3f463f', roughness: 0.5, metalness: 0.2 });
    piece(29, 0, 38, CM * 1.25, () => {
      const t = (KCL.theta * Math.PI) / 180; L.lathe(M.iron, L.soft([[0, 0], [0.098, 0], [0.098, 0.014], [0.09, 0.022], [0, 0.022]], 0.002), 0, 0, 0, { n: 48 }); L.lathe(M.brass, L.soft([[0, 0.022], [0.084, 0.022], [0.084, 0.0265], [0.07, 0.028], [0, 0.028]], 0.0008), 0, 0, 0, { n: 64 });
      for (let i = 0; i < 72; i++) { const q = i * Math.PI / 36; const r = i % 6 ? 0.0795 : 0.077; L.rod(M.ink, [Math.cos(q) * 0.083, 0.0272, Math.sin(q) * 0.083], [Math.cos(q) * r, 0.0277, Math.sin(q) * r], 0.00035, 4); }
      L.lathe(M.nickel, L.soft([[0, 0.028], [0.016, 0.028], [0.016, 0.046], [0.009, 0.05], [0.009, 0.066], [0, 0.066]], 0.0012), 0, 0, 0, { n: 26 }); for (const s of [-1, 1]) L.lathe(M.brass, [[0, 0], [0.004, 0], [0.004, 0.008], [0, 0.008]], s * 0.016, 0.037, 0, { n: 12, rot: [0, 0, -s * Math.PI / 2] });
      L.slab(salt, 0.03, 0.022, 0.015, 0, 0.077, 0.003, 0.0006);
      for (const s of [-1, 1]) L.at(s * Math.cos(t) * 0.098, 0, -Math.sin(t) * 0.098 - 0.004, { ry: s > 0 ? t : -t }, () => {
        L.lathe(M.iron, L.soft([[0, 0], [0.02, 0], [0.02, 0.006], [0.007, 0.012], [0.007, 0.056], [0, 0.056]], 0.0015), s * 0.02, 0, 0, { n: 24 });
        if (s < 0) { L.lathe(enamel, L.soft([[0, -0.034], [0.021, -0.034], [0.021, 0.022], [0.014, 0.03], [0, 0.03]], 0.002), -0.03, 0.077, 0, { n: 30, rot: [0, 0, -Math.PI / 2] }); L.lathe(M.brass, L.soft([[0.0045, 0], [0.0075, 0], [0.0075, 0.018], [0.0045, 0.018]], 0.0006), 0.0, 0.077, 0, { n: 20, rot: [0, 0, -Math.PI / 2] }); L.bent(M.rubber, [[-0.064, 0.077, 0], [-0.078, 0.07, -0.006], [-0.084, 0.03, -0.03], [-0.07, 0.003, -0.07]], 0.0042, 10, 30); for (const q of [-0.05, -0.01]) L.ring(M.nickel, 0.0215, 0.001, q, 0.077, 0, [0, Math.PI / 2, 0]); } else {
          L.lathe(M.nickel, L.soft([[0, -0.026], [0.014, -0.026], [0.014, 0.024], [0.011, 0.028], [0, 0.028]], 0.001), 0.026, 0.077, 0, { n: 30, rot: [0, 0, -Math.PI / 2] }); L.lathe(M.black, [[0, 0], [0.0085, 0], [0.0085, 0.0008], [0, 0.0008]], -0.0005, 0.077, 0, { n: 20, rot: [0, 0, Math.PI / 2] }); L.bent(M.rubber, [[0.054, 0.077, 0], [0.068, 0.07, -0.006], [0.074, 0.03, -0.03], [0.06, 0.003, -0.07]], 0.0028, 8, 30);
        }
      });
    });
    return { sync() {} };
  },
  draw(ctx, F, f, b) {
    if (!b.bodies) flatXray(ctx, F);
    tx(ctx, F, 'X-ray tube', 9, 56.4, 2.1, INKS.text, 'left'); tx(ctx, F, '$\\ce{KCl}$ crystal', 30, 56.4, 2.1); tx(ctx, F, 'Detector', 51, 56.4, 2.1, INKS.text, 'right');
    paintGraph(ctx, F, { x: 70, y: 9, w: 44, h: 26, xr: [10, 20], yr: [0, 100], xTicks: [10, 12, 14, 16, 18, 20], xLabel: 'Angle θ, degrees', yLabel: 'X-rays at the detector', curves: [{ pts: sample(peaks, 10, 20, 160), color: INKS.amber }], points: [{ x: KCL.theta, y: 94, label: `${KCL.theta}°`, r: 0.5, color: INKS.amber, dx: 1.6, dy: 0.6 }] });
    column(ctx, F, 92, 52, [['$n\\lambda = 2d\\,\\sin\\theta$', 49, INKS.text, 2.8], [`$\\lambda = ${KCL.lambda}\\text{ pm}$, first order ($n = 1$)`, 57.4, INKS.amber, 2.4]]);
  }
});

/* ------------------------------------------------------------------ a powder's lines */

export const fmlinesFixture = (id, at, title = 'Powder lines') => instrumentFixture('fmlines', id, at, { title, cells: { ...TURN_CELLS } });
const KINDS = [['sc', 'Simple cubic', { Po: '#9a8f9c' }], ['bcc', 'Body-centered', { Fe: '#9a8f9c' }], ['fcc', 'Face-centered', { Cu: '#9a8f9c' }]];
defineForm('fmlines', {
  rows: () => [turnRow(8, 52, 57.4, 9)],
  models: f => KINDS.map(([id, , colors], i) => ({ key: id, x: 1 + i * 22, y: 7, w: 21, h: 25, model: cellModel(id, 'open', { colors }), yaw: yawAt(f) })),
  draw(ctx, F) {
    KINDS.forEach(([id, name], i) => { const x = 11.5 + i * 22; tx(ctx, F, name, x, 35, 2, INKS.text, 'center', 20.5); tx(ctx, F, ALLOWED[id].slice(0, 4).join(' : '), x, 41.4, 2.1, INKS.amber, 'center', 19); });
    tx(ctx, F, 'Ratios of $\\sin^2\\theta$ each cell gives', 32, 49.4, 2.2, INKS.dust);
    tx(ctx, F, 'The unknown metal', 94, 5.4, 2.4);
    table(ctx, F, { cols: [['Line', 76], ['$\\sin^2\\theta$', 92], ['Over line 1', 109.5]], rows: LINES.map((v, i) => [String(i + 1), v.toFixed(4), i ? (v / LINES[0]).toFixed(2) : '1']), y: 14, step: 9, x0: 69, x1: 119, u: 2.5 });
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fmholes': T('Holes between ions', 'Three holes with the same small ion in each. Tap a number to turn them.'),
  'form:fmcount': T('Unit cell', 'Tap a view or turn the cell, then tap how many of each atom belong to it.'),
  'form:fmxray': T('X-ray diffraction', 'The crystal turns until the detector finds a peak; the graph gives the angle.'),
  'form:fmlines': T('Powder lines', 'The ratios each cubic cell gives, and the lines one metal gave.')
});
