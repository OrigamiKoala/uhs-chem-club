/**
 * kits/thorn-model-3d.js — a Thornmere model standing up in space at `3D On` (the twist rig and the mirror rig, `thorn-space.js`).
 *
 * The flat rigs draw a model seen in perspective: two carbons and their groups, or a carbon with four groups beside its mirror image.
 * Their whole idea is position in space (which way round a group stands, whether an end can turn), so at `3D On` the model stands up
 * for real instead of lying on the plate as a drawing of itself: model x runs along the plate, model y is up, and model z (toward the
 * viewer of the flat drawing) comes toward the student. Positions come from the same pure functions the flat painters use
 * (`twistModel`, the tetrahedron's corners), so both settings show the same model at the same moment.
 *
 *   modelDress(f, state, c, screen, { frame, runs })
 *     frame(fx, st, k, t) -> [{ at: { x, y } fixture units, u: fixture units per model unit, floor: lowest model y any pose reaches,
 *                             balls: [{ p: [x, y, z], r, color, label, lit }], rods: [{ a, b, w, color }], pi: [{ a, b, w }],
 *                             piOpacity }]
 *                       `t` is the dress's clock, for a tremble (`jig`)
 *     runs(fx)          the count of presses (a new value restarts `k` at 0)
 *     seconds           how long one run takes (k goes 0 to 1 over it)
 *
 * The live screen under it keeps the words and the readings; its painter leaves the model off (`b.skipMol`).
 */

import * as THREE from 'three';
import { C } from './thorn-draw.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

const CAP = 48;
const tmp = new THREE.Object3D();
const UP = new THREE.Vector3(0, 1, 0);
const LIFT = 0.004;

export function modelDress(f, state, c, screen, { frame, runs, seconds = 4 }) {
  const { scale: s, toPlate, box, own, ground } = c;
  const group = new THREE.Group();
  group.name = 'thorn-model';
  if (screen) group.add(screen);
  const balls = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 20, 14)), own(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.06 })), CAP);
  balls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
  const rods = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1, 1, 1, 10)), own(new THREE.MeshStandardMaterial({ color: '#8c8376', roughness: 0.55, metalness: 0.12 })), CAP);
  rods.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
  const piMat = own(new THREE.MeshStandardMaterial({ color: C.pi, roughness: 0.5, transparent: true, opacity: 1 }));
  const pis = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1, 1, 1, 10)), piMat, 16);
  const piBalls = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 12, 8)), piMat, 16);
  const rings = new THREE.InstancedMesh(own(new THREE.TorusGeometry(1, 0.08, 8, 28)), own(new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.4, metalness: 0.2 })), 8);
  for (const m of [balls, rods, pis, piBalls, rings]) { m.frustumCulled = false; m.count = 0; }
  balls.castShadow = true; rods.castShadow = true;
  const tags = new THREE.Group();
  group.add(balls, rods, pis, piBalls, rings, tags);
  const col = new THREE.Color();

  // The symbol on a small tag lying on top of each ball, as the table's own solids print theirs.
  const texCache = new Map();
  const texFor = (text, ink) => {
    const key = `${text}|${ink}`;
    if (texCache.has(key)) return texCache.get(key);
    if (typeof document === 'undefined' || !document.createElement) return null;
    const cv = document.createElement('canvas');
    if (!cv.getContext) return null;
    const x = sharpCanvas(cv, 128, 128);
    if (!x) return null;
    x.font = `700 ${text.length > 2 ? 42 : 60}px Quantico, "JetBrains Mono", monospace`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = 'rgba(12,11,9,0.85)'; x.strokeText(text, 64, 68);
    x.fillStyle = ink; x.fillText(text, 64, 68);
    const tex = own(new THREE.CanvasTexture(cv));
    tex.anisotropy = TEXT_ANISO;
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, tex);
    return tex;
  };
  const tagGeo = own(new THREE.PlaneGeometry(1, 1));
  const tagPool = [];

  let fx = f; let st = state; let clock = 0; let n0 = runs(f); let t0 = -1e3;
  const rod = (mesh, i, a, b, w) => {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 1e-6) return false;
    tmp.position.copy(a).addScaledVector(d, 0.5);
    tmp.quaternion.setFromUnitVectors(UP, d.normalize());
    tmp.scale.set(w, len, w); tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
    return true;
  };

  const place = () => {
    const k = Math.min(1, Math.max(0, (clock - t0) / seconds));
    const models = frame(fx, st, k, clock) || [];
    let nb = 0; let nr = 0; let np = 0; let npb = 0; let nring = 0; let nt = 0; let piOpacity = 1;
    for (const M of models) {
      const m = M.u * s;
      // Model y is up; the lowest place any pose can reach rests just above the plate, so turning never sinks the model into it.
      const W = p => {
        const w = toPlate({ x: box.x0 + M.at.x + p[0] * M.u, y: box.y0 + M.at.y + p[2] * M.u });
        return new THREE.Vector3(w.x, ground + LIFT + (p[1] - M.floor) * m, w.z);
      };
      for (const r of M.rods || []) if (nr < CAP && rod(rods, nr, W(r.a), W(r.b), r.w * m)) rods.setColorAt(nr++, col.set(r.color || '#8c8376'));
      for (const r of M.pi || []) {
        if (np < 16 && rod(pis, np, W(r.a), W(r.b), r.w * m)) np++;
        for (const e of [r.a, r.b]) if (npb < 16) { tmp.position.copy(W(e)); tmp.quaternion.identity(); tmp.scale.setScalar(r.w * m * 1.25); tmp.updateMatrix(); piBalls.setMatrixAt(npb++, tmp.matrix); }
      }
      if (M.piOpacity !== undefined) piOpacity = M.piOpacity;
      for (const b of M.balls || []) {
        if (nb >= CAP) break;
        const at = W(b.p); const r = b.r * m;
        tmp.position.copy(at); tmp.quaternion.identity(); tmp.scale.setScalar(r); tmp.updateMatrix();
        balls.setMatrixAt(nb, tmp.matrix); balls.setColorAt(nb, col.set(b.color)); nb++;
        if (b.lit && nring < 8) {
          tmp.position.copy(at); tmp.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2); tmp.scale.setScalar(r * 1.3); tmp.updateMatrix();
          rings.setMatrixAt(nring++, tmp.matrix);
        }
        if (b.label) {
          col.set(b.color);
          const lum = 0.299 * col.r + 0.587 * col.g + 0.114 * col.b;
          const tex = texFor(b.label, lum > 0.52 ? '#14100c' : '#f5f0e6');
          if (!tex) continue;
          let mesh = tagPool[nt];
          if (!mesh) {
            mesh = new THREE.Mesh(tagGeo, own(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })));
            mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 3;
            tagPool[nt] = mesh; tags.add(mesh);
          }
          if (mesh.material.map !== tex) { mesh.material.map = tex; mesh.material.needsUpdate = true; }
          const w = Math.max(0.006, r * 2.0);
          mesh.scale.set(w, w, 1);
          mesh.position.set(at.x, at.y + r + 0.0006, at.z);
          mesh.visible = true;
          nt++;
        }
      }
    }
    balls.count = nb; rods.count = nr; pis.count = np; piBalls.count = npb; rings.count = nring;
    piMat.opacity = piOpacity;
    for (let i = nt; i < tagPool.length; i++) tagPool[i].visible = false;
    for (const m of [balls, rods, pis, piBalls, rings]) m.instanceMatrix.needsUpdate = true;
    if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    if (rods.instanceColor) rods.instanceColor.needsUpdate = true;
  };
  place();
  const take = (nf, ns) => {
    if (nf) { const n = runs(nf); if (n !== n0) { n0 = n; t0 = clock; } fx = nf; }
    if (ns) st = ns;
  };
  group.userData.sync = (nf, ns) => { screen?.userData.sync?.(nf, ns); take(nf, ns); place(); };
  group.userData.update = (nf, ns) => { screen?.userData.update?.(nf, ns); take(nf, ns); place(); };
  group.userData.tick = (dt, still) => {
    screen?.userData.tick?.(dt, still);
    if (still || !(dt > 0)) return;
    clock += Math.min(dt, 0.1);
    place();
  };
  return group;
}

/** Atom `i` of a model trembling about its place at time `t` (model units): molecules are never still. */
export const jig = (p, i, t, amp = 0.025) => [p[0] + Math.sin(t * 7.1 + i * 2.3) * amp, p[1] + Math.cos(t * 6.3 + i * 1.7) * amp, p[2] + Math.sin(t * 5.7 + i * 3.1) * amp];
