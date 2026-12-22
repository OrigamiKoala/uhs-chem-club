/**
 * kits/heat-motion.js — the heat kit's moving models (Ember Reach).
 *
 * EVERY INSTRUMENT SHOWS THE EVENT UNDER ITS READING, IN TIME. A painter here is a pure function of the table state and the clock
 * (`b.clock`): the same function draws the flat bench and, run against a recording context (`pans-3d.js`), the crowd of spheres that
 * floats over the plate at `3D On`. Nothing here decides a figure: every temperature comes from the planner.
 *
 * HEAT IS NOT A PARTICLE. Nothing in this file draws energy as a thing that flies from one place to another. Heat is shown the way it
 * passes: the particles that touch the hotter thing are knocked into faster motion first, and they knock their neighbours in turn, so a
 * change in motion spreads away from the place of contact (`spreadT`). A viewer must always be able to say whose particles they are
 * looking at: each block's particles stand in a box under that block with its name over it, water molecules are filled dots, and the
 * particles of a sample or a heater in a cup are rings.
 *
 * THE MOTION IS DRAWN LARGER THAN LIFE. Between 20 °C and 80 °C real particle speeds differ by under a tenth, which no eye can see, so
 * `vigour` stretches the difference. A solid's atoms shake about fixed places at one rate and a wider swing; a liquid's and a gas's also
 * wander at a fixed pace. Because only the swing depends on temperature, a reading that is still changing never makes a particle jump.
 *
 *   cup      water molecules (dots) and the sample or heater (rings); the change in motion starts at the sample and spreads
 *   lattice  each block's particles in a named box under the block; joined blocks stand wall to wall and the change spreads from the wall
 *   rxn      a reaction as atoms: bonds break, atoms travel, new bonds form; the products move faster when the reaction gives out heat
 *   curve    a sample heated or cooled through its phases, traced as it goes
 *   shelves  a marble rolling over the energy diagram
 *   plot     a ball on the free-energy line
 *   stack    species that cancel when they stand on both sides
 *
 * The painters keep no state on the fixture. The little memory they need (a glide that starts when a reading changes) lives in a module
 * map keyed by scope, and `replayHeat()` (a miss) rewinds it so the cause plays again.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { blockRead, cupRead, shelvesRead, plotRead, stackRead, shakesOf, seededRng } from './heat-read.js';
import { inkOfElement } from './heat-parts.js';
import { gliding } from '../glide.js';
import { atomsOf, ATOM_INK, atomRadius } from './heat-mols.js';
import { rxnPlan, rxnFrame, BATH_H, RXN_T } from './heat-rxn.js';
import { isCommitted, isRevealed } from './commit-gate.js';
import { chamberLinks, liquidShare, gridPairs } from './heat-links.js';

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const WARM = '#c0652b';
const COLD = '#6f8fb0';

/** The kinds whose painter below draws a moving model. */
export const MOTION_KINDS = new Set(['cup', 'lattice', 'rxn', 'curve', 'shelves', 'plot', 'stack', 'warm', 'chamber', 'well', 'lead', 'spread', 'freeze', 'ways']);

export const contentTopOf = f => { const nd = Object.keys(f.dials || {}).length; return nd ? 8 + (nd - 1) * 5 + 3.6 : 10; };
const frameOf = b => ({ x: d => b.X(b.lay.box.x0 + d), y: d => b.Y(b.lay.box.y0 + d), len: d => d * b.sc });
const hash = (s, i = 0) => { let h = 2166136261 ^ i; for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 2246822519); h ^= h >>> 16; return ((h >>> 0) % 100000) / 100000; };
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

/** A temperature's ink: cold blue at 0 °C and below, warm orange at 100 °C and above. */
export function tempInk(T) {
  const k = clamp(T / 100, 0, 1);
  const c = [111, 143, 176]; const w = [192, 101, 43];
  return `rgb(${Math.round(lerp(c[0], w[0], k))},${Math.round(lerp(c[1], w[1], k))},${Math.round(lerp(c[2], w[2], k))})`;
}
/** How fast particles move at `T` °C, 1 at room temperature (speed goes as the square root of the kelvin temperature). */
export const speedAt = T => Math.sqrt(Math.max(1, T + 273.15) / 295);
/**
 * How hard a particle is DRAWN moving at `T` °C: 0.15 at 0 °C, 1 at 100 °C, a little under 1.6 for a welding spark. Real speeds go as
 * `speedAt`, which is too flat to see across a bench's range, so every moving model uses this stretched scale and says so in its Tour.
 */
export const vigour = T => (T <= 0 ? Math.max(0.06, 0.15 + T / 400) : T <= 100 ? 0.15 + 0.85 * (T / 100) : 1 + 0.52 * Math.log10(T / 100));

/* ------------------------------------------------------------------
   THE GLIDE: a reading that changes takes about two seconds to arrive
   ------------------------------------------------------------------ */

const GLIDE_S = 2.4;
/** Two blocks, or a sample and its bath, take longer, so the change can be seen to start at the place of contact and spread. */
export const BLOCK_GLIDE_S = 4.2;
export const CUP_GLIDE_S = 3.8;
const memory = new Map();
let restart = false;

/** A miss replays the cause: every glide starts again from where it began. */
export function replayHeat() { for (const m of memory.values()) m.restart = true; restart = true; }

/**
 * The value to show for `key` at `clock`: `target` once it has arrived, on the way from `from` while a change is under way. With no clock
 * (the built table's printed face) it is the target. Every caller of one key passes the same `dur`.
 */
export function glide(key, clock, from, target, dur = GLIDE_S) {
  if (clock == null || !(clock > 0)) return target;
  let m = memory.get(key);
  if (!m) { m = { from: restart ? from : target, target, t0: restart ? clock : -1e9, restart: false }; memory.set(key, m); }
  if (m.restart) { m.restart = false; m.from = from; m.t0 = clock; m.target = target; }
  // A clock earlier than the change began is another table's (a Tour demo draws the same fixture ids on its own clock): settle there.
  if (clock < m.t0 - 0.05) { m.from = target; m.target = target; m.t0 = -1e9; }
  if (Math.abs(m.target - target) > 1e-9) {
    const nowShown = lerp(m.from, m.target, ease((clock - m.t0) / dur));
    m.from = nowShown; m.target = target; m.t0 = clock;
  }
  return lerp(m.from, m.target, ease((clock - m.t0) / dur));
}
/**
 * `glide`, but while the hand drags the dial (`live`, from `glide.js`) the picture stands where the hand is, with no lag; let go, and it
 * glides on from there to the setting the dial took.
 */
export function glideHand(key, clock, from, target, live, dur = GLIDE_S) {
  if (!live) return glide(key, clock, from, target, dur);
  memory.set(key, { from: target, target, t0: -1e9, restart: false });
  return target;
}
/** Seconds since this key's change began (large when it has settled). */
export function sinceChange(key, clock) { const m = memory.get(key); return m ? clock - m.t0 : 1e9; }

/**
 * The temperature of ONE particle while its body's reading glides: a particle at the place of contact (`d` = 0) starts to change at once
 * and one at the far side (`d` = 1) last, and all have arrived when the reading has. Call `glide` for the key first. `settled` is the
 * reading to use when no change is under way.
 */
const SPREAD = 1.3;
export function spreadT(key, clock, d, settled, dur = GLIDE_S) {
  const m = memory.get(key);
  if (!m || clock == null || !(clock > 0)) return settled;
  const p = clamp((clock - m.t0) / dur, 0, 1);
  return lerp(m.from, m.target, ease(clamp(p * (1 + SPREAD) - clamp(d, 0, 1) * SPREAD, 0, 1)));
}
/** How far along its change a key is, 0 to 1 (1 when settled or unknown). */
export function progressOf(key, clock, dur = GLIDE_S) { const m = memory.get(key); return m && clock > 0 ? clamp((clock - m.t0) / dur, 0, 1) : 1; }

/* ------------------------------------------------------------------
   SMALL DRAWING HELPERS
   ------------------------------------------------------------------ */

const dot = (ctx, x, y, r, color, alpha = 1) => {
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
};
const ring = (ctx, x, y, r, color, alpha = 1) => {
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
};

/* ------------------------------------------------------------------
   THE CUP: water molecules (dots), and the sample or the heater (rings)
   ------------------------------------------------------------------ */

/** The temperature the bath shows at `clock`: printed readings are immediately settled (`T = r.Tf`) while particle motion eases (`animT`). */
export function bathShown(f, state, b) {
  const r = cupRead(state, f.id);
  const key = `${b?.scope || ''}${state?.title || ''}|cup:${f.id}`;
  return { r, T: r.Tf, animT: glide(key, b?.clock, r.T0, r.Tf, 0.9) };
}

/**
 * Where the cup's own picture stands, in units from the fixture's corner: the body, the water's surface, the band under the mouth where a
 * sample dropped in is drawn, and the floor where the heater's element lies.
 */
export function cupParts(f, r) {
  const top = contentTopOf(f);
  const cx0 = 3; const cx1 = 23; const cy0 = top + 15.5; const cy1 = top + 31.5;
  const level = Math.min(1, 0.45 + (r.mWater / (f.props.vmax || 220)) * 0.5);
  const surface = cy1 - (cy1 - cy0) * level;
  const sample = Boolean(r.item);
  const heater = !sample && Boolean(f.dials.heat || r.joules);
  // The water's own room: under the sample when there is one, over the element when the heater is fitted.
  const wy0 = sample ? Math.max(surface, cy0 + 4.6) : surface;
  const wy1 = heater ? cy1 - 2.2 : cy1;
  return { top, cx0, cx1, cy0, cy1, surface, sample, heater, wy0, wy1 };
}

/** The molar heat capacity of a solid metal, J/(mol·K) (the Dulong–Petit rule), used to tell how many atoms a gram of metal holds. */
export const METAL_MOLAR_C = 25;
const WATER_MOLAR_MASS = 18.02;
/** Water molecules drawn in a cup of water. */
export const CUP_WATER_N = 18;
/**
 * Atoms drawn in a cup of metal: as many as the metal holds beside the same mass of water. Its molar mass comes from its specific heat
 * (M ≈ 25 ÷ c), so 100 g of iron (c = 0.449) is 6 atoms against water's 18 molecules.
 */
export const cupMetalN = c => clamp(Math.round(CUP_WATER_N * (WATER_MOLAR_MASS * c) / METAL_MOLAR_C), 2, CUP_WATER_N);

/**
 * How many reacting units a charge is drawn as: one unit is a fixed amount of moles for the whole table, chosen so that every charge on it
 * (and every setting of a moles dial) is a whole number of units, at most 10, so twice the moles is twice the units.
 */
export function cupUnits(state, f, moles) {
  const vals = [];
  for (const p of Object.values(state.pieces || {})) if (p.kind === 'charge' && p.props.moles > 0) vals.push(p.props.moles);
  if (f.props.molesList) vals.push(...f.props.molesList);
  if (moles > 0) vals.push(moles);
  const max = Math.max(...vals, 1e-9);
  let unit = max / 10;
  for (let k = 10; k >= 4; k--) {
    const u = max / k;
    if (vals.every(v => Math.abs(v / u - Math.round(v / u)) < 0.02)) { unit = u; break; }
  }
  return clamp(Math.round(moles / unit), moles > 0 ? 1 : 0, 10);
}

/**
 * THE CUP. Water molecules (O with two H, turning faster as they warm) wander the bath. What is in the cup is drawn as rings:
 *   a block stays a block: its atoms shake in a lattice hanging in the top of the water, and the water molecules under it strike its face,
 *     so the water nearest it changes first;
 *   a charge is drawn as reacting units, one for each share of its moles (`cupUnits`). Heat out: two particles meet, join, and the joined
 *     unit leaves fast, so the water round it speeds up. Heat in: a joined unit is pulled apart, and the pieces come away slow, having taken
 *     the motion from the water that struck them. The water's temperature follows the share of units that have reacted;
 *   the heater's element lies on the floor, and the water warms from the floor up.
 * A cup of metal draws its atoms in a lattice, as many as its mass holds beside the same mass of water (`cupMetalN`).
 */
function paintCupMotion(ctx, f, state, b) {
  const F = frameOf(b);
  const { r, animT: T } = bathShown(f, state, b);
  const g = cupParts(f, r);
  const clock = b.clock || 0;
  const key = `${b.scope || ''}${state?.title || ''}|cup:${f.id}`;
  const p = progressOf(key, clock, 0.9);
  const pc = progressOf(key, clock, CUP_GLIDE_S);
  const metal = Math.abs(r.c - 4.184) > 0.01;
  const block = g.sample && r.item.kind === 'block' && !r.item.props.latent;
  const W = g.cx1 - g.cx0;
  // A block takes the top of the water; the water molecules keep below it.
  const blockH = block ? 5.2 : 0;
  const wy0 = g.wy0 + blockH; const H = g.wy1 - wy0;
  // A charge: its units react one after another while the bath's reading glides.
  const units = g.sample && r.item.kind === 'charge' ? cupUnits(state, f, r.moles) : 0;
  const tOf = i => ((i + 0.6) / Math.max(1, units)) * 0.8;
  let done = 0;
  for (let i = 0; i < units; i++) done += clamp((pc - tOf(i)) / 0.12, 0, 1);
  const share = units ? done / units : null;
  const waterT = d => (share == null ? spreadT(key, clock, block ? d : g.heater ? 1 - d : d, T, CUP_GLIDE_S) : lerp(r.T0, r.Tf, share));
  if (metal) {
    const n = cupMetalN(r.c);
    const cols = Math.min(n, 3); const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const gx = i % cols; const gy = Math.floor(i / cols);
      const Ti = spreadT(key, clock, 1 - (gy + 0.5) / rows, T, CUP_GLIDE_S);
      const v = vigour(Ti);
      const px = g.cx0 + W * ((gx + 0.5) / cols) + Math.sin(clock * 8 + i * 1.7) * 0.75 * v;
      const py = wy0 + H * ((gy + 0.5) / rows) + Math.cos(clock * 9.1 + i * 2.3) * 0.75 * v;
      dot(ctx, F.x(px), F.y(py), F.len(1.1), tempInk(Ti), 0.95);
    }
  } else {
    // Water: each molecule wanders at a fixed pace, jostles harder and turns faster the warmer it is.
    for (let i = 0; i < CUP_WATER_N; i++) {
      const u = tri(hash('cy', i) * 2 + clock * 0.045 * (0.7 + hash('vy', i)));
      const Ti = waterT(u);
      const v = vigour(Ti);
      const px = g.cx0 + 1.8 + (W - 3.6) * tri(hash('cx', i) * 2 + clock * 0.05 * (0.7 + hash('vx', i))) + Math.sin(clock * 9 + i * 2.1) * (0.2 + 0.9 * v);
      let py = wy0 + 1.6 + (H - 3.2) * u + Math.cos(clock * 10.3 + i * 1.3) * (0.2 + 0.9 * v);
      // Under a block, the top molecules rise to strike its face and fall back.
      if (block && u < 0.25) py -= (1.6 + 0.6 * v) * Math.pow(Math.max(0, Math.sin(clock * 3.1 + i * 1.9)), 4);
      const x = clamp(px, g.cx0 + 1.2, g.cx1 - 1.2); const y = clamp(py, wy0 - 0.4, g.wy1 - 1.1);
      drawWater(ctx, F, x, y, 0.7, Ti, clock * (1 + 3 * v) + i * 1.3);
    }
  }
  // Ice at the mouth: a small lattice that loses atoms as the ice melts, each leaving as a water molecule into the bath.
  if (r.item?.props?.latent) {
    const total = 9;
    const left = Math.round(total * (1 - clamp(r.melted / Math.max(1e-9, r.item.props.m), 0, 1)));
    for (let i = 0; i < total; i++) {
      const gx = i % 3; const gy = Math.floor(i / 3);
      if (i < left) dot(ctx, F.x(9 + gx * 2.6 + Math.sin(clock * 3 + i) * 0.12), F.y(g.top + 5 + gy * 2.6 + Math.cos(clock * 3.4 + i) * 0.12), F.len(0.85), '#a9c4d8', 1);
    }
    return;
  }
  if (block) {
    // The block: a lattice across the top of the water, shaking at its own temperature, which falls (or rises) to the bath's.
    const Ts = lerp(r.item.props.T, r.Tf, ease(pc));
    const v = vigour(Ts);
    const n = clamp(atomsFor(r.item.props.m), 4, 10);
    const cols = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const gx = i % cols; const gy = Math.floor(i / cols);
      const x = g.cx0 + 3 + (W - 6) * (cols > 1 ? gx / (cols - 1) : 0.5) + Math.sin(clock * 13 + i * 2.3) * 0.35 * v;
      const y = g.wy0 + 1.4 + gy * 2.3 + Math.cos(clock * 15.7 + i * 3.1) * 0.35 * v;
      ring(ctx, F.x(x), F.y(y), F.len(0.8), tempInk(Ts), 1);
    }
  } else if (units) {
    // The units: each is two rings. Heat out: apart, then joined and fast. Heat in: joined, then apart and slow.
    const out = r.q > 0;
    for (let i = 0; i < units; i++) {
      const k = clamp((pc - tOf(i)) / 0.12, 0, 1);
      const joined = out ? k > 0.5 : k < 0.5;
      // Just after its moment a unit is far hotter (or colder) than the bath, then it shares its motion and comes to the bath's temperature.
      const kick = k > 0 ? Math.exp(-Math.max(0, pc - tOf(i)) * 4) : 0;
      const Tu = k <= 0 ? r.T0 : lerp(r.Tf, out ? r.T0 + 90 : r.T0 - 60, kick);
      const v = vigour(Tu);
      const pace = 0.03 + 0.05 * v;
      const cx = g.cx0 + 2.2 + (W - 4.4) * tri(hash('ux', i) * 2 + clock * pace * (0.7 + hash('uvx', i)));
      const cy = wy0 + 1.6 + (H - 3.2) * tri(hash('uy', i) * 2 + clock * pace * 0.9 * (0.7 + hash('uvy', i)));
      const ang = hash('ua', i) * 6.28 + clock * 0.4;
      const half = joined ? 0.62 : out ? 1.6 * (1 - k * 2) + 0.62 : 0.62 + 1.4 * (k - 0.5) * 2;
      const jx = Math.sin(clock * 11 + i * 2.3) * 0.25 * v; const jy = Math.cos(clock * 13.7 + i * 3.1) * 0.25 * v;
      for (const sgn of [-1, 1]) {
        const x = clamp(cx + Math.cos(ang) * half * sgn + jx, g.cx0 + 1.0, g.cx1 - 1.0);
        const y = clamp(cy + Math.sin(ang) * half * sgn + jy, wy0 + 0.8, g.wy1 - 0.8);
        ring(ctx, F.x(x), F.y(y), F.len(0.62), tempInk(Tu), 1);
      }
    }
  }
  // The heater's element, as a row of rings on the floor: hot while it is giving its heat, then at the bath's temperature.
  if (g.heater) {
    const Th = r.joules > 0 ? lerp(Math.max(T + 60, 100), r.Tf, ease(p)) : T;
    const v = vigour(Th);
    for (let i = 0; i < 6; i++) {
      const x = g.cx0 + 2.5 + i * ((W - 5) / 5) + Math.sin(clock * 8 + i * 1.9) * 0.45 * v;
      const y = g.cy1 - 1.1 + Math.cos(clock * 9.3 + i * 2.7) * 0.3 * v;
      ring(ctx, F.x(x), F.y(y), F.len(0.62), tempInk(Th), 1);
    }
  }
}

/* ------------------------------------------------------------------
   THE PARTICLE VIEW: each block's particles in a named box under the block
   ------------------------------------------------------------------ */

/** How many atoms a block is drawn with: more material, more atoms (a logarithmic count, 2 for a speck and 16 for a kilogram and more). */
export const atomsFor = m => clamp(Math.round(4 + 2 * Math.log10(Math.max(1e-4, m))), 2, 16);

/**
 * Where each block's box of particles stands in the strip, in units from the fixture's corner. A box stands under its own block (the
 * strip mirrors the bench), blocks that are joined stand wall to wall in the order they lie on the bench, and separate blocks keep a gap.
 * `contact` says which walls are shared, which is where a change in motion starts. The face painter (`heat-draw.js`) draws the boxes and
 * the names from this; the particles below are placed from it too, so the two cannot disagree.
 */
export function latticeLayout(f, state) {
  const ids = f.props.blocks.filter(id => state.pieces[id] && !state.pieces[id].hidden);
  const localX = id => state.pieces[id].at.x - (f.at.x - f.size.w / 2);
  const byX = ids.slice().sort((a, b) => localX(a) - localX(b) || (a < b ? -1 : 1));
  const y = 9.6; const h = Math.max(6, f.size.h - y - 1.4);
  const shape = id => {
    const pc = state.pieces[id];
    const count = atomsFor(pc.props.m);
    const rows = count <= 2 ? 1 : count <= 6 ? 2 : 3;
    const cols = Math.ceil(count / rows);
    return { id, count, rows, cols, w: clamp(cols * 4.4, 14, 26), water: /H₂O|water/i.test(pc.props.mat || pc.label), label: pc.label };
  };
  const seen = new Set(); const groups = [];
  for (const id of byX) {
    if (seen.has(id)) continue;
    const mates = blockRead(state, id).mates;
    const members = byX.filter(x => x === id || mates.includes(x));
    members.forEach(x => seen.add(x));
    const boxes = members.map(shape);
    const W = boxes.reduce((a, q) => a + q.w, 0);
    groups.push({ boxes, W, x0: members.reduce((a, x) => a + localX(x), 0) / members.length - W / 2 });
  }
  groups.sort((a, b) => a.x0 + a.W / 2 - (b.x0 + b.W / 2));
  const GAP = 3; const lo = 2; const hi = f.size.w - 2;
  let end = lo - GAP;
  for (const g of groups) { g.x0 = Math.max(g.x0, end + GAP); end = g.x0 + g.W; }
  let start = hi + GAP;
  for (const g of groups.slice().reverse()) { g.x0 = Math.min(g.x0, start - GAP - g.W); start = g.x0; }
  const out = [];
  for (const g of groups) {
    let x = g.x0;
    g.boxes.forEach((q, i) => { out.push({ ...q, x, y, h, contact: { left: i > 0, right: i < g.boxes.length - 1 } }); x += q.w; });
  }
  return out;
}

/** Seconds between two meetings of one pair of atoms across a shared wall, and how sharp the lean into the wall is. */
export const WALL_HIT_S = 1.1;
const WALL_LEAN_POW = 6;
/** How far into its lean an edge atom is at `clock`, 0 to 1 (1 = touching the atom across the wall). */
export const wallLean = (clock, row) => Math.pow(Math.max(0, Math.cos(2 * Math.PI * (clock / WALL_HIT_S - row * 0.37))), WALL_LEAN_POW);

/**
 * The particle view. Each block's atoms shake about their places, harder the warmer they are. Where two blocks are joined, the atoms on
 * either side of the shared wall lean into it in turn and meet their neighbour across it: that meeting is how motion passes from one block
 * to the other, so the change in shake starts at the wall and spreads (`spreadT`). At each meeting the two atoms are ringed, the rings as
 * bold as the difference in their temperatures, so the rings fade as the blocks come to one temperature though the atoms go on meeting.
 */
function paintLattice(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const lay = latticeLayout(f, state);
  const boxes = lay.map(q => {
    const r = blockRead(state, q.id);
    const key = `${b.scope || ''}${state?.title || ''}|blk:${q.id}`;
    const T = glide(key, clock, r.T0, r.T, BLOCK_GLIDE_S);
    const sx = q.w / q.cols; const sy = q.h / q.rows;
    const cell = Math.min(sx, sy);
    const rad = Math.min(1.5, cell * 0.34);
    const atoms = [];
    for (let a = 0; a < q.count; a++) {
      const gx = a % q.cols; const gy = Math.floor(a / q.cols);
      const u = (gx + 0.5) / q.cols;
      // How far this particle stands from a wall shared with a joined block, 0 at the wall and 1 at the far side.
      const d = q.contact.left && q.contact.right ? Math.min(u, 1 - u) * 2 : q.contact.left ? u : q.contact.right ? 1 - u : 0;
      atoms.push({ a, gx, gy, Ta: spreadT(key, clock, d, T, BLOCK_GLIDE_S) });
    }
    return { q, sx, sy, cell, rad, atoms };
  });
  const marks = [];
  boxes.forEach((B, bi) => {
    const { q, sx, sy, cell, rad } = B;
    for (const at of B.atoms) {
      const { a, gx, gy, Ta } = at;
      const v = vigour(Ta);
      // Keep very hot sparks glowing bright orange-amber rather than greying out mid-glide.
      const ink = Ta > 200 ? '#e07a32' : tempInk(Ta);
      const swing = Math.min(cell * 0.38, cell * (0.04 + 0.24 * v));
      // Multi-harmonic thermal jostling (bumping back and forth rather than smooth circular spirals).
      const h1 = hash(q.id, a) * 6.28;
      const h2 = hash(q.id, a + 50) * 6.28;
      let bumpX = (Math.sin(clock * 13 + h1) * 0.65 + Math.sin(clock * 23 + h2) * 0.35) * swing;
      const bumpY = (Math.sin(clock * 17 + h2) * 0.65 + Math.cos(clock * 29 + h1) * 0.35) * swing;
      // An atom against a shared wall leans into it and meets the atom across it (the row's partner in the joined box).
      const side = gx === q.cols - 1 && q.contact.right ? 1 : gx === 0 && q.contact.left ? -1 : 0;
      const mate = side ? boxes[bi + side] : null;
      if (mate && !q.water && !mate.q.water && gy < mate.q.rows) {
        const row = Math.min(gy, mate.q.rows - 1);
        const k = wallLean(clock, row);
        const reach = sx / 2 - rad;
        bumpX = bumpX * (1 - k) + side * reach * k;
        const other = mate.atoms.find(o => o.gy === row && o.gx === (side > 0 ? 0 : mate.q.cols - 1));
        if (k > 0.82 && other && side > 0) marks.push({ me: at, other, rad, orad: mate.rad, dT: Math.abs(Ta - other.Ta) });
      }
      let px = q.x + sx * (gx + 0.5) + bumpX;
      let py = q.y + sy * (gy + 0.5) + bumpY;
      if (q.water) {
        px = q.x + 1.8 + (q.w - 3.6) * tri(hash(q.id, a + 7) * 2 + clock * 0.14 * (0.6 + v * 0.5)) + bumpX * 0.5;
        py = q.y + 1.6 + (q.h - 3.2) * tri(hash(q.id, a + 9) * 2 + clock * 0.12 * (0.6 + v * 0.5)) + bumpY * 0.5;
        dot(ctx, F.x(clamp(px, q.x + 1.2, q.x + q.w - 1.2)), F.y(clamp(py, q.y + 1.2, q.y + q.h - 1.2)), F.len(rad), ink, 0.95);
        dot(ctx, F.x(clamp(px - rad * 0.9, q.x + 0.8, q.x + q.w - 0.8)), F.y(clamp(py - rad * 0.75, q.y + 0.8, q.y + q.h - 0.8)), F.len(rad * 0.5), '#e6e0d2', 0.95);
        dot(ctx, F.x(clamp(px + rad * 0.9, q.x + 0.8, q.x + q.w - 0.8)), F.y(clamp(py - rad * 0.75, q.y + 0.8, q.y + q.h - 0.8)), F.len(rad * 0.5), '#e6e0d2', 0.95);
      } else {
        px = clamp(px, q.x + 0.4, q.x + q.w - 0.4); py = clamp(py, q.y + 1.0, q.y + q.h - 1.0);
        dot(ctx, F.x(px), F.y(py), F.len(rad), ink, 0.95);
      }
      at.px = px; at.py = py;
    }
  });
  // The meeting marks: one ring round each of the two atoms that touch, as bold as their difference in temperature.
  for (const m of marks) {
    const alpha = clamp(m.dT / 25, 0, 1);
    if (alpha < 0.05) continue;
    if (m.me.px == null || m.other.px == null) continue;
    ring(ctx, F.x(m.me.px), F.y(m.me.py), F.len(m.rad * 1.35), AMBER, alpha);
    ring(ctx, F.x(m.other.px), F.y(m.other.py), F.len(m.orad * 1.35), AMBER, alpha);
  }
}

/* ------------------------------------------------------------------
   A REACTION AS ATOMS
   ------------------------------------------------------------------ */

export { atomsOf };
const INK = el => ATOM_INK[el] || inkOfElement(el);
const RADIUS = atomRadius;

/**
 * A bond between two points with `order` lines (1, 2 or 3), `k` how whole it is: a breaking bond thins and parts in the middle, a forming
 * one grows in from both atoms.
 */
export function drawBond(ctx, F, a, b, order, k = 1, color = DUST) {
  if (k <= 0) return;
  const dx = b[0] - a[0]; const dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d; const ny = dx / d;
  const gap = 0.32;
  ctx.globalAlpha = Math.min(1, 0.35 + k); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, F.len(0.3));
  for (let n = 0; n < order; n++) {
    const off = (n - (order - 1) / 2) * gap;
    const ox = nx * off; const oy = ny * off;
    const reach = 0.5 * k;
    ctx.beginPath();
    ctx.moveTo(F.x(a[0] + ox), F.y(a[1] + oy)); ctx.lineTo(F.x(a[0] + dx * reach + ox), F.y(a[1] + dy * reach + oy));
    ctx.moveTo(F.x(b[0] + ox), F.y(b[1] + oy)); ctx.lineTo(F.x(b[0] - dx * reach + ox), F.y(b[1] - dy * reach + oy));
    ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
}

/** A water molecule: O with two H, turned by `ang`, inked by its temperature. */
export function drawWater(ctx, F, x, y, r, T, ang = 0) {
  dot(ctx, F.x(x), F.y(y), F.len(r), tempInk(T), 0.95);
  for (const s of [-1, 1]) {
    const a = ang + s * 0.95;
    dot(ctx, F.x(x + Math.cos(a) * r * 1.05), F.y(y + Math.sin(a) * r * 1.05), F.len(r * 0.52), INK('H'), 0.95);
  }
}

function paintRxn(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const clock = b.clock || 0;
  const top = contentTopOf(f);
  const w = f.size.w; const h = f.size.h - top - 1;
  // Gated (q4 5): before the answer is placed only the reactants stand, quivering, so the water's verdict cannot be read early.
  const open = !p.gate || isCommitted(state, p.gate) || isRevealed(state, f.id);
  const plan = rxnCache(f, w, h, open);
  const fr = rxnFrame(plan, open ? clock : clock % RXN_T.quiver, Math.sign(p.dH || 0));
  const Y = y => top + y;
  ctx.strokeStyle = DIM; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(F.x(w / 2), F.y(Y(1))); ctx.lineTo(F.x(w / 2), F.y(Y(plan.bath ? h - BATH_H - 1 : h))); ctx.stroke();
  if (plan.bath) {
    ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(F.x(1), F.y(Y(h - BATH_H - 0.5))); ctx.lineTo(F.x(w - 1), F.y(Y(h - BATH_H - 0.5))); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const bd of fr.bonds) drawBond(ctx, F, [fr.pos[bd.i][0], Y(fr.pos[bd.i][1])], [fr.pos[bd.j][0], Y(fr.pos[bd.j][1])], bd.order, bd.k);
  plan.atoms.forEach((a, i) => dot(ctx, F.x(fr.pos[i][0]), F.y(Y(fr.pos[i][1])), F.len(RADIUS(a.el)), INK(a.el), 1));
  fr.water.forEach((wm, n) => {
    if (wm.touching) ring(ctx, F.x(wm.x), F.y(Y(wm.y - 0.9)), F.len(1.3), AMBER, 0.9);
    drawWater(ctx, F, wm.x, Y(wm.y), 0.75, wm.T, clock * (1.2 + 0.03 * (wm.T + 30)) + n);
  });
}
const rxnMemo = new Map();
function rxnCache(f, w, h, open = true) {
  const bath = Boolean(f.props.bath) && open;
  const key = `${f.id}|${JSON.stringify(f.props.lhs)}|${JSON.stringify(f.props.rhs)}|${w}|${h}|${bath}`;
  let v = rxnMemo.get(key);
  if (!v) { v = rxnPlan(f.props.lhs, f.props.rhs, w, h, { bath }); rxnMemo.set(key, v); }
  return v;
}

/* ------------------------------------------------------------------
   THE HEATING CURVE
   ------------------------------------------------------------------ */

/**
 * A sample heated (or cooled) through its phases: the path as `{ kind, from, to, heat }` pieces, where `heat` is the joules of the piece.
 * Positions on the dial are by heat, so a long plateau is a large heat.
 */
export function curvePath(p) {
  const { m, cs = 2.09, cl = 4.184, cg = 2.01, Lf = 334, Lv = 2260, from, to } = p;
  const rising = to > from;
  const lo = Math.min(from, to); const hi = Math.max(from, to);
  const parts = [];
  const add = (kind, a, b, heat) => parts.push({ kind, a, b, heat });
  if (lo < 0) add('solid', Math.max(lo, -200), Math.min(0, hi), m * cs * (Math.min(0, hi) - lo));
  if (lo <= 0 && hi >= 0) add('melt', 0, 0, m * Lf);
  if (hi > 0 && lo < 100) add('liquid', Math.max(0, lo), Math.min(100, hi), m * cl * (Math.min(100, hi) - Math.max(0, lo)));
  if (lo <= 100 && hi >= 100) add('boil', 100, 100, m * Lv);
  if (hi > 100) add('gas', Math.max(100, lo), hi, m * cg * (hi - Math.max(100, lo)));
  const list = rising ? parts : parts.slice().reverse().map(q => ({ ...q, a: q.b, b: q.a }));
  const total = list.reduce((a, q) => a + q.heat, 0) || 1;
  let acc = 0;
  for (const q of list) { q.u0 = acc / total; acc += q.heat; q.u1 = acc / total; }
  // The path starts at `from` when the first piece is a plateau it begins part-way through; only whole plateaus are ever on a path here.
  return { list, total, rising };
}
/** Where on the path a position `u` (0 to 1 of the heat) stands: the phase and the temperature. */
export function curveAt(path, u) {
  const uu = clamp(u, 0, 1);
  let q = path.list.find(x => uu <= x.u1 + 1e-9) || path.list[path.list.length - 1];
  const k = q.u1 > q.u0 ? (uu - q.u0) / (q.u1 - q.u0) : 0;
  const T = lerp(q.a, q.b, clamp(k, 0, 1));
  let phase = q.kind;
  const kk = path.rising ? clamp(k, 0, 1) : 1 - clamp(k, 0, 1);
  if (q.kind === 'melt') phase = kk < 0.5 ? 'solid' : 'liquid';
  if (q.kind === 'boil') phase = kk < 0.5 ? 'liquid' : 'gas';
  // `mix` is the share of the sample that has gone to the looser phase (liquid at the melt, gas at the boil).
  const mix = (q.kind === 'melt' || q.kind === 'boil') ? kk : 0;
  return { T, phase, kind: q.kind, mix };
}
export function curveU(f, shown = false) { const d = f.dials.heat; return (((shown ? gliding(f, 'heat') : null) ?? d.value) - d.min) / (d.max - d.min || 1); }
/** The room under the graph: its axis caption, and a line of readings when the stage asks for a `readout`. */
export const curveFoot = f => (f.props.readout ? 9 : 5);
/** Where the burner is shown at `clock`, 0 to 1 of the heat: it glides to the dial's setting. */
export const curveShown = (f, b) => glideHand(`${b?.scope || ''}curve:${f.id}`, b?.clock, f.props._u0 ?? 0, curveU(f, true), gliding(f, 'heat') != null);

function paintCurve(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const top = contentTopOf(f);
  const path = curvePath(f.props);
  const u = curveShown(f, b);
  const at = curveAt(path, u);
  // The chamber: 24 particles warming from a solid lattice, melting, a liquid, boiling, a gas. Each attraction between neighbours is a link
  // (`heat-links.js`): on a slope the burner makes the particles shake harder; on a flat their shake holds and the links break instead.
  const bx = 3; const by = top + 1; const bw = 22; const bh = f.size.h - top - curveFoot(f);
  ctx.strokeStyle = DIM; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(F.x(bx)) + 0.5, Math.round(F.y(by)) + 0.5, Math.round(F.len(bw)), Math.round(F.len(bh)));
  const N = 24; const ink = tempInk(at.T);
  const v = vigour(at.T);
  const pos = []; const mode = []; const thresh = [];
  for (let i = 0; i < N; i++) {
    const col = i % 6; const row = Math.floor(i / 6);
    const lx = bx + 3.2 + col * 3.1; const ly = by + bh - 2.4 - row * 2.8;
    const jx = Math.sin(clock * 12 + i * 1.9); const jy = Math.cos(clock * 14 + i * 2.7);
    const solid = { x: lx + jx * (0.08 + 0.55 * v), y: ly + jy * (0.08 + 0.55 * v) };
    const liquid = { x: bx + 2.0 + (bw - 4.0) * tri(hash('lx', i) * 2 + clock * (0.12 + 0.2 * v)) + jx * 0.25, y: by + bh - 2.0 - (bh * 0.42 - 1) * tri(hash('ly', i) * 2 + clock * (0.1 + 0.16 * v)) + jy * 0.25 };
    const gas = { x: bx + 1.5 + (bw - 3.0) * tri(hash('gx', i) * 2 + clock * 0.85), y: by + 1.5 + (bh - 3.0) * tri(hash('gy', i) * 2 + clock * 0.72) };
    const mine = hash('ph', i);
    let m;
    if (at.kind === 'melt') m = at.mix > mine ? 'liquid' : 'solid';
    else if (at.kind === 'boil') m = at.mix > mine ? 'gas' : 'liquid';
    else m = at.phase;
    pos.push(m === 'solid' ? solid : m === 'liquid' ? liquid : gas); mode.push(m); thresh.push(mine);
  }
  const links = chamberLinks({ mode, thresh, mix: at.mix, kind: at.kind, grid: CURVE_GRID, pos, liq: liquidShare(f.props.Lf, f.props.Lv), maxD: 4.2 });
  for (const l of links) drawBond(ctx, F, [pos[l.i].x, pos[l.i].y], [pos[l.j].x, pos[l.j].y], 1, l.k, DUST);
  pos.forEach(q => dot(ctx, F.x(q.x), F.y(q.y), F.len(0.75), ink, 0.95));
}
const CURVE_GRID = gridPairs(6, 4);

/* ------------------------------------------------------------------
   THE LEAD-IN: a few seconds of a neighbouring case before a prediction
   ------------------------------------------------------------------ */

/**
 * A clip that plays by itself before a prediction, with no control, so the student has a picture to guess from. It shows a NEIGHBOURING
 * case, never the one being predicted. Scenes: meet (a hot lattice and a cold lattice touch), heater (a bath fed energy), air (two gases
 * mixed, nothing happening), shut (particles in half a box behind a wall), salt (a crystal in water, still), bond (a bonded pair quivering),
 * react (the reaction in `props.lhs` and `props.rhs`).
 */
/** The meet clip's two boxes: how wide each is, how far apart they start, and the room kept under them for their names. */
export const LEAD_MEET = Object.freeze({ cw: w => (w - 14) / 2, gap: 6, foot: 5.5 });

function paintLead(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const w = f.size.w; const h = f.size.h; const top = 6;
  const scene = f.props.scene;
  const box = (x, y, bw, bh) => { ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(bw)), Math.round(F.len(bh))); };
  if (scene === 'react') { paintRxn(ctx, { ...f, id: `${f.id}-r`, dials: {}, size: { w, h: h + 4 } }, state, b); return; }
  if (scene === 'meet') {
    // A hot block and a cold block come together. If `asymmetric`, a tiny hot speck meets a large cold block.
    const period = 10; const t = clock % period;
    const k = ease((t - 2) / 1.2);
    const p = clamp((t - 3.2) / 4.2, 0, 1);
    const bh = h - top - LEAD_MEET.foot;
    if (f.props.asymmetric) {
      const sw = 10; const bw = w - 24; const gap = 6 * (1 - k);
      const xL = (w - sw - bw - gap) / 2;
      const xR = xL + sw + gap;
      const sh = bh * 0.45;
      box(xL, top + (bh - sh) / 2, sw, sh);
      box(xR, top, bw, bh);
      // Tiny hot spark: 2 bright fast dots.
      for (let i = 0; i < 2; i++) {
        const T = lerp(120, 12, ease(p));
        const swing = 0.2 + 0.9 * vigour(T);
        dot(ctx, F.x(xL + sw * (0.35 + i * 0.3) + Math.sin(clock * 11 + i * 2) * swing), F.y(top + bh / 2 + Math.cos(clock * 12 + i) * swing), F.len(1.1), tempInk(T), 1);
      }
      // Large cold valve: 16 cold dots barely warming.
      for (let i = 0; i < 16; i++) {
        const gx = i % 4; const gy = Math.floor(i / 4);
        const T = lerp(2, 12, ease(clamp(p * 1.4 - (gx / 4) * 0.6, 0, 1)));
        const swing = 0.1 + 0.4 * vigour(T);
        dot(ctx, F.x(xR + bw * ((gx + 0.5) / 4) + Math.sin(clock * 7 + i) * swing), F.y(top + bh * ((gy + 0.5) / 4) + Math.cos(clock * 8 + i) * swing), F.len(1.0), tempInk(T), 1);
      }
      return;
    }
    const cw = LEAD_MEET.cw(w); const gap = LEAD_MEET.gap * (1 - k);
    for (const side of [0, 1]) {
      const x0 = side === 0 ? w / 2 - gap / 2 - cw : w / 2 + gap / 2;
      box(x0, top, cw, bh);
      for (let i = 0; i < 12; i++) {
        const gx = i % 4; const gy = Math.floor(i / 4);
        const u = (gx + 0.5) / 4;
        const d = side === 0 ? 1 - u : u;
        const T = lerp(side === 0 ? 90 : 5, 47.5, ease(clamp(p * (1 + SPREAD) - d * SPREAD, 0, 1)));
        const swing = 0.15 + 0.85 * vigour(T);
        dot(ctx, F.x(x0 + cw * u + Math.sin(clock * 8 + i * 1.7 + side) * swing), F.y(top + bh * ((gy + 0.5) / 3) + Math.cos(clock * 9.1 + i + side * 2) * swing), F.len(1.05), tempInk(T), 1);
      }
    }
    return;
  }
  if (scene === 'heater') {
    // Water and Iron side by side over the same heater so the student sees both substances to compare.
    const period = 9; const t = clock % period;
    const p = clamp(t / 7, 0, 1);
    const y0 = top; const y1 = h - 7;
    const halfW = (w - 10) / 2;
    box(3, y0, halfW, y1 - y0);
    box(7 + halfW, y0, halfW, y1 - y0);
    // Water (left): wandering molecules, mild warming.
    for (let i = 0; i < 10; i++) {
      const u = tri(hash('ly', i) * 2 + clock * 0.05 * (0.7 + hash('w', i)));
      const T = lerp(20, 42, ease(clamp(p * 1.2, 0, 1)));
      const swing = 0.2 + 0.8 * vigour(T);
      const x = clamp(5 + (halfW - 4) * tri(hash('lx', i) * 2 + clock * 0.06 * (0.7 + hash('v', i))) + Math.sin(clock * 8 + i * 2.1) * swing, 4, 3 + halfW - 1);
      const y = clamp(y0 + 1.5 + (y1 - y0 - 3) * u + Math.cos(clock * 9.3 + i * 1.3) * swing, y0 + 1, y1 - 1);
      dot(ctx, F.x(x), F.y(y), F.len(0.95), tempInk(T), 1);
    }
    // Iron (right): lattice atoms over an identical heater.
    for (let i = 0; i < 9; i++) {
      const gx = i % 3; const gy = Math.floor(i / 3);
      const T = lerp(20, 62, ease(clamp(p * 1.2, 0, 1)));
      const swing = 0.2 + 0.8 * vigour(T);
      const x = 7 + halfW + halfW * ((gx + 0.5) / 3) + Math.sin(clock * 9 + i * 1.7) * swing;
      const y = y0 + (y1 - y0) * ((gy + 0.5) / 3) + Math.cos(clock * 10 + i * 2.3) * swing;
      dot(ctx, F.x(x), F.y(y), F.len(1.0), tempInk(T), 1);
    }
    for (let i = 0; i < 4; i++) ring(ctx, F.x(5 + i * ((halfW - 4) / 3)), F.y(y1 + 2.2), F.len(0.65), WARM, 1);
    for (let i = 0; i < 4; i++) ring(ctx, F.x(9 + halfW + i * ((halfW - 4) / 3)), F.y(y1 + 2.2), F.len(0.65), WARM, 1);
    return;
  }
  if (scene === 'air') {
    box(3, top, w - 6, h - top - 4.5);
    for (let i = 0; i < 8; i++) {
      const x = 6 + (w - 12) * tri(hash('ax', i) * 2 + clock * 0.16 * (0.7 + hash('v', i)));
      const y = top + 2.5 + (h - top - 9) * tri(hash('ay', i) * 2 + clock * 0.14 * (0.7 + hash('w', i)));
      const isO = i % 2 === 1;
      const c = isO ? INK('O') : INK('N');
      ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1, F.len(0.35));
      ctx.beginPath(); ctx.moveTo(F.x(x - 1.4), F.y(y)); ctx.lineTo(F.x(x + 1.4), F.y(y)); ctx.stroke();
      ctx.lineWidth = 1;
      dot(ctx, F.x(x - 1.4), F.y(y), F.len(1.05), c, 1); dot(ctx, F.x(x + 1.4), F.y(y), F.len(1.05), c, 1);
    }
    return;
  }
  if (scene === 'routes') {
    // Two paths side by side: direct 1-step (left) and 2-step via CO (right).
    const yTop = top + 3; const yMid = top + (h - top - 5) * 0.5; const yBot = h - 6;
    const xL = w * 0.26; const xR = w * 0.74;
    ctx.strokeStyle = AMBER; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(F.x(xL), F.y(yTop)); ctx.lineTo(F.x(xL), F.y(yBot)); ctx.stroke();
    ctx.strokeStyle = PHOS;
    ctx.beginPath(); ctx.moveTo(F.x(xR), F.y(yTop)); ctx.lineTo(F.x(xR), F.y(yMid)); ctx.lineTo(F.x(xR), F.y(yBot)); ctx.stroke();
    ctx.lineWidth = 1;
    const t = (clock % 4) / 4;
    dot(ctx, F.x(xL), F.y(lerp(yTop, yBot, ease(t))), F.len(1.1), AMBER, 1);
    const ry = t < 0.5 ? lerp(yTop, yMid, ease(t * 2)) : lerp(yMid, yBot, ease((t - 0.5) * 2));
    dot(ctx, F.x(xR), F.y(ry), F.len(1.1), PHOS, 1);
    return;
  }
  if (scene === 'shut') {
    box(3, top, w - 6, h - top - 4.5);
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(F.x(w / 2), F.y(top)); ctx.lineTo(F.x(w / 2), F.y(h - 4.5)); ctx.stroke(); ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) dot(ctx, F.x(5.5 + (w / 2 - 9) * tri(hash('sx', i) * 2 + clock * 0.35 * (0.7 + hash('v', i)))), F.y(top + 2.5 + (h - top - 9.5) * tri(hash('sy', i) * 2 + clock * 0.3 * (0.7 + hash('w', i)))), F.len(1.25), PHOS, 1);
    return;
  }
  if (scene === 'salt') {
    box(3, top, w - 6, h - top - 4.5);
    for (let i = 0; i < 12; i++) {
      const gx = i % 4; const gy = Math.floor(i / 4);
      dot(ctx, F.x(w / 2 - 6 + gx * 4 + Math.sin(clock * 3 + i) * 0.18), F.y(h - 9.5 - gy * 3.1 + Math.cos(clock * 3 + i) * 0.18), F.len(1.1), (gx + gy) % 2 ? '#9fa4c0' : '#c9b66a', 1);
    }
    for (let i = 0; i < 14; i++) dot(ctx, F.x(5 + (w - 10) * tri(hash('wx', i) * 2 + clock * 0.14 * (0.7 + hash('v', i)))), F.y(top + 2 + (h - top - 16) * tri(hash('wy', i) * 2 + clock * 0.12 * (0.7 + hash('w', i)))), F.len(0.85), COLD, 0.9);
    return;
  }
  if (scene === 'bond') {
    const y = top + (h - top - 4) / 2;
    const stretch = ease(tri(clock * 0.35)) * 7;
    const half = 4.5 + stretch;
    ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1.2, F.len(0.65 * (1 - stretch / 10)));
    ctx.beginPath(); ctx.moveTo(F.x(w / 2 - half), F.y(y)); ctx.lineTo(F.x(w / 2 + half), F.y(y)); ctx.stroke(); ctx.lineWidth = 1;
    dot(ctx, F.x(w / 2 - half), F.y(y), F.len(2.4), INK('H'), 1); dot(ctx, F.x(w / 2 + half), F.y(y), F.len(2.4), INK('H'), 1);
  }
}

/* ------------------------------------------------------------------
   THE ENERGY DIAGRAM, THE FREE-ENERGY LINE, THE STACK
   ------------------------------------------------------------------ */

function paintShelvesMotion(ctx, f, state, b) {
  const F = frameOf(b);
  const r = shelvesRead(state, f.id, true);
  const p = f.props;
  const clock = b.clock || 0;
  const top = contentTopOf(f);
  const x0 = 2; const w = f.size.w - 4;
  const y0 = top + 1; const h = f.size.h - top - 10;
  const scale = p.scale || Math.max(Math.abs(shelvesRead(state, f.id).dH), 1);
  const shownDH = glideHand(`${b.scope || ''}shelf:${f.id}`, clock, 0, r.dH, gliding(f, 'after') != null);
  const mid = y0 + h * 0.5;
  const dy = clamp(shownDH / (scale * 2.2), -0.42, 0.42) * h;
  let ya = mid + dy * 0.5; let yb = mid - dy * 0.5; let yp = null;
  const lv = p.levels;
  if (lv) {
    const lo = Math.min(lv.r, lv.p); const span = Math.max(lv.peak - lo, 1);
    const yOf = L => y0 + h * 0.92 - ((L - lo) / span) * h * 0.78;
    ya = yOf(lv.r); yb = yOf(lv.p); yp = yOf(lv.peak);
  }
  const bw = w * 0.34;
  const xa = x0 + w * 0.03 + bw; const xb = x0 + w * 0.97 - bw;
  // The marble: it waits on the left shelf, climbs the barrier (or the step), and rests on the right shelf, then goes back.
  const period = 5.2;
  const t = (clock % period) / period;
  const u = t < 0.15 ? 0 : t < 0.7 ? (t - 0.15) / 0.55 : 1;
  const e = ease(u);
  const xq = lerp(xa, xb, e);
  const base = lerp(ya, yb, e);
  const yq = yp == null ? base : (1 - e) * (1 - e) * ya + 2 * (1 - e) * e * (2 * yp - (ya + yb) / 2) + e * e * yb;
  dot(ctx, F.x(xq), F.y(yq) - F.len(0.9), F.len(0.9), AMBER, 1);
}

function paintPlotMotion(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = plotRead(state, f.id, true);
  const clock = b.clock || 0;
  const top = contentTopOf(f);
  const totalW = f.size.w - 10;
  const px = 6; const pw = p.bars ? totalW * 0.56 : totalW; const py = top + 1; const ph = f.size.h - top - 12;
  const Tmin = p.Ts[0]; const Tmax = p.Ts[p.Ts.length - 1];
  const dGat = T => p.dH - (T * p.dS) / 1000;
  const lo = Math.min(dGat(Tmin), dGat(Tmax), 0); const hi = Math.max(dGat(Tmin), dGat(Tmax), 0);
  const span = Math.max(1e-6, hi - lo) * 1.1;
  const X = T => px + ((T - Tmin) / (Tmax - Tmin)) * pw;
  const Yv = v => py + ph - ((v - lo + (hi - lo) * 0.05) / span) * ph;
  const T = glideHand(`${b.scope || ''}plot:${f.id}`, clock, Tmin, r.T, gliding(f, 'temp') != null);
  const ball = { x: X(T), y: Yv(dGat(T)) };
  // The ball sits on the line; it rocks a little, and its colour says the side of zero it is on.
  const side = dGat(T) < 0 ? PHOS : WARM;
  const rock = Math.sin(clock * 3) * 0.5;
  dot(ctx, F.x(ball.x + rock), F.y(ball.y) - F.len(1.0), F.len(1.1), side, 1);
}

function paintStackMotion(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const cards = stackRead(state, f.id).cards;
  if (!cards.length) return;
  // Every species on a card is a dot: the left of the arrow drifts right, the right of the arrow drifts left, and where a species stands on
  // both sides the pair meets and goes (the cancelling the printed sum shows).
  const left = {}; const right = {};
  for (const c of cards) {
    const flipped = Boolean(c.props.flipped); const sc = c.props.scale || 1;
    for (const [n, s] of c.props.lhs) (flipped ? right : left)[s] = ((flipped ? right : left)[s] || 0) + n * sc;
    for (const [n, s] of c.props.rhs) (flipped ? left : right)[s] = ((flipped ? left : right)[s] || 0) + n * sc;
  }
  const species = [...new Set([...Object.keys(left), ...Object.keys(right)])].slice(0, 6);
  const y0 = f.size.h - 7.4;
  species.forEach((s, i) => {
    const n = Math.min(3, Math.ceil(Math.max(left[s] || 0, right[s] || 0)));
    const both = left[s] && right[s];
    const col = INK(atomsOf(s)[0] || '');
    for (let k = 0; k < n; k++) {
      const cx = 3 + i * 5.2;
      const ph = (clock * 0.5 + k * 0.3 + i * 0.1) % 1;
      const xa = cx + 0.0; const ya = y0 - 1 - k * 1.5;
      if (both) {
        dot(ctx, F.x(xa - 1 + ph * 1), F.y(ya), F.len(0.8), col, 1 - ph);
        dot(ctx, F.x(xa + 1 - ph * 1), F.y(ya), F.len(0.8), col, 1 - ph);
      } else dot(ctx, F.x(xa + Math.sin(clock * 2 + k + i) * 0.4), F.y(ya), F.len(0.8), col, 1);
    }
  });
}

/* ------------------------------------------------------------------
   THE ENTRY POINTS
   ------------------------------------------------------------------ */

/** The moving part of a fixture's picture, drawn over the plate's own: circles and rings only, so it can be stood up in space at 3D On. */
export function paintMotion(ctx, f, state, b) {
  if (f.kind === 'cup') paintCupMotion(ctx, f, state, b);
  else if (f.kind === 'lattice') paintLattice(ctx, f, state, b);
  else if (f.kind === 'rxn') paintRxn(ctx, f, state, b);
  else if (f.kind === 'curve') paintCurve(ctx, f, state, b);
  else if (f.kind === 'lead') paintLead(ctx, f, state, b);
}

/** Does this fixture carry a moving model? */
export const isLive = f => MOTION_KINDS.has(f.kind);

/** A shake's flight: where the beads of a chamber are `clock` seconds after the shake, from the cells of the one before to the cells of this. */
export function chamberFlight(key, clock, shakes, f) {
  const k = shakes.length;
  const to = shakes[k - 1] || [];
  const from = shakes[k - 2] || to;
  const m = memory.get(key);
  if (!m || m.k !== k) memory.set(key, { k, t0: clock, from: 0, target: 0 });
  const t0 = memory.get(key).t0;
  return { from, to, u: ease((clock - t0) / 0.9), settled: clock - t0 > 0.9, f };
}
export { shakesOf, seededRng };
