/**
 * kits/thorn-heat-3d.js — the heat test's two molecules standing up at `3D On` (Thornmere `q3-isomers` and every bench with a heat test).
 *
 * The flat window draws two molecules of the sample in the Sample slot, the places where they lie against each other as dashes, and,
 * once the sample is heated, the two shaking harder and parting as it boils. Here the same two stand up as balls in each atom's colour, the
 * contacts as thin rods (amber where an O–H meets an oxygen, a hydrogen bond), laid out by the same function (`thorn-test.js`
 * `heatLayout`). A loaded card that the bench cannot heat (2,2-dimethylpropane in `q3-isomers` 3) still shows its two molecules and their
 * contacts, with no boiling reading. The thermometer, words and numbers stay on the live screen (`lode-3d.js`), which leaves the molecules
 * to these solids (`b.skipMol`).
 */

import * as THREE from 'three';
import { heatContacts, heatLayout, testRead } from './thorn-test.js';
import { ATOM_INK, C } from './thorn-draw.js';

const tmp = new THREE.Object3D();
const UP = new THREE.Vector3(0, 1, 0);
const CAP = 40;
const SECONDS = 4.2;

export function dressHeat(f, state, c, screen) {
  const { scale: s, toPlate, box, own, ground } = c;
  const group = new THREE.Group();
  group.name = 'thorn-heat';
  group.add(screen);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), own(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, metalness: 0.05 })), CAP);
  balls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
  const dash = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), own(new THREE.MeshStandardMaterial({ color: C.dust, roughness: 0.6, transparent: true, opacity: 0.7 })), CAP);
  const hb = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), own(new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.5 })), 8);
  for (const m of [balls, dash, hb]) { m.frustumCulled = false; m.count = 0; }
  balls.castShadow = true;
  group.add(balls, dash, hb);
  const col = new THREE.Color();

  let fx = f; let st = state; let clock = 0; let n0 = f.props.last.n; let t0 = -1e3;
  const place = () => {
    const r = testRead(st, fx.id);
    const p = fx.props;
    const showing = r.card && p.last.sub && r.card.props.sub === p.last.sub;
    const sub = showing ? p.last.sub : r.card ? r.card.props.sub : null;
    if (!sub) { balls.count = 0; dash.count = 0; hb.count = 0; return; }
    const S = heatContacts(sub);
    if (!S.a.length) { balls.count = 0; dash.count = 0; hb.count = 0; return; }
    const k = showing ? Math.min(1, (clock - t0) / SECONDS) : 0;
    const L = heatLayout(fx, S, k, Boolean(showing));
    // Heated, the two shake harder until they part; at rest they still tremble a little (molecules are never still).
    const shake = L.u * (showing && k < 1 ? 0.02 + L.heatK * 0.06 : 0.02);
    const pos = (q, i, lower) => {
      const a = L.at(q, lower);
      const w = toPlate({ x: box.x0 + a.x + Math.sin(clock * 9 + i * 2.1 + (lower ? 1 : 0)) * shake, y: box.y0 + a.y + Math.cos(clock * 8 + i * 1.7) * shake });
      return new THREE.Vector3(w.x, ground + L.u * 0.46 * s + 0.002, w.z);
    };
    const A = S.a.map((q, i) => pos(q, i, false)); const B = S.b.map((q, i) => pos(q, i + 50, true));
    let n = 0;
    [[S.a, A], [S.b, B]].forEach(([M, P]) => M.forEach((q, i) => {
      if (n >= CAP) return;
      tmp.position.copy(P[i]); tmp.quaternion.identity(); tmp.scale.setScalar(L.u * 0.46 * s); tmp.updateMatrix();
      balls.setMatrixAt(n, tmp.matrix); balls.setColorAt(n, col.set(ATOM_INK[q[0]]?.fill || '#888'));
      n++;
    }));
    balls.count = n;
    let nd = 0; let nh = 0;
    if (L.apart < 0.5) {
      for (const [i, j] of S.touching) {
        const a = A[i]; const b = B[j]; if (!a || !b) continue;
        const isHb = (S.a[i][0] === 'O' && S.b[j][0] === 'O') && (S.a[i][3] || S.b[j][3]);
        const d = b.clone().sub(a);
        tmp.position.copy(a).addScaledVector(d, 0.5);
        tmp.quaternion.setFromUnitVectors(UP, d.clone().normalize());
        const w = L.u * s * (isHb ? 0.07 : 0.04);
        tmp.scale.set(w, d.length(), w); tmp.updateMatrix();
        if (isHb && nh < 8) hb.setMatrixAt(nh++, tmp.matrix);
        else if (nd < CAP) dash.setMatrixAt(nd++, tmp.matrix);
      }
    }
    dash.count = nd; hb.count = nh;
    for (const m of [balls, dash, hb]) m.instanceMatrix.needsUpdate = true;
    if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
  };
  place();
  group.userData.sync = (nf, ns) => {
    screen.userData.sync?.(nf, ns);
    if (nf) { if (nf.props.last.n !== n0) { n0 = nf.props.last.n; t0 = clock; } fx = nf; }
    if (ns) st = ns;
    place();
  };
  group.userData.update = (nf, ns) => { screen.userData.update?.(nf, ns); if (nf) fx = nf; if (ns) st = ns; place(); };
  group.userData.tick = (dt, still) => { screen.userData.tick?.(dt, still); if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return group;
}
