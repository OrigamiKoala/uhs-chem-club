/**
 * kits/ph-pour.js — the pour window, registered on the ph kit (`ph-registry.js`). Verdigris's first bench (`q1-handover`).
 *
 *   POUR WINDOW  a magnified square of 8 cells, each a formula unit of what was poured beside the one water molecule it touches, drawn as
 *                spheres (a big sphere for the heavy atom, small ones for hydrogens). "Pour" lets the solution act: every unit the planner says
 *                has handed over or taken a proton shows its two new particles. The Mark dial paints chosen atoms white (a hydrogen of the
 *                substance, a hydrogen of the water) or a lone pair gold, so the player can follow where an atom ends up.
 *
 * A THIN WRAPPER over `engine/phdata.js` through `ph-read.js` `windowOf`: the number of cells that change is the planner's, never typed.
 * The window is flat (spheres on the mat), with a low glass dish round it at `3D On`, as the flask's is.
 */

import { scratch } from '../../engine/phmotion.js';
import { withDial } from './ph-replay.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture, registerPiece } from './ph-registry.js';
import { slab } from './matter-draw.js';
import { frameOf } from './matter-draw.js';
import { put, ball, H_INK, OH_INK, ACID_INK, BASE_INK, ionText } from './ph-flask.js';
import { windowOf, cellGrid, ionizedCells, seedOf, concText } from './ph-read.js';
import { ACIDS, BASES, LEWIS, formulaStats } from '../../engine/phdata.js';
import './ph-pour-tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

export const WATER_INK = '#9ab8cc';
export const HYD_INK = '#9b9384';
export const TAG_INK = '#f4f0e6';
export const PAIR_INK = '#ffd257';
const F_INK = '#9ab373';
export const POUR_UNITS = 8;
const WIN_TOP = 19.2;
const winTopOf = p => (p.timeline ? 9.2 : (p.strength ? 10.5 : 8.5));
const HOP = 1.6;
// Pour start time keyed by fixture id + view key so cloning `state` on a proton drag never resets the poured animation.
const POUR_T0 = new Map();

/** Element/group label written directly on the heavy-atom sphere of a molecule in the pour window. */
function coreEl(formula) {
  const f = String(formula || '');
  if (/Cl/i.test(f)) return 'Cl';
  if (/NO/.test(f)) return 'NO₃';
  if (/^NH/.test(f)) return 'N';
  if (/^H.*O|^OH/.test(f)) return 'O';
  if (/^BF/.test(f)) return 'B';
  if (/CH₃COO|CH3COO/.test(f)) return 'CH₃COO';
  return f.replace(/^H[₀-₉0-9]*/, '').replace(/[⁺⁻+-]+$/, '') || f;
}

/** The formulas of what a pour scene is made of. */
export function sceneNames(p) {
  if (p.scene === 'lewis') return { solute: LEWIS.base, other: LEWIS.acid, adduct: LEWIS.adduct };
  if (p.scene === 'acid') { const a = ACIDS[p.solute.id]; return { solute: a.formula, left: a.base }; }
  const b = BASES[p.solute.id]; return { solute: b.formula, left: b.acid };
}

/** What a pour reads: whether it has been poured, which mark is on, how many cells changed (the planner's count). */
export function pourRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const poured = f.dials.poured.value >= 1;
  const mark = p.marks[Math.round(f.dials.mark.value) - 1] || 'off';
  const units = p.units;
  const moved = p.scene === 'lewis' ? Math.round(units * LEWIS.share) : windowOf({ solute: p.solute, units }).ionized;
  return { poured, mark, units, moved, scene: p.scene };
}

/* ------------------------------------------------------------------ one molecule */

/** Where the n hydrogens of a molecule sit about its centre (shared by the drawing and by a proton in flight). */
function hSites(cx, cy, R, n, angle = -Math.PI / 2) {
  const hr = R * 0.34; const d = R + hr * 0.85; const k = Math.max(n, 1);
  return Array.from({ length: n }, (_, i) => { const a = angle + (Math.PI * 2 * i) / k + (n === 1 ? Math.PI * 0.3 : 0); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; });
}
const ease = u => u * u * (3 - 2 * u);

function atoms(ctx, F, cx, cy, R, core, n, tags, extra = {}) {
  const hr = R * 0.34;
  const d = R + hr * 0.85;
  const pos = [];
  const k = Math.max(n, 1);
  for (let i = 0; i < n; i++) {
    const a = (extra.angle ?? -Math.PI / 2) + (Math.PI * 2 * i) / k + (n === 1 ? Math.PI * 0.3 : 0);
    pos.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]);
  }
  pos.forEach(([x, y], i) => ball(ctx, x, y, hr, tags[i] ? TAG_INK : HYD_INK, 'H'));
  ball(ctx, cx, cy, R, core, extra.el || '');
  if (extra.pair) {
    const pr = Math.max(2.6, R * 0.34);
    for (const dx of [-0.45, 0.45]) ball(ctx, cx + dx * R, cy - R * 1.12, pr, PAIR_INK);
  }
  return pos;
}

function paintWindow(ctx, F, f, state, x, y, w, h, b = {}) {
  const p = f.props;
  const r = pourRead(state, f.id);
  ctx.fillStyle = '#1c1a16'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
  const cells = cellGrid(r.units, p.cols, x + 0.6, y + 0.6, w - 1.2, h - 1.2);
  const gone = ionizedCells(r.units, r.moved, seedOf(p.solute ? { solute: p.solute } : { solute: { id: 'lewis', c: 1 } }));
  const nm = sceneNames(p);
  const solEl = coreEl(nm.solute);
  const hs = formulaStats(nm.solute).h;
  // The pour is timed from the first frame it is seen poured; Start Over clears it. Keyed by id so moving other pieces does not un-pour.
  const clock = b.clock || 0;
  const tKey = `${f.id}|${b.sk || 'flat'}`;
  const timelineStage = p.timeline ? Math.round(f.dials.stage?.value ?? 1) : 0;
  const activePoured = p.timeline ? timelineStage >= 2 : r.poured;
  if (!activePoured) POUR_T0.delete(tKey); else if (!POUR_T0.has(tKey)) POUR_T0.set(tKey, clock);
  const t0 = POUR_T0.get(tKey) ?? clock;
  // A lead-in clip (`loop`) shows the hand-over again and again; a timeline shows Before (1), During (2: reacting / NH4+ & OH-), After (3: complete).
  const hop = p.timeline
    ? (timelineStage === 1 ? 0 : timelineStage === 2 ? Math.min(1, (clock % (HOP + 1.6)) / HOP) : 1)
    : p.loop ? Math.min(1, (clock % (HOP + 2.4)) / HOP) : r.poured ? Math.min(1, (clock - t0) / HOP) : 0;
  const goneArr = [...gone];
  cells.forEach((c, i) => {
    const R = F.len(Math.min(c.cw * 0.2, c.ch * 0.3));
    const wob = (k, sp) => Math.sin(clock * sp + i * 2.4 + k) * c.cw * 0.03;
    const lx = F.x(c.x - c.cw * 0.22 + wob(0, 1.7)); const rx = F.x(c.x + c.cw * 0.22 + wob(2, 1.3)); const cy = F.y(c.y + wob(4, 1.9));
    // In timeline "After" (stage 3), the reaction has completed across the reacting pairs; in "During" (stage 2), the first reacting pair is already NH4+ & OH- while others are actively transferring H+.
    const inReaction = p.timeline ? (timelineStage === 3 ? true : gone.has(i)) : gone.has(i);
    const cellDone = p.timeline
      ? (timelineStage === 3 || (timelineStage === 2 && (i === goneArr[0] || (inReaction && hop >= 1))))
      : (activePoured && inReaction && hop >= 1);
    const flying = p.timeline
      ? (timelineStage === 2 && inReaction && i !== goneArr[0] && hop < 1 && p.scene !== 'lewis')
      : (activePoured && inReaction && hop < 1 && p.scene !== 'lewis');
    if (flying) {
      // The proton leaves one molecule and crosses to the other; the two ends are drawn without it.
      const tag = p.scene === 'acid' ? r.mark === 'solute' : r.mark === 'water';
      const u = ease(hop);
      const waterFirst = p.scene === 'base';
      const from = waterFirst ? hSites(rx, cy, R, 2, -Math.PI / 2)[0] : hSites(lx, cy, R, 1)[0];
      const to = waterFirst ? hSites(lx, cy, R, hs + 1)[hs] : hSites(rx, cy, R, 3, -Math.PI / 2)[2];
      if (p.scene === 'acid') {
        atoms(ctx, F, lx, cy, R, ACID_INK, 0, [], { el: solEl });
        atoms(ctx, F, rx, cy, R, WATER_INK, 2, [r.mark === 'water', r.mark === 'water'], { el: 'O' });
      } else {
        const sh = Array(hs).fill(r.mark === 'solute');
        atoms(ctx, F, lx, cy, R, BASE_INK, hs, sh, { el: solEl });
        atoms(ctx, F, rx, cy, R, WATER_INK, 1, [r.mark === 'water'], { el: 'O' });
      }
      ball(ctx, from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * R * 0.8, R * 0.34, tag ? TAG_INK : HYD_INK, 'H⁺');
      return;
    }
    const tagS = r.mark === 'solute'; const tagW = r.mark === 'water';
    if (p.scene === 'acid') {
      if (!cellDone) {
        atoms(ctx, F, lx, cy, R, ACID_INK, 1, [tagS], { el: solEl });
        atoms(ctx, F, rx, cy, R, WATER_INK, 2, [tagW, tagW], { angle: -Math.PI / 2, el: 'O' });
      } else {
        atoms(ctx, F, lx, cy, R, BASE_INK, 0, [], { el: solEl });
        atoms(ctx, F, rx, cy, R, H_INK, 3, [tagW, tagW, tagS], { el: 'O' });
      }
    } else if (p.scene === 'base') {
      const sh = Array(hs).fill(tagS);
      if (!cellDone) {
        atoms(ctx, F, lx, cy, R, BASE_INK, hs, sh, { el: solEl });
        atoms(ctx, F, rx, cy, R, WATER_INK, 2, [tagW, tagW], { el: 'O' });
      } else {
        atoms(ctx, F, lx, cy, R, ACID_INK, hs + 1, [...sh, tagW], { el: solEl });
        atoms(ctx, F, rx, cy, R, OH_INK, 1, [tagW], { el: 'O' });
      }
    } else {
      const sh = Array(hs).fill(tagS);
      const pairOn = r.mark === 'pair';
      const u = r.poured && gone.has(i) ? ease(hop) : 0;
      const lx2 = F.x(c.x - c.cw * (0.22 - 0.10 * u)); const rx2 = F.x(c.x + c.cw * (0.22 - 0.10 * u));
      atoms(ctx, F, lx2, cy, R, BASE_INK, hs, sh, { pair: pairOn && !r.poured, angle: Math.PI / 2, el: solEl });
      if (cellDone) {
        ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1.2, F.len(0.32));
        ctx.beginPath(); ctx.moveTo(lx2 + R, cy); ctx.lineTo(rx2 - R, cy); ctx.stroke(); ctx.lineWidth = 1;
      }
      ball(ctx, rx2, cy, R, ACID_INK, 'B');
      for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + 0.9 * (k - 1) + Math.PI / 2; ball(ctx, rx2 + Math.cos(a) * R * 1.45, cy + Math.sin(a) * R * 1.45, R * 0.42, F_INK, 'F'); }
      if (pairOn && r.poured && gone.has(i)) {
        // Visibly carry the lone pair from nitrogen to the bond between nitrogen and boron.
        const pr = Math.max(2.6, R * 0.34);
        const px = lx2 + ((lx2 + rx2) / 2 - lx2) * u;
        const py = (cy - R * 1.12) * (1 - u) + cy * u;
        for (const d of [-0.36, 0.36]) ball(ctx, px + d * R * (1 - u), py + d * R * u, pr, PAIR_INK);
      }
    }
  });
  return r;
}

function legendItems(p, r) {
  const nm = sceneNames(p);
  const none = r.moved === 0;
  const items = [];
  if (p.scene === 'acid') {
    if (!r.poured || r.moved < r.units || p.hideProducts) items.push([ACID_INK, nm.solute], [WATER_INK, 'H₂O']);
    if (r.poured && !none && !p.hideProducts) items.push([BASE_INK, nm.left], [H_INK, 'H₃O⁺']);
  } else if (p.scene === 'base') {
    if (!r.poured || r.moved < r.units || p.hideProducts) items.push([BASE_INK, nm.solute], [WATER_INK, 'H₂O']);
    if (r.poured && !none && !p.hideProducts) items.push([ACID_INK, nm.left], [OH_INK, 'OH⁻']);
  } else {
    items.push([BASE_INK, LEWIS.base], [ACID_INK, LEWIS.acid]);
  }
  if (r.mark === 'solute') items.push([TAG_INK, `${nm.solute} hydrogens`]);
  if (r.mark === 'water') items.push([TAG_INK, 'water hydrogens']);
  if (r.mark === 'pair') items.push([PAIR_INK, 'lone pair']);
  return items;
}

function paintPour(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  if (p.strength) put(ctx, p.strength, F.x(f.size.w - 2), F.y(3.6), F.size(2.6, 6.4), { align: 'right', color: TEXT, weight: 700 });
  paintWindow(ctx, F, f, state, 2, winTopOf(p), f.size.w - 4, p.wh, b);
}

function runPour(state, fid) {
  const r = pourRead(state, fid);
  if (r.poured) return { noop: 'It is already poured. Restart puts it back.' };
  return { x: state.recorder.rows.length + 1, y: r.moved, label: fid, dials: { [fid]: { poured: 1 } } };
}

registerFixture('phpour', {
  replay: { count: f => (f.props.loop ? 0 : (f.dials.poured.value >= 1 ? 1 : 0)), at: (f, i) => withDial(f, 'poured', i) },
  demo: () => ({ dials: { poured: 1 }, props: { loop: true } }),
  bodies3d: true, paint: paintPour, run: runPour, dress3d: dressPour, live: () => true });

function dressPour(f, state, c) {
  const { THREE: T, scale: s, toPlate, box } = c;
  const group = new T.Group();
  const w = f.size.w - 4; const h = f.props.wh;
  const cx = box.x0 + 2 + w / 2; const cy = box.y0 + winTopOf(f.props) + h / 2;
  const t = 0.005; const H = 0.024;
  const wall = (lw, ld, dx, dz) => {
    const m = new T.Mesh(new T.BoxGeometry(lw, H, ld), c.mats.labGlass);
    const q = toPlate({ x: cx, y: cy });
    m.position.set(q.x + dx, c.ground + H / 2, q.z + dz);
    group.add(m);
  };
  wall(w * s + 2 * t, t, 0, -(h * s) / 2 - t / 2);
  wall(w * s + 2 * t, t, 0, (h * s) / 2 + t / 2);
  wall(t, h * s, -(w * s) / 2 - t / 2, 0);
  wall(t, h * s, (w * s) / 2 + t / 2, 0);
  return group;
}

/**
 * A pour window. `scene`: 'acid' (solute an ACIDS id), 'base' (a BASES id) or 'lewis'. `solute`: `{ id, c }`. `mark`: 'free' (the Mark dial
 * is on the plate) or a mark id that is set and hidden. Returns the fixture and its size.
 */
export function pourFixture(id, at, { scene, solute = null, label = 'Particle window', w = 100, window = 34, mark = 'free', cols = 4, units = POUR_UNITS, loop = false, hideProducts = false, hideConc = false, runLabel = 'Pour', pour = true, timeline = false } = {}) {
  const nm = sceneNames({ scene, solute });
  const marks = scene === 'lewis' ? ['off', 'solute', 'pair'] : ['off', 'solute', 'water'];
  const labels = scene === 'lewis' ? ['Off', `${nm.solute} H`, 'Lone pairs'] : ['Off', `${nm.solute} H`, 'Water H'];
  const hidden = mark !== 'free' || timeline;
  const start = mark !== 'free' ? marks.indexOf(mark) + 1 : 1;
  const hasMark = !hidden && !loop;
  const hasRun = !loop && pour && !timeline;
  const strength = scene === 'lewis' || hideConc || timeline ? '' : `${concText(solute.c)} ${nm.solute}`;
  const winTop = timeline ? 9.2 : (strength ? 10.5 : 8.5);
  const h = timeline
    ? Math.round((winTop + window + 15.5) * 10) / 10
    : hasMark
      ? Math.round((winTop + window + (hasRun ? 19.5 : 14.5)) * 10) / 10
      : Math.round((winTop + window + (hasRun ? 9.5 : 4.5)) * 10) / 10;
  const dials = {
    mark: { min: 1, max: 3, step: 1, value: start, label: 'Mark', labels },
    poured: { min: 0, max: 1, step: 1, value: loop || !pour ? 1 : 0, label: 'Poured' },
    ...(timeline ? { stage: { min: 1, max: 3, step: 1, value: 1, label: '_', labels: ['Before', 'During', 'After'] } } : {})
  };
  return {
    id, kind: 'phpour', label, at: { ...at }, size: { w, h }, ...(loop || !pour || timeline ? { noRun: true } : { runLabel }),
    dials,
    props: {
      hidden: hidden || loop ? ['mark', 'poured'] : ['poured'],
      ...(timeline ? { dialsBelow: true, noDialHeader: true, timeline: true } : hasMark ? { dialsBelow: true, bottomPad: hasRun ? 12.5 : 7.8 } : {}),
      margin: timeline ? 12 : 8.5, loop, backdrop: true, scene, solute: solute ? { ...solute } : null, units, cols, wh: window, marks, hideProducts,
      strength
    }
  };
}

/* ------------------------------------------------------------------ the formula chip (a piece) */

const RECT_CHIP = { hw: 9, hh: 4.6 };
function paintChip(ctx, p, state, o) {
  const box = slab(ctx, o, RECT_CHIP, '#2a2620');
  const label = ionText(p.label);
  const size = Math.min(4.2 * o.sc, (box.w - 1.6 * o.sc) / (Math.max(2, label.length) * 0.6));
  put(ctx, label, o.x, o.y, Math.max(8, size), { weight: 700, maxW: box.w - 1.2 * o.sc });
}
registerPiece('phchip', {
  kind: { r: 8.4, rect: RECT_CHIP, nojoin: true },
  paint: paintChip,
  faceKey: p => `phchip|${p.label}`,
  printed: p => ionText(p.label)
});
/** A chip naming one substance by its formula. */
export const formulaChip = (id, label, at, extra = {}) => ({ id, kind: 'phchip', label, at, props: {}, ...extra });
