/**
 * kits/pes-ionize.js — one atom in the beam (`ionize`), beside Lanternfall's photoelectron chamber (`q7-pes` 2, 4).
 *
 * The chamber's strip counts the electrons removed at each binding energy. This shows them being removed. The specimen last fired is
 * drawn as its nucleus and its subshells as rings, most tightly held innermost (`spectrumOf`: each ring holds that peak's electrons;
 * not to scale). The light keeps arriving one photon at a time, each meeting one atom; the drawing shows one atom, and after each
 * photon the next atom in the beam. A photon that meets an electron held less tightly than the light's energy knocks it out, and it
 * leaves faster the more energy is left over; electrons held more tightly are never knocked out, however many photons arrive. With
 * `pull`, the innermost ring carries one line from the nucleus for each proton. Nothing here is graded.
 */

import { chamberRead } from './pes-read.js';
import { spectrumOf } from '../../engine/electronbench.js';
import { zOf } from '../../engine/electrons.js';
import { paintScene, frame, word, windowWell, memOf, since, INK } from './lantern-scene.js';

const CYCLE = 2.4;

export function ionizeLayout(f) {
  const w = f.size.w; const h = f.size.h;
  const win = { x0: 2, y0: 6.5, x1: w - 2, y1: h - 7 };
  return { w, h, win, cx: (win.x0 + win.x1) / 2, cy: (win.y0 + win.y1) / 2, R: Math.min(win.x1 - win.x0, win.y1 - win.y0) / 2 - 1.5 };
}

/** The atom the close-up shows and the light it was fired with. */
export function ionizeRead(state, f) {
  const r = chamberRead(state, f.props.of);
  const piece = r.firedPiece || r.piece;
  const sym = piece?.props.sym || null;
  const peaks = sym ? spectrumOf(sym).slice().sort((a, b) => b.energy - a.energy) : [];
  return { sym, peaks, fired: r.fired, energy: r.fired ? r.firedEnergy : null, key: `${r.fixture.dials.shown.value}|${r.fixture.dials.at.value}` };
}

export function ionizeScene(f, state, t, mem) {
  const L = ionizeLayout(f);
  const s = ionizeRead(state, f);
  const out = [];
  if (!s.sym) return out;
  const n = s.peaks.length;
  const ringR = i => L.R * (0.28 + (0.72 * i) / Math.max(1, n - 1));
  // Every electron of the atom: its ring, its place on it, the energy that holds it.
  const electrons = [];
  s.peaks.forEach((p, i) => { for (let k = 0; k < p.height; k++) electrons.push({ ring: i, k, of: p.height, energy: p.energy }); });
  const removable = s.energy == null ? [] : electrons.filter(e => e.energy <= s.energy + 1e-9);
  const u0 = since(mem, 'fire', s.key, t);
  const playing = s.fired && u0 >= 0;
  const cyc = Math.floor(Math.max(0, u0) / CYCLE); const u = Math.max(0, u0) - cyc * CYCLE;
  const target = playing && removable.length ? removable[cyc % removable.length] : null;
  out.push({ t: 'ball', x: L.cx, y: L.cy, r: 1.1, c: INK.nucleus });
  s.peaks.forEach((p, i) => out.push({ t: 'ring', x: L.cx, y: L.cy, r: ringR(i), c: '#3a3530', w: 0.12 }));
  if (f.props.pull) {
    // One line per proton from the nucleus to the innermost ring.
    const Z = zOf(s.sym); const r0 = ringR(0);
    for (let k = 0; k < Z; k++) {
      const a = (k / Z) * Math.PI * 2 + t * 0.4;
      out.push({ t: 'seg', x0: L.cx + Math.cos(a) * 1.2, y0: L.cy + Math.sin(a) * 1.2, x1: L.cx + Math.cos(a) * r0, y1: L.cy + Math.sin(a) * r0, c: INK.pull, w: 0.14 });
    }
  }
  const angleOf = e => t * (1.2 / (1 + e.ring)) + (e.k / e.of) * Math.PI * 2 + e.ring * 0.7;
  for (const e of electrons) {
    const a = angleOf(e); const R = ringR(e.ring);
    let x = L.cx + Math.cos(a) * R; let y = L.cy + Math.sin(a) * R;
    if (e === target && u > 0.6) {
      // Knocked out: it leaves along the photon's line, faster the more energy is left over.
      const spare = Math.max(0, (s.energy - e.energy) / s.energy);
      const d = (u - 0.6) * (5 + 14 * Math.sqrt(spare));
      x += d; y -= d * 0.25;
      if (x > L.win.x1 - 0.6) continue;
    }
    out.push({ t: 'ball', x, y, r: 0.55, c: e === target ? INK.amber : INK.electron, z: 0.3 });
  }
  if (playing && u < 0.6) {
    // The photon on its way in from the lamp's side; with no electron it can remove, it passes the atom by.
    const to = target ? (() => { const a = angleOf(target) + 0; const R = ringR(target.ring); return { x: L.cx + Math.cos(a) * R, y: L.cy + Math.sin(a) * R }; })() : { x: L.win.x0 + 1, y: L.cy - L.R * 0.9 };
    const from = { x: L.win.x0 + 1, y: L.win.y0 + 1 };
    const v = target ? u / 0.6 : u / 0.6;
    const px = from.x + (to.x - from.x) * v; const py = from.y + (to.y - from.y) * v;
    out.push({ t: 'wave', x: px, y: py, ang: Math.atan2(to.y - from.y, to.x - from.x), len: 3, lam: 0.6, amp: 0.5, c: INK.amber, z: 0.5 });
  }
  return out;
}

export function paintIonize(ctx, f, state, b) {
  const F = frame(b);
  const L = ionizeLayout(f);
  const s = ionizeRead(state, f);
  windowWell(ctx, F, L.win.x0, L.win.y0, L.win.x1, L.win.y1);
  const small = F.size(1.8, 6);
  if (!s.sym) word(ctx, 'NO SPECIMEN', F.x(L.cx), F.y(L.cy), F.size(2.2, 6), { align: 'center', color: INK.dim });
  else {
    if (f.props.pull) word(ctx, `+${zOf(s.sym)}`, F.x(L.cx + 1.6), F.y(L.cy - 1.8), small, { color: INK.nucleus, weight: 700 });
    word(ctx, s.fired ? 'ONE PHOTON MEETS ONE ATOM' : 'PRESS FIRE LIGHT', F.x(L.win.x0), F.y(L.win.y1 + 2.2), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0) });
    word(ctx, 'RINGS: TIGHTEST HELD INNERMOST', F.x(L.win.x0), F.y(L.win.y1 + 4.8), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0) });
  }
  paintScene(ctx, F, b, ionizeScene(f, state, b.clock || 0, memOf(f, b)));
}

/** The close-up beside chamber `of`; `pull` draws a line per proton to the innermost ring. */
export function ionizeView(id, at, { of, w = 34, h = 40, pull = false, label = 'One atom in the beam (not to scale)' } = {}) {
  return { id, kind: 'ionize', label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, of, pull } };
}
