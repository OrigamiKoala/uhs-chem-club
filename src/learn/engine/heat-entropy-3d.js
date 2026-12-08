/**
 * engine/heat-entropy-3d.js — the solids of the two entropy instruments (`table/kits/heat-entropy.js`).
 *
 *   spread  a glass box with a steel hairline at halfway, its particles drifting as balls (one instanced mesh), and the trace of the share
 *           on the left drawn as a line lying on the plate, from the same clock as the balls, so the two always agree.
 *   freeze  a crystal of atoms on a cast base; each atom shakes about its site as far as the dial's temperature allows, and a faint
 *           shell round each site shows how far it goes. At 0 K the atoms stand still and the shells are gone.
 *
 * Both read their positions from the pure functions the flat bench uses, so the motion is the same picture in either view.
 */

import * as THREE from 'three';
import { spreadAt, spreadN, spreadTrace, spreadLayout, SPREAD_NS, SPREAD_SAMPLES, freezeAt, freezeT, swingAt, freezeLayout, FREEZE_GRID, AMP } from '../table/kits/heat-entropy.js';
import { PLATE_COLORS } from './plates.js';

const mesh = (geo, mat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = false; return m; };
const std = (own, color, roughness = 0.45, metalness = 0.1, extra = {}) => own(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));
const tmp = new THREE.Object3D();

/** A glass-walled box `w` x `d` and `h` high, standing on y = 0. */
function glassWalls(g, w, d, h, m) {
  const t = 0.003;
  g.add(mesh(new THREE.BoxGeometry(w, 0.006, d), m.labCast));
  for (const z of [-d / 2, d / 2]) { const p = mesh(new THREE.BoxGeometry(w, h, t), m.labPane); p.position.set(0, 0.006 + h / 2, z); g.add(p); }
  for (const x of [-w / 2, w / 2]) { const p = mesh(new THREE.BoxGeometry(t, h, d), m.labPane); p.position.set(x, 0.006 + h / 2, 0); g.add(p); }
}

export function dressSpread(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const L = spreadLayout(f);
  const g = new THREE.Group();
  const bw = (L.box.x1 - L.box.x0) * s;
  const bd = (L.box.y1 - L.box.y0) * s;
  const bh = Math.min(0.12, bw * 0.45);
  const centre = toPlate({ x: box.x0 + (L.box.x0 + L.box.x1) / 2, y: box.y0 + (L.box.y0 + L.box.y1) / 2 });
  const cage = new THREE.Group();
  cage.position.set(centre.x, c.ground + 0.002, centre.z);
  glassWalls(cage, bw, bd, bh, m);
  // The halfway line, across the floor and the rim: a mark, not a wall; the particles pass through it.
  for (const y of [0.0075, 0.006 + bh]) { const bar = mesh(new THREE.BoxGeometry(0.0025, 0.0025, bd), m.labSteel); bar.position.set(0, y, 0); cage.add(bar); }
  g.add(cage);

  const max = SPREAD_NS[SPREAD_NS.length - 1];
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), std(own, PLATE_COLORS.phosphor, 0.4, 0.05), max);
  balls.castShadow = false;
  cage.add(balls);

  // The trace lies on the plate over the flat axes.
  const R = L.trace;
  const pts = new Float32Array(SPREAD_SAMPLES * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const trace = new THREE.Line(lineGeo, own(new THREE.LineBasicMaterial({ color: PLATE_COLORS.phosphor })));
  g.add(trace);

  let n = spreadN(f);
  let clock = 0;
  const place = () => {
    const r = Math.min(bw, bd) * (n > 20 ? 0.022 : 0.05);
    for (let i = 0; i < max; i++) {
      if (i < n) {
        const [u, v, w] = spreadAt(i, clock);
        tmp.position.set(-bw / 2 + r + u * (bw - 2 * r), 0.006 + r + w * (bh - 2 * r), -bd / 2 + r + (1 - v) * (bd - 2 * r));
        tmp.scale.setScalar(r);
      } else tmp.scale.setScalar(0);
      tmp.updateMatrix();
      balls.setMatrixAt(i, tmp.matrix);
    }
    balls.count = n;
    balls.instanceMatrix.needsUpdate = true;
    spreadTrace(n, clock).forEach((sh, k) => {
      const q = toPlate({ x: box.x0 + R.x0 + (R.x1 - R.x0) * (k / (SPREAD_SAMPLES - 1)), y: box.y0 + R.y1 - sh * (R.y1 - R.y0) });
      pts[k * 3] = q.x; pts[k * 3 + 1] = c.ground + 0.003; pts[k * 3 + 2] = q.z;
    });
    lineGeo.attributes.position.needsUpdate = true;
  };
  place();
  g.userData.sync = fx => { n = spreadN(fx); place(); };
  g.userData.update = g.userData.sync;
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return g;
}

export function dressFreeze(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const L = freezeLayout(f);
  const { cols, rows } = FREEZE_GRID;
  const layers = 3;
  const pitch = L.pitch * s;
  const g = new THREE.Group();
  const centre = toPlate({ x: box.x0 + (L.x0 + L.x0 + cols * L.pitch) / 2, y: box.y0 + (L.y0 + L.y0 + rows * L.pitch) / 2 });
  const crystal = new THREE.Group();
  crystal.position.set(centre.x, c.ground + 0.002, centre.z);
  g.add(crystal);
  const base = mesh(new THREE.BoxGeometry(cols * pitch, 0.005, rows * pitch), m.labCast);
  base.position.y = 0.0025;
  crystal.add(base);
  const n = cols * rows * layers;
  const r = pitch * 0.17;
  const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), std(own, '#b8bdd6', 0.35, 0.2), n);
  const shells = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), std(own, PLATE_COLORS.dust, 0.8, 0, { transparent: true, opacity: 0.14, depthWrite: false }), n);
  atoms.castShadow = false;
  crystal.add(shells, atoms);
  const site = i => {
    const c0 = i % cols; const r0 = Math.floor(i / cols) % rows; const l0 = Math.floor(i / (cols * rows));
    return [(c0 - (cols - 1) / 2) * pitch, 0.005 + r + l0 * pitch, (r0 - (rows - 1) / 2) * pitch];
  };
  const ampOf = T => swingAt(T) * pitch * AMP;
  let target = ampOf(freezeT(f));
  let amp = target;
  let clock = 0;
  const place = () => {
    for (let i = 0; i < n; i++) {
      const p = site(i); const d = freezeAt(i, clock);
      tmp.position.set(p[0] + d[0] * amp, p[1] + d[2] * amp * 0.8, p[2] + d[1] * amp);
      tmp.scale.setScalar(r); tmp.updateMatrix(); atoms.setMatrixAt(i, tmp.matrix);
      tmp.position.set(p[0], p[1], p[2]);
      tmp.scale.setScalar(target > 1e-6 ? target + r : 0); tmp.updateMatrix(); shells.setMatrixAt(i, tmp.matrix);
    }
    atoms.instanceMatrix.needsUpdate = true;
    shells.instanceMatrix.needsUpdate = true;
  };
  place();
  g.userData.sync = fx => { target = ampOf(freezeT(fx)); place(); };
  g.userData.update = g.userData.sync;
  g.userData.tick = (dt, still) => {
    if (still || !(dt > 0)) return;
    clock += Math.min(dt, 0.1);
    amp += (target - amp) * Math.min(1, dt * 1.6);
    if (Math.abs(target - amp) < 1e-5) amp = target;
    place();
  };
  return g;
}
