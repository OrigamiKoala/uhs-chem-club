/**
 * kits/pans-surface.js — the crystal face, close up (3D): ions break off the crystal lattice into the water until the water is visibly
 * packed with dissolved ions; when saturated, ions leave and land at equal rates. Teeter `q7-dissolve` 1 and 6.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pans-registry.js';
import { frameOf } from './matter-draw.js';
import { driftOf, A_INK, B_INK } from './pans-pan.js';
import { beakerRead } from './pans-beaker.js';
import { ionProduct } from '../../engine/eqdata.js';

const STEEL = PLATE_COLORS.steel;
const PLAY = 3;
const LEAVE = 1.4;

const hash = (a, b) => { let v = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x85ebca6b, 2246822519); v ^= v >>> 13; v = Math.imul(v, 3266489917); v ^= v >>> 16; return (v >>> 0) / 4294967296; };

function frame(ctx, F, x, y, w, h) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

const PLAYS = new Map();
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
  const box = { x: 3.5, y: 8.5, w: w - 7, h: h - 12 };
  frame(ctx, F, box.x, box.y, box.w, box.h);
  ctx.fillStyle = '#1b2227'; ctx.fillRect(F.x(box.x + 0.4), F.y(box.y + 0.4), F.len(box.w - 0.8), F.len(box.h - 0.8));
  const [m, n] = s.r.S.ions;
  const cell = 2.8; const cols = Math.floor((box.w - 2) / cell);
  const rows = 3;
  // Crystal lattice keeps fixed spacing (no vertical squashing); individual ions peel off top-down as it dissolves.
  const totalSlots = rows * cols;
  const kept = Math.round(totalSlots * s.crystal);
  const faceY = box.y + box.h - 1 - Math.ceil(kept / cols) * cell;
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      const idx = row * cols + c;
      if (idx >= kept) continue;
      const y = box.y + box.h - 1 - (row + 0.5) * cell;
      const isCat = (row + c) % (m + n) < m;
      ion(ctx, F, box.x + 1 + (c + 0.5) * cell, y, isCat ? A_INK : B_INK, isCat ? 0.9 : 1.0, b.bodies);
    }
  }
  // Dissolved ions in the water: visibly packed as concentration approaches saturation.
  const ref = s.r.s0;
  const loose = (c, mult) => Math.min(18, Math.max(c > 0 ? 2 : 0, Math.round((c / (mult * ref)) * 12)));
  const nCat = loose(s.r.cat, m); const nAn = loose(s.r.an, n);
  const top = box.y + 1.5; const bot = Math.max(top + 4, faceY - 1.5);
  for (const [count, ink, seed, rad] of [[nCat, A_INK, 3, 0.9], [nAn, B_INK, 60, 1.0]]) {
    for (let i = 0; i < count; i++) {
      const d = driftOf(i + seed, clock, 1.6);
      const x = box.x + 2 + ((i * 0.618 + seed * 0.13) % 1) * (box.w - 4) + d.dx * 1.6;
      const y = top + ((i * 0.37 + seed * 0.29) % 1) * Math.max(1, bot - top) + d.dy * 1.4;
      ion(ctx, F, x, Math.min(bot, Math.max(top, y)), ink, rad, b.bodies);
    }
  }
  // Ions actively breaking off the crystal face and landing back on it (no rings).
  if (clock && s.crystal > 0) {
    const LIFE = 1.1; const SLOT = 0.22;
    const s0 = Math.floor((clock - LIFE) / SLOT); const s1 = Math.floor(clock / SLOT);
    for (const [k, rate, up] of [[0, s.leave, true], [1, s.land, false]]) {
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
          const rise = (up ? g : 1 - g) * Math.min(10, (faceY - top) * 0.85);
          const y = faceY - cell * 0.4 - rise;
          ion(ctx, F, x, y, isCat ? A_INK : B_INK, isCat ? 0.9 : 1.0, b.bodies);
        }
      }
    }
  }
}

registerFixture('surface', { paint: paintSurface, live: () => true });

/** The crystal face of beaker `of`, close up (3D). */
export function surfaceFixture(id, at, { of, title = 'Close-up', w = 70, h = 40 } = {}) {
  return { id, kind: 'surface', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of } };
}
