/**
 * kits/ph-pairs.js — the water close-up, registered on the ph kit (`ph-registry.js`). Verdigris's `q1-handover` 6 and `q2-scale` 6 and 8.
 *
 *   SWAP   (`mode: 'swap'`) forty water molecules jiggling. Now and then one hands a proton (drawn as a small pale sphere in flight) to the
 *          water beside it: on landing the giver is OH⁻ and the taker H₃O⁺, both at once. The two drift apart a little, come back, and the
 *          proton goes home. Two such pairs come and go out of step, so the window holds 0, 1 or 2 of each, always as many of one as the
 *          other. The bench states that the view is sped up and crowded, and how rare a pair really is (1 molecule in 5.5 × 10⁸ at 25 °C).
 *   COUNT  (`mode: 'count'`, `of: <scale flask id>`) the ions of that flask at a stated scale, one sphere per `unit` mol/L, with the water
 *          molecules left out: the acid's H₃O⁺ in one tint, water's own H₃O⁺ in another, and OH⁻. Water's own pairs are always one H₃O⁺ and
 *          one OH⁻, so those two counts are always equal. It follows the flask's dials (dilutions, temperature).
 *
 * A THIN WRAPPER over `engine/phdata.js`: every count is the planner's figure for the flask as it stands (`ph-scale.js` `scaleRead`).
 * Spheres go through `ball` so the kit's 3D dress stands them up as molecules in glass (`ph.js` GLASS_KINDS, `inkSpecies`).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, H_INK, OH_INK, ionText } from './ph-flask.js';
import { scaleRead, liveSolute } from './ph-scale.js';
import { WATER_INK } from './ph-pour.js';
import { waterIons, WATER_MOLAR, sci } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

export const ACID_H_INK = '#ecd3a2';   // H₃O⁺ the acid made (pale), beside water's own (H_INK)
export const PROTON_INK = '#f2eee6';
const WIN_TOP = 6.5;

/* ------------------------------------------------------------------ swap: water handing protons to water */

const COLS = 10;
const ROWS = 4;
const PERIOD = 6;
const hash = i => { let x = Math.imul(i + 1, 2654435761) >>> 0; x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0; return (x % 10000) / 10000; };
const ease = p => p * p * (3 - 2 * p);

/** One track of hand-overs at time t: which two molecules, and where in the cycle. Track k uses rows 2k and 2k+1. */
function track(k, t) {
  const off = k * PERIOD / 2 + 0.7;
  const n = Math.floor((t + off) / PERIOD);
  const u = (t + off) - n * PERIOD;
  const row = 2 * k + (hash(n * 7 + k) < 0.5 ? 0 : 1);
  const col = Math.floor(hash(n * 13 + k * 5 + 3) * (COLS - 1));
  const flip = hash(n * 29 + k) < 0.5;
  const a = row * COLS + col; const b = a + 1;
  const giver = flip ? b : a; const taker = flip ? a : b;
  // 0–1.4 waters; 1.4–2.2 the proton flies over; 2.2–4.6 a pair, apart and back; 4.6–5.4 the proton flies home; then waters.
  let phase = 'rest'; let p = 0;
  if (u >= 1.4 && u < 2.2) { phase = 'out'; p = (u - 1.4) / 0.8; }
  else if (u >= 2.2 && u < 4.6) { phase = 'ions'; p = (u - 2.2) / 2.4; }
  else if (u >= 4.6 && u < 5.4) { phase = 'home'; p = (u - 4.6) / 0.8; }
  return { giver, taker, phase, p };
}

/** What the window holds at time t: every molecule's species and nudge, the protons in flight, and how many of each ion. */
export function swapScene(t) {
  const kind = Array(COLS * ROWS).fill('w');
  const nudge = Array(COLS * ROWS).fill(0);
  const flying = [];
  let ions = 0;
  for (let k = 0; k < 2; k++) {
    const tr = track(k, t);
    const dir = tr.taker > tr.giver ? 1 : -1;
    if (tr.phase === 'ions') {
      kind[tr.giver] = 'OH'; kind[tr.taker] = 'H3O'; ions++;
      const apart = Math.sin(Math.PI * tr.p) * 0.42;
      nudge[tr.giver] = -dir * apart; nudge[tr.taker] = dir * apart;
    } else if (tr.phase === 'out') flying.push({ from: tr.giver, to: tr.taker, p: ease(tr.p) });
    else if (tr.phase === 'home') flying.push({ from: tr.taker, to: tr.giver, p: ease(tr.p) });
  }
  return { kind, nudge, flying, h3o: ions, oh: ions };
}

/** The real share of molecules that are H₃O⁺ in pure water at 25 °C, as "1 in N". */
export const pairRarity = () => WATER_MOLAR / waterIons({}).h;

const INK = { w: WATER_INK, OH: OH_INK, H3O: H_INK };

function paintSwap(ctx, F, f, x, y, ww, wh, clock) {
  const sc = swapScene(clock);
  const cw = (ww - 1.2) / COLS; const ch = (wh - 1.2) / ROWS;
  const R = Math.min(cw, ch) * 0.36;
  const at = i => {
    const c = i % COLS; const r = Math.floor(i / COLS);
    const jx = Math.sin(clock * 2.3 + i * 1.7) * 0.07 + sc.nudge[i];
    const jy = Math.cos(clock * 1.9 + i * 2.3) * 0.07;
    return { x: x + 0.6 + (c + 0.5 + jx) * cw, y: y + 0.6 + (r + 0.5 + jy) * ch };
  };
  for (let i = 0; i < COLS * ROWS; i++) {
    const q = at(i);
    // An ion is drawn a little larger than a water so the pair stands out in the crowd.
    ball(ctx, F.x(q.x), F.y(q.y), Math.max(1.4, F.len(sc.kind[i] === 'w' ? R : R * 1.18)), INK[sc.kind[i]]);
  }
  for (const fl of sc.flying) {
    const a = at(fl.from); const b = at(fl.to);
    // The proton arcs toward the middle of the window, so it never leaves the glass.
    const hop = Math.sin(Math.PI * fl.p) * ch * 0.35 * (Math.floor(fl.from / COLS) < ROWS / 2 ? -1 : 1);
    ball(ctx, F.x(a.x + (b.x - a.x) * fl.p), F.y(a.y + (b.y - a.y) * fl.p - hop), Math.max(1, F.len(R * 0.42)), PROTON_INK);
  }
  return sc;
}

/* ------------------------------------------------------------------ count: a flask's ions at a stated scale */

const SITES_C = 20;
const SITES_R = 7;
const SITES = SITES_C * SITES_R;
const ORDER = (() => { const o = [...Array(SITES).keys()]; for (let i = SITES - 1; i > 0; i--) { const j = Math.floor(hash(i * 31 + 7) * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; })();

/** The ions of the flask `of`, in spheres of `unit` mol/L: the acid's H₃O⁺, water's own H₃O⁺, and OH⁻ (water's pairs). */
export function countRead(state, f) {
  const src = state.fixtures?.[f.props.of];
  if (!src) return { acid: 0, water: 0, oh: 0, acidC: 0, unit: f.props.unit, T: 25 };
  const s = liveSolute(src);
  const sol = scaleRead(src);
  const acidC = sol.kind === 'acid' ? s.c : 0;
  // In an acid every OH⁻ came from a water that gave its proton away, so water's own H₃O⁺ equals the OH⁻.
  const waterC = sol.kind === 'water' ? sol.h : sol.oh;
  const unit = f.props.unit;
  return { acid: Math.round(acidC / unit), water: Math.round(waterC / unit), oh: Math.round(sol.oh / unit), acidC, unit, T: s.T };
}

function paintCount(ctx, F, f, state, x, y, ww, wh, clock) {
  const r = countRead(state, f);
  const cw = (ww - 1.2) / SITES_C; const ch = (wh - 1.2) / SITES_R;
  const R = Math.min(cw, ch) * 0.36;
  const site = (k, i) => {
    const s = ORDER[k % SITES];
    const jx = Math.sin(clock * 1.7 + i * 1.3) * 0.16; const jy = Math.cos(clock * 1.4 + i * 2.1) * 0.16;
    return { x: x + 0.6 + ((s % SITES_C) + 0.5 + jx) * cw, y: y + 0.6 + (Math.floor(s / SITES_C) + 0.5 + jy) * ch };
  };
  const nA = Math.min(r.acid, SITES - 2 * Math.min(r.water, 20));
  for (let i = 0; i < nA; i++) { const q = site(i, i); ball(ctx, F.x(q.x), F.y(q.y), Math.max(1.3, F.len(R)), ACID_H_INK); }
  // Water's own pairs fill from the far end of the same order, an H₃O⁺ and an OH⁻ each, so the acid's spheres keep their places.
  for (let j = 0; j < r.water; j++) {
    const a = site(SITES - 1 - 2 * j, 500 + j); const b = site(SITES - 2 - 2 * j, 700 + j);
    ball(ctx, F.x(a.x), F.y(a.y), Math.max(1.3, F.len(R)), H_INK);
    ball(ctx, F.x(b.x), F.y(b.y), Math.max(1.3, F.len(R)), OH_INK);
  }
  return r;
}

/* ------------------------------------------------------------------ the fixture */

function key(ctx, F, cx, cy, ink, name, size) {
  const sw = F.len(1.6);
  // A square swatch: the key is a label, and stays on the plate at 3D On when the spheres stand up.
  ctx.fillStyle = ink; ctx.fillRect(F.x(cx), F.y(cy) - sw / 2, sw, sw);
  put(ctx, ionText(name), F.x(cx) + sw + F.len(0.6), F.y(cy), size, { align: 'left', color: DUST });
  ctx.font = `500 ${size}px "Quantico", "JetBrains Mono", sans-serif`;
  return (ctx.measureText(ionText(name)).width + sw + F.len(2.6)) / F.len(1);
}

function paintPairs(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const w = f.size.w;
  const x = 2; const y = WIN_TOP; const ww = w - 4; const wh = p.wh;
  ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(x), F.y(y), F.len(ww), F.len(wh));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(ww)), Math.round(F.len(wh)));
  const clock = b.clock || 0;
  const size = F.size(2.2, 6.4);
  let ly = y + wh + 2.8;
  if (p.mode === 'swap') {
    const sc = paintSwap(ctx, F, f, x, y, ww, wh, clock);
    let cx = 2;
    cx += key(ctx, F, cx, ly, WATER_INK, 'H₂O', size);
    cx += key(ctx, F, cx, ly, H_INK, 'H₃O⁺', size);
    cx += key(ctx, F, cx, ly, OH_INK, 'OH⁻', size);
    key(ctx, F, cx, ly, PROTON_INK, 'H⁺ moving', size);
    put(ctx, `In view now: H₃O⁺ ${sc.h3o}   OH⁻ ${sc.oh}`, F.x(w - 2), F.y(ly), size, { align: 'right', color: TEXT, weight: 700 });
    ly += 3.6;
    put(ctx, `Sped up and crowded. Real pure water at 25 °C: 1 molecule in ${sci(pairRarity(), 2)} is H₃O⁺.`, F.x(2), F.y(ly), F.size(2.0, 6), { align: 'left', color: DIM, maxW: F.len(ww) });
    return;
  }
  const r = paintCount(ctx, F, f, state, x, y, ww, wh, clock);
  let cx = 2;
  if (p.acid) cx += key(ctx, F, cx, ly, ACID_H_INK, `H₃O⁺ from acid ${r.acid}`, size);
  cx += key(ctx, F, cx, ly, H_INK, `H₃O⁺ from water ${r.water}`, size);
  key(ctx, F, cx, ly, OH_INK, `OH⁻ ${r.oh}`, size);
  ly += 3.6;
  const under = p.acid && r.acid === 0 && r.acidC > 0 ? ' Acid’s H₃O⁺: under one sphere.' : '';
  put(ctx, `One sphere: ${sci(r.unit, 1)} mol/L. Water molecules not drawn.${under}`, F.x(2), F.y(ly), F.size(2.0, 6), { align: 'left', color: DIM, maxW: F.len(ww) });
}

/** The 3D glass names each ink's species and keeps the tints (two kinds of H₃O⁺ by where they came from). */
const SPECIES = new Map([[WATER_INK, 'H2O'], [H_INK, 'H3O+'], [ACID_H_INK, 'H3O+'], [OH_INK, 'OH-']]);
const inkSpecies = () => d => SPECIES.get(String(d.color).toLowerCase()) || null;

registerFixture('phpairs', {
  bodies3d: true,
  paint: paintPairs,
  inkSpecies,
  glass: f => ({ tint: f.props.mode === 'count' }),
  live: () => true
});

/**
 * A water close-up. `mode: 'swap'` (water handing protons to water) or `'count'` with `of` (a scale flask's id), `unit` (mol/L a sphere)
 * and `acid` (whether the acid's own H₃O⁺ has a key). Height of the window `wh`.
 */
export function pairsFixture(id, at, { mode = 'swap', of = null, unit = 1e-8, acid = false, w = 64, wh = 18, label = 'Water close-up' } = {}) {
  const h = Math.round((WIN_TOP + wh + 9.5) * 10) / 10;
  return {
    id, kind: 'phpairs', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { x: { min: 0, max: 1, step: 1, value: 0, label: 'View' } },
    props: { hidden: ['x'], backdrop: true, mode, of, unit, acid, wh }
  };
}

addTourText({
  'ph:phpairs': {
    title: 'Water close-up', dials: false,
    text: 'Watch the ions in this close-up. The line under it gives its scale.'
  }
}, {});
