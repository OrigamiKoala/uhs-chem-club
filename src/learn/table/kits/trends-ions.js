/**
 * kits/trends-ions.js — two close-ups for Lanternfall's trends bench (`q8-trends` 7 and 8).
 *
 * `swell` follows the radius reader: the atom in its holder drawn to scale (its measured radius, 200 pm to the window's edge), the
 * nucleus with its charge, the inner shells dim and the outer shell's electrons on a ring, each pushed by its neighbours (short strokes
 * between them). When an electron is laid on the atom, it flies in and joins the ring; the nucleus is unchanged, the electrons push one
 * more, and the ring eases out to the ion's measured radius (`ION_RADIUS`).
 *
 * `arrive` follows the electron adder: once "Add Electron" has measured the atom in its holder, one electron is played arriving at
 * it, pulled in along one line for each unit of charge it feels at the outer shell (`planPull`), joining the outer shell, and a photon
 * leaving the atom with the energy given up. The bench measures only the atom in its holder, so only that atom is drawn.
 * Read from `sizeRead`, `gainRead` and `pullOf`; nothing here is graded.
 */

import { sizeRead, gainRead, pullOf, itemOf } from './trends-read.js';
import { paintScene, frame, word, windowWell, memOf, since, INK } from './lantern-scene.js';

const SPAN_PM = 200;
const ease = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export function ionLayout(f) {
  const w = f.size.w; const h = f.size.h;
  const win = { x0: 2, y0: 6.5, x1: w - 2, y1: h - 6.5 };
  const R = Math.min(win.x1 - win.x0, win.y1 - win.y0) / 2 - 0.8;
  return { w, h, win, cx: win.x0 + R + 1.2, cy: (win.y0 + win.y1) / 2, R, k: R / SPAN_PM };
}

/** An atom: nucleus, dim inner rings and the outer electrons on a ring of radius `Ro`, pushed apart by their neighbours. */
function atomShapes(out, L, shells, Ro, t, { extra = null, push = true } = {}) {
  out.push({ t: 'ball', x: L.cx, y: L.cy, r: 1.1, c: INK.nucleus });
  const n = shells.length;
  for (let i = 0; i < n - 1; i++) {
    const r = Ro * (0.22 + (0.5 * (i + 1)) / Math.max(1, n));
    out.push({ t: 'ring', x: L.cx, y: L.cy, r, c: '#3a3530', w: 0.12 });
    for (let k = 0; k < shells[i]; k++) {
      const a = t * 0.8 / (i + 1) + (k / shells[i]) * Math.PI * 2;
      out.push({ t: 'ball', x: L.cx + Math.cos(a) * r, y: L.cy + Math.sin(a) * r, r: 0.32, c: INK.inner, z: 0.2 });
    }
  }
  out.push({ t: 'ring', x: L.cx, y: L.cy, r: Ro, c: '#4a443c', w: 0.14 });
  const m = shells[n - 1];
  const pts = [];
  for (let k = 0; k < m; k++) {
    const a = t * 0.35 + (k / m) * Math.PI * 2 + Math.sin(t * 3 + k) * 0.04;
    pts.push({ x: L.cx + Math.cos(a) * Ro, y: L.cy + Math.sin(a) * Ro });
  }
  pts.forEach(p => out.push({ t: 'ball', x: p.x, y: p.y, r: 0.5, c: INK.electron, z: 0.3 }));
  if (push && m > 1) {
    pts.forEach((p, k) => {
      const q = pts[(k + 1) % m];
      const mx = (p.x + q.x) / 2; const my = (p.y + q.y) / 2;
      const dx = q.x - p.x; const dy = q.y - p.y; const len = Math.hypot(dx, dy) || 1;
      const s = Math.min(0.9, len * 0.18);
      out.push({ t: 'seg', x0: mx - (dx / len) * s, y0: my - (dy / len) * s, x1: mx + (dx / len) * s, y1: my + (dy / len) * s, c: INK.amber, w: 0.14 });
    });
  }
  if (extra) out.push(extra);
}

export function swellScene(f, state, t, mem) {
  const L = ionLayout(f);
  const r = sizeRead(state, f.props.of);
  const out = [];
  if (!r.piece || r.radius == null) return out;
  const key = `${r.piece.id}|${r.item.charge}`;
  const m = (mem.sw ||= { key: null, from: r.radius, to: r.radius });
  if (m.key !== key) { m.from = m.key && m.pid === r.piece.id ? m.to : r.radius; m.to = r.radius; m.key = key; m.pid = r.piece.id; }
  const u = since(mem, 'swell', key, t);
  const grow = m.from === m.to ? 1 : ease((u - 0.6) / 1.2);
  const Ro = (m.from + (m.to - m.from) * grow) * L.k;
  const shells = r.item.shells.slice();
  let extra = null;
  if (m.from !== m.to && u < 0.6 && m.to > m.from) {
    // The added electron on its way in, before it joins the ring.
    shells[shells.length - 1] -= 1;
    const x = L.win.x1 - 1 - (L.win.x1 - 1 - (L.cx + Ro)) * ease(u / 0.6);
    extra = { t: 'ball', x, y: L.cy, r: 0.5, c: INK.amber, z: 0.3 };
  }
  atomShapes(out, L, shells, Ro, t, { extra });
  return out;
}

export function arriveScene(f, state, t, mem) {
  const L = ionLayout(f);
  const r = gainRead(state, f.props.of);
  const out = [];
  if (!r.piece) return out;
  const item = itemOf(r.piece);
  const p = pullOf(r.piece, 'outer');
  const Ro = (item.radius || 100) * L.k;
  if (r.last == null || !p) { atomShapes(out, L, item.shells, Ro, t, { push: false }); return out; }
  const u0 = since(mem, 'gain', `${r.piece.id}|${r.last}`, t);
  const CYCLE = 3.6;
  const u = Math.max(0, u0) % CYCLE;
  const shells = item.shells.slice();
  const joined = u >= 1.3;
  if (joined) shells[shells.length - 1] += 1;
  atomShapes(out, L, shells, Ro, t, { push: false });
  if (!joined) {
    // Pulled in, faster as it nears, along one line per unit of charge it feels at the outer shell.
    const start = L.win.x1 - 1;
    const x = start - (start - (L.cx + Ro)) * (u / 1.3) ** 2;
    const lines = Math.max(1, Math.round(p.zeff));
    for (let k = 0; k < lines; k++) {
      const off = lines > 1 ? (k / (lines - 1) - 0.5) * 2 : 0;
      out.push({ t: 'seg', x0: L.cx, y0: L.cy, x1: x, y1: L.cy + off * 0.5, c: INK.pull, w: 0.14 });
    }
    out.push({ t: 'ball', x, y: L.cy, r: 0.55, c: INK.amber, z: 0.3 });
  } else if (u < 2.6) {
    // The energy it gave up leaves as a photon.
    const d = (u - 1.3) * 6;
    out.push({ t: 'wave', x: L.cx + Ro + 1.5 + d * 0.6, y: L.cy - 2 - d * 0.6, ang: -Math.PI / 4, len: 3, lam: 0.7, amp: 0.5, c: INK.amber, z: 0.5 });
  }
  return out;
}

function paintIon(ctx, f, state, b, scene, words) {
  const F = frame(b);
  const L = ionLayout(f);
  windowWell(ctx, F, L.win.x0, L.win.y0, L.win.x1, L.win.y1);
  const small = F.size(1.8, 6);
  const lines = words(L);
  lines.forEach((text, i) => word(ctx, text, F.x(L.win.x0), F.y(L.win.y1 + 2.2 + i * 2.5), small, { color: INK.dim, maxW: F.len(L.win.x1 - L.win.x0) }));
  paintScene(ctx, F, b, scene(f, state, b.clock || 0, memOf(f, b)));
}

export function paintSwell(ctx, f, state, b) {
  const r = sizeRead(state, f.props.of);
  paintIon(ctx, f, state, b, swellScene, () => {
    if (!r.piece) return ['NO ATOM IN THE HOLDER'];
    const e = r.item.z - r.item.charge;
    const F = frame(b); const L = ionLayout(f);
    word(ctx, `NUCLEUS +${r.item.z}`, F.x(L.win.x1 - 1), F.y(L.win.y0 + 2), F.size(2, 6), { align: 'right', color: INK.nucleus, weight: 700 });
    word(ctx, `${e} ELECTRONS`, F.x(L.win.x1 - 1), F.y(L.win.y0 + 4.6), F.size(2, 6), { align: 'right', color: INK.electron, weight: 700 });
    return ['TO SCALE: 200 pm FROM NUCLEUS TO EDGE', 'STROKES: OUTER ELECTRONS PUSHING EACH OTHER'];
  });
}

export function paintArrive(ctx, f, state, b) {
  const r = gainRead(state, f.props.of);
  paintIon(ctx, f, state, b, arriveScene, () => {
    if (!r.piece) return ['NO ATOM IN THE HOLDER'];
    return r.last == null ? ['PRESS ADD ELECTRON'] : ['ONE LINE PER UNIT OF CHARGE FELT', 'THE PHOTON CARRIES THE ENERGY RELEASED'];
  });
}

/** The radius reader's close-up (`swell`) or the adder's (`arrive`), following fixture `of`. */
export function ionView(id, kind, at, { of, w = 52, h = 38, label = kind === 'swell' ? 'The atom in the reader' : 'An electron arriving' } = {}) {
  return { id, kind, label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, of } };
}
