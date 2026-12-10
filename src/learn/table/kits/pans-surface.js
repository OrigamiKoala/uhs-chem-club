/**
 * kits/pans-surface.js — the crystal face, close up: why water saturates and why a common ion brings solid out. Teeter `q7-dissolve` 1 and 6.
 *
 * A close-up of the bottom of a beaker: rows of the salt's ions packed in a crystal, and the water above it with some of those ions loose in
 * it. Two things happen at the face, all the time:
 *   - LEAVING: an ion at the face breaks off into the water. How often depends only on the face, not on the water, so it is steady.
 *   - LANDING: a loose ion hits the face and sticks. How often grows with how many of each ion the water holds: it is the ion product Q,
 *     the same product Ksp is written in.
 * So landing ÷ leaving = Q ÷ Ksp. Below Ksp ions leave faster than they land and the crystal shrinks; at Ksp the two are equal and nothing
 * changes however long you wait (saturated); above Ksp, as right after a common ion goes in, they land faster than they leave and the crystal
 * grows until Q is back at Ksp.
 *
 * The view is linked to a beaker (`of`) and reads what it reads (`beakerRead`). When the beaker changes (a scoop, a dose of a common ion)
 * the view plays the change over three seconds: Q goes from the moment of the change (for a common ion, the old ions plus the new ones,
 * before any solid forms) to where the beaker now stands. The face's rows, the loose ions and the events are a pure function of that and
 * the clock; a still clock holds the view still.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pans-registry.js';
import { say, frameOf } from './matter-draw.js';
import { driftOf, A_INK, B_INK } from './pans-pan.js';
import { beakerRead, ionText } from './pans-beaker.js';
import { ionProduct } from '../../engine/eqdata.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
const LAND_INK = '#dcd6cc';
const PLAY = 3;
/** Ions leaving the face each second, drawn; landing is this times Q ÷ Ksp, drawn up to eight a second. */
const LEAVE = 1.4;

const hash = (a, b) => { let v = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x85ebca6b, 2246822519); v ^= v >>> 13; v = Math.imul(v, 3266489917); v ^= v >>> 16; return (v >>> 0) / 4294967296; };

function frame(ctx, F, x, y, w, h) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

const PLAYS = new Map();
/**
 * The change being played: Q from the moment of the change to where the beaker now stands, and how much crystal is left to see. For a
 * common ion the moment of the change is the old water plus the new ions, before any solid forms; for a scoop it is the old water.
 */
function played(key, r, clock) {
  const sig = `${r.n}|${r.cat0}|${r.an0}`;
  const now = { cat: r.cat, an: r.an, cat0: r.cat0, an0: r.an0, Q: r.Q };
  let g = PLAYS.get(key);
  if (!g) g = { sig, cur: now, startQ: null, t0: -1e9 };
  else if (g.sig !== sig) {
    const c = g.cur;
    const startQ = ionProduct(r.S.ions, c.cat + (r.cat0 - c.cat0), c.an + (r.an0 - c.an0));
    g = { sig, cur: now, startQ, t0: clock || -1e9 };
  }
  PLAYS.set(key, g);
  const k = clock && g.startQ != null ? Math.max(0, Math.min(1, (clock - g.t0) / PLAY)) : 1;
  const e = k * k * (3 - 2 * k);
  const q1 = Math.max(1e-30, r.Q);
  const q0 = g.startQ != null ? Math.max(1e-30, g.startQ) : q1;
  const Q = Math.exp(Math.log(q0) + (Math.log(q1) - Math.log(q0)) * e);
  // A scoop that all dissolves leaves a crystal for the length of the play, shrinking away; a beaker with solid on its floor keeps it.
  const crystal = r.solid > 0 ? 1 : (g.startQ != null && k < 1 ? 1 - e : 0);
  return { Q, crystal, k };
}

export function surfaceRead(state, f, clock) {
  const r = beakerRead(state, f.props.of);
  const p = played(`${f.id}|${f.props.of}`, r, clock);
  const ratio = p.Q / r.S.ksp;
  return { r, ...p, leave: p.crystal > 0 ? LEAVE : 0, land: p.crystal > 0 ? Math.min(8, LEAVE * ratio) : 0, ratio };
}

function ion(ctx, F, x, y, ink, rad, bodies) {
  if (bodies) return;
  ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.6, F.len(rad)), 0, Math.PI * 2); ctx.fill();
}

function paintSurface(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const s = surfaceRead(state, f, clock);
  const { w, h } = f.size;
  const box = { x: 3.5, y: 9, w: w - 7, h: h - 18 };
  frame(ctx, F, box.x, box.y, box.w, box.h);
  ctx.fillStyle = '#1b2227'; ctx.fillRect(F.x(box.x + 0.4), F.y(box.y + 0.4), F.len(box.w - 0.8), F.len(box.h - 0.8));
  const [m, n] = s.r.S.ions;
  const cell = 2.6; const cols = Math.floor((box.w - 2) / cell);
  const rows = 3;
  const faceY = box.y + box.h - 1 - rows * cell * s.crystal;
  // The crystal: rows of alternating ions, its top row the face. It sinks away while a scoop dissolves.
  if (s.crystal > 0) {
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
      const y = box.y + box.h - 1 - (row + 0.5) * cell * s.crystal;
      const isCat = (row + c) % (m + n) < m;
      ion(ctx, F, box.x + 1 + (c + 0.5) * cell, y, isCat ? A_INK : B_INK, isCat ? 0.85 : 0.95, b.bodies);
    }
  }
  // The loose ions: a sample, more as the water holds more, about their own spots (drawn to the beaker's reference, never more than 10 each).
  const ref = s.r.s0;
  const loose = (c, mult) => Math.min(10, Math.max(c > 0 ? 1 : 0, Math.round((c / (mult * ref)) * 4)));
  const nCat = loose(s.r.cat, m); const nAn = loose(s.r.an, n);
  const top = box.y + 1.5; const bot = faceY - 2;
  for (const [count, ink, seed, rad] of [[nCat, A_INK, 3, 0.85], [nAn, B_INK, 60, 0.95]]) {
    for (let i = 0; i < count; i++) {
      const d = driftOf(i + seed, clock, 1.4);
      const x = box.x + 2 + ((i * 0.618 + seed * 0.13) % 1) * (box.w - 4) + d.dx * 1.5;
      const y = top + ((i * 0.37 + seed * 0.29) % 1) * Math.max(0.5, bot - top) + d.dy * 1.2;
      ion(ctx, F, x, Math.min(bot, Math.max(top, y)), ink, rad, b.bodies);
    }
  }
  // The events: an ion breaking off the face and rising (amber ring), and a loose ion coming down onto the face (pale ring).
  if (clock && s.crystal > 0) {
    const LIFE = 1.1; const SLOT = 0.2;
    const s0 = Math.floor((clock - LIFE) / SLOT); const s1 = Math.floor(clock / SLOT);
    for (const [k, rate, ink, up] of [[0, s.leave, AMBER, true], [1, s.land, LAND_INK, false]]) {
      const lam = rate * SLOT;
      for (let sl = s0; sl <= s1; sl++) {
        const count = Math.floor(lam + hash(sl, k + 11));
        for (let j = 0; j < count; j++) {
          const age = clock - (sl + hash(sl, k * 7 + j + 2)) * SLOT;
          if (age < 0 || age > LIFE) continue;
          const g = age / LIFE;
          const c = Math.floor(hash(sl * 31 + j, k + 4) * cols);
          const isCat = hash(sl * 17 + j, k + 9) < m / (m + n);
          const x = box.x + 1 + (c + 0.5) * cell;
          const rise = (up ? g : 1 - g) * Math.min(9, (faceY - top) * 0.8);
          const y = faceY - cell * 0.5 - rise;
          ion(ctx, F, x, y, isCat ? A_INK : B_INK, isCat ? 0.85 : 0.95, b.bodies);
          if (b.bodies) continue; // at 3D On the dress stands the ring up
          ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.2, F.len(0.25));
          ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(3, F.len(1.7)), 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
        }
      }
    }
  }
  // Under the view: the two rates as bars, on one scale; a tick where they are equal.
  const sz = F.size(2.0, 5.6);
  const lw = 21; const bx = box.x + lw; const bw = box.w - lw - 2;
  const rows2 = [['ions leaving', s.leave, AMBER], ['ions landing', s.land, LAND_INK]];
  rows2.forEach(([name, v, ink], i) => {
    const y = box.y + box.h + 3 + i * 3.6;
    say(ctx, name, F.x(box.x), F.y(y), sz, { color: ink, weight: 700, maxW: F.len(lw - 1) });
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(bx), F.y(y - 0.9), F.len(bw), Math.max(2, F.len(1.8)));
    const len = Math.min(1, v / (LEAVE * 2)) * bw;
    if (len > 0.05) { ctx.fillStyle = ink; ctx.fillRect(F.x(bx), F.y(y - 0.9), Math.max(1.5, F.len(len)), Math.max(2, F.len(1.8))); }
  });
  ctx.strokeStyle = DIM; ctx.setLineDash([1.5, 2]);
  ctx.beginPath(); ctx.moveTo(F.x(bx + bw / 2), F.y(box.y + box.h + 1.4)); ctx.lineTo(F.x(bx + bw / 2), F.y(box.y + box.h + 8.4)); ctx.stroke(); ctx.setLineDash([]);
  if (s.crystal === 0) say(ctx, 'no solid left: nothing to leave or land on', F.x(box.x + box.w / 2), F.y(box.y + box.h / 2), sz, { color: DUST, align: 'center', maxW: F.len(box.w - 4) });
  void ionText;
}

registerFixture('surface', { paint: paintSurface, live: () => true, flat3d: true });

/** The crystal face of beaker `of`, close up. */
export function surfaceFixture(id, at, { of, title = 'Close-up: the crystal face', w = 70, h = 40 } = {}) {
  return { id, kind: 'surface', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of } };
}
