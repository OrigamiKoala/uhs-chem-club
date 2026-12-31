/**
 * kits/line-tool.js — a straight-line graph read with the hands, shared by the matter and pans kits (`lineplot`).
 *
 *   mode 'slope'      five measured points; two rows of cells pick two of them, and the triangle between them prints its rise and its run
 *   mode 'intercept'  the measured points, or the same line carried back to 1/T = 0
 *   mode 'lines'      several labelled lines to compare
 *
 * It holds no chemistry: the points, the lines, the ranges and the words come from the quest. A graph stays flat at 3D On.
 */

import { say, frameOf } from './matter-draw.js';
import { INKS, zonesOf, paintCells, cellDial, dialAt, paintGraph } from './graph-draw.js';

export function lineplotFixture(id, at, { title = 'Graph', mode = 'slope', pts = [], lines = [], names = [], graph, wide = null, xSym = 'x', ySym = 'y', xDigits = 3, yDigits = 2, xUnit = '', w = 120, h = 64 } = {}) {
  const dials = mode === 'slope' ? { a: cellDial('First point', names, 1), b: cellDial('Second point', names, 2) } : mode === 'intercept' ? { view: cellDial('View', ['Measured', 'Back to 0']) } : {};
  return { id, kind: 'lineplot', label: title, at: { ...at }, size: { w, h }, noRun: true, dials, props: { title, mode, pts, lines, names, graph, wide, xSym, ySym, xDigits, yDigits, xUnit, hidden: Object.keys(dials), hideLabel: true } };
}

const rowsOf = f => (f.props.mode === 'slope'
  ? [{ dial: 'a', label: 'From', lead: 10, labels: f.props.names, x0: 3, x1: 59, y: 2, h: 6.4 }, { dial: 'b', label: 'To', lead: 7, labels: f.props.names, x0: 62, x1: f.size.w - 3, y: 2, h: 6.4 }]
  : f.props.mode === 'intercept' ? [{ dial: 'view', labels: ['Measured points', 'Line back to 0'], x0: 26, x1: f.size.w - 26, y: 2, h: 6.4 }] : []);
const neg = t => String(t).replace('-', '−');

function paintLine(ctx, f, state, b) {
  const F = frameOf(b); const p = f.props; const W = f.size.w; const H = f.size.h;
  paintCells(ctx, F, f, rowsOf(f));
  const wide = p.mode === 'intercept' && dialAt(f, 'view') === 2;
  const g = { ...p.graph, ...(wide ? p.wide : {}) };
  const top = p.mode === 'lines' ? 9 : 15;
  const box = { x: 14, y: top, w: (p.mode === 'slope' ? 70 : W - 20), h: H - top - 10 };
  const slope = p.pts.length > 1 ? (p.pts[p.pts.length - 1][1] - p.pts[0][1]) / (p.pts[p.pts.length - 1][0] - p.pts[0][0]) : 0;
  const at = x => p.pts[0][1] + slope * (x - p.pts[0][0]);
  const curves = p.mode === 'lines' ? p.lines : [{ pts: wide ? [[0, at(0)], [p.pts[p.pts.length - 1][0], at(p.pts[p.pts.length - 1][0])]] : [p.pts[0], p.pts[p.pts.length - 1]], color: INKS.blue, lw: 0.4, dash: wide }];
  const points = p.pts.map(([x, y]) => ({ x, y, r: 0.9 }));
  if (wide) points.push({ x: 0, y: at(0), color: INKS.amber, r: 1.2, label: neg(at(0).toFixed(p.yDigits)), dx: 2.4, dy: -0.6 });
  const { toX, toY } = paintGraph(ctx, F, { ...box, ...g, yLabelY: top - 2.4, curves, points });
  if (p.mode !== 'slope') return;
  const [i, j] = [dialAt(f, 'a') - 1, dialAt(f, 'b', 2) - 1];
  const [x0, y0] = p.pts[i]; const [x1, y1] = p.pts[j];
  ctx.strokeStyle = INKS.amber; ctx.lineWidth = Math.max(1.8, F.len(0.36));
  ctx.beginPath(); ctx.moveTo(F.x(toX(x0)), F.y(toY(y0))); ctx.lineTo(F.x(toX(x1)), F.y(toY(y0))); ctx.lineTo(F.x(toX(x1)), F.y(toY(y1))); ctx.stroke(); ctx.lineWidth = 1;
  for (const [x, y] of [[x0, y0], [x1, y1]]) { ctx.fillStyle = INKS.amber; ctx.beginPath(); ctx.arc(F.x(toX(x)), F.y(toY(y)), Math.max(4, F.len(1.15)), 0, Math.PI * 2); ctx.fill(); }
  const cx = 102;
  const line = (t, y, color = INKS.text, u = 2.4) => say(ctx, t, F.x(cx), F.y(y), F.size(u, 5.6), { align: 'center', color, weight: 700, maxW: F.len(33) });
  line('Rise', 19, INKS.dust, 2.1);
  line(`$\\Delta(${p.ySym}) = ${(y1 - y0).toFixed(p.yDigits)}$`, 25.4, INKS.amber);
  line('Run', 35, INKS.dust, 2.1);
  line(`$\\Delta\\left(${p.xSym}\\right) = ${(x1 - x0).toFixed(p.xDigits)}$`, 41.6, INKS.amber);
  if (p.xUnit) line(p.xUnit, 47.6, INKS.text, 2.1);
}

export const LINE_HANDLER = { paint: paintLine, tapZones: f => zonesOf(rowsOf(f)) };
