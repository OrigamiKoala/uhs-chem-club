/**
 * kits/ph-buffer.js — the mixing flask (`phmix`), registered on the ph kit. Verdigris's buffer benches (`q7-buffer`, `q8-capacity`) and the Leach.
 *
 *   MIXING FLASK  100 mL holding some of a weak acid (HA) and some of its conjugate base (A⁻), or only water: the glass with its pH, one or two
 *                 Pour keys, and a window of the molecules in it (`ph-mix-window.js`). One molecule drawn is 0.010 mol, and one press pours
 *                 0.010 mol of strong acid or strong base in 10 mL, so each press brings one H₃O⁺ or one OH⁻. The pH is exact
 *                 (`engine/phdata.js` `bufferState`).
 *                 `build` adds two dials that set how much of each it holds; `meter: false` leaves the pH for the stage to ask.
 *
 * The pours made are read from the recorder in order (label "<fixture>|acid" or "|base", then what the flask was filled with). A painter decides nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { ACIDS, bufferState, fmt } from '../../engine/phdata.js';
import { put } from './ph-flask.js';
import { memo } from './ph-lens.js';
import { mixCells, paintMixWindow } from './ph-mix-window.js';
import { vesselDress } from './vessel-dress.js';
import './ph-buffer-tour.js';

const DUST = PLATE_COLORS.dust; const STEEL = PLATE_COLORS.steel; const AMBER = PLATE_COLORS.amber; const TEXT = PLATE_COLORS.text;

/** Moles one drawn molecule stands for, and litres one press adds. */
export const U = 1e-2;
export const POUR_L = 0.010;
const V = 0.1;
const HEAD = 25; const CELL_W = 29; const CELL_H = 19;
const GLASS = { x: 8.5, y: 14, w: 12, h: 11 };

/** What the flask holds and reads after the pours made so far. */
export function mixRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const ha0 = p.build ? Math.round(f.dials.ha.value) : p.ha0;
  const a0 = p.build ? Math.round(f.dials.a.value) : p.a0;
  // The pours made since the flask was last filled: moving a dial empties it and starts again.
  const mine = state.recorder.rows.filter(r => r.label?.startsWith(`${fid}|`)).map(r => r.label.split('|'));
  const events = [];
  for (let i = mine.length - 1; i >= 0 && mine[i][2] === `${ha0},${a0}`; i--) events.unshift(mine[i][1]);
  const na = events.filter(e => e === 'acid').length; const nb = events.length - na;
  const args = { Ka: p.Ka, nHA: ha0 * U, nA: a0 * U, V };
  const st = bufferState({ ...args, nH: na * U, nOH: nb * U, vAdd: events.length * POUR_L });
  const cells = mixCells({ ha: ha0, a: a0, water: p.water }, events);
  const count = k => cells.filter(c => c.kind === k).length;
  return { f, ha0, a0, na, nb, events, pours: events.length, cells, HA: count('HA'), A: count('A'), pH: st.pH, pH0: bufferState(args).pH };
}

function paintMix(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props; const r = mixRead(state, f.id);
  if (!b.bodies) {
    const g = GLASS; const neck = 1.8; const top = g.y - g.h / 2; const base = g.y + g.h / 2;
    const poly = (pts, fill, line) => {
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.x(x), F.y(y)) : ctx.moveTo(F.x(x), F.y(y)))); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.stroke(); }
    };
    poly([[g.x - 3.6, g.y + 1], [g.x + 3.6, g.y + 1], [g.x + g.w / 2, base], [g.x - g.w / 2, base]], '#4d5c66');
    poly([[g.x - neck, top], [g.x + neck, top], [g.x + neck, top + 3.5], [g.x + g.w / 2, base], [g.x - g.w / 2, base], [g.x - neck, top + 3.5]], null, STEEL);
  }
  put(ctx, p.title, F.x(16.5), F.y(5), F.size(2.9, 7), { align: 'left', color: TEXT, weight: 700, maxW: F.len(f.size.w - 18) });
  if (p.meter === 'unknown') put(ctx, 'pH: ???', F.x(16.5), F.y(11.6), F.size(3.9, 8.5), { align: 'left', color: AMBER, weight: 700, maxW: F.len(f.size.w - 18) });
  else if (p.meter) put(ctx, r.pours ? `pH ${fmt(r.pH0, 2)} → ${fmt(r.pH, 2)}` : `pH ${fmt(r.pH, 2)}`, F.x(16.5), F.y(11.6), F.size(3.9, 8.5), { align: 'left', color: AMBER, weight: 700, maxW: F.len(f.size.w - 18) });
  else if (p.pKa) put(ctx, p.pKa, F.x(16.5), F.y(11.6), F.size(3.4, 7.5), { align: 'left', color: DUST, weight: 700, maxW: F.len(f.size.w - 18) });
  if (p.showAdded) put(ctx, `Added: ${fmt(r.na * U, 3)} mol $\\ce{H3O+}$`, F.x(16.5), F.y(18.8), F.size(2.8, 7), { align: 'left', color: DUST, weight: 700, maxW: F.len(f.size.w - 42) });
  const m = memo(f, b);
  // A dial that changes what the flask holds starts a new flask, not a change in this one.
  const key = `${r.ha0}|${r.a0}`; if (m.key !== key) { m.key = key; m.t = null; }
  paintMixWindow(ctx, F, { x: 2, y: HEAD, w: f.size.w - 4, h: p.winH }, { cells: r.cells, cols: p.cols, HA: p.acid, A: p.base }, m, b.clock || 0, r.pours);
}

function run(state, fid, arg) {
  const r = mixRead(state, fid); const p = r.f.props;
  if (r.pours >= p.maxPour) return { noop: 'The flask is full.' };
  if (!r.cells.length) return { noop: 'Put something in the flask first.' };
  const e = arg?.pour || p.reagent;
  return { x: r.pours + 1, y: r.pH, label: `${fid}|${e}|${r.ha0},${r.a0}` };
}

const dress = vesselDress(() => [{ key: 'glass', shape: 'flask', ...GLASS, d: GLASS.w, liquid: { level: 0.45, tint: '#8aa0b0' }, solvent: false, contents: [], sig: 'glass' }]);

registerFixture('phmix', { demo: () => null, bodies3d: true, paint: paintMix, run, dress3d: dress, live: () => true });

/**
 * A mixing flask. `ha`, `a`: molecules of the acid and its base; `water`: water molecules to stand in a flask of plain water. `reagent`: 'acid',
 * 'base' or 'both' (two keys); `acid`, `base` their species keys and `Ka`; `cols` molecules to a row, `rows` to hold the window's height open;
 * `build` dials of 0 to `most`; `pKa` a line printed where the pH would be; `pour: false` leaves the keys off.
 */
export function mixFixture(id, at, {
  ha = 0, a = 0, water = 0, Ka = ACIDS.acetic.Ka, acid = 'CH3COOH', base = 'CH3COO-', reagent = 'acid', maxPour = null, build = false, most = 4,
  meter = true, pour = true, cols = 4, rows = null, w: width = null, title = 'Flask', pKa = '', names = ['Acetic acid', 'Acetate'], showAdded = false
} = {}) {
  const n = build ? most * 2 : ha + a + water;
  const nRows = rows ?? Math.max(1, Math.ceil(n / cols));
  const w = width ?? Math.max(62, cols * CELL_W + 4); const winH = nRows * CELL_H;
  const h = HEAD + winH + 2 + (build ? 25 : 0);
  const step = label => ({ min: 0, max: most, step: 1, value: 0, label });
  return {
    fixture: {
      id, kind: 'phmix', label: title, at: { ...at }, size: { w, h },
      ...(pour ? { runLabel: reagent === 'base' ? 'Pour base' : 'Pour acid' } : { noRun: true }),
      dials: build ? { ha: step(names[0]), a: step(names[1]) } : {},
      props: {
        backdrop: true, hideLabel: true, title, ha0: ha, a0: a, water, Ka, acid, base, reagent: reagent === 'both' ? 'acid' : reagent, maxPour: maxPour ?? n,
        build, meter, cols, winH, pKa, showAdded, margin: 6, runRect: { x0: w - 22, x1: w - 2, y0: 17, y1: 23 },
        ...(build ? { dialsBelow: true, rowPitch: 11, bottomPad: 6.5 } : {}),
        ...(pour && reagent === 'both' ? { keys: [{ label: 'Pour base', action: { run: { fixture: id, pour: 'base' } } }] } : {})
      }
    },
    size: { w, h }
  };
}
