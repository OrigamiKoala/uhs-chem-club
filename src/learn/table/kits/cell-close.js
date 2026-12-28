/**
 * kits/cell-close.js — Brinewire's close-ups (the why-pass, `docs/teaching-pass/brinewire-why-audit.md`) and their 3D dresses.
 *
 * At `3D On` each close-up's water windows become glass (the 3D reaction kit in driven mode, `vessel-drive.js`): every particle stays where
 * the flat painter puts it, and an ion the kit can name by its ink stands up as that ion (Cu²⁺, SO₄²⁻, NO₃⁻ ...); metal atoms, electrons
 * and the rest are balls of their own ink. Particles outside the windows (electrons on a wire) keep a recorded dress (`pans-3d.js`). The
 * electron ladder is a diagram and stays flat, its electrons resting on the plate.
 */
import './cell-face.js';
import './cell-pair.js';
import './cell-charge.js';
import './cell-ladder.js';
import './cell-mno4.js';
import { fixtureHandler } from './cell-registry.js';
import { getKit, radiusOf } from './registry.js';
import { occupied } from './cell-room.js';
import { createTable } from '../model.js';
import { drivenDress } from './vessel-drive.js';
import { dressRecorded } from './pans-3d.js';
import { speciesKey } from '../../engine/molecules3d.js';
import { ION } from './cell-close-draw.js';

const NAMES = { cu: 'Cu 2+', fe: 'Fe 2+', zn: 'Zn 2+', mg: 'Mg 2+', ag: 'Ag+', pb: 'Pb 2+', ni: 'Ni 2+', sn: 'Sn 2+', na: 'Na+', cl: 'Cl-', so4: 'SO4 2-', no3: 'NO3-', k: 'K+', oh: 'OH-' };
const BY_INK = new Map(Object.entries(NAMES).map(([id, txt]) => [ION[id].toLowerCase(), speciesKey(txt)]));
const species = d => BY_INK.get(String(d.color).toLowerCase()) || null;

export const CLOSE_GLASS_KINDS = ['cellface', 'cellpair', 'cellcharge', 'cellmno4'];

// A close-up drawn smaller than its full size (`props.k` < 1, set by `withClose`) is painted as a scaled copy of the full-size one, so its
// particles, windows and words keep their proportions instead of crowding a smaller window.
for (const kind of [...CLOSE_GLASS_KINDS, 'cellladder']) {
  const h = fixtureHandler(kind);
  if (!h) continue;
  const paint = h.paint;
  h.paint = (ctx, f, state, b) => {
    const k = f.props?.k;
    if (!(k > 0 && k < 1)) return paint(ctx, f, state, b);
    const x0 = b.lay.box.x0; const y0 = b.lay.box.y0;
    const sb = Object.assign(Object.create(Object.getPrototypeOf(b)), b, {
      sc: b.sc * k, X: u => b.X(x0 + (u - x0) * k), Y: u => b.Y(y0 + (u - y0) * k)
    });
    return paint(ctx, { ...f, size: f.props.full }, state, sb);
  };
}

for (const kind of CLOSE_GLASS_KINDS) {
  const h = fixtureHandler(kind);
  if (!h) continue;
  h.dress3d = drivenDress({
    windows: (f, state, found) => found.map(w => ({ ...w, view: 'side', shape: 'tank', depth: Math.min(w.w, w.h) * 0.5, height: Math.min(w.h, 14), liquid: { level: 0.94, tint: '#5f7f90' }, species, spin: () => 0.4, showLabels: true })),
    rest: (f, state, c, outside) => dressRecorded(h, { flat: true, keep: outside })(f, state, c)
  });
}
{
  const h = fixtureHandler('cellladder');
  if (h) h.dress3d = dressRecorded(h, { flat: true });
}

// The widest a table may grow before a piece drops under finger size on the smallest plate (340 px wide):
// the same floor tools/verify-table.mjs holds (28 px, an electron 14 px). Infinity when nothing is dragged.
const PLATE_MIN = 340;
function widthBudget(table) {
  let kit = null;
  try { kit = getKit(table.kit || 'cell'); } catch { /* not registered yet: piece radii only */ }
  let wMax = Infinity;
  for (const p of table.pieces || []) {
    if (p.fixed) continue;
    const r = kit ? radiusOf(kit, p) : (p.r ?? 2.2);
    wMax = Math.min(wMax, (r * 2 * PLATE_MIN) / (p.kind === 'electron' ? 14 : 28));
  }
  return wMax;
}

// The largest copy of the close-up (shape kept, k from 1 down to 0.4) that fits in empty area inside the table, so the bounds do not change.
// Same grid and margins as `cell-room.js` `freeRect`. Returns { k, x0, y0 } or null.
function roomInside(table, fx) {
  const state = createTable({ ...table, layout: 'as-drawn' }, 'room');
  const kit = getKit(state.kit);
  const W = Math.floor(state.bounds.w); const H = Math.floor(state.bounds.h);
  const blocked = Array.from({ length: H + 1 }, () => new Uint8Array(W + 1));
  for (const r of occupied(state, kit)) {
    for (let y = Math.max(0, Math.floor(r.y0 - 1.6)); y <= Math.min(H, Math.ceil(r.y1 + 1.6)); y++) {
      for (let x = Math.max(0, Math.floor(r.x0 - 1.6)); x <= Math.min(W, Math.ceil(r.x1 + 1.6)); x++) blocked[y][x] = 1;
    }
  }
  const P = Array.from({ length: H + 2 }, () => new Int32Array(W + 2));
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) P[y + 1][x + 1] = blocked[y][x] + P[y][x + 1] + P[y + 1][x] - P[y][x];
  const sum = (x0, y0, x1, y1) => P[y1][x1] - P[y0][x1] - P[y1][x0] + P[y0][x0];
  for (let k = 1; k >= 0.4 - 1e-9; k -= 0.05) {
    const w = Math.ceil(fx.size.w * k + 2); const h = Math.ceil(fx.size.h * k + 2);
    for (let y0 = 0; y0 + h <= H; y0++) for (let x0 = 0; x0 + w <= W; x0++) if (!sum(x0, y0, x0 + w, y0 + h)) return { k, x0: x0 + 1, y0: y0 + 1 };
  }
  return null;
}

function place(table, fx) {
  const bw = table.bounds.w; const bh = table.bounds.h;
  const budget = Math.max(bw, widthBudget(table));
  const sized = k => (k >= 1 ? fx : { ...fx, size: { w: fx.size.w * k, h: fx.size.h * k }, props: { ...fx.props, k, full: { ...fx.size } } });
  // To the right is best for the leaned-in 3D view on a phone (a wide glass); it may not push the table past its width budget.
  const kRight = Math.min(1, (budget - bw - 5.5) / fx.size.w);
  const inside = kRight >= 0.9 ? null : roomInside(table, fx);
  if (inside && inside.k >= kRight) {
    const f = sized(inside.k);
    return { k: inside.k, table: { ...table, fixtures: [...(table.fixtures || []), { ...f, at: { x: inside.x0 + f.size.w / 2, y: inside.y0 + f.size.h / 2 } }] } };
  }
  if (kRight >= 0.4) {
    const f = sized(kRight); const { w, h } = f.size;
    return { k: kRight, table: { ...table, bounds: { w: bw + w + 5, h: Math.max(bh, h + 6) }, fixtures: [...(table.fixtures || []), { ...f, at: { x: bw + 3 + w / 2, y: Math.max(h / 2 + 4, bh / 2) } }] } };
  }
  // no room beside or inside: below the bench, no wider than the budget
  const k = Math.min(1, (budget - 4) / fx.size.w);
  const f = sized(k); const { w, h } = f.size;
  const below = { w: Math.max(bw, w + 4), h: bh + h + 8 };
  return { k, below: true, table: { ...table, bounds: below, fixtures: [...(table.fixtures || []), { ...f, at: { x: below.w / 2, y: bh + 5 + h / 2 } }] } };
}

// Under this size a close-up's labels crowd its particles (tools/check-brinewire-text.mjs).
const K_READABLE = 0.75;

/**
 * The close-up placed beside the bench, inside its empty area, or below it, whichever keeps it largest without shrinking a drag piece
 * under finger size. On a table with no room for it at a readable size, it takes the place of the stage's generic model (`cellscene`
 * 'scene'): the close-up draws the same vessel's particles and, in addition, the cause, so nothing is lost.
 */
export function withClose(table, fx) {
  if (fx.at && (fx.at.x !== 0 || fx.at.y !== 0)) {
    return { ...table, fixtures: [...(table.fixtures || []), fx] };
  }
  let best = place(table, fx);
  // a model with dials is answered on, so it stays
  const scene = (table.fixtures || []).find(f => f.kind === 'cellscene' && f.id === 'scene' && !Object.keys(f.dials || {}).length);
  // only a close-up of particles stands in for the model; the energy ladder is a diagram and does not
  if ((best.k < K_READABLE || best.below) && scene && CLOSE_GLASS_KINDS.includes(fx.kind)) {
    const bare = place({ ...table, fixtures: table.fixtures.filter(f => f !== scene) }, fx);
      if (!bare.below && (best.below || bare.k > best.k)) best = bare;
  }
  return best.table;
}

/** Close-ups for a quest's stages: `map[index] = () => fixture`. Called once, after `attachScenes`. */
export function attachCloseUps(stages, map) {
  for (const [i, make] of Object.entries(map)) {
    const st = stages[Number(i)];
    if (!st?.table) throw new Error(`attachCloseUps: stage ${Number(i) + 1} has no table`);
    st.table = withClose(st.table, make(st.table));
  }
}
