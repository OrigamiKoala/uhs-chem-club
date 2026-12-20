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
import { say, frameOf, ceText } from './matter-draw.js';
import { addTourText } from '../tour.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

import { ATOM_INK, ATOM_R, LOOP, MECHS, stepScene } from './rate-steps-data.js';

export { ATOM_INK, ATOM_R, LOOP, MECHS, stepScene, formulaOf } from './rate-steps-data.js';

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
  mech.steps.forEach((line, i) => say(ctx, line.replace(/^(Step \d+: )(.*)$/, (m, a, eq) => a + ceText(eq)), F.x(2), F.y(6.6 + i * 3.4), F.size(2.2, 6.4), { align: 'left', color: S.step === i + 1 ? TEXT : DIM, weight: S.step === i + 1 ? 700 : 500, maxW: F.len(f.size.w - 4) }));
  const W = stepsBox(f);
  ctx.fillStyle = '#16140f'; ctx.fillRect(F.x(W.x), F.y(W.y), F.len(W.w), F.len(W.h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(W.x)) + 0.5, Math.round(F.y(W.y)) + 0.5, Math.round(F.len(W.w)), Math.round(F.len(W.h)));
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
  const texts = new Set();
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
  // The plate behind the atoms lights the step on the table's clock (`getClock`), so the atoms run on the same clock.
  const now = () => (c.getClock ? c.getClock() : clock);
  const place = () => {
    const S = stepScene(f.props.mech, now());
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
