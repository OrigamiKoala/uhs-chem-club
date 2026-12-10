/**
 * kits/shells-well.js — inside the atom, on Lanternfall's energy test (`well`, `q6-filling` 1, 2, 5, 6, 7).
 *
 * The energy test says whether the rack's arrangement has the lowest energy. This shows why, with the rack's own electrons. Each
 * subshell that holds electrons is a ring round the nucleus at that subshell's mean distance (`reachPm`, to one scale, square-root
 * compressed so 1s and 4s both fit), and its electrons travel on it. After "Test Energy":
 *   - an electron that sits above an open lower orbital moves into it, and a photon leaves the atom carrying the energy it gave up:
 *     the arrangement had energy to spare (in potassium the 3d electron moves OUT to 4s, which is lower in energy though farther);
 *   - two electrons put in one orbital while another orbital of the row is empty are drawn in that row's orbitals (two-lobed p, or
 *     d): the pair, sharing one orbital, crowd and push apart (marked by short strokes between them), then one moves to the empty
 *     orbital, where the two are farther apart and the pushing stops;
 *   - a lowest-energy arrangement stays as it is.
 * Read from `wellRead` and `rackOf`; nothing here is graded.
 */

import { wellRead, rackOf, reachPm, LADDER, boxesOf, boxKey } from './shells-read.js';
import { paintScene, frame, word, memOf, INK } from './lantern-scene.js';

const ROWS = LADDER.slice(0, 7);
const MAX_REACH = reachPm(4, 0);
/** A subshell's ring radius in the window, its mean distance square-root compressed. */
const ringR = (row, R) => R * (0.16 + 0.84 * Math.sqrt(reachPm(row.n, row.l) / MAX_REACH));
const ease = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** The window the atom stands in, in the fixture's units. */
export function wellLayout(f) {
  const w = f.size.w;
  const top = 3.5; const bottom = Math.min(f.size.h - 13, 20.5);
  const R = Math.min((bottom - top) / 2, w / 2 - 2);
  return { cx: w / 2, cy: (top + bottom) / 2, R, top, bottom };
}

/** The electrons of the rack, row by row, and which case the test shows. */
export function wellScene0(state, f) {
  const r = wellRead(state, f.id);
  const rack = rackOf(state, f.props.rack || 'rack');
  const rows = ROWS.map(row => {
    const boxes = Array.from({ length: boxesOf(row.l) }, (_, i) => rack[boxKey(row.id, i)] || '');
    return { row, boxes, count: boxes.reduce((n, a) => n + a.length, 0) };
  });
  let fall = null;
  if (r?.tested && r.canFall && r.lowestOpen) {
    const lo = ROWS.findIndex(x => x.id === r.lowestOpen);
    let hi = -1;
    rows.forEach((x, i) => { if (i > lo && x.count) hi = i; });
    if (hi > lo) fall = { from: hi, to: lo };
  }
  let crowd = null;
  if (r?.tested && !r.canFall && r.pairedEarly) {
    const i = rows.findIndex(x => x.boxes.some(a => a.length === 2) && x.boxes.some(a => a.length === 0));
    if (i >= 0) crowd = { row: i, pair: rows[i].boxes.findIndex(a => a.length === 2), empty: rows[i].boxes.findIndex(a => a.length === 0) };
  }
  return { r, rows, fall, crowd };
}

/** The atom: rings and electrons; the falling electron and its photon; or one row's orbitals with a crowded pair. */
export function wellScene(f, state, t) {
  const L = wellLayout(f);
  const S = wellScene0(state, f);
  const out = [];
  out.push({ t: 'ball', x: L.cx, y: L.cy, r: 0.9, c: INK.nucleus });
  if (S.crowd) return crowdScene(out, L, S, t);
  const CYCLE = 3.4;
  const u = t % CYCLE;
  S.rows.forEach((x, i) => {
    if (!x.count && !(S.fall && S.fall.to === i)) return;
    const R = ringR(x.row, L.R);
    out.push({ t: 'ring', x: L.cx, y: L.cy, r: R, c: S.fall && (S.fall.to === i || S.fall.from === i) ? INK.amber : '#3a3530', w: 0.12 });
    let n = x.count;
    const moving = S.fall && S.fall.from === i;
    if (moving) n -= 1;
    const spin = t * (0.9 / Math.sqrt(1 + i)) + i * 1.3;
    for (let k = 0; k < n; k++) {
      const a = spin + (k / Math.max(1, n + (moving ? 1 : 0))) * Math.PI * 2;
      out.push({ t: 'ball', x: L.cx + Math.cos(a) * R, y: L.cy + Math.sin(a) * R, r: 0.42, c: INK.electron, z: 0.25 });
    }
  });
  if (S.fall) {
    // The electron above the open orbital: it holds, moves to the open ring, and the photon of the energy it gave up leaves.
    const R0 = ringR(S.rows[S.fall.from].row, L.R); const R1 = ringR(S.rows[S.fall.to].row, L.R);
    const a = -Math.PI / 4;
    const m = u < 0.8 ? 0 : u < 1.5 ? ease((u - 0.8) / 0.7) : 1;
    const R = R0 + (R1 - R0) * m;
    out.push({ t: 'ball', x: L.cx + Math.cos(a) * R, y: L.cy + Math.sin(a) * R, r: 0.48, c: INK.amber, z: 0.3 });
    if (u >= 1.4 && u < 2.9) {
      const d = R1 + 1 + (u - 1.4) * 5;
      const px = L.cx + Math.cos(a) * d; const py = L.cy + Math.sin(a) * d;
      if (px < f.size.w - 1.5 && py > 1) out.push({ t: 'wave', x: px, y: py, ang: a, len: 2.6, lam: 0.7, amp: 0.45, c: INK.amber, z: 0.5 });
    }
  }
  return out;
}

/** One row's orbitals as two-lobed shapes through the nucleus; a pair crowded into one of them pushes apart, then one moves out. */
function crowdScene(out, L, S, t) {
  const x = S.rows[S.crowd.row];
  const n = x.boxes.length;
  const reach = L.R * 0.92;
  const axes = x.boxes.map((_, i) => (i / n) * Math.PI);
  const lobe = (ang, sgn, d) => ({ x: L.cx + Math.cos(ang) * d * sgn, y: L.cy + Math.sin(ang) * d * sgn });
  axes.forEach((ang, i) => {
    for (const sgn of [1, -1]) {
      const c = lobe(ang, sgn, reach * 0.55);
      out.push({ t: 'disc', x: c.x, y: c.y, r: reach * 0.36, c: i === S.crowd.pair ? '#7a5a2a' : '#4a443c', a: 0.3 });
    }
  });
  const CYCLE = 4.2;
  const u = t % CYCLE;
  const moveOut = u < 2 ? 0 : u < 2.8 ? ease((u - 2) / 0.8) : 1;
  // Every other electron rides in its own orbital's lobes.
  x.boxes.forEach((a, i) => {
    if (i === S.crowd.pair) return;
    for (let k = 0; k < a.length; k++) {
      const p = lobe(axes[i], k ? -1 : 1, reach * (0.5 + 0.12 * Math.sin(t * 2.3 + i)));
      out.push({ t: 'ball', x: p.x, y: p.y, r: 0.42, c: INK.electron, z: 0.25 });
    }
  });
  // The pair: both in one orbital, near each other in the same lobe at times, and pushed apart.
  const ang = axes[S.crowd.pair];
  const sway = Math.sin(t * 5.3);
  const p1 = lobe(ang, 1, reach * (0.45 + 0.1 * sway));
  out.push({ t: 'ball', x: p1.x, y: p1.y, r: 0.42, c: INK.electron, z: 0.25 });
  const crowdPos = lobe(ang, 1, reach * (0.75 - 0.1 * sway));
  const free = lobe(axes[S.crowd.empty], 1, reach * 0.55);
  const p2 = { x: crowdPos.x + (free.x - crowdPos.x) * moveOut, y: crowdPos.y + (free.y - crowdPos.y) * moveOut };
  out.push({ t: 'ball', x: p2.x, y: p2.y, r: 0.42, c: moveOut ? INK.electron : INK.amber, z: 0.25 });
  if (moveOut < 0.3) {
    // The push between them: three short strokes across the gap.
    const dx = p2.x - p1.x; const dy = p2.y - p1.y; const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len; const ny = dx / len;
    for (const k of [-0.6, 0, 0.6]) {
      const mx = p1.x + dx * 0.5 + nx * k; const my = p1.y + dy * 0.5 + ny * k;
      out.push({ t: 'seg', x0: mx - dx / len * 0.35, y0: my - dy / len * 0.35, x1: mx + dx / len * 0.35, y1: my + dy / len * 0.35, c: INK.amber, w: 0.18 });
    }
  }
  return out;
}

/** The flat picture: the atom (3D Off) and the verdict's words (both). */
export function paintWellAtom(ctx, f, state, b) {
  const F = frame(b);
  const L = wellLayout(f);
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(1.5), F.y(L.top - 0.5), F.len(f.size.w - 3), F.len(L.bottom - L.top + 1));
  paintScene(ctx, F, b, wellScene(f, state, b.clock || 0, memOf(f, b)));
  const S = wellScene0(state, f);
  const note = S.crowd ? 'ONE ROW\'S ORBITALS: A PAIR IN ONE, ANOTHER EMPTY' : S.fall ? 'AN ELECTRON MOVES TO THE OPEN ORBITAL' : 'RINGS: EACH SUBSHELL\'S MEAN DISTANCE';
  word(ctx, note, F.x(f.size.w / 2), F.y(L.bottom + 1.6), F.size(1.6, 6), { align: 'center', color: INK.dim, maxW: F.len(f.size.w - 2) });
}
