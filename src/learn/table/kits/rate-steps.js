/**
 * kits/rate-steps.js — the step viewer, registered on the rate kit (`rate-registry.js`). Quicklight's `q5-steps` 2 and `q6-shortcut` 4.
 *
 * A two-step mechanism played as collisions, atom by atom, on a loop: the two particles of step 1 meet and one atom moves across (its old
 * and new bonds drawn dashed while it moves); the products part; the particle that step 2 needs meets the one that is left, and an atom
 * moves again. Every bond and every formula label is worked out from which atoms are joined at that moment, so a species is labelled for
 * exactly as long as its atoms are together, and the picture never says which species is which kind (intermediate, catalyst): that is the
 * stage's question. The step being played is lit in the list over the window.
 *
 * Positions are a pure function of the clock (`stepScene`). The flat picture draws atoms, bonds and labels at 3D Off; at 3D On the atoms
 * and bonds stand up as balls and rods with the labels as small plates over them (`dressSteps`), all from the same scene.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './rate-registry.js';
import { say, frameOf } from './matter-draw.js';
import { addTourText } from '../tour.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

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
      { t: 0, step: 1, pos: lay([['N1', 'O1', 'O2'], [-8, 0], NO2_L], [['N2', 'O3', 'O4'], [7, 0], NO2_R], [['C', 'O5'], [14, 0.58], DI(1.15)]) },
      { t: 1.4, step: 1, pos: lay([['N1', 'O1', 'O2'], [-1.6, 0], NO2_L], [['N2', 'O3', 'O4'], [1.6, 0], NO2_R], [['C', 'O5'], [14, 0.58], DI(1.15)]) },
      { t: 2.2, step: 1, move: 'O2', from: 'N1', to: 'N2', pos: lay([['N1', 'O1'], [-1.6, 0], NO2_L.slice(0, 2)], [['N2', 'O3', 'O4', 'O2'], [1.6, 0], NO3], [['C', 'O5'], [14, 0.58], DI(1.15)]) },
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
      { t: 0, step: 1, pos: lay([['Cl'], [-8, 0.58], [[0, 0]]], [['Ob', 'Oa', 'Oc'], [7, 0], O3], [['Od'], [14, 0.58], [[0, 0]]]) },
      { t: 1.4, step: 1, pos: lay([['Cl'], [-1.8, 0.58], [[0, 0]]], [['Ob', 'Oa', 'Oc'], [1.6, 0], O3], [['Od'], [14, 0.58], [[0, 0]]]) },
      { t: 2.2, step: 1, move: 'Oa', from: 'Ob', to: 'Cl', pos: lay([['Cl', 'Oa'], [-1.8, 0.58], DI(1.2)], [['Ob', 'Oc'], [1.6, 0], [[0, 0], [1.0, 0.58]]], [['Od'], [14, 0.58], [[0, 0]]]) },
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
  if (moving) {
    const m = pos[moving.move];
    labels.push({ text: 'atom moving', x: m[0], y: m[1] + 1.9, dim: true });
  }
  const atoms = ids.map(id => ({ id, el: mech.atoms[id], x: pos[id][0], y: pos[id][1], r: ATOM_R[mech.atoms[id]] * fade }));
  return { atoms, bonds, labels, step: moving ? b.step : a.step, fade };
}

/* ------------------------------------------------------------------ the fixture */

const HEAD = 13.6;
/** The window in table units from the fixture's corner, and the scale of one molecule unit. */
export function stepsBox(f) {
  const w = f.size.w - 4; const h = f.size.h - HEAD - 2;
  return { x: 2, y: HEAD, w, h, u: Math.min(w / 25, h / 9.5), cx: 2 + w / 2, cy: HEAD + h / 2 };
}

function paintSteps(ctx, f, state, b) {
  const F = frameOf(b);
  const mech = MECHS[f.props.mech];
  const S = stepScene(f.props.mech, b.clock || 0);
  mech.steps.forEach((line, i) => say(ctx, line, F.x(2), F.y(6.6 + i * 3.4), F.size(2.2, 6.4), { align: 'left', color: S.step === i + 1 ? TEXT : DIM, weight: S.step === i + 1 ? 700 : 500, maxW: F.len(f.size.w - 4) }));
  const W = stepsBox(f);
  ctx.fillStyle = '#16140f'; ctx.fillRect(F.x(W.x), F.y(W.y), F.len(W.w), F.len(W.h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(W.x)) + 0.5, Math.round(F.y(W.y)) + 0.5, Math.round(F.len(W.w)), Math.round(F.len(W.h)));
  say(ctx, 'Played slowly on a loop; atoms drawn flat.', F.x(f.size.w - 2), F.y(f.size.h - 0.6), F.size(1.7, 5.2), { align: 'right', color: DIM });
  // At 3D On the atoms, bonds and labels stand up over the window (`dressSteps`); the plate keeps the steps and the frame.
  if (b.bodies) return;
  const X = x => F.x(W.cx + x * W.u); const Y = y => F.y(W.cy + y * W.u);
  const inside = a => Math.abs(a.x) * W.u < W.w / 2 - 0.4 && Math.abs(a.y) * W.u < W.h / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(F.x(W.x), F.y(W.y), F.len(W.w), F.len(W.h)); ctx.clip();
  for (const [i, j, dash] of S.bonds) {
    const A = S.atoms[i]; const B = S.atoms[j];
    ctx.strokeStyle = dash ? DUST : '#bdb5a6'; ctx.lineWidth = Math.max(1.2, F.len(W.u * 0.2));
    ctx.setLineDash(dash ? [3, 3] : []);
    ctx.beginPath(); ctx.moveTo(X(A.x), Y(A.y)); ctx.lineTo(X(B.x), Y(B.y)); ctx.stroke();
  }
  ctx.setLineDash([]); ctx.lineWidth = 1;
  for (const a of S.atoms) {
    if (a.r <= 0.01 || !inside(a)) continue;
    ctx.fillStyle = ATOM_INK[a.el]; ctx.beginPath(); ctx.arc(X(a.x), Y(a.y), Math.max(1.5, F.len(a.r * W.u)), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
  }
  ctx.restore();
  for (const l of S.labels) {
    if (Math.abs(l.x) * W.u > W.w / 2 - 2 || l.y * W.u > W.h / 2 + 1) continue;
    say(ctx, l.text, X(l.x), Y(Math.min(l.y, W.h / 2 / W.u - 0.4)), F.size(l.dim ? 1.8 : 2.4, 6.4), { color: l.dim ? DIM : TEXT, weight: l.dim ? 500 : 700 });
  }
}

/* ------------------------------------------------------------------ 3D */

const tmp = new THREE.Object3D();
const UP = new THREE.Vector3(0, 1, 0);

function labelTexture(text, own) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  const x = sharpCanvas(cv, 256, 96);
  if (!x) return null;
  x.fillStyle = 'rgba(20,18,14,0.92)'; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = '#6b665c'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 92);
  x.font = `700 ${text.length > 6 ? 40 : 56}px Quantico, "JetBrains Mono", monospace`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f0eae0';
  x.fillText(text, 128, 50, 236);
  const tex = own(new THREE.CanvasTexture(cv));
  tex.anisotropy = TEXT_ANISO;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function dressSteps(f, state, c) {
  const { scale: s, toPlate, box, own } = c;
  const group = new THREE.Group();
  group.name = 'rate-steps';
  const mech = MECHS[f.props.mech];
  const W = stepsBox(f);
  const n = Object.keys(mech.atoms).length;
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), own(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.06 })), n);
  balls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const col = new THREE.Color();
  Object.values(mech.atoms).forEach((el, i) => balls.setColorAt(i, col.set(ATOM_INK[el])));
  balls.castShadow = true; balls.frustumCulled = false;
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), own(new THREE.MeshStandardMaterial({ color: '#bdb5a6', roughness: 0.5 })), n * 2);
  const ghost = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), own(new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.6, transparent: true, opacity: 0.45 })), 4);
  rods.frustumCulled = false; ghost.frustumCulled = false;
  group.add(balls, rods, ghost);
  // The labels: one plate per formula the mechanism can show, pooled and moved over the group they name.
  const texts = new Set(['atom moving']);
  for (let t = 0; t < LOOP; t += 0.1) for (const l of stepScene(f.props.mech, t).labels) texts.add(l.text);
  const plates = new Map();
  for (const text of texts) {
    const tex = labelTexture(text, own);
    const pool = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.375), own(new THREE.MeshBasicMaterial({ map: tex, color: tex ? '#ffffff' : '#2a2620', transparent: true, depthWrite: false })));
      m.rotation.x = -Math.PI / 2; m.visible = false; group.add(m); return m;
    });
    plates.set(text, pool);
  }
  const U = W.u * s;
  const lift = c.ground + 0.012;
  const world = (x, y, hgt) => { const q = toPlate({ x: box.x0 + W.cx + x * W.u, y: box.y0 + W.cy + y * W.u }); return new THREE.Vector3(q.x, hgt, q.z); };
  const inside = a => Math.abs(a.x) * W.u < W.w / 2 - 0.4 && Math.abs(a.y) * W.u < W.h / 2;
  let clock = 0;
  const place = () => {
    const S = stepScene(f.props.mech, clock);
    const P = S.atoms.map(a => world(a.x, a.y, lift + ATOM_R[a.el] * U));
    S.atoms.forEach((a, i) => {
      tmp.position.copy(P[i]); tmp.quaternion.identity();
      tmp.scale.setScalar(inside(a) ? Math.max(1e-5, a.r * U) : 1e-5);
      tmp.updateMatrix(); balls.setMatrixAt(i, tmp.matrix);
    });
    let nr = 0; let ng = 0;
    for (const [i, j, dash] of S.bonds) {
      if (!inside(S.atoms[i]) || !inside(S.atoms[j]) || S.fade < 0.99) continue;
      const d = P[j].clone().sub(P[i]);
      tmp.position.copy(P[i]).addScaledVector(d, 0.5);
      tmp.quaternion.setFromUnitVectors(UP, d.clone().normalize());
      tmp.scale.set(U * (dash ? 0.08 : 0.13), d.length(), U * (dash ? 0.08 : 0.13)); tmp.updateMatrix();
      if (dash) ghost.setMatrixAt(ng++, tmp.matrix); else rods.setMatrixAt(nr++, tmp.matrix);
    }
    rods.count = nr; ghost.count = ng;
    balls.instanceMatrix.needsUpdate = true; rods.instanceMatrix.needsUpdate = true; ghost.instanceMatrix.needsUpdate = true;
    for (const pool of plates.values()) for (const m of pool) m.visible = false;
    const used = new Map();
    for (const l of S.labels) {
      if (Math.abs(l.x) * W.u > W.w / 2 - 2 || l.y * W.u > W.h / 2 + 1 || S.fade < 0.99) continue;
      const k = used.get(l.text) || 0; used.set(l.text, k + 1);
      const m = plates.get(l.text)?.[k];
      if (!m) continue;
      const w = U * (l.dim ? 2.6 : 2.2);
      m.scale.set(w, w, 1);
      m.position.copy(world(l.x, Math.min(l.y, W.h / 2 / W.u - 0.4), lift + 0.002));
      m.visible = true;
    }
  };
  place();
  group.userData.sync = () => place();
  group.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return group;
}

registerFixture('stepview', { paint: paintSteps, dress3d: dressSteps, live: () => true });

/** A step viewer for mechanism `mech` ('no2co' or 'clo3'). */
export function stepsFixture(id, at, { mech, w = 92, h = 48, title = 'Step viewer' } = {}) {
  return {
    id, kind: 'stepview', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: { x: { min: 0, max: 1, step: 1, value: 0, label: 'View' } },
    props: { hidden: ['x'], backdrop: true, mech }
  };
}

addTourText({
  'rate:stepview': {
    title: 'Step viewer', dials: false,
    text: 'Watch which particles meet in each step and what each collision makes.'
  }
}, {});
