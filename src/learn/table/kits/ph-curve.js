/**
 * kits/ph-curve.js — the curve plotter, registered on the ph kit (`ph-registry.js`). Verdigris's titration bench (`q6-titrate`).
 *
 *   CURVE  a flat plot of pH (up) against the mL poured (across). It draws only the readings the burette has written on the paper strip
 *          (`ph-burette.js`: label "<burette>|<flask>"), a dot for each pour joined by straight lines, so a stretch that was poured in one
 *          big measure is a straight line and a curve holds nothing the player did not pour. With `mark` it carries a marker the
 *          player slides along the volume axis, and prints the pH that was recorded there.
 *
 * A THIN WRAPPER: the points are the recorder's rows, which are the planner's pH at the volume poured. Flat at 3D On and Off alike.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ionText } from './ph-flask.js';
import { fmt } from '../../engine/phdata.js';
import { mlText } from './ph-burette.js';
import './ph-curve-tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
export const CURVE_INKS = Object.freeze(['#dcd6cc', '#78a142']);

/** The readings of one flask of a burette, in the order they were poured. */
export const curveRows = (state, bid, k) => state.recorder.rows.filter(r => r.label === `${bid}|${k}`);

/** The plot's rectangle inside the fixture (table units from its top left). */
export function plotRect(f) {
  const p = f.props;
  const top = p.mark ? 21 : 10;
  const x0 = 9; const x1 = f.size.w - 3;
  return { x0, x1, y0: top, y1: f.size.h - 11.5, w: x1 - x0, h: f.size.h - 11.5 - top };
}

function paintCurve(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const R = plotRect(f);
  const X = mL => R.x0 + (mL / p.xMax) * R.w;
  const Y = pH => R.y1 - (pH / 14) * R.h;
  ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(R.x0), F.y(R.y0), F.len(R.w), F.len(R.h));
  ctx.strokeStyle = 'rgba(160,150,136,0.32)';
  for (let v = 0; v <= 14; v += 2) {
    ctx.beginPath(); ctx.moveTo(F.x(R.x0), F.y(Y(v))); ctx.lineTo(F.x(R.x1), F.y(Y(v))); ctx.stroke();
    put(ctx, String(v), F.x(R.x0 - 1.4), F.y(Y(v)), F.size(2.3, 6.8), { align: 'right', color: DUST });
  }
  for (let m = 0; m <= p.xMax + 1e-9; m += p.xTick) {
    ctx.beginPath(); ctx.moveTo(F.x(X(m)), F.y(R.y1)); ctx.lineTo(F.x(X(m)), F.y(R.y1 + 1.2)); ctx.stroke();
    put(ctx, String(m), F.x(X(m)), F.y(R.y1 + 3.2), F.size(2.3, 6.8), { color: DUST });
  }
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(R.x0)) + 0.5, Math.round(F.y(R.y0)) + 0.5, Math.round(F.len(R.w)), Math.round(F.len(R.h)));
  put(ctx, 'pH', F.x(R.x0 - 1.4), F.y(R.y0 - 3.0), F.size(2.4, 7.0), { color: DUST, weight: 700, align: 'right' });
  put(ctx, 'mL poured', F.x(R.x1), F.y(f.size.h - 3.8), F.size(2.2, 6.6), { color: DUST, align: 'right' });
  const all = p.series.map((s, k) => ({ s, rows: curveRows(state, p.burette, s.sample) }));
  all.forEach(({ s, rows }, k) => {
    const ink = CURVE_INKS[k % CURVE_INKS.length];
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.8, F.len(0.45)); ctx.beginPath();
    rows.forEach((r, i) => { const px = F.x(X(r.x)); const py = F.y(Y(r.y)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = ink;
    for (const r of rows) { ctx.beginPath(); ctx.arc(F.x(X(r.x)), F.y(Y(r.y)), Math.max(1.4, F.len(0.5)), 0, Math.PI * 2); ctx.fill(); }
  });
  if (p.mark) {
    const m = f.dials.mark.value;
    if (m > 0) {
      ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1.8, F.len(0.45));
      ctx.beginPath(); ctx.moveTo(F.x(X(m)), F.y(R.y0)); ctx.lineTo(F.x(X(m)), F.y(R.y1)); ctx.stroke(); ctx.lineWidth = 1;
      // What was recorded at the marker, in each curve's own ink.
      put(ctx, `${mlText(m)} mL`, F.x(R.x0 + 3), F.y(R.y0 - 3.4), F.size(3, 7.4), { align: 'left', color: AMBER, weight: 700 });
      all.forEach(({ rows }, k) => {
        const q = rows.find(r => Math.abs(r.x - m) < 0.05);
        if (q && all.length === 1) put(ctx, `pH ${fmt(q.y, 2)}`, F.x(R.x0 + 24), F.y(R.y0 - 3.4), F.size(3, 7.4), { align: 'left', color: CURVE_INKS[0], weight: 700 });
      });
    }
  }
  // Two curves: each one's name in its own ink above the plot, with the pH recorded at the marker beside it.
  if (all.length > 1) {
    const m = p.mark ? f.dials.mark.value : 0;
    all.forEach(({ s, rows }, k) => {
      const q = m > 0 ? rows.find(r => Math.abs(r.x - m) < 0.05) : null;
      put(ctx, `${s.name}${q ? ` ${fmt(q.y, 2)}` : ''}`, F.x(R.x0 + 20 + k * 30), F.y(R.y0 - 3.4), F.size(2.9, 7.2), { align: 'left', color: CURVE_INKS[k], weight: 700, maxW: F.len(k ? R.w - 50 : 29) });
    });
  }
}

registerFixture('phcurve', { paint: paintCurve });

/**
 * The plotter. `burette`: the burette fixture's id; `series`: [{ sample, name, short? }] (flasks to draw, in ink order); `xMax` the mL the
 * axis runs to; `mark: true` adds the marker. At least 36 by 22 units of plot.
 */
export function curveFixture(id, at, { burette, series, xMax = 50, xTick = 10, mark = false, markStep = 0.5, w = 96, h = 64, title = 'Curve' } = {}) {
  return {
    id, kind: 'phcurve', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: mark ? { mark: { min: 0, max: xMax, step: markStep, value: 0, label: 'Marker' } } : {},
    props: { backdrop: true, burette, series, xMax, xTick, mark }
  };
}
