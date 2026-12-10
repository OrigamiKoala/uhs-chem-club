/**
 * kits/cuvette-beam.js — inside the cuvette (`beam`), beside Lanternfall's spectrometer (`q9-absorb` 2, 3, 4).
 *
 * The spectrometer prints a number and the strip a dark band. This shows where the missing light goes. A slice of the cuvette in the
 * beam holds copper ions, as many as its concentration gives (one per 1 mmol/L; water not drawn, not to scale). Photons cross from the
 * lamp's side to the detector's. Of every ten photons, the share an ion takes is the share the planners say does not get through:
 * 1 − 10^(−A) at the dial's wavelength (`spectroRead`), or, for white light, the strip's own share at each photon's colour
 * (`gotThrough`). A photon an ion takes ends at that ion: the ion's electron moves out to a higher level, drops back without giving
 * the light out again, and the ion shakes (the energy is now heat). Photons no ion takes reach the detector. Nothing here is graded.
 */

import { spectroRead, concOf, gotThrough, wavelengthRgb } from './cuvette-read.js';
import { paintScene, frame, word, windowWell, memOf, rng, INK } from './lantern-scene.js';

/** A photon leaves the lamp this often (s), and crosses the window at this speed (units/s). */
const EVERY = 0.34;
const SPEED = 22;
/** Of every BATCH photons, the share an ion takes is the share absorbed. */
const BATCH = 10;
/** One ion drawn per this much concentration (mol/L), at most MAX_IONS. */
const PER_ION = 0.001;
const MAX_IONS = 14;
const LIFT = 0.7;
const SHAKE = 1.3;

const hex = nm => { const c = wavelengthRgb(nm) || [107, 98, 90]; return `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`; };

export function beamLayout(f) {
  const w = f.size.w; const h = f.size.h;
  const win = { x0: 2, y0: 6.5, x1: w - 2, y1: h - 6 };
  const W = win.x1 - win.x0;
  return { w, h, win, wallL: win.x0 + W * 0.16, wallR: win.x1 - W * 0.16 };
}

/** What stands in the beam: the cuvette, how many ions it shows, and the light. */
export function beamRead(state, f) {
  const sp = state.fixtures[f.props.of];
  const r = spectroRead(state, f.props.of);
  const piece = r.piece || null;
  const white = !!sp?.props.strip;
  const conc = piece ? concOf(piece) : 0;
  const ions = piece ? Math.min(MAX_IONS, Math.round(conc / PER_ION)) : 0;
  const solute = piece?.props.solute || 'cuso4';
  // The share of the light that gets through at `nm`: the strip's own share for white light, 10^-A at the dial's wavelength.
  const through = nm => (!piece ? 1 : white ? gotThrough(solute, conc, nm) : Math.pow(10, -(r.A || 0)));
  return { piece, white, nm: r.nm, conc, ions, through, key: piece ? `${piece.id}|${conc}|${r.nm}|${white}` : 'none' };
}

/** Where each ion stands in the slice: a jittered grid between the walls, the same every time for a count. */
function ionSpots(L, n) {
  if (!n) return [];
  const rand = rng(31 + n);
  const cols = Math.ceil(Math.sqrt(n * 1.6)); const rows = Math.ceil(n / cols);
  const x0 = L.wallL + 2.6; const x1 = L.wallR - 2.6; const y0 = L.win.y0 + 3; const y1 = L.win.y1 - 3;
  const out = [];
  for (let i = 0; i < n; i++) {
    const cx = cols === 1 ? (x0 + x1) / 2 : x0 + ((i % cols) / (cols - 1)) * (x1 - x0);
    const cy = rows === 1 ? (y0 + y1) / 2 : y0 + (Math.floor(i / cols) / (rows - 1)) * (y1 - y0);
    out.push({ x: cx + (rand() - 0.5) * 1.6, y: cy + (rand() - 0.5) * 1.6, ph: rand() * 6.28 });
  }
  return out;
}

/** Photon `n`: its colour, its lane, and the ion that takes it (or -1). */
function photon(n, s, ions, L) {
  const batch = Math.floor(n / BATCH); const j = n % BATCH;
  const rand = rng(977 + n * 13);
  const nm = s.white ? 410 + ((n * 7) % 12) * 26 : s.nm;
  let caught;
  if (s.white) caught = rand() < 1 - s.through(nm);
  else {
    // Exactly round(BATCH x absorbed share) of each batch are taken, the batch's photons in a shuffled order.
    const k = Math.round(BATCH * (1 - s.through(nm)));
    const order = [...Array(BATCH).keys()]; const shuffle = rng(53 + batch * 7);
    for (let i = BATCH - 1; i > 0; i--) { const q = Math.floor(shuffle() * (i + 1)); [order[i], order[q]] = [order[q], order[i]]; }
    caught = order.indexOf(j) < k;
  }
  const lane = L.win.y0 + 1.2 + rand() * (L.win.y1 - L.win.y0 - 2.4);
  if (!caught || !ions.length) return { nm, ion: -1, y: lane };
  const ion = (n * 5 + batch) % ions.length;
  return { nm, ion, y: ions[ion].y };
}

export function beamScene(f, state, t) {
  const L = beamLayout(f);
  const s = beamRead(state, f);
  const out = [];
  // The cuvette's two glass walls; the beam crosses them.
  for (const x of [L.wallL, L.wallR]) out.push({ t: 'seg', x0: x, y0: L.win.y0 + 0.6, x1: x, y1: L.win.y1 - 0.6, c: INK.steel, w: 0.3 });
  if (!s.piece) return out;
  const ions = ionSpots(L, s.ions);
  const xs = L.win.x0 + 1.2; const xe = L.win.x1 - 1.2;
  const span = (xe - xs) / SPEED;
  const hits = ions.map(() => []);
  const last = Math.floor(t / EVERY);
  const first = Math.max(0, Math.floor((t - span - LIFT - SHAKE) / EVERY));
  for (let n = first; n <= last; n++) {
    const p = photon(n, s, ions, L);
    const t0 = n * EVERY;
    const end = p.ion >= 0 ? ions[p.ion].x : xe;
    const x = xs + (t - t0) * SPEED;
    if (p.ion >= 0) hits[p.ion].push(t0 + (end - xs) / SPEED);
    if (t < t0 || x > end) continue;
    out.push({ t: 'wave', x, y: p.y, ang: 0, len: 3.2, lam: 0.4 + (p.nm - 400) / 500, amp: 0.45, c: hex(p.nm), z: 0.6 });
  }
  ions.forEach((ion, i) => {
    // The latest photon this ion took: lifted for LIFT, then shaking for SHAKE.
    const since = hits[i].filter(th => th <= t).map(th => t - th).sort((a, b) => a - b)[0];
    const lifted = since != null && since < LIFT;
    const shake = since != null && since >= LIFT && since < LIFT + SHAKE ? 0.45 * (1 - (since - LIFT) / SHAKE) : 0.08;
    const x = ion.x + Math.sin(t * 31 + ion.ph) * shake; const y = ion.y + Math.cos(t * 27 + ion.ph) * shake;
    const R = lifted ? 2.5 : 1.7;
    out.push({ t: 'ring', x, y, r: R, c: lifted ? INK.amber : '#3a3530', w: 0.1 });
    out.push({ t: 'ball', x, y, r: 0.95, c: INK.copper, z: 0.4 });
    const a = t * 2.2 + ion.ph;
    out.push({ t: 'ball', x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, r: 0.38, c: lifted ? INK.amber : INK.electron, z: 0.45 });
  });
  return out;
}

export function paintBeam(ctx, f, state, b) {
  const F = frame(b);
  const L = beamLayout(f);
  const s = beamRead(state, f);
  windowWell(ctx, F, L.win.x0, L.win.y0, L.win.x1, L.win.y1);
  const small = F.size(1.8, 6);
  if (!s.piece) word(ctx, 'NO CUVETTE IN THE BEAM', F.x((L.win.x0 + L.win.x1) / 2), F.y((L.win.y0 + L.win.y1) / 2), F.size(2.2, 6), { align: 'center', color: INK.dim });
  word(ctx, 'FROM THE LAMP', F.x(L.win.x0), F.y(L.win.y1 + 2.4), small, { color: INK.dim, maxW: F.len((L.win.x1 - L.win.x0) / 2 - 1) });
  word(ctx, 'TO THE DETECTOR', F.x(L.win.x1), F.y(L.win.y1 + 2.4), small, { align: 'right', color: INK.dim, maxW: F.len((L.win.x1 - L.win.x0) / 2 - 1) });
  if (s.piece) word(ctx, s.ions ? 'COPPER IONS, WATER NOT DRAWN' : 'NO COPPER IONS', F.x(L.win.x0), F.y(L.win.y1 + 4.6), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0) });
  paintScene(ctx, F, b, beamScene(f, state, b.clock || 0, memOf(f, b)));
}

/** The close-up beside spectrometer `of`. */
export function beamView(id, at, { of, w = 60, h = 34, label = 'Inside the cuvette (not to scale)' } = {}) {
  return { id, kind: 'beam', label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, of } };
}

