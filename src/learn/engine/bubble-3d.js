/**
 * engine/bubble-3d.js — the heated-water cut-away (`table/kits/matter-bubble.js`) as solids: a glass tank, the water as a translucent
 * block, its molecules as balls sliding about, a vapour bubble as a thin shell with its molecules flying inside, and the air molecules
 * striking the surface from above. Every position comes from `bubbleScene`, the function the flat bench draws, on the dress's own clock.
 */

import * as THREE from 'three';
import { bubbleScene, bubbleTop, BUBBLE_WATER, BUBBLE_VAPOUR, airCount, WATER_INK, AIR_INK } from '../table/kits/matter-bubble.js';
import { PLATE_COLORS } from './plates.js';

const tmp = new THREE.Object3D();
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; return m; };

export function dressBubble(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const top = bubbleTop(f);
  let fx = f;
  const L0 = bubbleScene(f, top, 0).L;
  const W = (L0.x1 - L0.x0) * s;
  const H = (L0.y1 - L0.y0) * s;
  const D = Math.min(W * 0.5, 0.1);
  const g = new THREE.Group();
  // The tank stands upright: the cut-away's height on the plate becomes height above it, and its width runs along the plate.
  const base = toPlate({ x: box.x0 + (L0.x0 + L0.x1) / 2, y: box.y0 + L0.y1 });
  const tank = new THREE.Group();
  tank.position.set(base.x, c.ground + 0.002, base.z);
  g.add(tank);
  tank.add(mesh(new THREE.BoxGeometry(W, 0.006, D), m.labCast));
  for (const z of [-D / 2, D / 2]) { const p = mesh(new THREE.BoxGeometry(W, H, 0.003), m.labPane); p.position.set(0, 0.006 + H / 2, z); tank.add(p); }
  for (const x of [-W / 2, W / 2]) { const p = mesh(new THREE.BoxGeometry(0.003, H, D), m.labPane); p.position.set(x, 0.006 + H / 2, 0); tank.add(p); }
  const waterH = (L0.y1 - L0.surf) * s;
  const water = mesh(new THREE.BoxGeometry(W * 0.98, waterH, D * 0.96), own(new THREE.MeshStandardMaterial({ color: '#3a4652', roughness: 0.2, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false })));
  water.position.y = 0.006 + waterH / 2;
  tank.add(water);
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const waterBalls = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: WATER_INK, roughness: 0.4 })), BUBBLE_WATER + BUBBLE_VAPOUR);
  const airBalls = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: AIR_INK, roughness: 0.4 })), airCount(101.3) + 2);
  const shell = mesh(new THREE.SphereGeometry(1, 20, 14), own(new THREE.MeshStandardMaterial({ color: PLATE_COLORS.dust, roughness: 0.1, transparent: true, opacity: 0.22, depthWrite: false })));
  tank.add(waterBalls, airBalls, shell);
  const r = 0.55 * s;
  // A point of the cut-away (fixture units) as a place in the tank: across, up, and a depth that each molecule keeps.
  const put = (inst, i, [x, y], depth) => {
    tmp.position.set((x - (L0.x0 + L0.x1) / 2) * s, 0.006 + (L0.y1 - y) * s, depth);
    tmp.scale.setScalar(r); tmp.updateMatrix(); inst.setMatrixAt(i, tmp.matrix);
  };
  const depthOf = (i, k) => (Math.sin(i * 2.399 + k) * 0.5) * (D - 4 * r);
  let clock = 0;
  const place = () => {
    const S = bubbleScene(fx, top, clock);
    S.water.forEach((p, i) => put(waterBalls, i, p, depthOf(i, 0)));
    S.vapour.forEach((p, i) => put(waterBalls, BUBBLE_WATER + i, p, Math.sin(clock * 3 + i * 1.7) * Math.max(0, S.rad - 0.6) * s * 0.6));
    waterBalls.count = BUBBLE_WATER + S.vapour.length;
    S.air.forEach((p, i) => put(airBalls, i, p, depthOf(i, 1.3)));
    airBalls.count = S.air.length;
    waterBalls.instanceMatrix.needsUpdate = true;
    airBalls.instanceMatrix.needsUpdate = true;
    shell.visible = S.rad > 0.3;
    shell.scale.setScalar(Math.max(0.001, S.rad * s));
    shell.position.set(0, 0.006 + (L0.y1 - S.by) * s, 0);
  };
  place();
  g.userData.sync = f2 => { fx = f2; place(); };
  g.userData.update = g.userData.sync;
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return g;
}
