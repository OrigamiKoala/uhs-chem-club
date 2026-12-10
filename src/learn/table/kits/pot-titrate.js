/**
 * kits/pot-titrate.js — Titration glassware on the pot kit: a 3D vertical burette on a retort stand hanging directly above an
 * Erlenmeyer flask, with a hold-to-dispense stopcock button right on the burette (fixed 0.5 mL step), an optional indicator dropper
 * slot, and an optional microscopic particle/dye window.
 *
 * Every reading comes from `engine/reactdata-titrate.js` / `reactdata.js` `titrate`; a painter decides nothing.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { isHoldingRun } from '../gestures.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { vesselDress } from './vessel-dress.js';
import { buildLabContainer3d } from './pot-props3d.js';
import { frameOf, say, slab } from './pot-draw.js';
import { seatedIn } from './pot-read.js';
import { ionText, titrate } from '../../engine/reactdata.js';
import { playClock } from './regroup-flat.js';
import { flaskAt, permanganateAt, acidMoles, BURETTE_ML } from '../../engine/reactdata-titrate.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const WARM = '#c0652b';
const COLD = '#6f8fb0';

/** Fixed volume dispensed per tap / tick while holding the stopcock button. */
export const BURETTE_STEP_ML = 0.5;

const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;

/* ------------------------------------------------------------------
   COLOURS
   ------------------------------------------------------------------ */

/** The ink a colour word is drawn in (the planner says the word; this is only how it looks). */
export const COLOUR_INK = Object.freeze({
  colourless: '#9fb4c0', pink: '#d94a8c', red: '#c0392b', orange: '#d9822b', yellow: '#d8c43a', pale: '#b8c4a8', purple: '#8a3fb0'
});

/** The colours each indicator can show, for the card's swatches (the colour words are `indicatorColour`'s). */
export const INDICATORS = Object.freeze({
  phenolphthalein: { name: 'Phenolphthalein', subtitle: 'Acid: clear · Base: pink', colours: ['colourless', 'pink'] },
  'methyl orange': { name: 'Methyl orange', subtitle: 'Acid: red · Base: yellow', colours: ['red', 'orange', 'yellow'] }
});

/* ------------------------------------------------------------------
   THE INDICATOR CARD
   ------------------------------------------------------------------ */

export const INDICATOR_RECT = Object.freeze({ hw: 11, hh: 6 });

/** An indicator card: `indicator` is a key of `INDICATORS`. */
export const indicatorCard = (id, indicator, at, extra = {}) => ({
  id, kind: 'indicator', label: INDICATORS[indicator].name, at, props: { indicator }, ...extra
});

function paintIndicator(ctx, p, state, o) {
  const box = slab(ctx, o, INDICATOR_RECT, '#1d1a16');
  const sc = o.sc;
  const def = INDICATORS[p.props.indicator];
  say(ctx, def.name, o.x, box.y0 + 3.3 * sc, Math.max(6.2, 2.0 * sc), { align: 'center', weight: 700, maxW: box.w - 2 * sc });
  const n = def.colours.length;
  const sw = (box.w - 3 * sc) / n;
  def.colours.forEach((c, i) => {
    const x = box.x0 + 1.5 * sc + i * sw;
    const y = box.y0 + 6.2 * sc;
    ctx.fillStyle = c === 'colourless' ? '#16140f' : COLOUR_INK[c];
    ctx.fillRect(x, y, sw - 1, 3.4 * sc);
    ctx.strokeStyle = DUST; ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(sw - 1), Math.round(3.4 * sc));
  });
}

registerPiece('indicator', {
  kind: { r: 8, rect: INDICATOR_RECT, nojoin: true },
  paint: paintIndicator,
  piece3d: (p, state, c) => {
    const def = INDICATORS[p.props.indicator];
    const col = def?.colours?.find(k => k !== 'colourless');
    return buildLabContainer3d(c, {
      shape: 'dropper',
      fillKind: 'liquid',
      fillColor: col ? COLOUR_INK[col] : '#8a98a8',
      fillAlpha: 0.65,
      fillLevel: 0.52,
      title: p.label,
      subtitle: def?.subtitle || ''
    });
  },
  faceKey: p => `indicator|${p.props.indicator}`,
  printed: p => String(p.label)
});

/* ------------------------------------------------------------------
   THE TITRATOR
   ------------------------------------------------------------------ */

const SLOT = { w: 18, h: 13 };
/** The window's discs go this many to a line. */
const PER_LINE = 13;

/** Burette stopcock button rect in fixture units (2D drawn directly on the burette; 3D mapped via `hotUnits` on the 3D stopcock). */
const TAP_RECT = Object.freeze({ x0: 7.5, x1: 20.5, y0: 22.2, y1: 27.2 });

/**
 * The burette-and-flask setup. Fixed 0.5 mL per tick; hold the stopcock button on the burette to dispense continuously and lift to stop.
 * `sys` is `{ acid: {M, mL, nH}, base: {M, nOH} }` (see `reactdata-titrate.js`); `perm` is `{ fe: {M, mL}, mn: {M} }`.
 * `window` draws the ions in the flask; `dye` adds the indicator molecule row; `indicator` false leaves the indicator slot off.
 */
export function titratorFixture(id, at, o = {}) {
  const {
    sys = null, perm = null, step = BURETTE_STEP_ML, window: win = false, unit = 0.00025, indicator = true, scale = true, amounts = true, dye = false,
    named = true, title = 'Titration setup', runLabel = 'Hold', baseName = 'NaOH (base)', acidName = 'acid'
  } = o;
  const w = win ? 96 : 54;
  const h = 58;
  const x0 = at.x - w / 2;
  const y0 = at.y - h / 2;
  const slots = [];
  let mouth = null;
  if (indicator) {
    mouth = `${id}.mouth`;
    slots.push({ id: mouth, label: ' ', at: { x: x0 + 36.5, y: y0 + 39.5 }, size: { ...SLOT } });
  }
  return {
    fixture: {
      id, kind: 'titrator', label: title, at: { ...at }, size: { w, h }, dials: {}, runLabel,
      props: {
        backdrop: true, hideLabel: true, named, ctop: 3, c0: 4,
        mode: perm ? 'perm' : 'acid', sys, perm, step,
        window: win, unit, scale, amounts, dye, mouth, baseName, acidName,
        runRect: { ...TAP_RECT }, runOn3d: true, holdRun: 120
      }
    },
    slots, mouth, size: { w, h }
  };
}

/** What the titrator reads: the total let out so far, the fixed step, the indicator in the flask, and the flask's state. */
export function titratorRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const rows = state.recorder.rows.filter(r => r.label.startsWith(`${fid}|`));
  const vMl = rows.length ? rows[rows.length - 1].x : 0;
  const press = p.step || BURETTE_STEP_ML;
  const card = p.mouth ? seatedIn(state, p.mouth) : null;
  const indicator = card?.props?.indicator || null;
  const flask = p.mode === 'perm' ? permanganateAt(p.perm.fe, p.perm.mn, vMl) : flaskAt(p.sys, vMl, indicator);
  return { f, rows, presses: rows.length, vMl, press, indicator, flask, colour: flask.colour };
}

/** One dispense tick: lets 0.5 mL out of the burette into the flask. */
function runTitrator(state, fid) {
  const r = titratorRead(state, fid);
  const v = round(r.vMl + r.press, 4);
  if (v > BURETTE_ML + 1e-9) return { noop: `The burette holds ${BURETTE_ML.toFixed(1)} mL and is empty.` };
  return { x: v, y: round(r.flask.acidLeft ?? r.flask.feLeft ?? 0, 9), label: `${fid}|${r.presses + 1}` };
}

/** Where circle `i` of a row sits: thirteen to a line; an acid giving two H⁺ (`pairs`) has each pair beside its SO₄²⁻, four to a line. */
function slotAt(i, x, y, pairs = false) {
  const s = pairs ? Math.floor(i / 2) * 3 + (i % 2 ? 2 : 0) : i;
  const per = pairs ? 12 : PER_LINE;
  return { x: x + 0.9 + (s % per) * 2.3, y: y + Math.floor(s / per) * 2.3 };
}

/** A circle, or the part of one from `a` to `b` (shares of a full turn, clockwise from the top). */
function disc(ctx, F, x, y, ink, a = 0, b = 1, r = 0.85, alpha = 1) {
  if (b - a < 1e-6) return;
  ctx.globalAlpha = alpha; ctx.fillStyle = ink; ctx.beginPath();
  if (b - a > 0.999) ctx.arc(F.x(x), F.y(y), F.len(r), 0, Math.PI * 2);
  else { ctx.moveTo(F.x(x), F.y(y)); ctx.arc(F.x(x), F.y(y), F.len(r), -Math.PI / 2 + a * Math.PI * 2, -Math.PI / 2 + b * Math.PI * 2); ctx.closePath(); }
  ctx.fill(); ctx.globalAlpha = 1;
}

function discs(ctx, F, n, x, y, ink, pairs = false) {
  for (let i = 0; i < Math.ceil(n - 1e-6); i++) { const q = slotAt(i, x, y, pairs); disc(ctx, F, q.x, q.y, ink, 0, Math.min(1, n - i)); }
}

const SULFATE_INK = '#8c8a80';
const O_INK = '#d8d2c4';
const H_INK = '#f2eee6';
/** A water molecule: an O with its two H. */
function water(ctx, F, x, y, alpha = 1) {
  disc(ctx, F, x, y, O_INK, 0, 1, 0.8, alpha);
  disc(ctx, F, x - 0.75, y - 0.6, H_INK, 0, 1, 0.42, alpha);
  disc(ctx, F, x + 0.75, y - 0.6, H_INK, 0, 1, 0.42, alpha);
}

/** The pieces of circles a press moves: for each circle between `from` and `to` (in circles), the share of it that changes. */
export function pieces(from, to) {
  const out = [];
  for (let i = Math.floor(from + 1e-9); i < to - 1e-9; i++) out.push({ i, a: Math.max(0, from - i), b: Math.min(1, to - i) });
  return out;
}

/**
 * A close-up of a few ions, for a flask whose acid is the unknown: it never shows how much acid there is.
 */
const CLOSE = Object.freeze({ h: 10, drops: 3, o: 9 });
export function closeUp(p, rows) {
  let o = 0; let prev = { h: CLOSE.h, o: 0 }; let last = { hB: CLOSE.h, hA: CLOSE.h, oB: 0, oA: 0, refill: false };
  rows.forEach((row, j) => {
    const vB = j ? rows[j - 1].x : 0;
    const B = flaskAt(p.sys, vB); const A = flaskAt(p.sys, row.x);
    const dripped = (p.sys.base.M * (p.sys.base.nOH || 1) * (row.x - vB)) / 1000;
    const hB = B.acidLeft > 1e-12 ? CLOSE.h : 0;
    const met = !hB ? 0 : A.acidLeft > 1e-12 ? CLOSE.drops : hB;
    const spare = A.baseLeft > 1e-12 ? (hB ? Math.max(1, Math.round((CLOSE.drops * A.baseLeft) / dripped)) : CLOSE.drops) : 0;
    const oA = Math.min(CLOSE.o, o + spare);
    last = { hB, hA: hB - met, oB: o, oA, refill: A.acidLeft > 1e-12 };
    o = oA; prev = { h: A.acidLeft > 1e-12 ? CLOSE.h : 0, o };
  });
  return { ...last, rest: prev };
}

/** The last press, played: seconds since it (the end, at once, after an Undo or under reduced motion). */
const PRESS = { fall: 1.3, meet: 0.4, fade: 1.1 };
const PRESS_END = PRESS.fall + 1.2 + PRESS.meet + PRESS.fade;
const SEEN = new Map();
function pressClock(fid, n, clock) {
  const last = SEEN.get(fid);
  SEEN.set(fid, n);
  const t = playClock(`titrator|${fid}`, String(n), clock);
  return last != null && n < last ? PRESS_END : t;
}

/**
 * The indicator's molecules in the flask (drawn large; a real flask holds a trace).
 * Each holds its H loosely and trades it with water; bare share is 1 / (1 + 10^(pKa - pH)).
 */
const DYE = { 'methyl orange': { pKa: 3.47, held: 'red', bare: 'yellow' }, phenolphthalein: { pKa: 9.4, held: 'colourless', bare: 'pink' } };
const DYE_N = 5;
function dyeRow(ctx, F, p, r, x0, y, w, clock) {
  const d = DYE[r.indicator];
  if (!d) return;
  const pH = titrate(p.sys.acid, p.sys.base, r.vMl).pH;
  const bare = Math.round(DYE_N / (1 + 10 ** (d.pKa - pH)));
  const t = clock > 0 ? clock : 0;
  const n = Math.floor(t / 3); const u = t - n * 3;
  const isBare = i => ((i - n) % DYE_N + DYE_N) % DYE_N < bare;
  const off = bare < DYE_N ? (n + bare) % DYE_N : -1; const on = bare < DYE_N ? n % DYE_N : -1;
  const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
  for (let i = 0; i < DYE_N; i++) {
    const x = x0 + (i + 0.5) * (w / DYE_N); const yy = y + Math.sin(t * 0.8 + i * 1.9) * 0.35;
    let held = !isBare(i); let hy = 0; let ha = 1;
    if (i === off) { const k = ease(u / 1); held = true; hy = -3.4 * k; ha = 1 - k; }
    if (i === on && u >= 1.2) { const k = ease((u - 1.2) / 1); held = true; hy = -3.4 * (1 - k); ha = k; }
    else if (i === on && i !== off) held = false;
    const looksHeld = i === off ? u < 0.5 : i === on ? u >= 1.8 : held;
    disc(ctx, F, x, yy, COLOUR_INK[looksHeld ? d.held : d.bare], 0, 1, 1.25);
    if (held) disc(ctx, F, x + 1.0, yy - 1.0 + hy, H_INK, 0, 1, 0.48, ha);
  }
}

function paintTitrator(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = titratorRead(state, f.id);
  const small = F.size(2.0, 6);
  const fx = 14;
  const ink = COLOUR_INK[r.colour] || COLOUR_INK.colourless;

  // In 2D mode, draw the retort stand, vertical burette directly above the flask, stopcock tip, and Erlenmeyer flask.
  if (!b.bodies) {
    // Retort stand rod & clamp
    ctx.fillStyle = '#3a3732';
    ctx.fillRect(F.x(2.2), F.y(3.5), F.len(1.4), F.len(45.5));
    ctx.fillRect(F.x(2.2), F.y(47.8), F.len(22.5), F.len(1.8));
    ctx.fillStyle = STEEL;
    ctx.fillRect(F.x(3.6), F.y(12.2), F.len(7.6), F.len(1.3));
    // Vertical burette tube directly centered over flask
    const tw = 5.4; const tx = fx - tw / 2; const ty = 4.0; const th = 17.8;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(tx), F.y(ty), F.len(tw), F.len(th));
    const level = th * (r.vMl / BURETTE_ML);
    ctx.fillStyle = '#7f9cb8'; ctx.globalAlpha = 0.65;
    ctx.fillRect(F.x(tx) + 1, F.y(ty + level), F.len(tw) - 2, F.len(th - level));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(tx)) + 0.5, Math.round(F.y(ty)) + 0.5, Math.round(F.len(tw)), Math.round(F.len(th)));
    for (let m = 0; m <= BURETTE_ML; m += 10) {
      const yy = ty + (m / BURETTE_ML) * th;
      ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(F.x(tx - 1.1), F.y(yy)); ctx.lineTo(F.x(tx), F.y(yy)); ctx.stroke();
      say(ctx, String(m), F.x(tx - 1.6), F.y(yy), F.size(1.7, 5.5), { align: 'right', color: DIM });
    }
    ctx.strokeStyle = AMBER; ctx.beginPath(); ctx.moveTo(F.x(tx - 1.2), F.y(ty + level)); ctx.lineTo(F.x(tx + tw), F.y(ty + level)); ctx.stroke();
    // Burette tip below the stopcock button
    ctx.fillStyle = STEEL;
    ctx.fillRect(F.x(fx - 0.45), F.y(27.2), F.len(0.9), F.len(3.4));
    if (isHoldingRun(f.id)) {
      const dy = ((b.clock || 0) * 14) % 4;
      disc(ctx, F, fx, 30.8 + dy, '#9ab8d4', 0, 1, 0.55);
    }
    // Erlenmeyer flask directly under burette tip
    const neckY = 32.6; const bodyY = 36.2; const baseY = 47.4;
    const poly = (pts, fill, stroke) => {
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.x(x), F.y(y)) : ctx.moveTo(F.x(x), F.y(y)))); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
    };
    poly([[fx - 2.8, neckY], [fx + 2.8, neckY], [fx + 2.8, bodyY], [fx + 9.8, baseY], [fx - 9.8, baseY], [fx - 2.8, bodyY]], '#100f0c', STEEL);
    ctx.save();
    ctx.globalAlpha = r.colour === 'colourless' ? 0.35 : 0.82;
    poly([[fx + 3.2, bodyY + 2.2], [fx + 9.2, baseY - 0.4], [fx - 9.2, baseY - 0.4], [fx - 3.2, bodyY + 2.2]], ink, null);
    ctx.restore();
    if (r.indicator) {
      ctx.fillStyle = r.colour === 'colourless' ? '#e6e0d2' : ink;
      for (const [dx, dy] of [[-3.6, -2.5], [3.4, -3.1], [-1.3, -5.0], [2.1, -1.7]]) {
        ctx.beginPath(); ctx.arc(F.x(fx + dx), F.y(baseY + dy), Math.max(1.7, F.len(0.6)), 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Clear, minimal labels: what is in the burette, volume added, and what is in the flask.
  const lx = 24.5;
  const maxW = F.len(22.5);
  const strength = p.mode === 'perm' ? p.perm.mn.M : p.sys.base.M;
  say(ctx, 'Burette', F.x(lx), F.y(6.2), small, { color: DIM, maxW });
  say(ctx, `${strength.toFixed(3)} M ${p.baseName}`, F.x(lx), F.y(9.4), F.size(2.2, 6.5), { color: DUST, weight: 700, maxW });
  say(ctx, 'Added', F.x(lx), F.y(14.6), small, { color: DIM, maxW });
  say(ctx, `${r.vMl.toFixed(1)} mL`, F.x(lx), F.y(18.2), F.size(3.2, 7.5), { color: AMBER, weight: 700, maxW });

  if (p.mouth) say(ctx, 'Indicator', F.x(36.5), F.y(30.4), small, { align: 'center', color: DIM });

  const flaskMl = p.mode === 'perm' ? p.perm.fe.mL : p.sys.acid.mL;
  say(ctx, `Flask: ${flaskMl.toFixed(1)} mL ${p.acidName}`, F.x(2.2), F.y(51.8), F.size(2.1, 6.2), { color: DUST, weight: 700, maxW: F.len(44) });
  const colorLabel = r.colour === 'colourless' ? 'colorless' : r.colour;
  say(ctx, colorLabel, F.x(2.2), F.y(54.8), F.size(2.2, 6.2), { color: ink, weight: 700 });

  // Microscopic particle window (on stages that show ions / indicator molecules).
  if (p.window) {
    const wx = 49; const wy = 4; const ww = 44; const wh = p.dye ? 49 : 39;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(wx), F.y(wy), F.len(ww), F.len(wh));
    ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(wx)) + 0.5, Math.round(F.y(wy)) + 0.5, Math.round(F.len(ww)), Math.round(F.len(wh)));
    const pairs = p.mode !== 'perm' && p.sys.acid.nH === 2;
    const now = r.flask;
    const prevMl = r.rows.length > 1 ? r.rows[r.rows.length - 2].x : 0;
    const was = flaskAt(p.sys, prevMl);
    let hA = now.acidLeft / p.unit; let hB = r.rows.length ? was.acidLeft / p.unit : hA;
    let oA = now.baseLeft / p.unit; let oB = r.rows.length ? was.baseLeft / p.unit : oA;
    let refill = false;
    if (p.amounts === false) { const c = closeUp(p, r.rows); ({ hA, hB, oA, oB, refill } = c); }
    const t = r.rows.length ? pressClock(f.id, r.rows.length, b.clock) : PRESS_END;
    const hy = wy + 7.2; const oy = wy + 20.6;
    say(ctx, `${ionText('H')} in flask`, F.x(wx + 1.6), F.y(wy + 3.0), F.size(2.2, 6.5), { color: WARM, weight: 700 });
    if (pairs) {
      disc(ctx, F, wx + ww - 9.6, wy + 2.5, SULFATE_INK, 0, 1, 0.7);
      say(ctx, 'SO₄²⁻', F.x(wx + ww - 1.6), F.y(wy + 3.0), F.size(2.0, 6), { align: 'right', color: SULFATE_INK, weight: 700 });
      const units = p.amounts === false ? CLOSE.h / 2 : Math.ceil(acidMoles(p.sys) / p.unit / 2 - 1e-6);
      for (let u = 0; u < units; u++) { const q = slotAt(u * 2, wx + 0.8, hy, true); disc(ctx, F, q.x + 2.3, q.y, SULFATE_INK, 0, 1, 0.7); }
    }
    say(ctx, `${ionText('OH')} in flask`, F.x(wx + 1.6), F.y(wy + 16.6), F.size(2.2, 6.5), { color: COLD, weight: 700 });
    if (t >= PRESS_END) {
      discs(ctx, F, refill ? hB : hA, wx + 0.8, hy, WARM, pairs);
      discs(ctx, F, oA, wx + 0.8, oy, COLD);
    } else {
      const met = pieces(hA, hB); const spare = pieces(oB, oA);
      const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
      const lag = Math.min(0.12, 1.2 / Math.max(1, met.length + spare.length));
      discs(ctx, F, hA, wx + 0.8, hy, WARM, pairs);
      discs(ctx, F, oB, wx + 0.8, oy, COLD);
      const drip = { x: wx + ww - 3, y: wy + 1.2 };
      const fly = (k, to) => { const q = ease((t - k * lag) / PRESS.fall); return { x: drip.x + (to.x - drip.x) * q, y: drip.y + (to.y - drip.y) * q - Math.sin(Math.PI * q) * 1.5, q }; };
      met.forEach((m, k) => {
        const at = slotAt(m.i, wx + 0.8, hy, pairs);
        const beside = { x: at.x + 1.7, y: at.y };
        const arrive = k * lag + PRESS.fall;
        const join = ease((t - arrive) / PRESS.meet);
        if (join < 1) {
          disc(ctx, F, at.x + 0.85 * join, at.y, WARM, m.a, m.b, 0.85, 1 - join);
          const o = fly(k, beside);
          disc(ctx, F, o.x - 0.85 * join, o.y, COLD, m.a, m.b, 0.85, 1 - join);
        }
        if (join > 0) water(ctx, F, at.x + 0.85, at.y + 0.2, join * (1 - ease((t - arrive - PRESS.meet - 0.4) / PRESS.fade)) * Math.max(0.35, m.b - m.a));
        if (refill) disc(ctx, F, at.x, at.y, WARM, m.a, m.b, 0.85, ease((t - arrive - PRESS.meet - 0.4) / PRESS.fade));
      });
      spare.forEach((m, k) => {
        const at = slotAt(m.i, wx + 0.8, oy);
        const o = fly(met.length + k, at);
        disc(ctx, F, o.x, o.y, COLD, m.a, m.b);
      });
    }
    const foot = wy + wh - 2.6;
    if (p.dye) {
      say(ctx, r.indicator ? `${INDICATORS[r.indicator]?.name || 'Indicator'} (zoom)` : 'Add indicator to flask', F.x(wx + 1.6), F.y(wy + 31.0), F.size(1.9, 5.8), { color: DUST, weight: 700 });
      if (r.indicator) dyeRow(ctx, F, p, r, wx + 1, wy + 37.2, ww - 2, b.clock);
    }
    if (p.amounts === false) say(ctx, 'Close-up of ions', F.x(wx + 1.6), F.y(foot), F.size(1.8, 5.6), { color: DIM });
    else if (p.scale) say(ctx, `1 circle = ${p.unit} mol`, F.x(wx + 1.6), F.y(foot), F.size(1.8, 5.6), { color: DIM });
    water(ctx, F, wx + ww - 9.4, wy + 16.2);
    say(ctx, 'water', F.x(wx + ww - 1.6), F.y(wy + 16.6), F.size(1.8, 5.6), { align: 'right', color: DIM });
  }
}

/**
 * The 3D Erlenmeyer flask under the burette tip.
 */
function titratorVessels(f, state) {
  const p = f.props;
  const r = titratorRead(state, f.id);
  const tint = r.colour === 'colourless' ? '#8aa0b0' : COLOUR_INK[r.colour] || COLOUR_INK.colourless;
  const contents = [];
  if (p.window && p.mode !== 'perm') {
    const cap = n => Math.min(24, Math.round(n));
    let h = cap(r.flask.acidLeft / p.unit); let oh = cap(r.flask.baseLeft / p.unit);
    if (p.amounts === false) { const c = closeUp(p, r.rows); h = c.rest.h; oh = c.rest.o; }
    if (h) contents.push({ f: 'H3O+', phase: 'aq', n: h });
    if (oh) contents.push({ f: 'OH-', phase: 'aq', n: oh });
  }
  if (!contents.length) contents.push({ f: 'H2O', phase: 'l', n: 10 });
  if (r.indicator) {
    const indTint = r.colour === 'colourless' ? '#e8e4dc' : (COLOUR_INK[r.colour] || '#d94a8c');
    contents.push({ f: 'C2H5OH', phase: 'aq', n: 4, scale: 0.48, tint: indTint });
  }
  return [{
    key: 'flask', shape: 'flask', x: 14, y: 39, w: 13.5, d: 13.5, h: 12,
    liquid: { level: 0.42, tint }, solvent: p.window && p.mode !== 'perm' ? { n: 8 } : false,
    contents, sig: 'flask'
  }];
}

/** Canvas label for the 3D stopcock button on the burette. */
function makeTapLabelTex(label) {
  const cv = document.createElement('canvas');
  cv.width = 160; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#3d2a12';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = '#e59b24';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, cv.width - 6, cv.height - 6);
  ctx.fillStyle = '#f6d598';
  ctx.font = '700 28px "JetBrains Mono", "Quantico", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cv.width / 2, cv.height / 2 + 1);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Full 3D titration apparatus: Erlenmeyer flask (`vesselDress`) + cast-iron retort stand & clamp + vertical glass burette
 * hanging directly above the flask mouth + live liquid column + interactive 3D stopcock release button mounted on the burette.
 */
const makeFlaskDress = vesselDress(titratorVessels);
function dressTitrator(f, state, c) {
  const { scale: s, toPlate, box, ground, own, mats } = c;
  const group = makeFlaskDress(f, state, c);

  // World position directly centered on the flask (`x = 14, y = 39` in fixture units).
  const fc = toPlate({ x: box.x0 + 14, y: box.y0 + 39 });
  const flaskH = 12 * s;
  const rig = new THREE.Group();
  rig.name = 'burette-rig-3d';
  rig.position.set(fc.x, ground, fc.z);
  group.add(rig);

  const standMat = own(new THREE.MeshStandardMaterial({ color: '#2b2926', roughness: 0.72, metalness: 0.55 }));
  const rodMat = own(new THREE.MeshStandardMaterial({ color: '#8f9396', roughness: 0.35, metalness: 0.8 }));
  const brassMat = own(new THREE.MeshStandardMaterial({ color: '#c48d36', roughness: 0.35, metalness: 0.72 }));
  const glassMat = mats?.labGlass || own(new THREE.MeshPhysicalMaterial({ color: '#dbe7ef', transparent: true, opacity: 0.32, roughness: 0.12, metalness: 0.05 }));
  const liqMat = own(new THREE.MeshStandardMaterial({ color: '#7fa3c4', transparent: true, opacity: 0.62, roughness: 0.25 }));
  const tickMat = own(new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.6 }));

  // Retort stand base (under & slightly behind the flask) + vertical steel rod behind the flask
  const baseW = 16 * s; const baseD = 18 * s; const baseH = 0.008;
  const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseD), standMat);
  base.position.set(0, baseH / 2, -2.5 * s);
  rig.add(base);

  const rodZ = -9.5 * s;
  const rodH = flaskH + 0.29;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, rodH, 10), rodMat);
  rod.position.set(0, rodH / 2, rodZ);
  rig.add(rod);

  // Burette geometry hanging vertically directly over the flask mouth (x = 0, z = 0 in rig space)
  const tipBottomY = flaskH + 0.012;
  const tipH = 0.032;
  const stopcockY = tipBottomY + tipH + 0.012;
  const tubeBottomY = stopcockY + 0.014;
  const tubeH = 0.21;
  const tubeR = 0.0145;

  // Clamp bosshead + arm gripping the burette to the stand rod
  const clampY = tubeBottomY + tubeH * 0.52;
  const boss = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.026), standMat);
  boss.position.set(0, clampY, rodZ);
  rig.add(boss);
  const armLen = Math.abs(rodZ) - tubeR;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, armLen, 8), rodMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, clampY, rodZ + armLen / 2);
  rig.add(arm);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(tubeR + 0.003, 0.0035, 8, 18), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, clampY, 0);
  rig.add(collar);

  // Tapered glass tip
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(tubeR * 0.65, 0.003, tipH, 12, 1, true), glassMat);
  tip.position.set(0, tipBottomY + tipH / 2, 0);
  rig.add(tip);

  // Glass burette cylinder + flared top rim
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(tubeR, tubeR, tubeH, 16, 1, true), glassMat);
  tube.position.set(0, tubeBottomY + tubeH / 2, 0);
  rig.add(tube);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(tubeR * 1.08, 0.0022, 8, 18), glassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, tubeBottomY + tubeH, 0);
  rig.add(rim);

  // Graduation rings (0, 10, 20, 30, 40, 50 mL) along the burette
  for (let i = 0; i <= 5; i++) {
    const yy = tubeBottomY + (i / 5) * (tubeH * 0.9) + tubeH * 0.05;
    const tick = new THREE.Mesh(new THREE.TorusGeometry(tubeR + 0.0008, 0.001, 6, 16, Math.PI), tickMat);
    tick.rotation.x = Math.PI / 2;
    tick.position.set(0, yy, 0);
    rig.add(tick);
  }

  // Liquid column inside the burette (height shrinks as vMl increases from 0 to 50 mL)
  const liqMaxH = tubeH * 0.92;
  const liqGeo = new THREE.CylinderGeometry(tubeR * 0.82, tubeR * 0.82, 1, 14);
  const liqMesh = new THREE.Mesh(liqGeo, liqMat);
  rig.add(liqMesh);

  // Stopcock housing + interactive 3D release button mounted directly on the burette!
  const hotUnits = { x: box.x0 + (TAP_RECT.x0 + TAP_RECT.x1) / 2, y: box.y0 + (TAP_RECT.y0 + TAP_RECT.y1) / 2 };
  const stopGroup = new THREE.Group();
  stopGroup.position.set(0, stopcockY, 0);
  rig.add(stopGroup);

  const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 12), standMat);
  valveBody.rotation.z = Math.PI / 2;
  valveBody.userData.hotUnits = hotUnits;
  stopGroup.add(valveBody);

  // Brass tap lever + clearly labeled HOLD button facing the player
  const lever = new THREE.Group();
  lever.position.set(0.016, 0, 0);
  stopGroup.add(lever);

  const btnW = 0.072; const btnH = 0.032; const btnD = 0.016;
  const btnHousing = new THREE.Mesh(new THREE.BoxGeometry(btnW, btnH, btnD), brassMat);
  btnHousing.position.set(btnW / 2 - 0.004, 0, 0.008);
  btnHousing.rotation.x = -0.55;
  btnHousing.userData.hotUnits = hotUnits;
  lever.add(btnHousing);

  const tapTex = own(makeTapLabelTex((f.runLabel || 'HOLD').toUpperCase()));
  const tapFaceMat = own(new THREE.MeshStandardMaterial({
    map: tapTex, emissive: new THREE.Color('#2a1a06'), emissiveIntensity: 0.45, roughness: 0.5
  }));
  const btnFace = new THREE.Mesh(new THREE.PlaneGeometry(btnW * 0.94, btnH * 0.88), tapFaceMat);
  btnFace.position.set(0, 0, btnD / 2 + 0.0008);
  btnFace.userData.hotUnits = hotUnits;
  btnHousing.add(btnFace);

  // Generous invisible hit proxy around the stopcock button so pressing/holding is effortless
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(btnW + 0.04, btnH + 0.035, 0.055),
    own(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  );
  hitProxy.position.set(btnW / 2 - 0.004, 0, 0.012);
  hitProxy.userData.hotUnits = hotUnits;
  lever.add(hitProxy);

  // Falling droplet from the burette tip into the flask mouth
  const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), liqMat);
  dropMesh.visible = false;
  rig.add(dropMesh);

  let lastCount = -1;
  let dropT = 9;
  const syncBurette = (fx, st) => {
    const r = titratorRead(st, fx.id);
    const frac = Math.max(0.01, 1 - r.vMl / BURETTE_ML);
    const hNow = liqMaxH * frac;
    liqMesh.scale.set(1, hNow, 1);
    liqMesh.position.set(0, tubeBottomY + hNow / 2, 0);
    if (lastCount >= 0 && r.presses > lastCount) dropT = 0;
    lastCount = r.presses;
  };
  syncBurette(f, state);

  const baseSync = group.userData.sync;
  const baseTick = group.userData.tick;
  group.userData.sync = (fx, st) => { baseSync?.(fx, st); syncBurette(fx, st); };
  group.userData.tick = (dt, still) => {
    baseTick?.(dt, still);
    if (still || !(dt > 0)) return;
    const holding = isHoldingRun(f.id);
    // Tilt the stopcock button gently while held to give tactile feedback
    const targetRot = holding ? 0.35 : 0;
    lever.rotation.z += (targetRot - lever.rotation.z) * Math.min(1, dt * 16);
    if (holding || dropT < 0.28) {
      dropT = (dropT + dt) % 0.28;
      if (!holding && dropT > 0.24) { dropMesh.visible = false; dropT = 9; return; }
      const u = dropT / 0.28;
      dropMesh.visible = true;
      dropMesh.position.set(0, tipBottomY - u * (tipBottomY - flaskH * 0.45), 0);
    } else {
      dropMesh.visible = false;
    }
  };
  return group;
}

registerFixture('titrator', { paint: paintTitrator, run: runTitrator, dress3d: dressTitrator });

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const TITRATOR_TEXT = f => (f.props.mouth
  ? 'Drop indicator in slot; hold the burette button to drip base.'
  : 'Hold the burette stopcock button to drip base; lift to stop.');

addTourText({
  'pot:titrator': { title: 'Burette & Flask', dials: false, text: TITRATOR_TEXT }
}, {
  indicator: null
});
