/**
 * kits/pes-3d.js — the spectrum kit's solids at 3D On. The comparison atom (`peel`) stands up as a nucleus, a ring for each shell and
 * an electron ball on it, circling; turning "Removed" up sends the next electron off the atom, the outer shell's first, laid out as
 * `peelLayout` lays the flat picture.
 */
import * as THREE from 'three';
import { peelLayout } from './pes-draw.js';
import { sceneDress } from './lantern-scene.js';
import { ionizeScene } from './pes-ionize.js';

function dressPeel(f, state, c) {
  const { scale: s, toPlate, ground, box, own } = c;
  const group = new THREE.Group();
  group.name = 'pes-peel-3d';
  const ringMat = c.mats?.labSteel || own(new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.4, metalness: 0.6 }));
  const nucMat = own(new THREE.MeshStandardMaterial({ color: 0xc8432f, roughness: 0.45, metalness: 0.1 }));
  const eMat = own(new THREE.MeshStandardMaterial({ color: 0xf2ecdf, roughness: 0.3, metalness: 0.1 }));
  const ball = own(new THREE.SphereGeometry(1, 14, 10));
  let L = peelLayout(f, state);
  const ctr = toPlate({ x: box.x0 + L.cx, y: box.y0 + L.cy });
  const lift = L.gap * s * 0.8 + 0.006;
  const atom = new THREE.Group();
  atom.position.set(ctr.x, ground + lift, ctr.z);
  // Tipped toward the eye, so the shells read as rings round the nucleus rather than lines.
  atom.rotation.x = -0.35;
  group.add(atom);
  const nucleus = new THREE.Mesh(ball, nucMat);
  nucleus.scale.setScalar(Math.max(0.003, 1.3 * s));
  nucleus.castShadow = true;
  atom.add(nucleus);
  const shells = L.shells.map((n, sh) => {
    const r = (L.r0 + sh * L.gap) * s;
    const ring = new THREE.Mesh(own(new THREE.TorusGeometry(r, Math.max(0.0004, 0.08 * s), 6, 48)), ringMat);
    ring.rotation.x = Math.PI / 2;
    atom.add(ring);
    const spin = new THREE.Group();
    atom.add(spin);
    const es = Array.from({ length: n }, (_, k) => {
      const e = new THREE.Mesh(ball, eMat);
      const a = (k / Math.max(1, n)) * Math.PI * 2;
      e.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      e.scale.setScalar(Math.max(0.0018, 0.65 * s));
      e.castShadow = true;
      spin.add(e);
      return e;
    });
    return { spin, es, r, rate: 1.4 / (sh + 1) };
  });
  // Electrons leaving: a ball flies from its shell up and away over a second, then is gone.
  const flights = [];
  let shown = L.removed;
  const showLeft = () => shells.forEach((sh, i) => sh.es.forEach((e, k) => { e.visible = k < L.left[i]; }));
  showLeft();
  const sync = (fx, st) => {
    L = peelLayout(fx, st);
    for (let k = shown; k < L.removed; k++) {
      const sh = shells[L.from[k]];
      const e = new THREE.Mesh(ball, eMat);
      e.scale.setScalar(Math.max(0.0018, 0.65 * s));
      e.position.set(sh.r, 0, 0);
      atom.add(e);
      flights.push({ e, t: 0, from: new THREE.Vector3(sh.r, 0, 0) });
    }
    shown = L.removed;
    showLeft();
  };
  group.userData.sync = sync;
  group.userData.update = sync;
  group.userData.tick = (dt, still) => {
    const k = Math.min(0.05, Math.max(0, dt));
    for (let i = flights.length - 1; i >= 0; i--) {
      const fl = flights[i];
      fl.t += still ? 1 : k;
      const p = Math.min(1, fl.t / 1.1);
      fl.e.position.copy(fl.from).multiplyScalar(1 + p * 2.2);
      fl.e.position.y = p * L.gap * s * 3;
      if (p >= 1) { atom.remove(fl.e); flights.splice(i, 1); }
    }
    if (still) return;
    for (const sh of shells) sh.spin.rotation.y += sh.rate * k;
  };
  return group;
}

export function dress3d(f, state, c) {
  if (f.kind === 'peel') return dressPeel(f, state, c);
  if (f.kind === 'ionize') return sceneDress(f, state, c, ionizeScene);
  return null;
}
