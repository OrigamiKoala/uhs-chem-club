/**
 * kits/pans-pack-3d.js — the cold pack's beaker (`pans-free.js`, a `pulls` fixture with `water`) as solids at 3D On: a glass beaker of
 * translucent water standing over the flat frame, the salt's crystals as small blocks on its floor and the dissolved ions as balls in
 * the water, each from `packScene`, the function the flat bench draws. After Run the crystals go into the water as ions over the
 * same 2.2 s the thermometer takes, and the ions slow as the water cools. The thermometer and the readings stay on the plate.
 */

import * as THREE from 'three';
import { packScene, packBox, pullsRead } from './pans-free.js';
import { A_INK, B_INK } from './pans-pan.js';

const tmp = new THREE.Object3D();
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

export function dressPack(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const B = packBox(f);
  const W = (B.w - 6) * s; const D = Math.min(W * 0.6, 0.08); const H = B.h * s;
  const g = new THREE.Group();
  const cx = B.x0 + (B.w - 6) / 2;
  const q = toPlate({ x: box.x0 + cx, y: box.y0 + B.y0 + B.h });
  const beaker = new THREE.Group();
  beaker.position.set(q.x, c.ground + 0.002, q.z);
  g.add(beaker);
  beaker.add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.004, D), m.labCast));
  for (const z of [-D / 2, D / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.003), m.labPane); p.position.set(0, H / 2, z); beaker.add(p); }
  for (const x of [-W / 2, W / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.003, H, D), m.labPane); p.position.set(x, H / 2, 0); beaker.add(p); }
  const waterH = H * 0.82;
  const water = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, waterH, D * 0.96), own(new THREE.MeshStandardMaterial({ color: '#3a4652', roughness: 0.2, transparent: true, opacity: 0.25, depthWrite: false })));
  water.position.y = waterH / 2 + 0.002;
  beaker.add(water);
  const crystals = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), own(new THREE.MeshStandardMaterial({ color: '#d6cfb8', roughness: 0.6 })), 14);
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const cats = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: B_INK, roughness: 0.4 })), 14);
  const ans = new THREE.InstancedMesh(ball, own(new THREE.MeshStandardMaterial({ color: A_INK, roughness: 0.4 })), 14);
  beaker.add(crystals, cats, ans);
  // A point of the flat side view (fixture units) as a place in the beaker: across, height above its floor, and a depth each keeps.
  const at = (x, y, k) => [(x - cx) * s, (B.y0 + B.h - y) * s, Math.sin(k * 2.399) * (D * 0.35)];
  let r = pullsRead(state, f.id);
  let clock = 0; let since = r.shown ? 1e9 : null;
  const place = () => {
    const prog = r.shown ? ease((since ?? 1e9) / 2.2) : 0;
    const T = r.pack.T0 + (r.pack.T1 - r.pack.T0) * prog;
    let nc = 0; let na = 0; let nx = 0;
    packScene(f, prog, clock, T).forEach((p, k) => {
      if (p.kind === 'crystal') {
        const [x, , z] = at(p.x + p.w / 2, p.y + p.h / 2, k);
        const row = Math.floor(k / 7);
        const hBox = p.h * s * 0.85;
        tmp.position.set(x, 0.004 + hBox * (row + 0.5), z * 0.5); tmp.scale.set(p.w * s * 0.85, hBox, p.w * s * 0.7); tmp.updateMatrix(); crystals.setMatrixAt(nx++, tmp.matrix);
      } else {
        const [x, y, z] = at(p.x, p.y, k);
        tmp.position.set(x, y, z); tmp.scale.setScalar(0.6 * s); tmp.updateMatrix();
        if (p.kind === 'cat') cats.setMatrixAt(nc++, tmp.matrix); else ans.setMatrixAt(na++, tmp.matrix);
      }
    });
    crystals.count = nx; cats.count = nc; ans.count = na;
    crystals.instanceMatrix.needsUpdate = true; cats.instanceMatrix.needsUpdate = true; ans.instanceMatrix.needsUpdate = true;
  };
  place();
  // What the kit's crowd checks count: fourteen particles, as crystals or as ion spheres.
  g.userData.counts = { dots: 14, rings: 0, columns: 0 };
  g.userData.sync = (fx, st) => { const was = r.shown; r = pullsRead(st, fx.id); if (r.shown && !was) since = 0; if (!r.shown) since = null; place(); };
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); if (since != null) since += Math.min(dt, 0.1); place(); };
  return g;
}
