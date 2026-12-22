/**
 * kits/ph-mix.js — the mixing flask, registered on the ph kit (`ph-registry.js`). Verdigris's `q5-salts`.
 *
 *   MIX   one window that holds what is in the flask, atom by atom. The flask's acid (or base) stands in `units` places, each the same
 *         number of moles. "Pour" adds one measured step of the other solution: its ions come in, one to a place, and each takes the proton
 *         from (or gives one to) the molecule it reaches. An ion with nothing left to react with stays as it came. The ions that never
 *         react stand in a row along the bottom. The volume poured and the flask's pH are printed over the window.
 *
 * A thin wrapper over the planner: the poured count is the only state (a hidden dial), every figure is `mixOf` (`ph-read.js`).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { withDial } from './ph-replay.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put } from './ph-flask.js';
import { mixOf } from './ph-read.js';
import { fmt } from '../../engine/phdata.js';
import { drawSpecies, drawProton, protonSite, nameSpecies, GIVES, TAKES } from './ph-atoms.js';
import { lensFrame, memo, ease, clamp01 } from './ph-lens.js';
import './ph-mix-tour.js';

const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;

const W = 140; const TOP = 12; const FOOT = 9.5; const STRIP = 10;
const FALL = 0.5; const HOP = 0.6;
const concT = c => `${Number(c).toPrecision(2)} M`;

/** What stands in the flask, what each pour brings, and the ion that comes with each and never reacts. `gives`: the flask's species is the donor. */
export const REACTIONS = {
  strongAcid: { unit: 'H3O+', drop: 'OH-', stand: 'Cl-', comes: 'Na+', gives: true },
  weakAcid: { unit: 'CH3COOH', drop: 'OH-', stand: null, comes: 'Na+', gives: true },
  weakBase: { unit: 'NH3', drop: 'H3O+', stand: null, comes: 'Cl-', gives: false }
};

/** Places that have reacted, ions of the pour left over, and how many the pours brought. */
export function mixCounts(f) {
  const r = mixOf(f);
  const n = f.props.units;
  // Rounded down, so a place is drawn unreacted while any of it is left.
  const brought = Math.floor(n * (r.nT / r.nA) + 1e-9);
  return { units: n, reacted: Math.min(n, brought), spare: Math.max(0, brought - n), left: Math.max(0, n - brought), brought, pours: r.k, pH: r.pH, mL: r.mL };
}

function paintMix(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props; const w = f.size.w;
  const rx = REACTIONS[p.neut.type];
  const now = mixCounts(f);
  const clock = b.clock || 0;
  const m = memo(f, b);
  // A pour that has just been made plays from the counts before it; the first sight of the flask plays nothing.
  if (m.pours == null || now.pours < m.pours) { m.pours = now.pours; m.prev = now; m.at = -99; }
  if (now.pours > m.pours) { m.prev = m.last; m.pours = now.pours; m.at = clock; }
  m.last = now;
  const u = m.at > -99 ? clock - m.at : 99;
  const prev = u < 99 ? m.prev : now;

  const poured = now.mL ? ` $+$ ${now.mL} mL ${p.reagent}` : '';
  put(ctx, `${p.neut.V} mL ${p.name}${poured}`, F.x(3), F.y(8.4), F.size(3.2, 7), { align: 'left', color: TEXT, weight: 700, maxW: F.len(w * 0.72) });
  if (p.showPH) put(ctx, `pH ${fmt((u < FALL + HOP ? prev : now).pH, 2)}`, F.x(w - 3), F.y(7), F.size(4.4, 9), { align: 'right', color: AMBER, weight: 700 });

  const x = 2; const y = TOP; const ww = w - 4; const wh = p.wh;
  lensFrame(ctx, F, x, y, ww, wh);
  const cols = 3; const rows = p.units > 3 ? 2 : 1;
  const cw = ww / cols; const ch = (wh - STRIP) / rows;
  const size = Math.min(ch * 0.165, cw / 11.5);
  const place = i => {
    const cx = x + (i % cols + 0.5) * cw + Math.sin(clock * 1.3 + i * 1.7) * 0.25;
    const cy = y + (Math.floor(i / cols) + 0.55) * ch + Math.cos(clock * 1.1 + i * 2.3) * 0.25;
    return { a: { x: cx - cw * 0.2, y: cy }, b: { x: cx + cw * 0.27, y: cy + (rx.unit === 'CH3COOH' ? 0.85 * size : 0) } };
  };
  const nameY = i => y + (Math.floor(i / cols) + 0.95) * ch;
  const fallIn = (q, t) => ({ x: q.x, y: y + 3 + (q.y - y - 3) * ease(t) });

  for (let i = 0; i < p.units; i++) {
    const q = place(i);
    const fresh = i >= prev.reacted && i < now.reacted;
    const tFall = fresh ? clamp01(u / FALL) : 1;
    const tHop = fresh ? clamp01((u - FALL) / HOP) : 1;
    const done = i < now.reacted && tHop >= 1;
    if (done) {
      const mine = rx.gives ? GIVES[rx.unit] : TAKES[rx.unit]; const other = rx.gives ? TAKES[rx.drop] : GIVES[rx.drop];
      drawSpecies(ctx, F, mine, q.a.x, q.a.y, size);
      drawSpecies(ctx, F, other, q.b.x, q.b.y, size, { flip: true });
      nameSpecies(ctx, F, mine, q.a.x, nameY(i), 2.6, AMBER); nameSpecies(ctx, F, other, q.b.x, nameY(i), 2.6, AMBER);
      continue;
    }
    const arriving = fresh || p.waiting;
    const d = fallIn(q.b, tFall);
    const moving = fresh && tHop > 0;
    drawSpecies(ctx, F, moving && rx.gives ? GIVES[rx.unit] : rx.unit, q.a.x, q.a.y, size);
    nameSpecies(ctx, F, rx.unit, q.a.x, nameY(i), 2.6);
    if (arriving) {
      drawSpecies(ctx, F, moving && !rx.gives ? GIVES[rx.drop] : rx.drop, d.x, d.y, size, { flip: true });
      nameSpecies(ctx, F, rx.drop, q.b.x, nameY(i), 2.6);
    }
    if (moving) {
      const sa = protonSite(rx.unit, q.a.x, q.a.y, size); const sb = protonSite(rx.drop, q.b.x, q.b.y, size, { flip: true });
      drawProton(ctx, F, rx.gives ? sa : sb, rx.gives ? sb : sa, ease(tHop), size);
    }
  }
  // Ions of the pour with nothing left to react with.
  for (let k = 0; k < now.spare; k++) {
    const i = p.units + k; const q = place(i);
    const d = k >= prev.spare ? fallIn(q.b, clamp01(u / FALL)) : q.b;
    drawSpecies(ctx, F, rx.drop, d.x, d.y, size, { flip: true });
    nameSpecies(ctx, F, rx.drop, q.b.x, nameY(i), 2.6);
  }
  // The ions that never react, along the bottom.
  const row = [];
  if (rx.stand) for (let i = 0; i < p.units; i++) row.push([rx.stand, false]);
  const came = p.waiting ? p.units : now.brought;
  for (let i = 0; i < came; i++) row.push([rx.comes, i >= prev.brought && !p.waiting]);
  const most = (rx.stand ? p.units : 0) + p.units + 1;
  row.forEach(([key, fresh], i) => {
    const c = { x: x + ((i + 0.5) / most) * ww + Math.sin(clock * 1.2 + i * 2.1) * 0.3, y: y + wh - STRIP * 0.36 };
    const d = fresh ? fallIn(c, clamp01(u / FALL)) : c;
    drawSpecies(ctx, F, key, d.x, d.y, 2.3);
  });
}

function run(state, fid) {
  const f = state.fixtures[fid];
  const r = mixOf(f);
  if (r.k >= f.props.neut.max) return { noop: 'There is nothing left to pour.' };
  const next = withDial(f, 'poured', r.k + 1);
  return { x: r.k + 1, y: Math.round(mixOf(next).pH * 100) / 100, label: `pour:${fid}`, dials: { [fid]: { poured: r.k + 1 } } };
}

registerFixture('phneut', {
  replay: { count: f => Math.round(f.dials.poured.value), at: (f, i) => withDial(f, 'poured', i) },
  demo: (f, t) => ({ dials: { poured: Math.floor(t / 1.6) % (Math.min(f.dials.poured.max, 5) + 1) } }),
  bodies3d: true, noGlass: () => true, paint: paintMix, run, live: () => true
});

/**
 * A mixing flask. `mix` is `{ type, id, c, V, ct, step, max }` (see `ph-read.js` `mixOf`); `units` the places in the window; `poured` the pours
 * already made; `name` and `reagent` the two solutions as they are printed; `pH: false` leaves the reading out (the stage asks for it);
 * `waiting` shows both solutions side by side before anything has reacted. Returns `{ fixture, size }`.
 */
export function neutParts(id, at, { mix, name, reagent, units = 5, poured = 0, pH = true, pour = true, waiting = false, title = 'Mixing flask', w = W, window = 58 }) {
  const h = TOP + window + (pour ? FOOT : 3);
  return {
    fixture: {
      id, kind: 'phneut', label: title, ...(pour ? { runLabel: 'Pour' } : { noRun: true }), at: { ...at }, size: { w, h },
      dials: { poured: { min: 0, max: mix.max, step: 1, value: poured, label: 'Poured' } },
      props: { hidden: ['poured'], backdrop: true, neut: { ...mix }, name: `${concT(mix.c)} ${name}`, reagent: `${concT(mix.ct)} ${reagent}`, units, wh: window, showPH: pH, waiting }
    },
    size: { w, h }
  };
}
