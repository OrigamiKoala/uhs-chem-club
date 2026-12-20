/**
 * kits/rate-steps-data.js — the two-step mechanisms of Quicklight's step viewer, as keyframes, and the scene at any moment (`stepScene`).
 *
 * Pure data and pure functions (no three.js, no DOM): the step viewer (`rate-steps.js`) draws them on the bench, and the quest debrief
 * replays the same collisions (`ui/quicklight-anims.js` 'steps-sum').
 */

export const ATOM_INK = { N: '#6f8fb0', O: '#c0584a', C: '#4f4a43', Cl: '#7fa35a' };
export const ATOM_R = { N: 0.5, O: 0.46, C: 0.5, Cl: 0.62 };
export const LOOP = 12;
const SUB = '₀₁₂₃₄₅₆₇₈₉';

/* ------------------------------------------------------------------ the mechanisms, as keyframes */

const at = (c, offs) => offs.map(([dx, dy]) => [c[0] + dx, c[1] + dy]);
/** Lay out molecules: [[ids], centre, offsets] → { id: [x, y] }. */
const lay = (...mols) => Object.fromEntries(mols.flatMap(([ids, c, offs]) => at(c, offs).map((p, i) => [ids[i], p])));

const NO2_L = [[0, 0], [-1.0, 0.58], [1.0, 0.58]];
const NO2_R = [[0, 0], [0, -1.15], [1.0, 0.58]];
const NO3 = [[0, 0], [0, -1.15], [1.0, 0.58], [-1.0, 0.58]];
const NO2_A = [[0, 0], [0, -1.15], [-1.0, 0.58]];
const DI = d => [[0, 0], [d, 0]];
const O3 = [[0, 0], [-1.0, 0.58], [1.0, 0.58]];

/**
 * Each mechanism: atoms (id → element), the two equations, and keyframes { t, pos, bonds, partial, step } (a frame holds until the next;
 * positions ease between frames). `partial`: bonds drawn dashed while an atom moves (the old and the new).
 */
export const MECHS = {
  no2co: {
    atoms: { N1: 'N', O1: 'O', O2: 'O', N2: 'N', O3: 'O', O4: 'O', C: 'C', O5: 'O' },
    steps: ['Step 1: NO₂ + NO₂ → NO₃ + NO', 'Step 2: NO₃ + CO → NO₂ + CO₂'],
    frames: [
      { t: 0, step: 1, pos: lay([['N1', 'O1', 'O2'], [-8, 0], NO2_L], [['N2', 'O3', 'O4'], [7, 0], NO2_R], [['C', 'O5'], [17, 0.58], DI(1.15)]) },
      { t: 1.4, step: 1, pos: lay([['N1', 'O1', 'O2'], [-1.6, 0], NO2_L], [['N2', 'O3', 'O4'], [1.6, 0], NO2_R], [['C', 'O5'], [17, 0.58], DI(1.15)]) },
      { t: 2.2, step: 1, move: 'O2', from: 'N1', to: 'N2', pos: lay([['N1', 'O1'], [-1.6, 0], NO2_L.slice(0, 2)], [['N2', 'O3', 'O4', 'O2'], [1.6, 0], NO3], [['C', 'O5'], [17, 0.58], DI(1.15)]) },
      { t: 3.6, step: 2, pos: lay([['N1', 'O1'], [-8.6, 2.6], NO2_L.slice(0, 2)], [['N2', 'O3', 'O4', 'O2'], [-2.0, 0], NO3], [['C', 'O5'], [8.5, 0.58], DI(1.15)]) },
      { t: 5.0, step: 2, pos: lay([['N1', 'O1'], [-8.6, 2.6], NO2_L.slice(0, 2)], [['N2', 'O3', 'O4', 'O2'], [-2.0, 0], NO3], [['C', 'O5'], [1.35, 0.58], DI(1.15)]) },
      { t: 5.8, step: 2, move: 'O4', from: 'N2', to: 'C', pos: lay([['N1', 'O1'], [-8.6, 2.6], NO2_L.slice(0, 2)], [['N2', 'O3', 'O2'], [-2.0, 0], NO2_A], [['O4', 'C', 'O5'], [1.35, 0.58], [[-1.15, 0], [0, 0], [1.15, 0]]]) },
      { t: 7.4, step: 0, pos: lay([['N1', 'O1'], [-8.6, 2.6], NO2_L.slice(0, 2)], [['N2', 'O3', 'O2'], [-4.5, -1.2], NO2_A], [['O4', 'C', 'O5'], [6.8, 1.4], [[-1.15, 0], [0, 0], [1.15, 0]]]) }
    ]
  },
  clo3: {
    atoms: { Cl: 'Cl', Oa: 'O', Ob: 'O', Oc: 'O', Od: 'O' },
    steps: ['Step 1: Cl + O₃ → ClO + O₂', 'Step 2: ClO + O → Cl + O₂'],
    frames: [
      { t: 0, step: 1, pos: lay([['Cl'], [-8, 0.58], [[0, 0]]], [['Ob', 'Oa', 'Oc'], [7, 0], O3], [['Od'], [17, 0.58], [[0, 0]]]) },
      { t: 1.4, step: 1, pos: lay([['Cl'], [-1.8, 0.58], [[0, 0]]], [['Ob', 'Oa', 'Oc'], [1.6, 0], O3], [['Od'], [17, 0.58], [[0, 0]]]) },
      { t: 2.2, step: 1, move: 'Oa', from: 'Ob', to: 'Cl', pos: lay([['Cl', 'Oa'], [-1.8, 0.58], DI(1.2)], [['Ob', 'Oc'], [1.6, 0], [[0, 0], [1.0, 0.58]]], [['Od'], [17, 0.58], [[0, 0]]]) },
      { t: 3.6, step: 2, pos: lay([['Cl', 'Oa'], [-2.4, 0.58], DI(1.2)], [['Ob', 'Oc'], [7.6, -2.4], [[0, 0], [1.0, 0.58]]], [['Od'], [8.5, 0.58], [[0, 0]]]) },
      { t: 5.0, step: 2, pos: lay([['Cl', 'Oa'], [-2.4, 0.58], DI(1.2)], [['Ob', 'Oc'], [7.6, -2.4], [[0, 0], [1.0, 0.58]]], [['Od'], [1.2, 0.58], [[0, 0]]]) },
      { t: 5.8, step: 2, move: 'Oa', from: 'Cl', to: 'Od', pos: lay([['Cl'], [-2.4, 0.58], [[0, 0]]], [['Oa', 'Od'], [0, 0.58], DI(1.2)], [['Ob', 'Oc'], [7.6, -2.4], [[0, 0], [1.0, 0.58]]]) },
      { t: 7.4, step: 0, pos: lay([['Cl'], [-6.5, -1.4], [[0, 0]]], [['Oa', 'Od'], [5.5, 2.6], DI(1.2)], [['Ob', 'Oc'], [7.6, -2.4], [[0, 0], [1.0, 0.58]]]) }
    ]
  }
};

/** The bonds in a layout: every pair of atoms closer than a bond (O–O counts only between O atoms placed as a molecule). */
function bondsOf(mech, pos) {
  const ids = Object.keys(mech.atoms);
  const out = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = pos[ids[i]]; const b = pos[ids[j]];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.32) out.push([ids[i], ids[j]]);
  }
  return out;
}

/** A formula from the elements of one group of joined atoms: N, C or Cl first, then O, with subscripts. */
export function formulaOf(els) {
  const n = {}; for (const e of els) n[e] = (n[e] || 0) + 1;
  const order = ['N', 'C', 'Cl', 'O'].filter(e => n[e]);
  return order.map(e => e + (n[e] > 1 ? String(n[e]).replace(/\d/g, d => SUB[d]) : '')).join('');
}

const ease = u => u * u * (3 - 2 * u);

/**
 * The scene at time t: atoms [{ id, el, x, y, r }], bonds [[i, j, dashed]], labels [{ text, x, y }] (one per joined group, none on a
 * group an atom is moving into or out of), the step lit (1, 2 or 0), and `fade` (0..1, atoms shrink to nothing at the loop's end).
 */
export function stepScene(key, t) {
  const mech = MECHS[key];
  const u = ((t % LOOP) + LOOP) % LOOP;
  const F = mech.frames;
  let k = F.length - 1;
  for (let i = 0; i < F.length - 1; i++) if (u < F[i + 1].t) { k = i; break; }
  const a = F[k]; const b = F[Math.min(k + 1, F.length - 1)];
  const p = b === a ? 1 : ease(Math.min(1, (u - a.t) / (b.t - a.t)));
  const pos = {};
  for (const id of Object.keys(mech.atoms)) {
    const A = a.pos[id]; const B = b.pos[id];
    pos[id] = [A[0] + (B[0] - A[0]) * p, A[1] + (B[1] - A[1]) * p];
  }
  const fade = u > LOOP - 0.8 ? (LOOP - u) / 0.8 : u < 0.4 ? u / 0.4 : 1;
  const ids = Object.keys(mech.atoms);
  const index = Object.fromEntries(ids.map((id, i) => [id, i]));
  // While an atom moves (the frame we are heading into names it), its old and new bonds are dashed and it belongs to no labelled group.
  const moving = b !== a && b.move ? b : null;
  const bonds = bondsOf(mech, pos).filter(([x, y]) => !(moving && (x === moving.move || y === moving.move))).map(([x, y]) => [index[x], index[y], false]);
  if (moving) bonds.push([index[moving.move], index[moving.from], true], [index[moving.move], index[moving.to], true]);
  // Groups of joined atoms (full bonds only), labelled below their lowest atom.
  const parent = ids.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (const [x, y, dash] of bonds) if (!dash) parent[find(x)] = find(y);
  const groups = new Map();
  ids.forEach((id, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
  const busy = moving ? new Set([index[moving.move], find(index[moving.from]), find(index[moving.to])]) : new Set();
  const labels = [];
  for (const [root, members] of groups) {
    if (busy.has(root) || (moving && members.includes(index[moving.move]))) continue;
    const xs = members.map(i => pos[ids[i]][0]); const ys = members.map(i => pos[ids[i]][1]);
    labels.push({ text: formulaOf(members.map(i => mech.atoms[ids[i]])), x: xs.reduce((s, v) => s + v, 0) / xs.length, y: Math.max(...ys) + 1.25 });
  }
  const atoms = ids.map(id => ({ id, el: mech.atoms[id], x: pos[id][0], y: pos[id][1], r: ATOM_R[mech.atoms[id]] * fade }));
  return { atoms, bonds, labels, step: moving ? b.step : a.step, fade };
}
