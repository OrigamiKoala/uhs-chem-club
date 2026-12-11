/**
 * ligar-mol3d.js — a molecule standing on its card as a solid: balls on rods, lone pairs as faint lobes, the pull of each bond as an
 * arrow when the arrows tool lies on it.
 *
 * WHERE THE SHAPE IS THE IDEA, THE SHAPE IS A SOLID (CLAUDE.md, "Flat things are drawn flat; spatial things are 3D objects"). A
 * molecule card is the picture of a molecule seen from one side; at `3D On` the tile carries the molecule itself, built from the very
 * same vectors the flat picture projects (`vsepr.planDomains`, turned by `domain-field.js` `dmolPose` when the field swings it), so
 * the picture is honest either way: what is drawn is what is graded. The planner's axes are the table's: x across the plates, y up,
 * z toward the player.
 *
 * Pure over THREE like `ligar-props.js`; takes the same build context `c` a `piece3d` is given.
 */

import * as THREE from 'three';
import { COLOR as MODEL_COLOR } from './model-parts-ligar.js';

const RADIUS = { H: 0.2, C: 0.3, N: 0.29, O: 0.28, F: 0.25, B: 0.29, S: 0.34, Cl: 0.34, Br: 0.36, Xe: 0.38, Na: 0.36, K: 0.4, P: 0.33 };
const LEN = { H: 0.74, default: 0.9 };
const AMBER = 0xe59b24;

const rodBetween = (a, b, r, mat) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(A).lerp(B, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true;
  return m;
};

/** Turn a planner vector about the vertical by `yaw` (the card's presentation turn). */
const yawed = (v, yaw) => [v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw), v[1], -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw)];

/** Build a curved fused pi-bond bridge mesh between x0 and x1, arcing out in direction `dir` (0=up, etc.). */
function piBridgeMesh(x0, x1, y0, z0, dirY, dirZ, arch, rMid, mat) {
  const mx = (x0 + x1) / 2;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x0, y0 + dirY * arch * 0.45, z0 + dirZ * arch * 0.45),
    new THREE.Vector3(x0 + (x1 - x0) * 0.28, y0 + dirY * arch, z0 + dirZ * arch),
    new THREE.Vector3(mx, y0 + dirY * arch * 1.08, z0 + dirZ * arch * 1.08),
    new THREE.Vector3(x0 + (x1 - x0) * 0.72, y0 + dirY * arch, z0 + dirZ * arch),
    new THREE.Vector3(x1, y0 + dirY * arch * 0.45, z0 + dirZ * arch * 0.45)
  ]);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 18, rMid, 12, false), mat);
}

/** Build the HCN orbital model: H–C σ bond, C–N central σ bond, and two perpendicular fused π bonds (amber vertical + cyan horizontal). */
function buildHcnOrbitalModel(c, baseY) {
  const g = new THREE.Group();
  const reach = Math.min(c.hw, c.hh) * 0.72;
  const k = reach;
  const mat = color => c.own(new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.1 }));

  const y = baseY + k * 0.72;
  const z = -c.hh * 0.08;
  const xH = -k * 0.96;
  const xC = -k * 0.16;
  const xN = k * 0.86;

  // Atom nuclei
  const hBall = new THREE.Mesh(new THREE.SphereGeometry(k * 0.15, 18, 14), mat(MODEL_COLOR.H));
  hBall.position.set(xH, y, z);
  const cBall = new THREE.Mesh(new THREE.SphereGeometry(k * 0.21, 20, 16), mat(MODEL_COLOR.C));
  cBall.position.set(xC, y, z);
  const nBall = new THREE.Mesh(new THREE.SphereGeometry(k * 0.20, 20, 16), mat(MODEL_COLOR.N));
  nBall.position.set(xN, y, z);
  g.add(hBall, cBall, nBall);

  // Sigma bond clouds (head-on overlap along the axis: green-gold)
  const sigmaMat = c.own(new THREE.MeshStandardMaterial({
    color: 0x84b93e,
    emissive: 0x2d4410,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    transparent: true,
    opacity: 0.84
  }));
  const sigmaHC = new THREE.Mesh(new THREE.CapsuleGeometry(k * 0.11, Math.max(0.01, (xC - xH) - k * 0.36), 8, 16), sigmaMat);
  sigmaHC.rotation.z = Math.PI / 2;
  sigmaHC.position.set((xH + xC) / 2, y, z);
  g.add(sigmaHC);

  const sigmaCN = new THREE.Mesh(new THREE.CapsuleGeometry(k * 0.125, Math.max(0.01, (xN - xC) - k * 0.42), 8, 16), sigmaMat);
  sigmaCN.rotation.z = Math.PI / 2;
  sigmaCN.position.set((xC + xN) / 2, y, z);
  g.add(sigmaCN);

  // First pi bond (vertical, top & bottom fused amber clouds)
  const piMat1 = c.own(new THREE.MeshStandardMaterial({
    color: 0xe59b24,
    emissive: 0x5c3606,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    transparent: true,
    opacity: 0.68,
    depthWrite: false
  }));
  g.add(piBridgeMesh(xC, xN, y, z, 1, 0, k * 0.46, k * 0.115, piMat1));
  g.add(piBridgeMesh(xC, xN, y, z, -1, 0, k * 0.46, k * 0.115, piMat1));

  // Second pi bond (horizontal, front & back fused cyan clouds, perpendicular to the first pi bond)
  const piMat2 = c.own(new THREE.MeshStandardMaterial({
    color: 0x2aa8e0,
    emissive: 0x0b3a52,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    transparent: true,
    opacity: 0.64,
    depthWrite: false
  }));
  g.add(piBridgeMesh(xC, xN, y, z, 0, 1, k * 0.46, k * 0.115, piMat2));
  g.add(piBridgeMesh(xC, xN, y, z, 0, -1, k * 0.46, k * 0.115, piMat2));

  return g;
}

/**
 * @param {object} c       the `piece3d` context (`hw`, `hh`, `own`)
 * @param {object} o       `{ hub, vectors, yaw, arrows, net, orbitals }`: `vectors` are the planner's (or the swung) vectors, `arrows` are
 *                         `[{ sym, d }]` per bond (positive `d`: the atom pulls harder), `net` the unit net pull or null
 * @param {number} baseY   the height of the tile's face
 */
export function buildMolModel(c, { hub, vectors, yaw = 0, arrows = null, net = null, orbitals = null, pair = null, pairs = null }, baseY) {
  if (orbitals === 'hcn-triple') return buildHcnOrbitalModel(c, baseY);
  const g = new THREE.Group();
  const reach = Math.min(c.hw, c.hh) * 0.62;
  const k = reach / 1.0;
  const mat = color => c.own(new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.08 }));
  const radiusOf = sym => (RADIUS[sym] || 0.3) * k * 0.62;
  // A molecule with a net dipole stands slightly back on the card so the painted arrow and δ+/δ− symbols sit cleanly right next to it.
  const centre = [0, baseY + reach * 0.62, net ? -c.hh * 0.28 : 0];
  const pos = (v, f) => { const w = yawed(v, yaw); return [centre[0] + w[0] * f * k, centre[1] + w[1] * f * k, centre[2] + w[2] * f * k]; };

  const hubBall = new THREE.Mesh(new THREE.SphereGeometry(radiusOf(hub), 22, 16), mat(MODEL_COLOR[hub] || MODEL_COLOR.H));
  hubBall.position.set(...centre);
  hubBall.castShadow = true;
  g.add(hubBall);

  const rod = mat(0x8c8376);
  const atomVectors = vectors.filter(v => v.kind === 'atom');
  for (const v of vectors) {
    if (v.kind === 'lone') {
      const lobe = new THREE.Mesh(
        new THREE.SphereGeometry(k * 0.19, 16, 12),
        c.own(new THREE.MeshPhysicalMaterial({ color: 0xb9a56a, roughness: 0.2, transparent: true, opacity: 0.5 }))
      );
      lobe.scale.set(0.9, 1.25, 0.9);
      lobe.position.set(...pos(v.v, 0.62));
      g.add(lobe);
      continue;
    }
    const f = v.sym === 'H' ? LEN.H : LEN.default;
    const end = pos(v.v, f);
    const n = Math.min(3, v.mult || 1);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * k * 0.09;
      g.add(rodBetween([centre[0], centre[1] + off, centre[2]], [end[0], end[1] + off, end[2]], k * 0.028, rod));
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radiusOf(v.sym), 20, 14), mat(MODEL_COLOR[v.sym] || MODEL_COLOR.H));
    ball.position.set(...end);
    ball.castShadow = true;
    g.add(ball);
  }

  // The shared pair (`pair`, a two-atom card): two electrons on the bond as far toward the stronger-pulling atom as its share, each
  // trembling about that point, so a bond shared evenly, unevenly and all but handed over can be told apart at a glance.
  // `pairs` (why-audit fix H) does the same for every bond of a larger molecule, one pair to a bond, in atom order.
  const sharedPairs = pairs ? pairs.map((ps, i) => ({ v: atomVectors[i], t: ps.t })).filter(x => x.v) : (pair && atomVectors.length === 1 ? [{ v: atomVectors[0], t: pair.t }] : []);
  if (sharedPairs.length) {
    const eMat = mat(0xf2ecdf);
    const er = k * (pairs ? 0.055 : 0.07);
    const eGeo = c.own(new THREE.SphereGeometry(er, 12, 8));
    const homes = [];
    for (const { v, t } of sharedPairs) {
      const end = pos(v.v, v.sym === 'H' ? LEN.H : LEN.default);
      const at = centre.map((x, i) => x + (end[i] - x) * t);
      for (const d of [-1, 1]) homes.push([at[0], at[1] + k * (pairs ? 0.12 : 0.2), at[2] + d * er * 1.3]);
    }
    const balls = homes.map(h => { const m = new THREE.Mesh(eGeo, eMat); m.position.set(...h); g.add(m); return m; });
    let t = 0;
    g.userData.tick = (dt, still) => {
      if (still) return;
      t += Math.min(0.05, Math.max(0, dt));
      balls.forEach((m, i) => m.position.set(homes[i][0] + Math.sin(t * 9 + i * 2) * er * 0.5, homes[i][1] + Math.cos(t * 7 + i) * er * 0.4, homes[i][2] + Math.sin(t * 11 + i * 3) * er * 0.4));
    };
  }

  // The arrows tool: for nonpolar molecules, draw bond-by-bond arrows along each bond; polar molecules paint their net arrow & δ+/δ− directly on the card face.
  if (arrows) {
    if (net) return g;
    const amber = mat(AMBER);
    arrows.forEach((a, i) => {
      const v = atomVectors[i];
      if (!v || Math.abs(a.d) < 0.01) return;
      const from = a.d >= 0 ? 0.18 : 0.8;
      const to = a.d >= 0 ? 0.8 : 0.18;
      const lift = k * 0.12;
      const p0 = pos(v.v, from);
      const p1 = pos(v.v, to);
      p0[1] += lift; p1[1] += lift;
      g.add(rodBetween(p0, p1, k * 0.04, amber));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(k * 0.11, k * 0.22, 10), amber);
      cone.position.set(...p1);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize());
      g.add(cone);
    });
  }
  return g;
}
