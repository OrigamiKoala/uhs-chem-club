/**
 * kits/ph-hydro.js — the hydrolysis lens, registered on the ph kit (`ph-registry.js`). Verdigris's `q5-salts` 3, 4 and 5.
 *
 * One ion of a salt among water molecules, close up. Now and then a proton (a small pale sphere in flight) moves between the ion and the
 * water beside it: a base ion (acetate, fluoride) takes one from a water, which is left as OH⁻; an acid ion (ammonium) gives one to a water,
 * which becomes H₃O⁺. The two drift apart a little, come back, and the proton goes home. A spectator ion (Na⁺) may stand in the window
 * too, and it never takes or gives one. The bench states that the view is sped up, and how rare a changed ion really is at the stated
 * concentration ("about 1 ion in N at any moment"), from the planner's pH of that salt solution (`ph-read.js` `flaskSol`).
 *
 * With `of` (a mixing flask's id) the lens stays dark until the first pour has made the salt's ion.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, H_INK, OH_INK, ACID_INK, BASE_INK, ionText } from './ph-flask.js';
import { flaskSol } from './ph-read.js';
import { WATER_INK } from './ph-pour.js';
import { PROTON_INK } from './ph-pairs.js';
import { waterKw } from '../../engine/phdata.js';
import { speciesKey } from '../../engine/molecules3d.js';
import { addTourText } from '../tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const SPECTATOR_INK = '#a3705f';
const WIN_TOP = 6.5;

/** Each salt ion: whether it takes a proton (base) or gives one (acid), its name and its partner's, and their 3D species. */
export const HYDRO_IONS = {
  acetate: { role: 'base', name: 'CH₃COO⁻', other: 'CH₃COOH', sp: 'CH3COO-', otherSp: 'CH3COOH', word: 'acetate' },
  fluoride: { role: 'base', name: 'F⁻', other: 'HF', sp: 'F-', otherSp: 'HF', word: 'fluoride' },
  nh4: { role: 'acid', name: 'NH₄⁺', other: 'NH₃', sp: 'NH4+', otherSp: 'NH3', word: 'ammonium' }
};

const COLS = 8;
const ROWS = 3;
const ION_AT = 1 * COLS + 3;
const SPEC_AT = 1 * COLS + 6;
const PARTNERS = [ION_AT - 1, ION_AT - COLS, ION_AT + COLS, ION_AT + 1];
const PERIOD = 6;
const ease = p => p * p * (3 - 2 * p);

/** What the lens holds at time t: each site's kind ('w', 'ion', 'other', 'OH', 'H3O', 'spec'), nudges, the proton in flight. */
export function hydroScene(f, t) {
  const ion = HYDRO_IONS[f.props.ion];
  const kind = Array(COLS * ROWS).fill('w');
  kind[ION_AT] = 'ion';
  if (f.props.spectator) kind[SPEC_AT] = 'spec';
  const nudge = Array(COLS * ROWS).fill(0);
  const n = Math.floor(t / PERIOD);
  const u = t - n * PERIOD;
  const partner = PARTNERS[n % PARTNERS.length];
  // The proton starts on the water (base ion) or on the ion (acid ion).
  const from = ion.role === 'base' ? partner : ION_AT; const to = ion.role === 'base' ? ION_AT : partner;
  let flying = null; let changed = false;
  if (u >= 1.6 && u < 2.4) flying = { from, to, p: ease((u - 1.6) / 0.8) };
  else if (u >= 2.4 && u < 4.6) {
    changed = true;
    kind[ION_AT] = 'other';
    kind[partner] = ion.role === 'base' ? 'OH' : 'H3O';
    const apart = Math.sin(Math.PI * (u - 2.4) / 2.2) * 0.3;
    nudge[partner] = partner < ION_AT ? -apart : apart;
  } else if (u >= 4.6 && u < 5.4) flying = { from: to, to: from, p: ease((u - 4.6) / 0.8) };
  return { kind, nudge, flying, changed, partner };
}

/** How rare a changed ion really is: 1 in N of the salt's ions at the stated concentration, from the planner's pH. */
export function hydroRarity(f) {
  const ion = HYDRO_IONS[f.props.ion];
  const sol = flaskSol({ solute: { id: f.props.ion, c: f.props.c } });
  const h = 10 ** -sol.pH;
  const made = ion.role === 'base' ? waterKw(25) / h : h;
  return f.props.c / made;
}
const roundN = n => { const e = Math.floor(Math.log10(n)) - 1; return Math.round(n / 10 ** e) * 10 ** e; };

function inkOf(f) {
  return { w: WATER_INK, ion: HYDRO_IONS[f.props.ion].role === 'base' ? BASE_INK : ACID_INK, other: HYDRO_IONS[f.props.ion].role === 'base' ? ACID_INK : BASE_INK, OH: OH_INK, H3O: H_INK, spec: SPECTATOR_INK };
}

function key(ctx, F, cx, cy, ink, name, size) {
  const sw = F.len(1.6);
  // A square swatch: the key is a label, and stays on the plate at 3D On when the spheres stand up.
  ctx.fillStyle = ink; ctx.fillRect(F.x(cx), F.y(cy) - sw / 2, sw, sw);
  put(ctx, ionText(name), F.x(cx) + sw + F.len(0.6), F.y(cy), size, { align: 'left', color: DUST });
  ctx.font = `500 ${size}px "Quantico", "JetBrains Mono", sans-serif`;
  return (ctx.measureText(ionText(name)).width + sw + F.len(2.4)) / F.len(1);
}

const madeYet = (f, state) => {
  if (!f.props.of) return true;
  const m = state.fixtures?.[f.props.of];
  return Boolean(m && Math.round(m.dials?.poured?.value || 0) > 0);
};

function paintHydro(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const ion = HYDRO_IONS[p.ion];
  const w = f.size.w;
  const x = 2; const y = WIN_TOP; const ww = w - 4; const wh = p.wh;
  ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(x), F.y(y), F.len(ww), F.len(wh));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(ww)), Math.round(F.len(wh)));
  const size = F.size(2.1, 6.2);
  if (!madeYet(f, state)) {
    put(ctx, `Pour to make ${ion.word} ions`, F.x(w / 2), F.y(y + wh / 2), size, { color: DIM });
    return;
  }
  const clock = b.clock || 0;
  const sc = hydroScene(f, clock);
  const ink = inkOf(f);
  const cw = (ww - 1.2) / COLS; const ch = (wh - 1.2) / ROWS;
  const R = Math.min(cw, ch) * 0.34;
  const at = i => {
    const c = i % COLS; const r = Math.floor(i / COLS);
    const jx = Math.sin(clock * 2.1 + i * 1.7) * 0.06 + sc.nudge[i];
    const jy = Math.cos(clock * 1.8 + i * 2.3) * 0.06;
    return { x: x + 0.6 + (c + 0.5 + jx) * cw, y: y + 0.6 + (r + 0.5 + jy) * ch };
  };
  for (let i = 0; i < COLS * ROWS; i++) {
    const q = at(i); const k = sc.kind[i];
    ball(ctx, F.x(q.x), F.y(q.y), Math.max(1.4, F.len(k === 'w' ? R : R * 1.2)), ink[k]);
  }
  if (sc.flying) {
    const a = at(sc.flying.from); const c = at(sc.flying.to); const t = sc.flying.p;
    ball(ctx, F.x(a.x + (c.x - a.x) * t), F.y(a.y + (c.y - a.y) * t), Math.max(1, F.len(R * 0.42)), PROTON_INK);
  }
  let ly = y + wh + 2.8;
  let cx = 2;
  cx += key(ctx, F, cx, ly, ink.ion, ion.name, size);
  cx += key(ctx, F, cx, ly, ink.other, ion.other, size);
  cx += key(ctx, F, cx, ly, WATER_INK, 'H₂O', size);
  cx += key(ctx, F, cx, ly, ion.role === 'base' ? OH_INK : H_INK, ion.role === 'base' ? 'OH⁻' : 'H₃O⁺', size);
  if (p.spectator) key(ctx, F, cx, ly, SPECTATOR_INK, p.spectator, size);
  ly += 3.4;
  const N = roundN(hydroRarity(f)).toLocaleString('en-US');
  const conc = `${p.c.toFixed(p.c < 0.1 ? 3 : 2)} M`;
  put(ctx, `Sped up. Really, in ${conc} ${ion.word}:`, F.x(2), F.y(ly), F.size(2.0, 6), { align: 'left', color: DIM, maxW: F.len(ww) });
  ly += 3.2;
  const what = ion.role === 'base' ? 'holds a proton' : 'has lost its proton';
  put(ctx, `1 ${ionText(ion.name)} in ${N} ${what} at any moment.`, F.x(2), F.y(ly), F.size(2.0, 6), { align: 'left', color: DIM, maxW: F.len(ww) });
}

const SPECIES_OF = f => {
  const ion = HYDRO_IONS[f.props.ion];
  const ink = inkOf(f);
  const map = new Map([[WATER_INK, 'H2O'], [ink.ion, ion.sp], [ink.other, ion.otherSp], [OH_INK, 'OH-'], [H_INK, 'H3O+'], ...(f.props.spectator ? [[SPECTATOR_INK, speciesKey(f.props.spectator)]] : [])]);
  return d => map.get(String(d.color).toLowerCase()) || null;
};

registerFixture('phhydro', { bodies3d: true, paint: paintHydro, inkSpecies: SPECIES_OF, live: () => true });

/**
 * A hydrolysis lens. `ion`: 'acetate' | 'fluoride' | 'nh4'; `c` the salt's concentration (mol/L) the stated share is for; `spectator`
 * (e.g. 'Na⁺') a second ion that never reacts; `of` a mixing flask's id (the lens stays dark until its first pour).
 */
export function hydroFixture(id, at, { ion, c, spectator = null, of = null, w = 84, wh = 16, label = 'Salt ion close-up' } = {}) {
  const h = Math.round((WIN_TOP + wh + 12) * 10) / 10;
  return {
    id, kind: 'phhydro', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { x: { min: 0, max: 1, step: 1, value: 0, label: 'View' } },
    props: { hidden: ['x'], backdrop: true, ion, c, spectator, of, wh }
  };
}

addTourText({
  'ph:phhydro': {
    title: 'Salt ion close-up', dials: false,
    text: 'Watch one ion among water molecules. The lines under it give the real rate.'
  }
}, {});
