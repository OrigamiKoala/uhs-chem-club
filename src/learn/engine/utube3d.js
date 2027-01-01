/**
 * engine/utube3d.js — a glass U-tube with a membrane across its foot, standing in a clamp stand, for the osmosis bench at 3D On.
 *
 * The tube is one bent pipe of heavy laboratory glass (`lab-glass.js`): an outer face, an inner face and two polished rims. The liquid is a
 * body of its own inside it, cut at two levels that move (`set({ left, right })`, shares of the arm). A steel collar holds the membrane at the
 * lowest point, and the clamp, rod and foot are the laboratory's own (`three/labware.js` proportions, machined steel and cast iron).
 */

import { glassMaterial, liquidMaterial } from './lab-glass.js';

/** `w` between the arms' middles, `h` the height, `r` the pipe's outer radius, all in metres. */
export function buildUTube(THREE, { w, h, r, own = m => m, tints = ['#8fb0c9', '#c9a06a'] }) {
  const g = new THREE.Group(); g.name = 'utube';
  const wall = r * 0.16; const ir = r - wall; const bend = w / 2; const base = r + h * 0.05;
  const path = (y0, y1) => {
    const P = new THREE.CurvePath(); const yb = base + bend;
    P.add(new THREE.LineCurve3(new THREE.Vector3(-bend, y0, 0), new THREE.Vector3(-bend, yb, 0)));
    const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (i / 12) * Math.PI; return new THREE.Vector3(Math.cos(a) * bend, yb + Math.sin(a) * bend, 0); });
    P.add(new THREE.CatmullRomCurve3(arc));
    P.add(new THREE.LineCurve3(new THREE.Vector3(bend, yb, 0), new THREE.Vector3(bend, y1, 0)));
    return P;
  };
  const glass = glassMaterial(THREE, own);
  const shell = path(h, h);
  for (const [rad, order] of [[r, 6], [ir, 3]]) { const m = new THREE.Mesh(own(new THREE.TubeGeometry(shell, 72, rad, 24, false)), glass); m.renderOrder = order; g.add(m); }
  for (const x of [-bend, bend]) { const rim = new THREE.Mesh(own(new THREE.TorusGeometry(r - wall / 2, wall * 0.62, 8, 28)), glass); rim.rotation.x = Math.PI / 2; rim.position.set(x, h, 0); rim.renderOrder = 7; g.add(rim); }

  /* The liquid: half a bend and an arm on each side of the membrane, so each side keeps its own tint. */
  const lr = ir * 0.985; const yb = base + bend; const span = h - yb;
  const arms = [-1, 1].map((s, k) => {
    const body = liquidMaterial(THREE, own, { tint: tints[k], opacity: 0.42 }); const face = liquidMaterial(THREE, own, { tint: tints[k], opacity: 0.6 });
    const pts = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * 1.5 + s * (i / 8) * (Math.PI / 2); return new THREE.Vector3(Math.cos(a) * bend, yb + Math.sin(a) * bend, 0); });
    const elbow = new THREE.Mesh(own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, lr, 20, false)), body); elbow.renderOrder = 4;
    const arm = new THREE.Mesh(own(new THREE.CylinderGeometry(lr, lr, 1, 24, 1, true).translate(0, 0.5, 0)), body); arm.position.set(s * bend, yb, 0); arm.renderOrder = 4;
    const top = new THREE.Mesh(own(new THREE.CircleGeometry(lr, 28)), face); top.rotation.x = -Math.PI / 2; top.renderOrder = 5;
    const lip = new THREE.Mesh(own(new THREE.TorusGeometry(lr * 0.97, lr * 0.05, 6, 28)), face); lip.rotation.x = Math.PI / 2; lip.renderOrder = 5;
    g.add(elbow, arm, top, lip);
    return { arm, top, lip, x: s * bend };
  });

  /* The collar and its membrane, at the lowest point. */
  const steel = own(new THREE.MeshStandardMaterial({ color: 0xa9adb0, roughness: 0.3, metalness: 0.9 }));
  const iron = own(new THREE.MeshStandardMaterial({ color: 0x3b3d3e, roughness: 0.62, metalness: 0.55 }));
  const skin = own(new THREE.MeshStandardMaterial({ color: 0xd9cfb4, roughness: 0.82, side: THREE.DoubleSide }));
  const cork = own(new THREE.MeshStandardMaterial({ color: 0x9a7348, roughness: 0.92 }));
  const cyl = (mat, r0, r1, len, seg = 24) => new THREE.Mesh(own(new THREE.CylinderGeometry(r0, r1, len, seg)), mat);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(own(new THREE.TorusGeometry(r * 1.06, r * 0.14, 10, 32)), steel); c.position.set(s * r * 0.2, base, 0); c.rotation.y = Math.PI / 2; g.add(c); }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const b = cyl(steel, r * 0.09, r * 0.09, r * 0.78, 10); b.rotation.z = Math.PI / 2; b.position.set(0, base + Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); g.add(b); }
  const film = new THREE.Mesh(own(new THREE.CircleGeometry(ir * 1.02, 28)), skin); film.rotation.y = Math.PI / 2; film.position.y = base; film.renderOrder = 4; g.add(film);

  /* The stand behind it: a cast foot, a ground rod, and a cork-lined clamp on each arm. */
  const back = -r * 2.6; const foot = new THREE.Mesh(own(new THREE.BoxGeometry(w * 1.1, h * 0.03, r * 5.6)), iron); foot.position.set(0, h * 0.015, back * 0.35); g.add(foot);
  const rod = cyl(steel, r * 0.2, r * 0.2, h * 1.04); rod.position.set(0, h * 0.53, back); g.add(rod);
  const bar = cyl(steel, r * 0.15, r * 0.15, w + r * 1.6); bar.rotation.z = Math.PI / 2; bar.position.set(0, h * 0.66, back + r * 0.36); g.add(bar);
  const boss = new THREE.Mesh(own(new THREE.BoxGeometry(r * 0.8, r * 0.9, r * 0.9)), iron); boss.position.set(0, h * 0.66, back + r * 0.18); g.add(boss);
  for (const s of [-1, 1]) {
    const arm = cyl(steel, r * 0.13, r * 0.13, Math.abs(back) - r * 1.2, 12); arm.rotation.x = Math.PI / 2; arm.position.set(s * bend, h * 0.66, back / 2 - r * 0.42); g.add(arm);
    const jaw = new THREE.Mesh(own(new THREE.TorusGeometry(r * 1.2, r * 0.13, 8, 26, Math.PI * 1.35)), steel); jaw.rotation.set(Math.PI / 2, 0, Math.PI * 0.825 + Math.PI); jaw.position.set(s * bend, h * 0.66, 0); g.add(jaw);
    const pad = new THREE.Mesh(own(new THREE.CylinderGeometry(r * 1.13, r * 1.13, r * 0.5, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76)), cork); pad.position.set(s * bend, h * 0.66, 0); g.add(pad);
  }
  for (const m of g.children) if (m.material === steel || m.material === iron) m.castShadow = true;

  g.userData.set = ({ left, right }) => {
    [left, right].forEach((v, i) => { const a = arms[i]; const y = Math.max(0.02, Math.min(0.97, v)) * span; a.arm.scale.y = y; a.top.position.set(a.x, yb + y, 0); a.lip.position.set(a.x, yb + y, 0); });
  };
  g.userData.set({ left: 0.5, right: 0.5 });
  return g;
}
