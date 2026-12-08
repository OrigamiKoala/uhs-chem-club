/**
 * engine/reasons-3d.js — a reason card (`table/kits/matter-reasons.js`) as a solid: the card with its words on its face, and over its
 * picture band the particles as balls (positive ions, negative ions, electrons, neutral atoms, each its own colour) with rods for bonds,
 * moving as the flat picture does, on the card's own clock.
 */

import * as THREE from 'three';
import { buildCard } from './table-props.js';
import { reasonScene, REASON_RECT, BAND, INK, RADIUS } from '../table/kits/matter-reasons.js';

const tmp = new THREE.Object3D();
const UP = new THREE.Vector3(0, 1, 0);
const KINDS = ['cat', 'an', 'e', 'atom'];

export function buildReasonCard(p, c) {
  const { hw, hh, mats: m, own } = c;
  const g = buildCard(hw, hh, c.face(), m.paper);
  const k = hw / REASON_RECT.hw;
  const first = reasonScene(p.props.scene, 0);
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const sets = Object.fromEntries(KINDS.map(kind => {
    const n = first.parts.filter(q => q[2] === kind).length;
    const inst = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: INK[kind], roughness: 0.4, metalness: kind === 'cat' ? 0.25 : 0.05 })), Math.max(1, n));
    inst.count = n;
    g.add(inst);
    return [kind, inst];
  }));
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), own(new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.5 })), Math.max(1, first.links.length));
  rods.count = first.links.length;
  g.add(rods);
  const lift = (g.userData.height || 0.004) + 1.2 * k;
  const at = ([x, y]) => new THREE.Vector3((BAND.x0 + x - REASON_RECT.hw) * k, lift, (BAND.y0 + y - REASON_RECT.hh) * k);
  let clock = 0;
  const place = () => {
    const S = reasonScene(p.props.scene, clock);
    const n = Object.fromEntries(KINDS.map(kd => [kd, 0]));
    const pos = S.parts.map(q => at(q));
    S.parts.forEach((q, i) => {
      tmp.position.copy(pos[i]); tmp.quaternion.identity(); tmp.scale.setScalar(RADIUS[q[2]] * k * 0.8); tmp.updateMatrix();
      sets[q[2]].setMatrixAt(n[q[2]]++, tmp.matrix);
    });
    S.links.forEach(([i, j], l) => {
      const d = pos[j].clone().sub(pos[i]);
      tmp.position.copy(pos[i]).addScaledVector(d, 0.5);
      tmp.quaternion.setFromUnitVectors(UP, d.clone().normalize());
      tmp.scale.set(0.22 * k, d.length(), 0.22 * k); tmp.updateMatrix(); rods.setMatrixAt(l, tmp.matrix);
    });
    for (const s of Object.values(sets)) s.instanceMatrix.needsUpdate = true;
    rods.instanceMatrix.needsUpdate = true;
  };
  place();
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  g.userData.height = lift + 1.2 * k;
  return g;
}
