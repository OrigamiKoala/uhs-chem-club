/**
 * kits/heat-rxn.js — a reaction played atom by atom, as one pure plan both the flat bench (`heat-motion.js`) and the 3D glass
 * (`heat-solids.js` `buildRxn3d`) draw from, so the two tiers show the same events at the same moments.
 *
 * THE EVENTS. Every bond in the reactants breaks, one after another; the atoms travel to their places in the products; every product bond
 * forms, one after another (the bond-enthalpy picture the q4 ledger sums). Atoms are matched element by element, so the O of a water
 * molecule is an O that came from an O₂.
 *
 * WHERE THE ENERGY GOES (`bath: true`). Under the molecules stands a row of water molecules, one for each bond. A bond breaks when its
 * water molecule strikes it: the bond's atoms are knocked apart and the water molecule comes away slower. A bond forms when its atoms
 * snap together: the new molecule recoils into its water molecule, which comes away faster. Each change is sized by that bond's
 * enthalpy (`BOND_ENTHALPIES`), at one scale for every reaction, so a row ends cooler or warmer overall as broken − formed says. Energy is
 * never drawn as a thing that flies: it passes only where two particles touch.
 *
 * Pure: no DOM, no THREE.
 */

import { moleculesOf, bondEnthalpy } from './heat-mols.js';

/** Seconds: the reactants quiver, the bonds break, the atoms travel, the bonds form, the products rest. */
export const RXN_T = Object.freeze({ quiver: 1.0, breaks: 2.4, travel: 1.2, forms: 2.4, rest: 1.6 });
export const RXN_PERIOD = RXN_T.quiver + RXN_T.breaks + RXN_T.travel + RXN_T.forms + RXN_T.rest;
const T_BREAK0 = RXN_T.quiver;
const T_TRAVEL0 = T_BREAK0 + RXN_T.breaks;
const T_FORM0 = T_TRAVEL0 + RXN_T.travel;
const T_REST0 = T_FORM0 + RXN_T.forms;

/** The water's temperature, °C, before any bond is touched, and how far one kJ/mol of bond moves one water molecule. */
export const BATH_T0 = 25;
export const DEG_PER_KJ = 1 / 12;
/** How high the row of water stands, in units, under the molecules. */
export const BATH_H = 6;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

/** Lay one side's molecules on a grid in the box [x0, x1] × [y0, y1]; returns each atom's place. */
function laySide(mols, x0, x1, y0, y1) {
  const n = mols.length;
  const W = x1 - x0; const H = y1 - y0;
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * (W / Math.max(1, H)))));
  const rows = Math.ceil(n / cols);
  const cw = W / cols; const ch = H / rows;
  // One bond length for the whole side, so the biggest molecule fits its cell.
  let span = 1;
  for (const m of mols) {
    const xs = m.mol.xy.map(p => p[0]); const ys = m.mol.xy.map(p => p[1]);
    span = Math.max(span, Math.max(...xs) - Math.min(...xs) + 1.2, (Math.max(...ys) - Math.min(...ys) + 1.2) * (cw / ch));
  }
  const L = clamp((cw * 0.9) / span, 0.9, 3.2);
  return mols.map((m, i) => {
    const cx = x0 + ((i % cols) + 0.5) * cw;
    const cy = y0 + (Math.floor(i / cols) + 0.5) * ch;
    return { ...m, L, at: m.mol.xy.map(([dx, dy]) => [cx + dx * L, cy + dy * L]), c: [cx, cy] };
  });
}

/**
 * The plan of a reaction in a box `w` × `h` units. `atoms[i]` = { el, from, to, mol0, mol1 }; `before`/`after` = bonds as
 * { i, j, order, dH, t } where `t` is when the bond breaks (before) or forms (after); `water` = { x, y, bond, t, T1, side } when `bath`.
 */
export function rxnPlan(lhs, rhs, w, h, { bath = false } = {}) {
  const y0 = 3; const y1 = h - (bath ? BATH_H + 1.5 : 1);
  const L = laySide(moleculesOf(lhs), 2, w / 2 - 2.5, y0, y1);
  const R = laySide(moleculesOf(rhs), w / 2 + 2.5, w - 2, y0, y1);
  const atoms = [];
  L.forEach((m, mi) => m.mol.atoms.forEach((el, k) => atoms.push({ el, from: m.at[k], mol0: mi, k0: k })));
  // Product places, matched to reactant atoms of the same element in order.
  const pool = {};
  R.forEach((m, mi) => m.mol.atoms.forEach((el, k) => (pool[el] ||= []).push({ at: m.at[k], mol1: mi, k1: k })));
  const slotOf = new Map();
  for (const a of atoms) {
    const s = (pool[a.el] || []).shift();
    a.to = s ? s.at : a.from; a.mol1 = s ? s.mol1 : -1; a.k1 = s ? s.k1 : -1;
    if (s) slotOf.set(`${s.mol1}:${s.k1}`, atoms.indexOf(a));
  }
  const idx0 = new Map(atoms.map((a, i) => [`${a.mol0}:${a.k0}`, i]));
  const before = []; const after = [];
  L.forEach((m, mi) => m.mol.bonds.forEach(([a, b, order]) => {
    const i = idx0.get(`${mi}:${a}`); const j = idx0.get(`${mi}:${b}`);
    before.push({ i, j, order, dH: bondEnthalpy(m.mol.atoms[a], m.mol.atoms[b], order) });
  }));
  R.forEach((m, mi) => m.mol.bonds.forEach(([a, b, order]) => {
    const i = slotOf.get(`${mi}:${a}`); const j = slotOf.get(`${mi}:${b}`);
    if (i == null || j == null) return;
    after.push({ i, j, order, dH: bondEnthalpy(m.mol.atoms[a], m.mol.atoms[b], order) });
  }));
  before.forEach((b, k) => { b.t = T_BREAK0 + ((k + 0.7) / before.length) * RXN_T.breaks; });
  after.forEach((b, k) => { b.t = T_FORM0 + ((k + 0.7) / Math.max(1, after.length)) * RXN_T.forms; });
  const water = [];
  // The water row is only drawn when every bond has a table figure; a picture with a guessed size would mislead.
  const priced = bath && [...before, ...after].every(b => b.dH != null) && ![...L, ...R].some(m => m.mol.ionic);
  if (priced) {
    const row = (list, x0, x1, sign, side) => list.forEach((b, k) => {
      const x = x0 + ((k + 0.5) / list.length) * (x1 - x0);
      water.push({ x, y: h - BATH_H / 2 - 1, bond: b, t: b.t, side, T1: BATH_T0 + sign * b.dH * DEG_PER_KJ });
    });
    row(before, 2, w / 2 - 1.5, -1, 'broken');
    row(after, w / 2 + 1.5, w - 2, 1, 'formed');
  }
  return { atoms, before, after, water, w, h, bath: priced };
}

/** Where a bond's middle stands at time `t` (its atoms' places averaged). */
const mid = (pos, b) => [(pos[b.i][0] + pos[b.j][0]) / 2, (pos[b.i][1] + pos[b.j][1]) / 2];

/**
 * The picture at `t` seconds into the loop: atom places, each bond as { i, j, order, k } where `k` is how whole it is (0 gone, 1 whole),
 * and each water molecule's place and temperature. `heat` (−1, 0 or 1) is the reaction's sign when no row is drawn: products then leave
 * moving faster (heat out) or slower (heat in), which is what warms or cools what they touch.
 */
export function rxnFrame(plan, t, heat = 0) {
  const tt = ((t % RXN_PERIOD) + RXN_PERIOD) % RXN_PERIOD;
  const travel = ease((tt - T_TRAVEL0) / RXN_T.travel);
  // Atoms of a bond that has broken drift a little apart while they wait to travel.
  const loose = plan.atoms.map(() => [0, 0]);
  for (const b of plan.before) {
    const k = ease((tt - b.t) / 0.35) * (1 - travel);
    if (k <= 0) continue;
    const a = plan.atoms[b.i].from; const c = plan.atoms[b.j].from;
    const dx = c[0] - a[0]; const dy = c[1] - a[1]; const d = Math.hypot(dx, dy) || 1;
    loose[b.i][0] -= (dx / d) * 0.35 * k; loose[b.i][1] -= (dy / d) * 0.35 * k;
    loose[b.j][0] += (dx / d) * 0.35 * k; loose[b.j][1] += (dy / d) * 0.35 * k;
  }
  // Each atom quivers; once in a product, it quivers harder or softer as the reaction gave heat out or took it in.
  const formedShare = clamp((tt - T_FORM0) / RXN_T.forms, 0, 1);
  const swing = 0.14 * (heat < 0 ? 1 + 1.8 * formedShare : heat > 0 ? 1 - 0.6 * formedShare : 1);
  const pos = plan.atoms.map((a, i) => {
    const wob = Math.sin(t * 7 + i * 2.3) * swing; const wob2 = Math.cos(t * 8.3 + i * 1.7) * swing;
    return [lerp(a.from[0], a.to[0], travel) + loose[i][0] + wob, lerp(a.from[1], a.to[1], travel) + loose[i][1] + wob2];
  });
  const bonds = [];
  for (const b of plan.before) { const k = 1 - ease((tt - b.t) / 0.3); if (k > 0.02) bonds.push({ i: b.i, j: b.j, order: b.order, k }); }
  for (const b of plan.after) { const k = ease((tt - b.t) / 0.3); if (k > 0.02) bonds.push({ i: b.i, j: b.j, order: b.order, k }); }
  const water = plan.water.map((wm, n) => {
    // The strike: the molecule leaves its place 0.5 s before the bond's moment, touches the bond at the moment, and is back 0.6 s after.
    const go = clamp((tt - (wm.t - 0.5)) / 0.5, 0, 1); const back = clamp((tt - wm.t) / 0.6, 0, 1);
    const reach = ease(go) * (1 - ease(back));
    const target = mid(pos, wm.bond);
    const T = tt < wm.t ? BATH_T0 : wm.T1;
    const jig = 0.12 + 0.5 * clamp((T + 30) / 130, 0, 1);
    const x = lerp(wm.x, target[0], reach * 0.85) + Math.sin(t * 9 + n * 2.1) * jig;
    const y = lerp(wm.y, target[1] + 1.2, reach * 0.85) + Math.cos(t * 10.3 + n * 1.3) * jig * 0.6;
    return { x, y, T, touching: Math.abs(tt - wm.t) < 0.12, side: wm.side };
  });
  return { pos, bonds, water, tt };
}
