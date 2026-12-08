/**
 * engine/soften-3d.js — quartz and glass (`table/kits/matter-soften.js`) as solids: on two cast plates, silicon atoms as balls, each
 * held link as a rod with its oxygen atom at the middle. A link whose temperature has been passed is gone, and the atoms it held shake
 * harder. Every place comes from `softenScene`, the function the flat bench draws, on the dress's own clock.
 */

import * as THREE from 'three';
import { softenScene, softenLayout, softenTop, softenT, SI_INK, O_INK } from '../table/kits/matter-soften.js';

const tmp = new THREE.Object3D();
const UP = new THREE.Vector3(0, 1, 0);

export function dressSoften(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const top = softenTop(f);
  const { panels, pitch } = softenLayout(f, top);
  let T = softenT(f);
  const g = new THREE.Group();
  const ball = new THREE.SphereGeometry(1, 12, 9);
  const rod = new THREE.CylinderGeometry(1, 1, 1, 6);
  const siMat = own(new THREE.MeshStandardMaterial({ color: SI_INK, roughness: 0.35, metalness: 0.2 }));
  const oMat = own(new THREE.MeshStandardMaterial({ color: O_INK, roughness: 0.4 }));
  const rodMat = own(new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.5, metalness: 0.3 }));
  const first = softenScene(T, 0);
  const parts = first.map((sc, k) => {
    const P = panels[k];
    const plate = new THREE.Mesh(new THREE.BoxGeometry(P.w * s, 0.004, P.h * s), m.labCast);
    const q = toPlate({ x: box.x0 + P.x0 + P.w / 2, y: box.y0 + P.y0 + P.h / 2 });
    plate.position.set(q.x, c.ground + 0.002, q.z);
    g.add(plate);
    const si = new THREE.InstancedMesh(ball, siMat, sc.atoms.length);
    const ox = new THREE.InstancedMesh(ball, oMat, sc.links.length);
    const rods = new THREE.InstancedMesh(rod, rodMat, sc.links.length);
    g.add(si, ox, rods);
    return { P, si, ox, rods };
  });
  const lift = pitch * s * 0.35 + 0.006;
  // A point of a panel (pitch units, with a height `h` above the plate) as a place on the table.
  const where = (P, [x, y], h) => { const q = toPlate({ x: box.x0 + P.ox + x * pitch, y: box.y0 + P.oy + y * pitch }); return new THREE.Vector3(q.x, c.ground + lift + h, q.z); };
  let clock = 0;
  const place = () => {
    softenScene(T, clock).forEach((sc, k) => {
      const { P, si, ox, rods } = parts[k];
      const pos = sc.atoms.map(([x, y], i) => where(P, [x, y], Math.sin(clock * 6 + i * 1.3) * 0.02 * pitch * s));
      pos.forEach((p, i) => { tmp.position.copy(p); tmp.quaternion.identity(); tmp.scale.setScalar(pitch * s * 0.15); tmp.updateMatrix(); si.setMatrixAt(i, tmp.matrix); });
      sc.links.forEach((l, j) => {
        const a = pos[l.a]; const b = pos[l.b];
        const on = sc.held[j];
        const mid = a.clone().add(b).multiplyScalar(0.5);
        tmp.position.copy(mid); tmp.quaternion.identity(); tmp.scale.setScalar(on ? pitch * s * 0.09 : 0); tmp.updateMatrix(); ox.setMatrixAt(j, tmp.matrix);
        const d = b.clone().sub(a);
        tmp.quaternion.setFromUnitVectors(UP, d.clone().normalize());
        tmp.scale.set(on ? pitch * s * 0.03 : 0, on ? d.length() : 0, on ? pitch * s * 0.03 : 0);
        tmp.updateMatrix(); rods.setMatrixAt(j, tmp.matrix);
      });
      si.instanceMatrix.needsUpdate = true; ox.instanceMatrix.needsUpdate = true; rods.instanceMatrix.needsUpdate = true;
    });
  };
  place();
  g.userData.sync = fx => { T = softenT(fx); place(); };
  g.userData.update = g.userData.sync;
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return g;
}
