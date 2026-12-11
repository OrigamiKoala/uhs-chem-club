/**
 * kits/bond-track.js — the electrons of a bond on the energy curve's track (`wells`, fix A of `docs/teaching-pass/ligar-why-audit.md`).
 *
 * The plot beside the track says the energy is the sum of an attraction and a repulsion. This draws what those two are, on the two atoms the
 * hand moves: the electrons that form the bond (one from each atom for every shared pair), a pull line from each nucleus to them, and a
 * push line between the nuclei.
 *   - Far apart, each atom keeps its own electrons, on its own side.
 *   - As the hand brings them closer, the electrons move into the space between the nuclei, where both nuclei pull on them. They sit
 *     nearer the atom that pulls harder (`pairT`, the share Pauling's estimate gives, as on the polarity cards).
 *   - The pull and push lines are drawn as thick as the two traces on the plot are deep at this distance (the Morse curve's own two terms,
 *     scaled to their size at the bond length), so the picture and the plot are one function of the hand's position.
 * Electrons are drawn smaller than the bench's atom threshold (`solid-claims.js`, `wells` `minR` 1.5), so at 3D On the atoms stand up as
 * balls and the electrons and lines stay on the plate. A static picture: it follows the hand, not a clock.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { EN } from '../../engine/vsepr.js';

const TAU = Math.PI * 2;
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = u => u * u * (3 - 2 * u);
export const ELECTRON_INK = '#f2ecdf';

/** How far into the space between the nuclei the bonding electrons have moved at separation `d` (0 apart, 1 at the bond length or closer). */
export const shareAt = (pair, d) => ease(clamp01((pair.r0 * 1.9 - d) / (pair.r0 * 0.9)));

/** Where the shared electrons sit along the bond, from atom a (0) to atom b (1): nearer the atom that pulls harder. */
export function pairT(pair) {
  const a = EN[pair.a] ?? 0;
  const b = EN[pair.b] ?? 0;
  const share = 1 - Math.exp(-((a - b) ** 2) / 4);
  return 0.5 + 0.5 * share * Math.sign(b - a);
}

/** The pull and the push at `d`, each 1 where the attraction and repulsion terms have their size at the bond length. */
export function pullPush(pair, d) {
  return { pull: Math.exp(-pair.k * (d - pair.r0)), push: Math.exp(-2 * pair.k * (d - pair.r0)) };
}

/** Where each bonding electron stands, in canvas pixels: `[{x, y, from: 'a'|'b'}]`. */
export function trackElectrons(pair, { ax, bx, y, ra, rb, e, d }) {
  const n = Math.max(1, pair.order);
  const s = shareAt(pair, d);
  const cx = ax + (bx - ax) * pairT(pair);
  const out = [];
  for (let j = 0; j < n; j++) {
    const off = j - (n - 1) / 2;
    // Its own place: on its atom's rim, facing the other atom.
    const th = off * 0.75;
    const ownA = { x: ax + Math.cos(th) * ra * 1.35, y: y + Math.sin(th) * ra * 1.35 };
    const ownB = { x: bx - Math.cos(th) * rb * 1.35, y: y + Math.sin(th) * rb * 1.35 };
    // Its place in the bond: the pairs stacked across the line between the nuclei, the two electrons of a pair side by side.
    const py = y + off * e * 2.7;
    const inA = { x: cx - e * 1.15, y: py };
    const inB = { x: cx + e * 1.15, y: py };
    out.push({ x: ownA.x + (inA.x - ownA.x) * s, y: ownA.y + (inA.y - ownA.y) * s, from: 'a' });
    out.push({ x: ownB.x + (inB.x - ownB.x) * s, y: ownB.y + (inB.y - ownB.y) * s, from: 'b' });
  }
  return { list: out, s, cx };
}

function line(ctx, x0, y0, x1, y1, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/**
 * Draws a pair on its track: `discA(x, y, r)` and `discB` paint the atoms (the caller's own tints). `sc` is pixels per table unit.
 * The clouds first, then the lines, then the atoms, then the electrons on top.
 */
export function paintTrackPair(ctx, pair, { ax, bx, y, ra, rb, d, sc, discA, discB }) {
  const e = Math.max(1.4, Math.min(0.85 * sc, Math.min(ra, rb) * 0.32));
  const { list, s, cx } = trackElectrons(pair, { ax, bx, y, ra, rb, e, d });
  const { pull, push } = pullPush(pair, d);
  const n = Math.max(1, pair.order);
  // Each atom's electron cloud, faint; while the electrons are shared, a cloud round them too.
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = ELECTRON_INK;
  for (const [x, r] of [[ax, ra * 1.6], [bx, rb * 1.6]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  if (s > 0.05) {
    ctx.globalAlpha = 0.12 * s;
    ctx.beginPath(); ctx.arc(cx, y, e * (2.2 + n), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The pull: each nucleus on the electrons between them, thicker the more electrons there are and the closer the nuclei.
  if (s > 0.05) {
    const w = Math.max(1, Math.min(5.5, 0.55 * n * pull * s) * sc * 0.28);
    line(ctx, ax, y, cx, y, PLATE_COLORS.phosphor, w);
    line(ctx, bx, y, cx, y, PLATE_COLORS.phosphor, w);
  }
  // The push between the nuclei, under the line, with a head at each end pointing outward.
  if (push > 0.12 && s > 0.05) {
    const w = Math.max(1, Math.min(4, push) * sc * 0.3);
    const py = y + Math.max(ra, rb) * 1.75;
    const h = Math.max(2, sc * 0.9);
    line(ctx, ax, py, bx, py, PLATE_COLORS.dust, w);
    line(ctx, ax, py, ax + h, py - h, PLATE_COLORS.dust, w);
    line(ctx, ax, py, ax + h, py + h, PLATE_COLORS.dust, w);
    line(ctx, bx, py, bx - h, py - h, PLATE_COLORS.dust, w);
    line(ctx, bx, py, bx - h, py + h, PLATE_COLORS.dust, w);
  }
  discA(ax, y, ra);
  discB(bx, y, rb);
  ctx.fillStyle = ELECTRON_INK;
  ctx.strokeStyle = '#16140f';
  ctx.lineWidth = 1;
  for (const p of list) { ctx.beginPath(); ctx.arc(p.x, p.y, e, 0, TAU); ctx.fill(); ctx.stroke(); }
}
