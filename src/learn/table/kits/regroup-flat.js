/**
 * kits/regroup-flat.js — a flat particle view that plays a reaction as its atoms regrouping (Kettle: the balance board's view, the
 * reaction-kinds view). The flat twin of what the 3D reaction glass does (`engine/vessel3d.js`).
 *
 * A view lays out its molecules before and after the arrow in its own way and hands both lists here, every atom with its place. On a
 * loop of `CYCLE` seconds: the molecules stand as they are; their bonds break and their atoms move a little apart; each atom flies across
 * to its place in a product molecule (`engine/regroup.js`: element by element, the scarcest first); the products stand complete. A
 * molecule that is on both sides unchanged crosses whole. When the counts do not balance, an atom with no place stays behind, ringed,
 * and a product place with no atom stays hollow, so an unbalanced equation shows what it would ask of the atoms. A view that keeps the
 * source of some atoms off the picture (`appear`) lets those atoms fade in at their places instead.
 *
 * A product that leaves (a gas from an open vessel: `leave`, a distance up) rises that far once built and fades out.
 *
 * Positions are pure functions of the clock since the view's last change (`playClock`); reduced motion shows the end.
 */

import { regroupMolecules } from '../../engine/regroup.js';

export const CYCLE = 6.5;
const STAND = 0.15; const BREAK = 0.45; const FLY = 2.0; const LEAVE = 1.4;
export const SETTLED = STAND + BREAK + FLY;
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

const reduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const STARTS = new Map();
/** Seconds since this view last changed what it shows (its `sig`), on the table's clock; the end of the flight under reduced motion. */
export function playClock(key, sig, clock) {
  if (reduced() || !(clock > 0)) return SETTLED + LEAVE;
  const s = STARTS.get(key);
  if (!s || s.sig !== sig) { STARTS.set(key, { sig, start: clock }); return 0; }
  return clock - s.start;
}

const PLANS = new Map();
function planOf(before, after) {
  const key = `${before.map(m => m.f).join(',')}>${after.map(m => m.f).join(',')}`;
  if (!PLANS.has(key)) {
    if (PLANS.size > 200) PLANS.clear();
    const centre = m => [m.atoms.reduce((a, q) => a + q.x, 0) / m.atoms.length, m.atoms.reduce((a, q) => a + q.y, 0) / m.atoms.length];
    PLANS.set(key, regroupMolecules(before.map(m => ({ ...m, at: centre(m) })), after.map(m => ({ ...m, at: centre(m) }))));
  }
  return PLANS.get(key);
}

/**
 * The view at time `t` (seconds since it changed). `before`, `after`: `[{ f, atoms: [{ el, x, y, r, mark? }] }]` in the caller's units.
 * An after molecule may carry `leave` (a distance up): once built it rises that far and fades.
 * Returns `{ atoms: [{ el, x, y, r, mark, spare, alpha }], hollows: [{ el, x, y, r }], spare, hollow, settled }`: draw `atoms` as balls (a
 * `spare` one ringed: it has no place), `hollows` as empty outlines.
 */
export function regroupScene(before, after, t, { appear = false } = {}) {
  const plan = planOf(before, after);
  const k = ((t % CYCLE) + CYCLE) % CYCLE;
  const kBreak = ease((k - STAND) / BREAK);
  const kFly = ease((k - STAND - BREAK) / FLY);
  const kLeave = ease((k - SETTLED) / LEAVE);
  const away = A => (A.leave ? { dy: -A.leave * kLeave, alpha: 1 - kLeave } : { dy: 0, alpha: 1 });
  const placed = new Set(); const atoms = []; const hollows = [];
  const centreOf = m => [m.atoms.reduce((a, q) => a + q.x, 0) / m.atoms.length, m.atoms.reduce((a, q) => a + q.y, 0) / m.atoms.length];
  const lerp = (a, b, s) => a + (b - a) * s;
  // The span the atoms cross, to lift each flight into a low arc.
  const span = Math.abs((after[0]?.atoms[0]?.x ?? 0) - (before[0]?.atoms[0]?.x ?? 0)) || 1;
  const broken = (m, a) => { const [cx, cy] = centreOf(m); return [a.x + (a.x - cx) * 0.45 * kBreak, a.y + (a.y - cy) * 0.45 * kBreak]; };
  // Molecules that cross whole.
  for (const [bi, ai] of plan.whole) {
    const B = before[bi]; const A = after[ai];
    B.atoms.forEach((a, j) => {
      placed.add(`${bi}|${j}`);
      const to = A.atoms[j] || a; const w = away(A);
      atoms.push({ el: a.el, x: lerp(a.x, to.x, kFly), y: lerp(a.y, to.y, kFly) - Math.sin(Math.PI * kFly) * span * 0.08 + w.dy, r: lerp(a.r, to.r, kFly), mark: Boolean(a.mark), alpha: w.alpha });
    });
  }
  // Atoms flying into their places in the products.
  after.forEach((A, ai) => {
    const row = plan.links[ai];
    if (!row) return;
    A.atoms.forEach((to, j) => {
      const l = row[j];
      if (!l && to.el === 'e' && before[0]) {
        // An electron that has left: it comes out of the atom it was in, which was drawn whole.
        const [x0, y0] = centreOf(before[0]);
        atoms.push({ el: 'e', x: lerp(x0, to.x, kFly), y: lerp(y0, to.y, kFly) + away(A).dy, r: to.r * 0.6, alpha: Math.min(1, kFly * 4) * away(A).alpha });
        return;
      }
      if (!l) {
        // `appear`: a place no atom on the picture fills gets its atom from off the picture, fading in as the others arrive.
        if (appear) atoms.push({ el: to.el, x: to.x, y: to.y + away(A).dy, r: to.r, alpha: kFly * away(A).alpha });
        else hollows.push({ el: to.el, x: to.x, y: to.y, r: to.r });
        return;
      }
      const [bi, aj] = l;
      placed.add(`${bi}|${aj}`);
      const from = before[bi].atoms[aj];
      const [bx, by] = broken(before[bi], from); const w = away(A);
      atoms.push({ el: from.el, x: lerp(bx, to.x, kFly), y: lerp(by, to.y, kFly) - Math.sin(Math.PI * kFly) * span * 0.12 + w.dy, r: lerp(from.r, to.r, kFly), mark: Boolean(from.mark), alpha: w.alpha });
    });
  });
  // Atoms with no place: they come loose and stay behind.
  let spare = 0;
  before.forEach((B, bi) => B.atoms.forEach((a, j) => {
    if (placed.has(`${bi}|${j}`)) return;
    spare++;
    const [x, y] = broken(B, a);
    atoms.push({ el: a.el, x, y, r: a.r, mark: Boolean(a.mark), spare: kBreak > 0.5 });
  }));
  return { atoms, hollows, spare, hollow: hollows.length, settled: k >= SETTLED };
}

/**
 * Draw a scene. `X`, `Y` map the caller's units to pixels and `L` a length; `ink(el)` an atom's colour; `ring` the colour of the rings
 * round a marked atom and an atom with no place.
 */
export function paintRegroup(ctx, scene, { X, Y, L, ink, ring, edge = '#0c0b09', symbols = false }) {
  ctx.save();
  ctx.lineWidth = 1; ctx.strokeStyle = ring; ctx.setLineDash?.([2.5, 2]);
  for (const h of scene.hollows) { ctx.beginPath(); ctx.arc(X(h.x), Y(h.y), Math.max(1.2, L(h.r)), 0, Math.PI * 2); ctx.stroke(); }
  ctx.setLineDash?.([]);
  for (const a of scene.atoms) {
    if (a.alpha != null && a.alpha < 0.02) continue;
    ctx.globalAlpha = a.alpha ?? 1;
    const r = Math.max(1.2, L(a.r));
    const ax = X(a.x); const ay = Y(a.y);
    ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.fillStyle = ink(a.el); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 0.6; ctx.stroke();
    if (symbols && r >= 4.2 && a.el) {
      ctx.font = `700 ${Math.max(5.5, r * 1.08)}px "JetBrains Mono", "Quantico", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0f0e0b';
      ctx.fillText(a.el, ax, ay, r * 1.8);
    }
    if (a.mark || a.spare) { ctx.strokeStyle = ring; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ax, ay, r + 2, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
