/**
 * cloak.js — a Fifth Guild figure: a long hooded coat with nobody's face in it, seen in an opening scene (`director.js`)
 * and in the events where people make off with something (`events.js` raid). It walks: the coat's skirt swings from the
 * hips, the boots pass one another and the shoulders roll. Built with the world's scenes so it is compiled with the
 * world; between scenes it is parked under the ground rather than hidden, so showing it compiles nothing.
 */
import * as THREE from 'three';
import { mergeStatic } from '../materials/pbr-kit.js';

const PARK_Y = -80;
const TAU = Math.PI * 2;

/** The coat: a lathe with folds that deepen towards the hem, open a little down the front. */
function coatGeometry() {
  const prof = [[0.10, 1.47], [0.19, 1.44], [0.235, 1.36], [0.225, 1.2], [0.2, 1.02], [0.225, 0.85], [0.26, 0.6], [0.3, 0.34], [0.33, 0.1]];
  const S = 44, pos = [], idx = [], uv = [];
  prof.forEach(([r, y], i) => {
    const deep = Math.max(0, i - 3) / 5;
    for (let j = 0; j <= S; j++) {
      const a = j / S * TAU, fold = 1 + deep * (0.07 * Math.sin(a * 9) + 0.045 * Math.sin(a * 5 + 1)) - deep * 0.1 * Math.exp(-(((a - Math.PI / 2) / 0.16) ** 2));
      pos.push(Math.cos(a) * r * fold * (y > 1.0 ? 1.12 : 1), y + deep * 0.025 * Math.sin(a * 7), Math.sin(a) * r * fold * (y > 1.0 ? 0.74 : 0.9));
      uv.push(j / S * 2, y);
    }
  });
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < S; j++) { const q = i * (S + 1) + j; idx.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildCloak(kit) {
  const g = new THREE.Group();
  g.name = 'mystery-cloak';
  g.userData.noMerge = true;
  const cloth = kit.mat('cloak', () => new THREE.MeshStandardMaterial({ color: 0x23242a, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
  const dark = kit.mat('cloak-lining', () => new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1, metalness: 0 }));
  const boot = kit.mat('cloak-boot', () => new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 0.7, metalness: 0 }));
  const mesh = (geo, mat, [x, y, z], rot, parent) => {
    const m = new THREE.Mesh(kit.own(geo), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    parent.add(m);
    return m;
  };
  const joint = (x, y, z, parent) => { const o = new THREE.Group(); o.position.set(x, y, z); o.userData.noMerge = true; parent.add(o); return o; };

  const body = joint(0, 0, 0, g);
  const coat = mesh(coatGeometry(), cloth, [0, 0, 0], null, body);
  // A cape over the shoulders, and the hood standing off the head with its opening in shadow.
  const cape = new THREE.LatheGeometry([[0.07, 1.54], [0.15, 1.5], [0.25, 1.4], [0.29, 1.24], [0.285, 1.2]].map(q => new THREE.Vector2(...q)), 32);
  cape.scale(1.1, 1, 0.82);
  mesh(cape, cloth, [0, 0, 0], null, body);
  const head = joint(0, 1.52, 0.01, body);
  const hood = new THREE.SphereGeometry(0.165, 24, 18, Math.PI * 0.5 + 0.62, TAU - 1.24, 0, Math.PI * 0.86);
  hood.scale(0.95, 1.22, 1.16);
  mesh(hood, cloth, [0, 0.13, -0.01], [0.12, 0, 0], head);
  const peak = new THREE.ConeGeometry(0.1, 0.2, 14);
  mesh(peak, cloth, [0, 0.24, -0.13], [-2.1, 0, 0], head);
  const inside = new THREE.SphereGeometry(0.135, 18, 14);
  inside.scale(0.92, 1.2, 0.9);
  mesh(inside, dark, [0, 0.13, -0.01], null, head);
  const arm = s => {
    const a = joint(s * 0.225, 1.4, 0, body);
    const up = new THREE.CylinderGeometry(0.066, 0.082, 0.34, 14);
    mesh(up, cloth, [s * 0.02, -0.15, 0], [0, 0, s * 0.1], a);
    const f = joint(s * 0.04, -0.31, 0, a);
    mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.3, 14), cloth, [0, -0.12, 0.02], [-0.12, 0, 0], f);
    mesh(new THREE.SphereGeometry(0.042, 10, 8), dark, [0, -0.29, 0.04], null, f);
    return { a, f };
  };
  const L = arm(-1), R = arm(1);
  const leg = s => {
    const l = joint(s * 0.09, 0.62, 0, g);
    mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.5, 12), dark, [0, -0.3, 0], null, l);
    const b = new THREE.CapsuleGeometry(0.05, 0.15, 5, 10);
    b.rotateX(Math.PI / 2);
    mesh(b, boot, [0, -0.565, 0.045], null, l);
    return l;
  };
  const l1 = leg(-1), l2 = leg(1);
  for (const o of [head, L.f, R.f, L.a, R.a, l1, l2, body]) { o.userData.noMerge = false; mergeStatic(o); o.userData.noMerge = true; }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData.noMerge = true; } });
  void coat;
  g.position.y = PARK_Y;

  const me = {
    group: g,
    x: 0, z: 0, yaw: 0, shown: false,
    /** Stand or walk at a point. `stride`: how far it has walked, which its legs follow; `moving` 0 to 1; `carry`: arms round a load. */
    pose(x, y, z, yaw, stride = 0, carry = 0, moving = 1, t = 0) {
      me.x = x; me.z = z; me.yaw = yaw; me.shown = true;
      const w = stride * 2.1, s = Math.sin(w) * moving, sway = (1 - moving) * Math.sin(t * 1.1);
      g.position.set(x, y + 0.018 * Math.abs(Math.cos(w)) * moving, z);
      g.rotation.y = yaw;
      l1.rotation.x = -0.5 * s; l2.rotation.x = 0.5 * s;
      body.rotation.set(0.07 * moving - 0.05 * carry, 0.07 * s, 0.018 * s + 0.006 * sway);
      head.rotation.set(0.1 + 0.03 * sway, -0.07 * s, 0);
      for (const [q, k] of [[L, 1], [R, -1]]) { q.a.rotation.x = carry ? -0.95 : 0.36 * s * k; q.f.rotation.x = carry ? -0.75 : -0.16; }
    },
    park() { me.shown = false; g.position.y = PARK_Y; }
  };
  return me;
}
