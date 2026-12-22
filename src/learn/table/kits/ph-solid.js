/**
 * kits/ph-solid.js — the beaker with a solid (`phsolid`), registered on the ph kit. Verdigris's `q8-capacity`, pH and solubility.
 *
 *   BEAKER  three formula units of a slightly soluble salt (`engine/eqdata.js` `KSP`) lying on the bottom. A press of "Pour acid" brings two
 *           H₃O⁺. Over a salt whose anion is a base, each gives its H⁺ to an anion of the solid, and the metal ion left without them goes into the
 *           water. Over a chloride nothing takes the H⁺ and the solid stays. The trace that dissolves in plain water (well under a thousandth of
 *           this) is not drawn; the stage is qualitative.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { KSP } from '../../engine/eqdata.js';
import { put } from './ph-flask.js';
import { drawSpecies, drawProton, protonSite, nameSpecies } from './ph-atoms.js';
import { lensFrame, memo, ease, clamp01 } from './ph-lens.js';
import './ph-solid-tour.js';

const AMBER = PLATE_COLORS.amber; const TEXT = PLATE_COLORS.text;
const UNITS = 3; const ACID = 2;
const FALL = 0.7; const HOP = 0.7; const RISE = 0.9;
const HEAD = 11;

/** After `n` pours: units of solid left, metal ions set free, and H₃O⁺ that found nothing to react with. */
export function solidAfter({ salt, basic, n }) {
  const anions = KSP[salt].ions[1];
  const gone = basic ? Math.min(UNITS, Math.floor((n * ACID) / anions)) : 0;
  return { left: UNITS - gone, freed: gone, freeH: n * ACID - gone * anions };
}
export function solidRead(state, fid) {
  const f = state.fixtures[fid]; const n = Math.round(f.dials.n.value);
  return { f, n, ...solidAfter({ salt: f.props.salt, basic: f.props.basic, n }) };
}

function paintSolid(ctx, f, state, b) {
  const F = frameOf(b); const p = f.props; const r = solidRead(state, f.id); const clock = b.clock || 0;
  put(ctx, p.title, F.x(2.5), F.y(6), F.size(3.2, 7), { align: 'left', color: TEXT, weight: 700 });
  const box = { x: 2, y: HEAD, w: f.size.w - 4, h: p.wh };
  const m = memo(f, b); const first = !m.t; const t = (m.t ||= []);
  t.length = Math.min(t.length, r.n); while (t.length < r.n) t.push(first ? -99 : clock);
  paintSolidWindow(ctx, F, box, p, r.n, t, clock);
}

/** The beaker's window after `n` pours, the i-th made at `t[i]`. `p`: `{ basic, cation, anion, units }` (`units` of solid drawn, 3 if not given). */
export function paintSolidWindow(ctx, F, box, p, n, t, clock) {
  lensFrame(ctx, F, box.x, box.y, box.w, box.h);
  const units = p.units || UNITS;
  const cw = box.w / units; const u = Math.min(cw / 14, 2.3); const floor = box.y + box.h - 3.2 * u;
  for (let i = 0; i < units; i++) {
    const cx = box.x + (i + 0.5) * cw; const age = i < n ? clock - t[i] : -1;
    const fall = clamp01(age / FALL); const hop = p.basic ? clamp01((age - FALL) / HOP) : 0; const up = p.basic ? ease(clamp01((age - FALL - HOP) / RISE)) : 0;
    const bob = Math.sin(clock * 1.2 + i * 2) * 0.3;
    const metal = { x: cx, y: floor + (box.y + box.h * 0.2 - floor) * up + (up ? bob : 0) };
    if (p.basic) {
      drawSpecies(ctx, F, p.cation, metal.x, metal.y, u);
      if (up >= 1) nameSpecies(ctx, F, p.cation, metal.x, metal.y + 2.6 * u, 2.4, AMBER);
    } else {
      drawSpecies(ctx, F, p.cation, cx - 1.15 * u, floor, u); drawSpecies(ctx, F, p.anion, cx + 1.15 * u, floor, u);
    }
    for (const side of [-1, 1]) {
      const flip = side > 0; const ion = { x: cx + side * 2.3 * u, y: floor };
      // The acid comes down beside its OH⁻, just outside it, and its water drifts up afterwards.
      const land = p.basic ? { x: cx + side * 5.2 * u, y: floor - 0.6 * u } : { x: cx + side * 3.4 * u, y: box.y + box.h * 0.42 + bob };
      if (p.basic) {
        const o = { x: ion.x, y: ion.y - 5.2 * u * up };
        drawSpecies(ctx, F, hop >= 1 ? 'H2O*' : 'OH-', o.x, o.y, u, { flip: !flip });
        if (up >= 1) nameSpecies(ctx, F, 'H2O', o.x, o.y + 2.9 * u, 2.4, AMBER);
      }
      if (age < 0) continue;
      const h = { x: land.x, y: box.y + 3 + (land.y - box.y - 3) * ease(fall) - 11 * u * up };
      drawSpecies(ctx, F, hop > 0 ? 'H2O' : 'H3O+', h.x, h.y, u, { flip });
      if (up >= 1 || (!p.basic && fall >= 1)) nameSpecies(ctx, F, p.basic ? 'H2O' : 'H3O+', h.x, h.y + 2.9 * u, 2.4, p.basic ? AMBER : TEXT);
      if (hop > 0 && hop < 1) drawProton(ctx, F, protonSite('H3O+', h.x, h.y, u, { flip }), protonSite('OH-', ion.x, ion.y, u, { flip: !flip }), ease(hop), u);
    }
  }
}

function run(state, fid) {
  const r = solidRead(state, fid);
  if (r.n >= UNITS) return { noop: 'The beaker is full.' };
  return { x: r.n + 1, y: r.freed, label: fid, dials: { [fid]: { n: r.n + 1 } } };
}

registerFixture('phsolid', { demo: (f, t) => ({ dials: { n: Math.floor(t / 2.6) % (UNITS + 1) } }), bodies3d: true, paint: paintSolid, run, live: () => true });

/** A beaker over three units of `salt` (a key of `KSP`); `basic` says whether its anion takes H⁺; `cation`, `anion` are its species keys. */
export function solidFixture(id, at, { salt, basic = false, cation, anion, w = 92, wh = 52, title = 'Beaker' } = {}) {
  const h = HEAD + wh + 2;
  return {
    fixture: {
      id, kind: 'phsolid', label: title, at: { ...at }, size: { w, h }, runLabel: 'Pour acid',
      dials: { n: { min: 0, max: UNITS, step: 1, value: 0, label: 'Poured' } },
      props: { hidden: ['n'], backdrop: true, hideLabel: true, title, salt, basic, cation, anion, wh, runRect: { x0: w - 22, x1: w - 2, y0: 3, y1: 9 } }
    },
    size: { w, h }
  };
}
