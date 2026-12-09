/**
 * kits/lode-pairs-3d.js — the 3d electrons of an ionization strip standing up at `3D On` (Lodestone `q2-charges` 4, `iestrip` with `pairs`).
 *
 * Over the strip's small ladder each of the five 3d orbitals is a see-through lobe holding its electrons as balls, each with a cone for its
 * spin (up or down). Two electrons in one lobe tremble apart, pushed by each other, by the same amount the flat arrows do. The lobe that
 * gives up the next electron carries an amber ring (the flat box is lit amber). When "Remove an Electron" takes one from 3d, that ball
 * rises out of its lobe and away. The bars, numbers and the rest of the ladder stay on the strip's live screen (`lode-3d.js`), which leaves
 * the 3d row's boxes to these solids (`b.skipD`). Every count is the strip's own (`ladderLeft`).
 */

import * as THREE from 'three';
import { liveDress } from './lode-3d.js';
import { ladderGeom, ladderLeft, nextFromD } from './lode-shell.js';
import { C } from './lode-draw.js';

const tmp = new THREE.Object3D();
const DOWN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);

export function dressPairs(f, state, c, paint) {
  const { scale: s, toPlate, box, own, ground } = c;
  const group = new THREE.Group();
  group.name = 'lode-pairs';
  const screen = liveDress({ paint: (ctx, ff, st, b) => paint(ctx, ff, st, { ...b, skipD: true }) })(f, state, c);
  group.add(screen);
  const G = ladderGeom(f);
  const centre = i => toPlate({ x: box.x0 + G.x0 + i * G.pitch + G.bs / 2, y: box.y0 + G.yD + G.bhh / 2 });
  const lobeMat = own(new THREE.MeshStandardMaterial({ color: C.d3, roughness: 0.6, transparent: true, opacity: 0.2, depthWrite: false }));
  const lobeGeo = new THREE.SphereGeometry(1, 18, 12);
  const H = G.bhh * 0.42 * s;
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(lobeGeo, lobeMat);
    const q = centre(i);
    m.scale.set(G.bs * 0.48 * s, H, G.bhh * 0.46 * s);
    m.position.set(q.x, ground + H, q.z);
    m.renderOrder = 2;
    group.add(m);
  }
  const R = 0.42 * s;
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), own(new THREE.MeshStandardMaterial({ color: C.e, roughness: 0.35, metalness: 0.1 })), 11);
  const cones = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2, 10), own(new THREE.MeshStandardMaterial({ color: C.e, roughness: 0.4 })), 10);
  balls.frustumCulled = false; cones.frustumCulled = false; balls.castShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 32), own(new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.4, metalness: 0.2 })));
  ring.rotation.x = -Math.PI / 2;
  group.add(balls, cones, ring);

  let fx = f; let clock = 0; let shownRemoved = f.props.removed; let fly = null;
  const place = () => {
    const p = fx.props;
    const d = ladderLeft(p.el, p.q0, p.removed).d;
    let n = 0; let k = 0;
    d.forEach((v, i) => {
      const q = centre(i);
      for (let e = 0; e < v; e++) {
        // One electron sits in the middle; a pair sits either side and trembles apart.
        const push = v === 2 ? G.bs * (0.22 + 0.05 * (1 + Math.sin(clock * 7 + i))) : 0;
        // A lone electron drifts a little round the middle of its lobe (an electron is never still); a pair is pushed apart.
        const dx = v === 2 ? (e === 0 ? -push : push) * s : Math.sin(clock * 2.6 + i * 1.3) * G.bs * 0.07 * s;
        const dz = v === 2 ? 0 : Math.cos(clock * 2.1 + i * 1.9) * G.bs * 0.07 * s;
        tmp.position.set(q.x + dx, ground + H, q.z + dz); tmp.quaternion.identity(); tmp.scale.setScalar(R); tmp.updateMatrix();
        balls.setMatrixAt(n++, tmp.matrix);
        // The spin: a cone above the ball pointing up for the first electron of an orbital, below it pointing down for the second.
        const up = e === 0;
        tmp.position.set(q.x + dx, ground + H + (up ? 1 : -1) * R * 1.9, q.z + dz);
        tmp.quaternion.copy(up ? new THREE.Quaternion() : DOWN);
        tmp.scale.set(R * 0.45, R * 0.5, R * 0.45); tmp.updateMatrix();
        cones.setMatrixAt(k++, tmp.matrix);
      }
    });
    // The electron just taken from 3d, rising out of its lobe and away.
    if (fly && clock - fly.t0 < 0.9) {
      const u = (clock - fly.t0) / 0.9; const q = centre(fly.i);
      tmp.position.set(q.x + u * 6 * s, ground + H + u * 9 * s, q.z - u * 3 * s); tmp.quaternion.identity(); tmp.scale.setScalar(R * (1 - u * 0.6)); tmp.updateMatrix();
      balls.setMatrixAt(n++, tmp.matrix);
    }
    balls.count = n; cones.count = k;
    balls.instanceMatrix.needsUpdate = true; cones.instanceMatrix.needsUpdate = true;
    const next = nextFromD(p.el, p.q0, p.removed);
    ring.visible = next >= 0;
    if (next >= 0) { const q = centre(next); ring.position.set(q.x, ground + 0.002, q.z); ring.scale.setScalar(G.bs * 0.55 * s); }
  };
  place();
  group.userData.sync = (nf, ns) => {
    screen.userData.sync?.(nf, ns);
    if (nf) {
      if (nf.props.removed > shownRemoved) {
        const was = ladderLeft(nf.props.el, nf.props.q0, nf.props.removed - 1).d; const now = ladderLeft(nf.props.el, nf.props.q0, nf.props.removed).d;
        const i = was.findIndex((v, j) => v !== now[j]);
        fly = i >= 0 ? { i, t0: clock } : null;
      }
      shownRemoved = nf.props.removed; fx = nf;
    }
    place();
  };
  group.userData.update = group.userData.sync;
  group.userData.tick = (dt, still) => { screen.userData.tick?.(dt, still); if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return group;
}
