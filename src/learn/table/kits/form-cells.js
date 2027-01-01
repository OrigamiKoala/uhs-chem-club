/**
 * kits/form-cells.js — the crystal models of Ligar's q13-cells and q14-ionic: unit cells that turn and can be seen whole, cut at the cell's
 * faces or opened out; the cells round one corner; close-packed layers set one on another.
 *
 *   UNIT CELL (`fmcell`)     props: cell, views (any of whole, cut, open), lines (the figures beside it), face (the cut drawn flat beside it)
 *   CORNER (`fmcorner`)      one corner atom, with one cell, two, or a whole layer of cells drawn round it
 *   LAYERS (`fmlayers`)      a face-centered cube standing on its corner, and a stack whose third and fourth layers are set by the player
 */

import { defineForm, TURN_CELLS, turnRow, yawAt, tx } from './form-parts.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt } from './graph-draw.js';
import { cellModel, cornerModel, stackModel, inkOf, LAYER_INK } from '../../engine/crystal-cells.js';
import { STACK } from '../../engine/structdata-cells.js';
import { addTourText } from '../tour.js';

const SEEN = { whole: 'Whole', cut: 'Cut at faces', open: 'Opened out' };
const WIN = { x: 4, y: 9.5, w: 50, h: 46 };

/* ------------------------------------------------------------------ one cell */

export const fmcellFixture = (id, at, { cell, views = ['whole', 'cut'], start = 1, lines = [], face = null, colors, title = 'Unit cell' }) => instrumentFixture('fmcell', id, at, {
  title, cell, views, lines, face, colors, cells: { ...(views.length > 1 ? { view: ['See', views.map(v => SEEN[v]), start] } : {}), ...TURN_CELLS }
});

/** One face of a cell, or the plane through its corners, drawn flat with the atoms cut by it and the edge marked. */
function faceOf(ctx, F, f) {
  const { kind, el, a } = f.props.face; const S = 25; const x = 92; const y = 30; const r = S * (kind === 'fcc' ? Math.SQRT2 / 4 : 0.5); const ink = inkOf(el);
  ctx.save(); ctx.beginPath(); ctx.rect(F.x(x - S / 2), F.y(y - S / 2), F.len(S), F.len(S)); ctx.clip(); ctx.fillStyle = '#14130f'; ctx.fillRect(F.x(x - S / 2), F.y(y - S / 2), F.len(S), F.len(S));
  for (const [u, v] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], ...(kind === 'fcc' ? [[0, 0]] : [])]) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x + u * S), F.y(y + v * S), F.len(r), 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1814'; ctx.lineWidth = Math.max(1, F.len(0.2)); ctx.stroke(); }
  ctx.restore(); ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(1.2, F.len(0.25)); ctx.strokeRect(F.x(x - S / 2), F.y(y - S / 2), F.len(S), F.len(S)); ctx.lineWidth = 1;
  tx(ctx, F, 'One face of the cell', x, y - S / 2 - 4, 2.2, INKS.dust); tx(ctx, F, a, x, y + S / 2 + 4, 2.5, INKS.amber);
}

defineForm('fmcell', {
  rows: f => [...(f.dials.view ? [{ dial: 'view', labels: f.dials.view.labels, x0: 3, x1: 56, y: 1.6, h: 6 }] : []), turnRow(8, 50, 57.4, 9)],
  models(f) { const v = f.props.views[dialAt(f, 'view') - 1] || f.props.views[0]; return [{ key: 'cell', ...WIN, model: cellModel(f.props.cell, v, { colors: f.props.colors }), yaw: yawAt(f) }]; },
  draw(ctx, F, f) { if (f.props.face) faceOf(ctx, F, f); column(ctx, F, 90, 56, f.props.lines); }
});

/* ------------------------------------------------------------------ the cells round a corner */

const ROUND = ['One cell', 'Two cells', 'One layer']; const SHOWN = [1, 2, 4];
export const fmcornerFixture = (id, at, title = 'One corner atom') => instrumentFixture('fmcorner', id, at, { title, cells: { n: ['Drawn', ROUND], ...TURN_CELLS } });
defineForm('fmcorner', {
  rows: () => [{ dial: 'n', labels: ROUND, x0: 3, x1: 56, y: 1.6, h: 6 }, turnRow(8, 50, 57.4, 9)],
  models: f => [{ key: 'corner', ...WIN, model: cornerModel(SHOWN[dialAt(f, 'n') - 1]), yaw: yawAt(f) }],
  draw(ctx, F, f) {
    const n = SHOWN[dialAt(f, 'n') - 1];
    column(ctx, F, 89, 58, [[n === 1 ? '1 cell drawn' : `${n} cells drawn`, 17, INKS.amber, 3], ['All of them stand above the', 30, INKS.text, 2.4], ['middle of this corner atom.', 35.5, INKS.text, 2.4], ['Cells also fill the space', 45, INKS.text, 2.4], ['below it, in the same way.', 50.5, INKS.text, 2.4]]);
  }
});

/* ------------------------------------------------------------------ layers */

export const fmlayersFixture = (id, at, title = 'Close-packed layers') => instrumentFixture('fmlayers', id, at, { title, cells: { l3: ['Layer 3', STACK.kinds, 1], l4: ['Layer 4', STACK.kinds, 2], ...TURN_CELLS } });
export const stackOf = f => `AB${STACK.kinds[dialAt(f, 'l3') - 1]}${STACK.kinds[dialAt(f, 'l4') - 1]}`;

/** The fcc cell standing on one corner, so its layers lie level. */
function cornerCube() {
  const base = cellModel('fcc', 'open', { colors: { Cu: '#b8703a' } }); const s2 = Math.SQRT1_2; const s3 = 1 / Math.sqrt(3); const s6 = 1 / Math.sqrt(6);
  const R = [[s2, 0, -s2], [s3, s3, s3], [-s6, 2 * s6, -s6]]; const t = v => R.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]); const e = 0.5;
  const c = (i, j, k) => [i ? e : -e, j ? e : -e, k ? e : -e]; const edges = [];
  for (const a of [0, 1]) for (const b of [0, 1]) edges.push([c(0, a, b), c(1, a, b)], [c(a, 0, b), c(a, 1, b)], [c(a, b, 0), c(a, b, 1)]);
  const balls = base.balls.map(b => ({ p: t(b.p), r: 0.14, color: '#b8703a' }));
  for (const b of balls) { const h = b.p[1]; b.color = Math.abs(h) > 0.6 ? LAYER_INK.A : '#a39c8e'; }
  return { balls, rods: edges.map(([a, b]) => ({ a: t(a), b: t(b), r: 0.013, color: '#aeb2b3' })), lobes: [], box: null, reach: 1.02 };
}
const CUBE = cornerCube();
defineForm('fmlayers', {
  rows: () => [{ dial: 'l3', label: 'Layer 3', lead: 13, labels: STACK.kinds, x0: 62, x1: 116, y: 1.6, h: 6 }, { dial: 'l4', label: 'Layer 4', lead: 13, labels: STACK.kinds, x0: 62, x1: 116, y: 8.8, h: 6 }, turnRow(36, 84, 57.4, 9)],
  models: f => [
    { key: 'cube', x: 4, y: 7, w: 50, h: 38, model: CUBE, yaw: yawAt(f) },
    { key: 'stack', x: 66, y: 16, w: 46, h: 35, model: stackModel(stackOf(f)), yaw: yawAt(f) }
  ],
  draw(ctx, F) {
    tx(ctx, F, 'Face-centered cube, on its corner', 29, 3.6, 2.2, INKS.dust); tx(ctx, F, 'Four layers: 1, 6, 6 and 1 atoms', 29, 48, 2.2); tx(ctx, F, 'Layer 3 is above neither 1 nor 2', 29, 53, 2.2);
    tx(ctx, F, 'A, B, C: three places to sit', 89, 53.6, 2.2, INKS.dust);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fmcell': T('Unit cell', f => (f.dials?.view ? 'Tap a view to see the cell another way, or a number to turn it.' : 'Tap a number to turn the cell.')),
  'form:fmcorner': T('One corner atom', 'Tap to draw more of the cells that meet at this atom.'),
  'form:fmlayers': T('Close-packed layers', 'Tap a letter to move the third or the fourth layer over.')
});
