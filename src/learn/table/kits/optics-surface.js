/**
 * kits/optics-surface.js — inside the plate (`surface`), a close-up beside Lanternfall's photocell (`q2-photon` 1, 3–6).
 *
 * The photocell shows photons reaching the plate and electrons leaving it. This shows why some photons free an electron and others
 * do not. The metal is drawn as rows of positive ions with free electrons among them; the electrons at the surface are the ones light
 * reaches. Each photon from the lamp (one every `PHOTON_EVERY / brightness` seconds, as the tube shows them) reaches one surface
 * electron and gives it all its energy. On the energy gauge beside the window, the photon's lift (`photonEv`) stands against the climb
 * out of the metal (the work function, `METALS`), both on one scale. An electron lifted past the climb leaves, at a drawn speed that
 * follows the meter; one lifted less moves out a little and is pulled back among the ions. Brightness only sends photons more often.
 *
 * `depth: false` leaves the climb off the gauge (a stage that asks which metal's climb is highest). `split: true` marks the part of the
 * lift above the climb as the energy left for motion. Everything is read from `cellRead` (`planPhotocell`); nothing here is graded.
 */

import { cellRead } from './optics-read.js';
import { PHOTON_EVERY } from './optics-draw.js';
import { wavelengthRgb, METALS } from '../../engine/lightdata.js';
import { paintScene, frame, word, windowWell, memOf, since, INK } from './lantern-scene.js';

const MAX_EV = 5;
const FLIGHT = 0.7;
const JOLT = 0.7;
const COLS = 4; const ROWS = 3;

/** Where the window, the metal and the gauge stand, in the fixture's units. */
export function surfaceLayout(f) {
  const w = f.size.w; const h = f.size.h;
  const win = { x0: 2, y0: 6.5, x1: w - 30, y1: h - 5 };
  const pitch = Math.min(5.4, (win.y1 - win.y0 - 2) / ROWS);
  const mx = win.x0 + 1.5 + COLS * pitch;
  const ions = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) ions.push({ x: win.x0 + 1.5 + (i + 0.5) * pitch, y: win.y0 + 1 + (j + 0.5) * pitch });
  // A free electron beside each ion; the column nearest the surface is the one light reaches.
  const seats = ions.map((p, k) => ({ x: p.x + pitch * 0.45, y: p.y + pitch * 0.42, surface: Math.floor(k / ROWS) === COLS - 1, row: k % ROWS }));
  const gauge = { x0: w - 27, x1: w - 3, top: 8.5, base: h - 6 };
  return { w, h, win, pitch, mx, ions, seats, gauge };
}

const rgbHex = rgb => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** What the close-up is showing now: the plate, the lamp, the photon's energy and the climb, and whether one photon frees an electron. */
export function surfaceRead(state, f) {
  const r = cellRead(state, f.props.of);
  const metal = r.metal;
  const work = metal ? METALS[metal].work : null;
  const ev = r.plan ? r.plan.photonEv : null;
  return { r, metal, work, ev, lit: r.nm != null, freed: r.freed, speed: r.speed, every: PHOTON_EVERY / Math.max(1, r.brightness) };
}

/** The scene at time `t` (seconds): ions, electrons, the photons on their way and the electrons they have reached. */
export function surfaceScene(f, state, t, mem) {
  const L = surfaceLayout(f);
  const s = surfaceRead(state, f);
  const out = [];
  // The setting the photons follow; a change starts the stream again, so each photon is one of the new colour.
  const t0 = since(mem, 'set', `${s.r.nm}|${s.metal}|${s.r.brightness}`, t);
  for (const p of L.ions) out.push({ t: 'ball', x: p.x, y: p.y, r: 1.25, c: INK.ion });
  out.push({ t: 'seg', x0: L.mx, y0: L.win.y0 + 0.6, x1: L.mx, y1: L.win.y1 - 0.6, c: INK.steel, w: 0.2 });
  if (!s.metal) return out;
  const surf = L.seats.filter(q => q.surface);
  const busy = new Set();
  if (s.lit) {
    const rgb = wavelengthRgb(s.r.nm) || [184, 175, 160];
    const ink = rgbHex(rgb);
    const lam = 0.55 + Math.max(0, Math.min(1, (s.r.nm - 250) / 450)) * 1.3;
    const age0 = Math.min(t0, 30);
    const newest = Math.floor(age0 / s.every);
    const vx = 5 + 2.2 * s.speed;
    for (let i = newest; i >= 0 && i > newest - 24; i--) {
      const age = age0 - i * s.every;
      const seat = surf[i % surf.length];
      const from = { x: L.win.x1 - 2, y: seat.y - 4 + (i % 3) };
      if (age < FLIGHT) {
        const u = age / FLIGHT;
        const x = from.x + (seat.x + 1 - from.x) * u; const y = from.y + (seat.y - from.y) * u;
        out.push({ t: 'wave', x, y, ang: Math.atan2(seat.y - from.y, seat.x - from.x), len: 3.6, lam, amp: 0.6, c: ink, z: 0.6 });
        continue;
      }
      const u = age - FLIGHT;
      if (s.freed) {
        const x = seat.x + u * vx;
        if (x < L.win.x1 - 0.8) { out.push({ t: 'ball', x, y: seat.y - u * 0.4, r: 0.7, c: INK.electron, z: 0.4 }); if (u * vx < 2) busy.add(seat); }
      } else if (u < JOLT) {
        // Too little energy: the electron moves out a little and the ions pull it back.
        const off = Math.sin(Math.PI * (u / JOLT)) * 2.2;
        out.push({ t: 'ball', x: seat.x + off, y: seat.y, r: 0.7, c: INK.electron, z: 0.4 });
        busy.add(seat);
      }
    }
  }
  // The electrons in their seats, shaking among the ions; a seat whose electron is away is refilled once it has gone.
  L.seats.forEach((q, k) => {
    if (busy.has(q)) return;
    out.push({ t: 'ball', x: q.x + Math.sin(t * 3.1 + k * 1.7) * 0.35, y: q.y + Math.cos(t * 2.6 + k * 2.3) * 0.35, r: 0.7, c: INK.electron });
  });
  return out;
}

/** The flat picture: the window, the gauge and its words; the particles at 3D Off only. */
export function paintSurface(ctx, f, state, b) {
  const F = frame(b);
  const L = surfaceLayout(f);
  const s = surfaceRead(state, f);
  windowWell(ctx, F, L.win.x0, L.win.y0, L.win.x1, L.win.y1);
  const small = F.size(1.9, 6);
  word(ctx, 'METAL', F.x(L.win.x0 + 1), F.y(L.win.y1 + 2.2), small, { color: INK.dim });
  word(ctx, 'OUTSIDE THE PLATE', F.x(L.mx + 1.5), F.y(L.win.y1 + 2.2), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.mx - 2) });
  if (!s.metal) {
    word(ctx, 'NO PLATE IN THE HOLDER', F.x((L.mx + L.win.x1) / 2), F.y((L.win.y0 + L.win.y1) / 2), F.size(2.2, 6), { align: 'center', color: INK.dim, maxW: F.len(L.win.x1 - L.mx - 2) });
  } else if (!s.lit) {
    word(ctx, 'LAMP OFF', F.x((L.mx + L.win.x1) / 2), F.y((L.win.y0 + L.win.y1) / 2), F.size(2.2, 6), { align: 'center', color: INK.dim });
  }
  paintScene(ctx, F, b, surfaceScene(f, state, b.clock || 0, memOf(f, b)));
  // The energy gauge: one photon's lift against the climb out of the metal, on one scale. A graph, so it stays flat.
  const G = L.gauge;
  const k = (G.base - G.top) / MAX_EV;
  ctx.strokeStyle = INK.steel; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(F.x(G.x0), F.y(G.base)); ctx.lineTo(F.x(G.x1), F.y(G.base)); ctx.moveTo(F.x(G.x0), F.y(G.base)); ctx.lineTo(F.x(G.x0), F.y(G.top)); ctx.stroke();
  word(ctx, 'ENERGY ↑', F.x(G.x0 + 0.8), F.y(G.top - 1.6), small, { color: INK.dim });
  word(ctx, 'IN THE METAL', F.x(G.x0 + 0.8), F.y(G.base + 2.2), small, { color: INK.dim, maxW: F.len(G.x1 - G.x0) });
  const bx = G.x0 + 2.5; const bw = 4.5;
  if (s.ev != null) {
    const top = Math.max(G.top, G.base - s.ev * k);
    ctx.fillStyle = INK.amber;
    ctx.fillRect(F.x(bx), F.y(top), F.len(bw), F.len(G.base - top));
    if (f.props.split && s.freed && s.work != null) {
      const wy = G.base - s.work * k;
      ctx.fillStyle = '#6f8f3f';
      ctx.fillRect(F.x(bx), F.y(top), F.len(bw), F.len(wy - top));
      word(ctx, 'LEFT AS MOTION', F.x(bx + bw + 1), F.y((top + wy) / 2), small, { color: '#6f8f3f', maxW: F.len(G.x1 - bx - bw - 1) });
    }
    word(ctx, 'ONE PHOTON', F.x(bx + bw / 2), F.y(G.base + 4.6), small, { align: 'center', color: INK.amber });
  }
  if (f.props.depth !== false && s.work != null) {
    const wy = G.base - s.work * k;
    ctx.strokeStyle = PLATE_TEXT;
    ctx.setLineDash?.([3, 2]);
    ctx.beginPath(); ctx.moveTo(F.x(G.x0), F.y(wy)); ctx.lineTo(F.x(G.x1), F.y(wy)); ctx.stroke();
    ctx.setLineDash?.([]);
    word(ctx, 'CLIMB OUT', F.x(G.x1), F.y(wy - 1.6), small, { align: 'right', color: PLATE_TEXT });
  }
}
const PLATE_TEXT = '#dcd6cc';

/** The close-up beside photocell `of`: `depth` draws the climb out of the metal on the gauge, `split` marks what is left as motion. */
export function surfaceView(id, at, { of, w = 100, h = 26, depth = true, split = false, label = 'Inside the plate (not to scale)' } = {}) {
  return { id, kind: 'surface', label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, of, depth, split } };
}
