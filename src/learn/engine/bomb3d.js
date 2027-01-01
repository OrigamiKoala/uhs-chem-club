/**
 * engine/bomb3d.js — a bomb calorimeter for Ember Reach's bench at 3D On: the parts a real one has, at bench size.
 *
 * A thick turned-steel bomb with a knurled screw collar, a gas valve and two firing posts stands under water in a polished pail. The pail sits
 * in a felt-lined jacket, cut away at the front so the water and the bomb are seen. A stirrer on a rod and a glass thermometer reach down into
 * the water from a crossbar. `set({ rise })` runs the thermometer's thread up; `tick` turns the stirrer. Pure over THREE.
 */

import { glassMaterial, liquidMaterial } from './lab-glass.js';

/** `r` the jacket's outer radius in metres. */
export function buildBomb(THREE, { r, own = m => m }) {
  const g = new THREE.Group(); g.name = 'bomb-calorimeter';
  const std = o => own(new THREE.MeshStandardMaterial(o));
  const steel = std({ color: 0xb4b7b8, roughness: 0.26, metalness: 0.95 }); const satin = std({ color: 0x9b9fa1, roughness: 0.42, metalness: 0.9, side: THREE.DoubleSide });
  const enamel = std({ color: 0x2f3d38, roughness: 0.46, metalness: 0.15, side: THREE.DoubleSide }); const felt = std({ color: 0x8b8375, roughness: 1, side: THREE.DoubleSide });
  const brass = std({ color: 0xa8874a, roughness: 0.34, metalness: 0.9 }); const rubber = std({ color: 0x1b1a19, roughness: 0.85 }); const red = std({ color: 0x9c2a22, roughness: 0.35 });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(own(geo), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const turn = (pts, mat, from = 0, len = Math.PI * 2, seg = 48) => { const m = new THREE.Mesh(own(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg, from, len)), mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const H = r * 1.75; const open = Math.PI * 0.62; const from = open / 2; const len = Math.PI * 2 - open; // the cut faces +z

  /* The jacket: an enamelled shell with a rolled rim and felt inside, its front third taken away. */
  turn([[r * 0.99, 0], [r, r * 0.02], [r, H * 0.97], [r * 0.985, H], [r * 0.95, H], [r * 0.94, H * 0.985]], enamel, from, len);
  turn([[r * 0.94, H * 0.985], [r * 0.86, H * 0.985], [r * 0.86, r * 0.06]], felt, from, len);
  turn([[0.0001, r * 0.06], [r * 0.99, r * 0.06], [r, r * 0.04], [r, 0], [0.0001, 0]], enamel);
  for (const s of [-1, 1]) { const a = Math.PI / 2 - s * from; const e = add(new THREE.BoxGeometry(r * 0.14, H * 0.94, r * 0.012), enamel, Math.cos(a) * r * 0.925, H * 0.51, Math.sin(a) * r * 0.925); e.rotation.y = -a; }
  for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(r * 0.07, r * 0.085, r * 0.05, 16), rubber, Math.cos(i * 2.094 + 0.5) * r * 0.8, r * 0.012, Math.sin(i * 2.094 + 0.5) * r * 0.8);

  /* The pail of water: polished steel behind, glass in front where the jacket is open. */
  const pr = r * 0.74; const py = r * 0.1; const ph = H * 0.8;
  turn([[0.0001, py], [pr, py], [pr, py + ph], [pr * 1.03, py + ph + r * 0.015], [pr * 1.03, py + ph + r * 0.03]], satin, from, len);
  turn([[0.0001, py], [pr, py]], satin);
  const pane = new THREE.Mesh(own(new THREE.CylinderGeometry(pr, pr, ph, 24, 1, true, -open / 2, open)), glassMaterial(THREE, own)); pane.position.y = py + ph / 2; pane.renderOrder = 6; g.add(pane);
  const wet = liquidMaterial(THREE, own, { tint: '#9dbccb', opacity: 0.24 }); const top = liquidMaterial(THREE, own, { tint: '#a9c6d2', opacity: 0.5 });
  const body = new THREE.Mesh(own(new THREE.CylinderGeometry(pr * 0.985, pr * 0.985, ph * 0.84, 40, 1, true)), wet); body.position.y = py + ph * 0.42; body.renderOrder = 4; g.add(body);
  const face = new THREE.Mesh(own(new THREE.CircleGeometry(pr * 0.985, 40)), top); face.rotation.x = -Math.PI / 2; face.position.y = py + ph * 0.84; face.renderOrder = 5; g.add(face);

  /* The bomb: a thick cup, its screw collar with cut knurls, a domed head, the valve and the two firing posts. */
  const b = r * 0.34; const y0 = py + r * 0.05; const bh = H * 0.42;
  turn([[0.0001, y0], [b * 0.86, y0], [b * 0.96, y0 + r * 0.03], [b, y0 + r * 0.07], [b, y0 + bh], [b * 0.9, y0 + bh]], steel);
  const cy = y0 + bh - r * 0.02; turn([[b * 0.98, cy], [b * 1.16, cy + r * 0.015], [b * 1.16, cy + r * 0.2], [b * 1.08, cy + r * 0.225], [b * 0.6, cy + r * 0.27], [0.0001, cy + r * 0.29]], steel);
  const knurl = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(r * 0.011, r * 0.011, r * 0.16, 6)), satin, 40); const M = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; knurl.setMatrixAt(i, M.makeTranslation(Math.cos(a) * b * 1.165, cy + r * 0.108, Math.sin(a) * b * 1.165)); } knurl.castShadow = true; g.add(knurl);
  const hy = cy + r * 0.28; add(new THREE.CylinderGeometry(r * 0.045, r * 0.055, r * 0.12, 6), brass, 0, hy + r * 0.05, 0); add(new THREE.CylinderGeometry(r * 0.08, r * 0.08, r * 0.03, 20), satin, 0, hy + r * 0.12, 0);
  const wire = (x, mat) => { const P = [[x, hy, r * 0.03], [x * 1.3, hy + r * 0.25, r * 0.02], [x * 2.6, H * 0.92, -r * 0.05], [x * 4.2, H * 1.05, -r * 0.18], [x * 6.6, H * 0.99, -r * 0.35], [x * 7.6, H * 0.7, -r * 0.62]].map(p => new THREE.Vector3(...p)); const m = new THREE.Mesh(own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, r * 0.016, 8)), mat); m.castShadow = true; g.add(m); add(new THREE.CylinderGeometry(r * 0.028, r * 0.028, r * 0.07, 12), brass, x, hy + r * 0.02, r * 0.03); };
  wire(-r * 0.15, rubber); wire(r * 0.15, red);

  /* The crossbar over the pail, the stirrer and the thermometer. */
  const bar = add(new THREE.CylinderGeometry(r * 0.032, r * 0.032, r * 1.92, 14), satin, 0, H + r * 0.03, r * 0.06); bar.rotation.z = Math.PI / 2;
  const stir = new THREE.Group(); stir.position.set(-r * 0.54, 0, r * 0.06); g.add(stir);
  const rod = new THREE.Mesh(own(new THREE.CylinderGeometry(r * 0.016, r * 0.016, H * 0.92, 10)), steel); rod.position.y = H * 0.66; stir.add(rod);
  for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(own(new THREE.BoxGeometry(r * 0.13, r * 0.05, r * 0.008)), steel); v.rotation.set(0.6, (i * Math.PI * 2) / 3, 0, 'YXZ'); v.position.set(Math.cos((i * Math.PI * 2) / 3) * r * 0.07, H * 0.24, -Math.sin((i * Math.PI * 2) / 3) * r * 0.07); stir.add(v); }
  const pulley = new THREE.Mesh(own(new THREE.CylinderGeometry(r * 0.09, r * 0.09, r * 0.04, 24)), brass); pulley.position.y = H * 1.12; stir.add(pulley);
  const tx = r * 0.54; const tr = r * 0.034; const ty = H * 0.3; const tl = H * 1.12;
  const tube = new THREE.Mesh(own(new THREE.CylinderGeometry(tr, tr, tl, 18)), glassMaterial(THREE, own)); tube.position.set(tx, ty + tl / 2, r * 0.06); tube.renderOrder = 7; g.add(tube);
  const cork = add(new THREE.CylinderGeometry(r * 0.085, r * 0.07, r * 0.11, 18), std({ color: 0x9a7348, roughness: 0.92 }), tx, H + r * 0.03, r * 0.06); cork.castShadow = true;
  add(new THREE.SphereGeometry(tr * 0.86, 16, 12), red, tx, ty + tr, r * 0.06);
  const thread = add(new THREE.CylinderGeometry(tr * 0.3, tr * 0.3, 1, 10).translate(0, 0.5, 0), red, tx, ty + tr, r * 0.06); thread.scale.y = tl * 0.62;

  g.userData.set = ({ rise = 0 }) => { thread.scale.y = tl * (0.62 + 0.05 * rise); };
  g.userData.tick = (dt, still) => { if (!still) stir.rotation.y += dt * 9; };
  return g;
}
