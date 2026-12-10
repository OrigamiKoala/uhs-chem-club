/**
 * kits/lantern-reach.js — time near the nucleus (`reach`), for Lanternfall's `q6-filling` 5 (why 4s fills before 3d) and
 * `q8-trends` 6 (why boron's 2p electron is easier to remove than beryllium's 2s).
 *
 * Two radial probability curves on one distance scale, one over the other: how often the electron is found at each distance from the
 * nucleus (r²R², hydrogen's shapes, worked here from the formulas, not drawn by hand). The shaded band near the nucleus is the region
 * inside the inner electrons; inside it the curve is drawn ten times taller so its small bumps can be seen, and the share of the
 * time spent there is printed. An s electron has bumps close in; a p or d electron has almost nothing there. A graph, so it stays flat.
 */

import { frame, word, INK } from './lantern-scene.js';

/** Hydrogen's radial functions (a0 = 1), unnormalised. */
const RADIAL = {
  '1s': r => Math.exp(-r),
  '2s': r => (2 - r) * Math.exp(-r / 2),
  '2p': r => r * Math.exp(-r / 2),
  '3s': r => (27 - 18 * r + 2 * r * r) * Math.exp(-r / 3),
  '3p': r => r * (6 - r) * Math.exp(-r / 3),
  '3d': r => r * r * Math.exp(-r / 3),
  '4s': r => (192 - 144 * r + 24 * r * r - r ** 3) * Math.exp(-r / 4)
};
/** The distance each pair is drawn out to, and where the inner electrons' band ends (a0). */
const PAIRS = { '4s|3d': { rMax: 36, core: 2 }, '2s|2p': { rMax: 14, core: 1 } };
const N = 360;

/** The curve of orbital `id` out to `rMax`, normalised to total 1, with the share inside `core`. */
export function radialCurve(id, rMax, core) {
  const R = RADIAL[id];
  const dr = (rMax * 1.6) / N;
  const p = []; let total = 0; let inside = 0;
  for (let i = 0; i <= N; i++) { const r = i * dr; const v = r * r * R(r) ** 2; p.push(v); total += v * dr; if (r < core) inside += v * dr; }
  const curve = p.map((v, i) => ({ r: i * dr, p: v / total })).filter(q => q.r <= rMax);
  return { curve, inside: inside / total, peak: Math.max(...curve.map(q => q.p)) };
}

export function paintReach(ctx, f, state, b) {
  const F = frame(b);
  const [a, c] = f.props.pair;
  const P = PAIRS[`${a}|${c}`];
  const w = f.size.w; const h = f.size.h;
  // Side by side on a wide view, one over the other on a tall one.
  const side = w > 1.6 * h;
  const top = 6.5; const gap = 4.5;
  const cw = side ? (w - 6.5 - 6) / 2 : w - 6.5;
  const gh = side ? h - top - 9 : (h - top - 9 - gap) / 2;
  const curves = [a, c].map(id => ({ id, ...radialCurve(id, P.rMax, P.core) }));
  const peak = Math.max(...curves.map(q => q.peak));
  const small = F.size(1.8, 6);
  curves.forEach((q, k) => {
    const x0 = 4 + (side ? k * (cw + 6) : 0); const x1 = x0 + cw;
    const X = r => x0 + (r / P.rMax) * (x1 - x0);
    const gy0 = top + (side ? 0 : k * (gh + gap)); const gy1 = gy0 + gh;
    // The band inside the inner electrons.
    ctx.fillStyle = 'rgba(217, 148, 35, 0.10)';
    ctx.fillRect(F.x(x0), F.y(gy0), F.len(X(P.core) - x0), F.len(gh));
    ctx.strokeStyle = INK.steel; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(gy0)); ctx.lineTo(F.x(x0), F.y(gy1)); ctx.lineTo(F.x(x1), F.y(gy1)); ctx.stroke();
    const yOf = (pt, zoom) => gy1 - Math.min(gh, (pt.p / peak) * gh * 0.92 * zoom);
    // Inside the band, ten times taller, filled: the time spent near the nucleus.
    ctx.fillStyle = 'rgba(217, 148, 35, 0.55)';
    ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(gy1));
    for (const pt of q.curve) { if (pt.r > P.core) break; ctx.lineTo(F.x(X(pt.r)), F.y(yOf(pt, 10))); }
    ctx.lineTo(F.x(X(P.core)), F.y(gy1)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PHOS; ctx.lineWidth = 1.5;
    ctx.beginPath();
    q.curve.forEach((pt, i) => { const x = F.x(X(pt.r)); const y = F.y(yOf(pt, 1)); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke(); ctx.lineWidth = 1;
    word(ctx, q.id, F.x(x1), F.y(gy0 + 1.6), F.size(2.6, 7), { align: 'right', color: PHOS, weight: 700 });
    word(ctx, `NEAR THE NUCLEUS ${(q.inside * 100).toFixed(q.inside < 0.01 ? 2 : 1)}% OF THE TIME`, F.x(x0 + 0.5), F.y(gy1 + 1.9), small, { color: INK.amber, maxW: F.len(x1 - x0) });
  });
  word(ctx, 'HOW OFTEN FOUND ↑', F.x(4), F.y(top - 2.2), small, { color: INK.dim, maxW: F.len(w - 8) });
  word(ctx, 'DISTANCE FROM THE NUCLEUS →', F.x(w - 2.5), F.y(h - 4.6), small, { align: 'right', color: INK.dim, maxW: F.len(w - 8) });
  word(ctx, 'SHADED: INSIDE THE INNER ELECTRONS, DRAWN ×10', F.x(2), F.y(h - 2), small, { color: INK.dim, maxW: F.len(w - 3) });
}
const PHOS = '#6f8f3f';

/** The view: `pair` is the two subshells compared, ['4s', '3d'] or ['2s', '2p']. */
export function reachView(id, at, { pair, w = 34, h = 44, label = 'Time near the nucleus (hydrogen shapes)' } = {}) {
  return { id, kind: 'reach', label, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { backdrop: true, pair: pair.slice() } };
}
