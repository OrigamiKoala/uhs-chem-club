/**
 * kits/optics-inside.js — inside the source (`inside`), a close-up under Lanternfall's prism band (`q3-lines` 2, 3, 5).
 *
 * The band shows which colours a source gives. This shows why. What it draws follows what stands in the band's socket and cell
 * holder (`bandRead`, `rigFor`):
 *   - A GAS TUBE: a few atoms far apart, each a nucleus with rings for its energy levels (not to scale). Electrons of the current
 *     cross the tube; one that strikes an atom moves the atom's electron out to an outer ring, and that electron then falls back to
 *     the inner ring and a photon leaves. Each line of the gas (`LINES`) is one fall, the smallest fall for the longest wavelength,
 *     so only those colours ever leave.
 *   - THE FILAMENT: a hot solid. Its atoms are packed together and shake hard, and photons of every colour leave it (stated as
 *     simplified).
 *   - THE FILAMENT WITH A COOL CELL: photons of every colour cross the cell's gas. A photon in the colour of one of the gas's lines is
 *     taken by the first atom in its path: the atom's electron moves out by exactly that fall, then falls back, and the atom sends a
 *     photon of the same colour off in another direction, out of the beam. Every other photon passes straight through.
 * Photon colours are drawn from the lines themselves; nothing here is graded.
 */

import { bandRead } from './optics-read.js';
import { LINES, isVisible, wavelengthRgb } from '../../engine/lightdata.js';
import { paintScene, frame, word, windowWell, memOf, rng, INK } from './lantern-scene.js';

const RINGS = [1.3, 2.2, 3.1, 4.0];
const hex = nm => { const c = wavelengthRgb(nm) || [184, 175, 160]; return `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`; };
const lamOf = nm => 0.5 + Math.max(0, Math.min(1, (nm - 380) / 370)) * 1.0;

/** What stands in the socket and the cell holder, as the close-up draws it. */
export function insideRead(state, f) {
  const r = bandRead(state, f.props.of);
  const kind = !r.plan ? null : r.src?.kind === 'tube' ? 'tube' : r.cell ? 'cool' : r.src?.kind === 'filament' ? 'filament' : null;
  const gas = kind === 'tube' ? r.src.props.gas : kind === 'cool' ? r.cell.props.gas : null;
  // The gas's visible lines, lowest photon energy (longest wavelength) first: line j is the fall from ring j + 1 to ring 0.
  const lines = gas ? (LINES[gas] || []).filter(isVisible).slice().sort((a, b) => b - a).slice(0, RINGS.length - 1) : [];
  return { kind, gas, lines };
}

export function insideLayout(f) {
  const w = f.size.w; const h = f.size.h;
  return { w, h, win: { x0: 2, y0: 6.5, x1: w - 2, y1: h - 4.5 } };
}

/** One atom with its rings and its electron on ring `ring` (fractional while it moves between rings), at angle `ang`. */
function atom(out, x, y, ring, ang) {
  out.push({ t: 'ball', x, y, r: 0.75, c: INK.nucleus });
  for (const r of RINGS) out.push({ t: 'ring', x, y, r, c: '#3a3530', w: 0.12 });
  const lo = Math.floor(ring); const hi = Math.min(RINGS.length - 1, lo + 1);
  const R = RINGS[lo] + (RINGS[hi] - RINGS[lo]) * (ring - lo);
  out.push({ t: 'ball', x: x + Math.cos(ang) * R, y: y + Math.sin(ang) * R, r: 0.5, c: INK.electron, z: 0.3 });
}

const ease = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** The scene at time `t`. */
export function insideScene(f, state, t) {
  const L = insideLayout(f);
  const s = insideRead(state, f);
  const out = [];
  const { x0, y0, x1, y1 } = L.win;
  const midY = (y0 + y1) / 2;
  if (s.kind === 'tube') {
    const n = 5;
    const PERIOD = 2.6;
    for (let k = 0; k < n; k++) {
      const ax = x0 + ((k + 0.5) * (x1 - x0)) / n; const ay = midY + (k % 2 ? 1.6 : -1.6);
      const ph = t + k * 0.53;
      const cyc = Math.floor(ph / PERIOD); const u = ph - cyc * PERIOD;
      const j = s.lines.length ? (cyc + k) % s.lines.length : 0;
      const top = j + 1;
      // A current electron arrives (0–0.5 s), lifts the atom's electron out (0.5–0.8 s), which stays (0.8–1.2 s) and falls (1.2–1.4 s).
      let ring = 0;
      if (u < 0.5) out.push({ t: 'ball', x: ax - 8 + 8 * (u / 0.5), y: ay - 4.2 + 4.2 * (u / 0.5) * 0.4, r: 0.35, c: '#9a9184', z: 0.3 });
      else if (u < 0.65) out.push({ t: 'ball', x: ax + (u - 0.5) * 30, y: ay - 2.5, r: 0.35, c: '#9a9184', z: 0.3 });
      if (u >= 0.5 && u < 0.8) ring = top * ease((u - 0.5) / 0.3);
      else if (u >= 0.8 && u < 1.2) ring = top;
      else if (u >= 1.2 && u < 1.4) ring = top * (1 - ease((u - 1.2) / 0.2));
      atom(out, ax, ay, s.lines.length ? ring : 0, ph * 2.2);
      // The fall's photon: in the colour of that fall's line, flying off.
      if (s.lines.length && u >= 1.3 && u < 2.5) {
        const v = u - 1.3; const dir = ((cyc * 7 + k * 3) % 8) / 8 * Math.PI * 2;
        const d = 2 + v * 6;
        const px = ax + Math.cos(dir) * d; const py = ay + Math.sin(dir) * d;
        if (px > x0 + 1 && px < x1 - 1 && py > y0 + 1 && py < y1 - 1) out.push({ t: 'wave', x: px, y: py, ang: dir, len: 3, lam: lamOf(s.lines[j]), amp: 0.5, c: hex(s.lines[j]), z: 0.5 });
      }
    }
    return out;
  }
  if (s.kind === 'filament') {
    const cols = Math.floor((x1 - x0 - 2) / 2.6); const rows = 3;
    const sx = x0 + (x1 - x0 - (cols - 1) * 2.6) / 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const k = i * rows + j;
      out.push({ t: 'ball', x: sx + i * 2.6 + Math.sin(t * 11 + k * 1.9) * 0.4, y: midY + (j - 1) * 2.6 + Math.cos(t * 9.7 + k * 2.7) * 0.4, r: 1.0, c: '#a86a3c' });
    }
    // Photons of every colour leave the packed, shaking atoms, up and down out of the solid.
    const every = 0.16;
    const newest = Math.floor(t / every);
    for (let i = newest; i > newest - 12 && i >= 0; i--) {
      const age = t - i * every; if (age > 1.6) continue;
      const g = rng(i * 7919 + 3);
      const nm = 400 + g() * 300; const px = sx + g() * (cols - 1) * 2.6; const up = g() < 0.5 ? -1 : 1;
      const py = midY + up * (4.6 + age * 3.2);
      if (py > y0 + 1 && py < y1 - 1) out.push({ t: 'wave', x: px, y: py, ang: up * Math.PI / 2, len: 2.6, lam: lamOf(nm), amp: 0.45, c: hex(nm), z: 0.5 });
    }
    return out;
  }
  if (s.kind === 'cool') {
    // The filament at the left, the cool gas in the middle, the way out to the prism at the right.
    const fx = x0 + 3;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) out.push({ t: 'ball', x: fx + i * 2.2 + Math.sin(t * 11 + j * 2 + i) * 0.35, y: y0 + 2.2 + j * 2.3 + Math.cos(t * 9 + j + i * 3) * 0.35, r: 0.9, c: '#a86a3c' });
    const lanes = [midY - 3.2, midY, midY + 3.2];
    const gx0 = x0 + 14; const gx1 = x1 - 10;
    const atoms = [];
    for (let k = 0; k < 6; k++) atoms.push({ x: gx0 + ((k + 0.5) * (gx1 - gx0)) / 6, lane: k % 3 });
    const speed = 14;
    const every = 0.2;
    const newest = Math.floor(t / every);
    const taken = atoms.map(() => null);
    for (let i = newest; i > newest - 40 && i >= 0; i--) {
      const age = t - i * every;
      const g = rng(i * 104729 + 11);
      // One photon in three is in the colour of one of the gas's lines; the rest are any colour.
      const line = s.lines.length && g() < 0.34 ? s.lines[Math.floor(g() * s.lines.length) % s.lines.length] : null;
      const nm = line ?? 400 + g() * 300;
      const lane = Math.floor(g() * 3) % 3;
      const x = fx + 4 + age * speed;
      const hit = line ? atoms.find(a => a.lane === lane && a.x > fx + 4) : null;
      if (hit && x >= hit.x) {
        // Taken: the electron moves out by the line's fall, holds, falls back, and the atom sends the same colour off sideways.
        const k = atoms.indexOf(hit); const since = (x - hit.x) / speed;
        if (since < 1.6 && (!taken[k] || taken[k].since > since)) taken[k] = { since, j: s.lines.indexOf(line), nm: line, i };
        continue;
      }
      if (x < x1 - 1) out.push({ t: 'wave', x, y: lanes[lane], ang: 0, len: 2.8, lam: lamOf(nm), amp: 0.45, c: hex(nm), z: 0.5 });
    }
    atoms.forEach((a, k) => {
      const tk = taken[k];
      let ring = 0;
      if (tk) {
        const u = tk.since; const top = tk.j + 1;
        ring = u < 0.2 ? top * ease(u / 0.2) : u < 0.6 ? top : u < 0.8 ? top * (1 - ease((u - 0.6) / 0.2)) : 0;
        if (u >= 0.7) {
          const v = u - 0.7; const up = tk.i % 2 ? -1 : 1;
          const py = lanes[a.lane] + up * (2 + v * 7);
          if (py > y0 + 0.8 && py < y1 - 0.8) out.push({ t: 'wave', x: a.x + v * 2, y: py, ang: up * Math.PI / 2, len: 2.6, lam: lamOf(tk.nm), amp: 0.45, c: hex(tk.nm), z: 0.5 });
        }
      }
      atom(out, a.x, lanes[a.lane], ring, t * 2.2 + k);
    });
    return out;
  }
  return out;
}

export function paintInside(ctx, f, state, b) {
  const F = frame(b);
  const L = insideLayout(f);
  const s = insideRead(state, f);
  windowWell(ctx, F, L.win.x0, L.win.y0, L.win.x1, L.win.y1);
  const small = F.size(1.9, 6);
  const note = s.kind === 'tube' ? 'GAS ATOMS IN THE TUBE. RINGS STAND FOR ENERGY LEVELS.'
    : s.kind === 'filament' ? 'A HOT SOLID: ATOMS PACKED TOGETHER, SHAKING (SIMPLIFIED).'
      : s.kind === 'cool' ? 'FILAMENT LIGHT THROUGH THE COOL GAS, ON ITS WAY TO THE PRISM.' : null;
  if (!s.kind) word(ctx, 'NOTHING IN THE SOCKET', F.x((L.win.x0 + L.win.x1) / 2), F.y((L.win.y0 + L.win.y1) / 2), F.size(2.2, 6), { align: 'center', color: INK.dim });
  if (note) word(ctx, note, F.x(L.win.x0), F.y(L.win.y1 + 2.4), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0) });
  if (s.kind === 'cool') word(ctx, 'TO PRISM →', F.x(L.win.x1 - 0.8), F.y(L.win.y0 + 1.8), small, { align: 'right', color: INK.dim });
  paintScene(ctx, F, b, insideScene(f, state, b.clock || 0, memOf(f, b)));
}

/** The close-up under band `of`. */
export function insideView(id, at, { of, w = 92, h = 22, label = 'Inside the source (not to scale)' } = {}) {
  return { id, kind: 'inside', label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, of } };
}
