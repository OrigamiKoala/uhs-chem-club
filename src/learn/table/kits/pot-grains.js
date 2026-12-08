/**
 * kits/pot-grains.js — where the calcium in a limestone sample sits (Kettle, `q6-stoich` 12–13).
 *
 * A handful of a limestone sample under a lens: CaCO₃ formula units (one calcium, ringed, one carbon and three oxygens) tumbling among
 * impurity grains that hold no calcium. Beside it, one formula unit's mass as a bar: the calcium's 40.08 u of the unit's 100.09 u.
 * The picture shows only how the parts fit: every calcium atom the analysis finds came with one whole CaCO₃ unit, and the grains add mass
 * but no calcium. The share of units to grains in the handful is NOT the stage's sample (that would give the answer), and the bench says so.
 *
 * Positions are pure functions of the clock (`grainScene`), drawn flat and stood up as balls by `dressGrains`.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pot-registry.js';
import { frameOf, say } from './pot-draw.js';
import { molarMass } from '../../engine/reactdata.js';
import { addTourText } from '../tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const AMBER = PLATE_COLORS.amber;
const STEEL = PLATE_COLORS.steel;
export const INK = Object.freeze({ Ca: '#b8bdd6', C: '#4a4640', O: '#c0652b', grain: '#7d7466' });
export const R = Object.freeze({ Ca: 1.0, C: 0.55, O: 0.5, grain: 1.3 });
const UNITS = 5; const GRAINS = 5;
const h01 = (i, k) => { let a = Math.imul((i + 1) * 7919 + (k + 1) * 104729, 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };

export const lensOf = f => ({ x0: 3, y0: 7.5, x1: Math.round(f.size.w * 0.56), y1: f.size.h - 6.5 });

/** Every atom and grain at `t`: `[x, y, kind]`, the calcium atoms listed so they can be ringed. */
export function grainScene(B, t) {
  const W = B.x1 - B.x0; const H = B.y1 - B.y0;
  const parts = [];
  for (let i = 0; i < UNITS + GRAINS; i++) {
    const u = tri(h01(i, 1) * 2 + t * (0.025 + 0.02 * h01(i, 2))); const v = tri(h01(i, 3) * 2 + t * (0.02 + 0.02 * h01(i, 4)));
    const x = B.x0 + 2.6 + u * (W - 5.2); const y = B.y0 + 2.6 + v * (H - 5.2);
    if (i < UNITS) {
      const a = t * (0.5 + 0.3 * h01(i, 5)) + i;
      parts.push([x, y, 'Ca']);
      const cx = x + Math.cos(a) * 1.5; const cy = y + Math.sin(a) * 1.5;
      parts.push([cx, cy, 'C']);
      for (let k = 0; k < 3; k++) { const b = a + (k - 1) * 2.1; parts.push([cx + Math.cos(b) * 0.95, cy + Math.sin(b) * 0.95, 'O']); }
    } else parts.push([x, y, 'grain']);
  }
  return parts;
}

const dot = (ctx, F, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.1, F.len(r)), 0, Math.PI * 2); ctx.fill(); };

function paintGrains(ctx, f, state, b) {
  const F = frameOf(b);
  const B = lensOf(f);
  if (!b.bodies) {
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(B.x0), F.y(B.y0), F.len(B.x1 - B.x0), F.len(B.y1 - B.y0));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(B.x0)) + 0.5, Math.round(F.y(B.y0)) + 0.5, Math.round(F.len(B.x1 - B.x0)), Math.round(F.len(B.y1 - B.y0)));
    for (const [x, y, k] of grainScene(B, b.clock > 0 ? b.clock : 0)) {
      dot(ctx, F, x, y, R[k], INK[k]);
      if (k === 'Ca') { ctx.strokeStyle = AMBER; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), F.len(R.Ca + 0.5), 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  say(ctx, 'A HANDFUL OF LIMESTONE', F.x(B.x0), F.y(5.4), F.size(1.5, 5.2), { color: DUST, weight: 700 });
  say(ctx, 'Not your sample’s share of grains.', F.x(B.x0), F.y(f.size.h - 3.6), F.size(1.35, 5), { color: DIM, maxW: F.len(B.x1 - B.x0) });
  // One formula unit's mass, split into its calcium and the rest.
  const x0 = B.x1 + 3; const w = f.size.w - x0 - 3;
  const mCa = molarMass('Ca'); const mU = molarMass('CaCO3');
  say(ctx, 'ONE CaCO₃ UNIT', F.x(x0), F.y(B.y0 + 1.4), F.size(1.5, 5.2), { color: DUST, weight: 700 });
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x0)) + 0.5, Math.round(F.y(B.y0 + 3.4)) + 0.5, Math.round(F.len(w)), Math.round(F.len(3)));
  ctx.fillStyle = INK.Ca; ctx.fillRect(F.x(x0), F.y(B.y0 + 3.4), F.len(w * mCa / mU), F.len(3));
  ctx.fillStyle = INK.O; ctx.globalAlpha = 0.6; ctx.fillRect(F.x(x0 + w * mCa / mU), F.y(B.y0 + 3.4), F.len(w * (1 - mCa / mU)), F.len(3)); ctx.globalAlpha = 1;
  say(ctx, `Ca ${mCa.toFixed(1)} u`, F.x(x0), F.y(B.y0 + 8.4), F.size(1.4, 5.2), { color: INK.Ca });
  say(ctx, `of ${mU.toFixed(1)} u`, F.x(x0 + w), F.y(B.y0 + 8.4), F.size(1.4, 5.2), { color: DUST, align: 'right' });
  ['Every Ca atom came in', 'one whole CaCO₃ unit.', 'Grains: mass, no Ca.'].forEach((t, i) => say(ctx, t, F.x(x0), F.y(B.y0 + 12.6 + i * 3.2), F.size(1.4, 5.2), { color: DUST, maxW: F.len(w) }));
}

export function grainsFixture(id, at, { w = 64, h = 30, title = 'Where the calcium sits' } = {}) {
  return { id, kind: 'grains', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: {} };
}

function dressGrains(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const B = lensOf(f);
  const g = new THREE.Group();
  const q = toPlate({ x: box.x0 + (B.x0 + B.x1) / 2, y: box.y0 + (B.y0 + B.y1) / 2 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry((B.x1 - B.x0) * s, 0.004, (B.y1 - B.y0) * s), m.labCast);
  tray.position.set(q.x, c.ground + 0.002, q.z);
  g.add(tray);
  const kinds = ['Ca', 'C', 'O', 'grain'];
  const first = grainScene(B, 0);
  const sets = Object.fromEntries(kinds.map(k => {
    const geo = k === 'grain' ? new THREE.DodecahedronGeometry(1, 0) : new THREE.SphereGeometry(1, 12, 9);
    const inst = new THREE.InstancedMesh(geo, own(new THREE.MeshStandardMaterial({ color: INK[k], roughness: k === 'grain' ? 0.9 : 0.4, metalness: k === 'Ca' ? 0.3 : 0 })), first.filter(p => p[2] === k).length);
    g.add(inst);
    return [k, inst];
  }));
  // A thin amber ring round each calcium, standing as the flat bench's ring does.
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.06, 6, 24), own(new THREE.MeshStandardMaterial({ color: AMBER, roughness: 0.5 })), UNITS);
  g.add(rings);
  const tmp = new THREE.Object3D();
  let clock = 0;
  const place = () => {
    const n = Object.fromEntries(kinds.map(k => [k, 0]));
    let ri = 0;
    grainScene(B, clock).forEach(([x, y, k], i) => {
      const p = toPlate({ x: box.x0 + x, y: box.y0 + y });
      const r = R[k] * s * 0.8;
      tmp.position.set(p.x, c.ground + 0.006 + R.grain * s + Math.sin(clock + i) * 0.003, p.z);
      tmp.rotation.set(clock * 0.3 + i, clock * 0.2, 0); tmp.scale.setScalar(r); tmp.updateMatrix();
      sets[k].setMatrixAt(n[k]++, tmp.matrix);
      if (k === 'Ca') { tmp.rotation.set(Math.PI / 2, 0, 0); tmp.scale.setScalar((R.Ca + 0.5) * s * 0.8); tmp.updateMatrix(); rings.setMatrixAt(ri++, tmp.matrix); }
    });
    for (const k of kinds) sets[k].instanceMatrix.needsUpdate = true;
    rings.instanceMatrix.needsUpdate = true;
  };
  place();
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return g;
}

registerFixture('grains', { paint: paintGrains, dress3d: dressGrains });
addTourText({ 'pot:grains': { title: 'Where the calcium sits', dials: false, text: 'Calcium atoms are ringed. Each sits in one CaCO₃ unit; grains hold none.' } }, {});
