/**
 * kits/cell-ox.js — Close-up microscopic 3D oxidation & electron-transfer explorer (`cellmicro`)
 * and clean tactile selection grid (`cellpickgrid`) for Brinewire's oxidation-numbers & redox bench.
 *
 *   CELLMICRO
 *     - mode 'transfer': two close-up 3D atoms/ions with labeled glowing e⁻ transferring from donor to acceptor.
 *     - mode 'molecule': close-up 3D ball-and-stick molecule/ion (H₂O, CO₂, SO₄²⁻, MnO₄⁻) with large atom oxidation labels.
 *     - mode 'agents':   clean, uncluttered OIL RIG & oxidizing/reducing agent electron-transfer diagram
 *                        (Atom A —e⁻→ Atom B, each labeled with loses/gains electrons, oxidized/reduced, reducing/oxidizing agent).
 *     At 3D On (`b.bodies`), `paintMicro` draws ONLY the clean non-overlapping plate caption/formula strip (never a 2D
 *     projection under the 3D atoms); at 3D Off it draws the equivalent crisp 2D diagram.
 *
 *   CELLPICKGRID
 *     - clean SCOURED PLATE toggle cards (no golden Saturn rings, no "chosen" text — selected items light up in amber).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './cell-registry.js';
import { frameOf } from './matter-draw.js';
import { fixtureLayout } from '../layout.js';
import { addTourText } from '../tour.js';
import { put } from './cell-board.js';
import { TEXT_RES, TEXT_ANISO } from '../../engine/text-res.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

const frac = x => x - Math.floor(x);
const ease = t => t * t * (3 - 2 * t);

/* ------------------------------------------------------------------ 3D molecule geometries (unit scale) */

const MOL_PRESETS = {
  H2O: {
    atoms: [
      { sym: 'O', ox: '−2', pos: [0, 0.06, 0], r: 0.14, col: '#d9534f' },
      { sym: 'H', ox: '+1', pos: [-0.24, -0.10, 0], r: 0.095, col: '#e8e2d6' },
      { sym: 'H', ox: '+1', pos: [0.24, -0.10, 0], r: 0.095, col: '#e8e2d6' }
    ],
    bonds: [[0, 1], [0, 2]],
    eq: 'H₂O (neutral):  2(+1) + (−2) = 0'
  },
  CO2: {
    atoms: [
      { sym: 'C', ox: '?', pos: [0, 0, 0], r: 0.135, col: '#9098a4', accent: true },
      { sym: 'O', ox: '−2', pos: [-0.32, 0, 0], r: 0.13, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [0.32, 0, 0], r: 0.13, col: '#d9534f' }
    ],
    bonds: [[0, 1], [0, 2]],
    eq: 'CO₂ (charge 0):  C + 2(−2) = 0'
  },
  SO4: {
    atoms: [
      { sym: 'S', ox: '+6', pos: [0, 0, 0], r: 0.145, col: '#e0b84c', accent: true },
      { sym: 'O', ox: '−2', pos: [0.22, 0.20, 0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.22, 0.20, -0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.22, -0.20, 0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [0.22, -0.20, -0.14], r: 0.115, col: '#d9534f' }
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
    eq: 'SO₄²⁻ (charge −2):  S + 4(−2) = −2  →  S = +6'
  },
  MnO4: {
    atoms: [
      { sym: 'Mn', ox: '?', pos: [0, 0, 0], r: 0.15, col: '#a85ca0', accent: true },
      { sym: 'O', ox: '−2', pos: [0.23, 0.20, 0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.23, 0.20, -0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.23, -0.20, 0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [0.23, -0.20, -0.14], r: 0.115, col: '#d9534f' }
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
    eq: 'MnO₄⁻ (charge −1):  Mn + 4(−2) = −1'
  },
  MnO4Known: {
    atoms: [
      { sym: 'Mn', ox: '+7', pos: [0, 0, 0], r: 0.15, col: '#a85ca0', accent: true },
      { sym: 'O', ox: '−2', pos: [0.23, 0.20, 0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.23, 0.20, -0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.23, -0.20, 0.14], r: 0.115, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [0.23, -0.20, -0.14], r: 0.115, col: '#d9534f' }
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
    eq: 'MnO₄⁻ (4 O atoms)  →  MnO₂ (2 O atoms) in base'
  },
  NO3: {
    atoms: [
      { sym: 'N', ox: '+5', pos: [0, 0, 0], r: 0.135, col: '#5b8fd6', accent: true },
      { sym: 'O', ox: '−2', pos: [0, 0.28, 0], r: 0.12, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [-0.24, -0.14, 0], r: 0.12, col: '#d9534f' },
      { sym: 'O', ox: '−2', pos: [0.24, -0.14, 0], r: 0.12, col: '#d9534f' }
    ],
    bonds: [[0, 1], [0, 2], [0, 3]],
    eq: 'NO₃⁻ has 3 O atoms; NO has 1 O atom'
  },
  ClO: {
    atoms: [
      { sym: 'Cl', ox: '+1', pos: [-0.15, 0, 0], r: 0.145, col: '#69b364', accent: true },
      { sym: 'O', ox: '−2', pos: [0.18, 0, 0], r: 0.125, col: '#d9534f' }
    ],
    bonds: [[0, 1]],
    eq: 'ClO⁻ (1 O atom)  →  Cl⁻ in basic solution'
  }
};

/* ------------------------------------------------------------------ 2D painting (3D Off + clean plate footer at 3D On) */

function paintMicro(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const w = f.size.w;
  const h = f.size.h;
  const t = b.clock || 0;

  if (p.mode === 'agents') {
    // Clean, uncluttered OIL RIG & oxidizing/reducing agent diagram (flat panel or under 3D atoms)
    put(ctx, 'OIL RIG — Oxidation Is Loss · Reduction Is Gain', F.x(w / 2), F.y(5.8), F.size(2.5, 7.2), { color: AMBER, weight: 700, maxW: F.len(w - 4) });
    const lx = w * 0.24;
    const rx = w * 0.76;
    const ay = h * 0.40;
    if (!b.bodies) {
      // Left atom (donor)
      ctx.fillStyle = p.leftCol || '#b66a3e';
      ctx.beginPath(); ctx.arc(F.x(lx), F.y(ay), F.len(7.5), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f5ede0'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.lineWidth = 1;
      put(ctx, p.leftSym || 'A', F.x(lx), F.y(ay), F.size(3.6, 9), { color: '#0d0c0a', weight: 700 });
      // Right atom (acceptor)
      ctx.fillStyle = p.rightCol || '#4f86a8';
      ctx.beginPath(); ctx.arc(F.x(rx), F.y(ay), F.len(7.5), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f5ede0'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.lineWidth = 1;
      put(ctx, p.rightSym || 'B', F.x(rx), F.y(ay), F.size(3.6, 9), { color: '#0d0c0a', weight: 700 });
      // Clean transfer arrow with animated e⁻
      const x0 = lx + 10.5; const x1 = rx - 10.5;
      ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1.8, F.len(0.55));
      ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(ay)); ctx.lineTo(F.x(x1), F.y(ay)); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(F.x(x1 - 3.2), F.y(ay - 2.2));
      ctx.lineTo(F.x(x1), F.y(ay));
      ctx.lineTo(F.x(x1 - 3.2), F.y(ay + 2.2));
      ctx.stroke(); ctx.lineWidth = 1;
      const u = ease(frac(t * 0.45));
      const ex = x0 + (x1 - x0) * u;
      const ey = ay - Math.sin(u * Math.PI) * 5.2;
      ctx.fillStyle = AMBER;
      ctx.beginPath(); ctx.arc(F.x(ex), F.y(ey), F.len(2.6), 0, Math.PI * 2); ctx.fill();
      put(ctx, 'e⁻', F.x(ex), F.y(ey), F.size(2.2, 6.5), { color: '#0d0c0a', weight: 700 });
    }
    // Crisp, uncluttered three-line labels directly under each atom (visible in both 2D and 3D)
    const y1 = h * 0.68; const y2 = h * 0.79; const y3 = h * 0.90;
    put(ctx, 'Loses electrons', F.x(lx), F.y(y1), F.size(2.4, 7.0), { color: '#e6dfd4', weight: 700 });
    put(ctx, 'Is oxidized', F.x(lx), F.y(y2), F.size(2.4, 7.0), { color: AMBER, weight: 700 });
    put(ctx, 'Reducing agent', F.x(lx), F.y(y3), F.size(2.6, 7.4), { color: '#8bd478', weight: 700 });

    put(ctx, 'Gains electrons', F.x(rx), F.y(y1), F.size(2.4, 7.0), { color: '#e6dfd4', weight: 700 });
    put(ctx, 'Is reduced', F.x(rx), F.y(y2), F.size(2.4, 7.0), { color: AMBER, weight: 700 });
    put(ctx, 'Oxidizing agent', F.x(rx), F.y(y3), F.size(2.6, 7.4), { color: '#7cc4e8', weight: 700 });
    return;
  }

  if (p.mode === 'transfer') {
    const lx = w * 0.25; const rx = w * 0.75; const ay = h * 0.44;
    if (p.header) put(ctx, p.header, F.x(w / 2), F.y(5.8), F.size(2.5, 7.2), { color: DUST, weight: 700, maxW: F.len(w - 4) });
    if (!b.bodies) {
      // Donor atom
      ctx.fillStyle = p.leftCol || '#8f9ca4';
      ctx.beginPath(); ctx.arc(F.x(lx), F.y(ay), F.len(7.8), 0, Math.PI * 2); ctx.fill();
      put(ctx, p.leftSym || 'Zn', F.x(lx), F.y(ay), F.size(3.6, 9), { color: '#0d0c0a', weight: 700 });
      // Acceptor ion
      ctx.fillStyle = p.rightCol || '#4f86a8';
      ctx.beginPath(); ctx.arc(F.x(rx), F.y(ay), F.len(7.8), 0, Math.PI * 2); ctx.fill();
      put(ctx, p.rightSym || 'Cu²⁺', F.x(rx), F.y(ay), F.size(3.4, 8.8), { color: '#0d0c0a', weight: 700 });
      // Moving electrons
      const nE = p.nE || 2;
      for (let i = 0; i < nE; i++) {
        const u = ease(frac(t * 0.42 + i * 0.14));
        const ex = (lx + 10) + ((rx - 10) - (lx + 10)) * u;
        const ey = ay + (i - (nE - 1) / 2) * 5.2 - Math.sin(u * Math.PI) * 5.5;
        ctx.fillStyle = AMBER;
        ctx.beginPath(); ctx.arc(F.x(ex), F.y(ey), F.len(2.4), 0, Math.PI * 2); ctx.fill();
        put(ctx, 'e⁻', F.x(ex), F.y(ey), F.size(2.0, 6.2), { color: '#0d0c0a', weight: 700 });
      }
    }
    if (p.leftSub) put(ctx, p.leftSub, F.x(lx), F.y(h * 0.80), F.size(2.5, 7.2), { color: '#f5ede0', weight: 700, maxW: F.len(w * 0.44) });
    if (p.rightSub) put(ctx, p.rightSub, F.x(rx), F.y(h * 0.80), F.size(2.5, 7.2), { color: '#f5ede0', weight: 700, maxW: F.len(w * 0.44) });
    if (p.footer) put(ctx, p.footer, F.x(w / 2), F.y(h * 0.92), F.size(2.3, 6.8), { color: AMBER, weight: 700, maxW: F.len(w - 4) });
    return;
  }

  if (p.mode === 'molecule') {
    const preset = MOL_PRESETS[p.mol] || MOL_PRESETS.CO2;
    if (p.header) put(ctx, p.header, F.x(w / 2), F.y(5.8), F.size(2.5, 7.2), { color: DUST, weight: 700, maxW: F.len(w - 4) });
    if (!b.bodies) {
      const cx = w / 2; const cy = h * 0.46; const sc = Math.min(w * 0.34, h * 0.42);
      const ang = t * 0.35;
      const proj = a => {
        const x = a.pos[0] * Math.cos(ang) + a.pos[2] * Math.sin(ang);
        const z = -a.pos[0] * Math.sin(ang) + a.pos[2] * Math.cos(ang);
        return { x: cx + x * sc * 1.45, y: cy - a.pos[1] * sc * 1.45, z, r: a.r * sc * 0.72, a };
      };
      const pts = preset.atoms.map(proj);
      ctx.strokeStyle = STEEL; ctx.lineWidth = Math.max(2, F.len(0.9));
      for (const [i, j] of preset.bonds) {
        ctx.beginPath(); ctx.moveTo(F.x(pts[i].x), F.y(pts[i].y)); ctx.lineTo(F.x(pts[j].x), F.y(pts[j].y)); ctx.stroke();
      }
      ctx.lineWidth = 1;
      for (const q of pts.slice().sort((u, v) => u.z - v.z)) {
        ctx.fillStyle = q.a.col;
        ctx.beginPath(); ctx.arc(F.x(q.x), F.y(q.y), F.len(q.r), 0, Math.PI * 2); ctx.fill();
        if (q.a.accent) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1; }
        put(ctx, `${q.a.sym} (${q.a.ox})`, F.x(q.x), F.y(q.y), F.size(2.4, 7.0), { color: '#0d0c0a', weight: 700, maxW: F.len(q.r * 2.2) });
      }
    }
    const eqLine = p.eq ?? preset.eq;
    if (eqLine) put(ctx, eqLine, F.x(w / 2), F.y(h - 4.4), F.size(2.6, 7.6), { color: AMBER, weight: 700, maxW: F.len(w - 4) });
  }
}

/* ------------------------------------------------------------------ 3D dress for cellmicro */

function makeSprite(THREE, w = 220, h = 64) {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = w * TEXT_RES; cvs.height = h * TEXT_RES;
  const tex = new THREE.CanvasTexture(cvs);
  tex.anisotropy = TEXT_ANISO;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false });
  const sp = new THREE.Sprite(mat);
  sp.renderOrder = 22;
  sp.userData = { _cvs: cvs, _tex: tex, _key: '' };
  return sp;
}

function drawSprite(sp, text, { bg = 'rgba(14,13,10,0.88)', border = '#8c8376', color = '#f5ede0', fontSize = 30 } = {}) {
  if (!sp) return;
  const key = `${text}|${bg}|${border}|${color}|${fontSize}`;
  if (sp.userData._key === key) return;
  sp.userData._key = key;
  const cvs = sp.userData._cvs;
  const ctx = cvs.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  ctx.setTransform(TEXT_RES, 0, 0, TEXT_RES, 0, 0);
  const cw = cvs.width / TEXT_RES; const ch = cvs.height / TEXT_RES;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 3.5;
  ctx.fillRect(6, 6, cw - 12, ch - 12);
  ctx.strokeRect(6, 6, cw - 12, ch - 12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.fillText(text, cw / 2, ch / 2, cw - 20);
  sp.userData._tex.needsUpdate = true;
}

function dressMicro(f, state, c) {
  const { THREE, scale: s, toPlate, box, ground } = c;
  const p = f.props;
  const group = new THREE.Group();
  group.name = 'cell-micro';
  const cx = (box.x0 + box.x1) / 2;
  const cy = box.y0 + f.size.h * (p.mode === 'agents' ? 0.36 : p.mode === 'molecule' ? 0.56 : 0.50);
  const center = toPlate({ x: cx, y: cy });
  const root = new THREE.Group();
  root.position.set(center.x, ground + (p.mode === 'molecule' ? 0.08 : 0.095), center.z);
  group.add(root);

  const mat = (col, metal = 0.25, rough = 0.42) => {
    const m = new THREE.MeshStandardMaterial({ color: col, metalness: metal, roughness: rough });
    m.userData.tableOwned = true;
    return m;
  };
  const span = Math.min(f.size.w * s, f.size.h * s * 1.45);
  let clock = 0;

  if (p.mode === 'transfer' || p.mode === 'agents') {
    const dx = Math.min(span * 0.36, f.size.w * s * 0.26);
    const R = Math.max(0.036, Math.min(0.068, span * 0.14));
    const leftMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), mat(p.leftCol || (p.mode === 'agents' ? '#b66a3e' : '#8f9ca4'), 0.45, 0.35));
    leftMesh.position.set(-dx, 0, 0);
    const rightMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), mat(p.rightCol || '#4f86a8', 0.35, 0.38));
    rightMesh.position.set(dx, 0, 0);
    root.add(leftMesh, rightMesh);

    // Clean amber transfer shaft + cone arrowhead
    const shaftLen = Math.max(0.04, dx * 2 - R * 2.8);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, shaftLen, 10), mat('#e59b24', 0.2, 0.4));
    shaft.rotation.z = -Math.PI / 2;
    shaft.position.set(-0.01, 0, 0);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.028, 12), mat('#e59b24', 0.2, 0.4));
    head.rotation.z = -Math.PI / 2;
    head.position.set(shaftLen / 2, 0, 0);
    root.add(shaft, head);

    // Atom labels
    const lSp = makeSprite(THREE, 200, 64);
    if (lSp) {
      drawSprite(lSp, p.leftSym || (p.mode === 'agents' ? 'Atom A' : 'Zn'), { border: '#e59b24' });
      lSp.position.set(-dx, R + 0.036, 0.02);
      lSp.scale.set(0.125, 0.04, 1);
      root.add(lSp);
    }
    const rSp = makeSprite(THREE, 200, 64);
    if (rSp) {
      drawSprite(rSp, p.rightSym || (p.mode === 'agents' ? 'Atom B' : 'Cu²⁺'), { border: '#7cc4e8' });
      rSp.position.set(dx, R + 0.036, 0.02);
      rSp.scale.set(0.125, 0.04, 1);
      root.add(rSp);
    }

    // Animated glowing electrons with crisp e⁻ label
    const nE = p.mode === 'agents' ? 1 : (p.nE || 2);
    const eMat = new THREE.MeshStandardMaterial({ color: '#e59b24', emissive: '#e59b24', emissiveIntensity: 0.45, roughness: 0.3 });
    eMat.userData.tableOwned = true;
    const electrons = Array.from({ length: nE }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.013, R * 0.28), 16, 12), eMat);
      root.add(m);
      let sp = null;
      if (i === 0) {
        sp = makeSprite(THREE, 120, 56);
        if (sp) {
          drawSprite(sp, p.eLabel || (nE > 1 ? `${nE} e⁻` : 'e⁻'), { bg: '#261b0b', border: '#e59b24', color: '#f6c25b', fontSize: 30 });
          sp.scale.set(0.09, 0.042, 1);
          root.add(sp);
        }
      }
      return { m, sp, i };
    });

    const tick = (dt, still) => {
      if (!still) clock += Math.min(dt, 0.05);
      const t = still ? 0.45 : clock;
      const x0 = -dx + R * 1.25; const x1 = dx - R * 1.25;
      for (const e of electrons) {
        const u = ease(frac(t * 0.42 + e.i * 0.16));
        const x = x0 + (x1 - x0) * u;
        const y = Math.sin(u * Math.PI) * (R * 1.45) + (e.i - (nE - 1) / 2) * 0.024;
        const z = (e.i - (nE - 1) / 2) * 0.022;
        e.m.position.set(x, y, z);
        if (e.sp) e.sp.position.set(x, y + 0.042, z + 0.02);
      }
    };
    tick(0, false);
    group.userData.tick = tick;
    return group;
  }

  if (p.mode === 'molecule') {
    const preset = MOL_PRESETS[p.mol] || MOL_PRESETS.CO2;
    const molRoot = new THREE.Group();
    root.add(molRoot);
    const M = Math.max(0.24, Math.min(0.38, span * 0.72));
    const bondMat = mat('#8c8376', 0.3, 0.5);
    const pts = preset.atoms.map(a => new THREE.Vector3(a.pos[0] * M, a.pos[1] * M, a.pos[2] * M));

    for (const [i, j] of preset.bonds) {
      const d = pts[j].clone().sub(pts[i]);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, d.length(), 10), bondMat);
      cyl.position.copy(pts[i]).add(pts[j]).multiplyScalar(0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      molRoot.add(cyl);
    }

    const labelNodes = [];
    preset.atoms.forEach((a, i) => {
      const r = a.r * M * 0.68;
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat(a.col, a.accent ? 0.45 : 0.25, 0.38));
      sphere.position.copy(pts[i]);
      molRoot.add(sphere);
      const sp = makeSprite(THREE, 176, 60);
      if (sp) {
        drawSprite(sp, `${a.sym} (${a.ox})`, {
          bg: a.accent ? '#261b0b' : 'rgba(14,13,10,0.90)',
          border: a.accent ? '#e59b24' : '#8c8376',
          color: a.accent ? '#f6c25b' : '#f5ede0',
          fontSize: 28
        });
        sp.scale.set(0.105, 0.036, 1);
        root.add(sp);
        labelNodes.push({ sp, local: pts[i].clone(), r });
      }
    });

    const tick = (dt, still) => {
      if (!still) clock += Math.min(dt, 0.05);
      molRoot.rotation.y = still ? 0.35 : clock * 0.42;
      molRoot.updateMatrixWorld(true);
      const tmp = new THREE.Vector3();
      for (const ln of labelNodes) {
        tmp.copy(ln.local).applyAxisAngle(new THREE.Vector3(0, 1, 0), molRoot.rotation.y);
        ln.sp.position.set(tmp.x, tmp.y + ln.r + 0.032, tmp.z + 0.02);
      }
    };
    tick(0, false);
    group.userData.tick = tick;
    return group;
  }

  return group;
}

registerFixture('cellmicro', {
  paint: paintMicro,
  dress3d: dressMicro,
  live: () => true
});

export function microFixture(id, at, { title = 'Close-up', mode = 'transfer', w = 136, h = 62, ...opts } = {}) {
  return {
    id, kind: 'cellmicro', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {},
    props: { backdrop: true, mode, ...opts }
  };
}

/* ------------------------------------------------------------------ clean tactile selection grid (`cellpickgrid`) */

function gridLayout(f) {
  const items = f.props.items || [];
  const cols = f.props.cols || Math.min(items.length, 4);
  const rows = Math.ceil(items.length / cols);
  const padX = 3.5; const padTop = 7.5; const padBot = 3.2; const gap = 3.0;
  const cw = (f.size.w - padX * 2 - gap * (cols - 1)) / cols;
  const ch = (f.size.h - padTop - padBot - gap * (rows - 1)) / Math.max(1, rows);
  return items.map((it, idx) => {
    const col = idx % cols; const row = Math.floor(idx / cols);
    const x0 = padX + col * (cw + gap);
    const y0 = padTop + row * (ch + gap);
    return { ...it, idx, x0, y0, cw, ch, cx: x0 + cw / 2, cy: y0 + ch / 2 };
  });
}

function gridHotspots(f) {
  const { box } = fixtureLayout(f);
  const cells = gridLayout(f);
  const multi = Boolean(f.props.multi);
  return cells.map(c => {
    const dialName = multi ? `c${c.idx}` : 'pick';
    const cur = Math.round(f.dials[dialName]?.value ?? 0);
    const next = multi ? (cur ? 0 : 1) : (c.idx + 1);
    return {
      id: `${f.id}:g${c.idx}`,
      x: box.x0 + c.cx,
      y: box.y0 + c.cy,
      r: Math.max(4, Math.min(c.cw, c.ch) * 0.52),
      box: { x0: box.x0 + c.x0, x1: box.x0 + c.x0 + c.cw, y0: box.y0 + c.y0, y1: box.y0 + c.y0 + c.ch },
      action: { setDial: { fixture: f.id, dial: dialName, value: next } }
    };
  });
}

function paintPickGrid(ctx, f, state, b) {
  const F = frameOf(b);
  const multi = Boolean(f.props.multi);
  for (const c of gridLayout(f)) {
    const dialName = multi ? `c${c.idx}` : 'pick';
    const cur = Math.round(f.dials[dialName]?.value ?? 0);
    const on = multi ? cur === 1 : cur === c.idx + 1;
    const x0 = F.x(c.x0); const y0 = F.y(c.y0);
    const cw = F.len(c.cw); const ch = F.len(c.ch);
    ctx.fillStyle = on ? '#e59b24' : '#171511';
    ctx.fillRect(x0, y0, cw, ch);
    ctx.strokeStyle = on ? '#fff1d0' : '#6b625a';
    ctx.lineWidth = on ? 2.0 : 1.2;
    ctx.strokeRect(Math.round(x0) + 0.5, Math.round(y0) + 0.5, Math.round(cw), Math.round(ch));
    ctx.lineWidth = 1;
    const textCol = on ? '#0d0c0a' : '#f5ede0';
    const subCol = on ? '#241c0d' : '#c8c0b4';
    if (c.sub) {
      put(ctx, c.label, F.x(c.cx), F.y(c.cy - c.ch * 0.16), F.size(3.1, 8.2), { color: textCol, weight: 700, maxW: cw - 8 });
      put(ctx, c.sub, F.x(c.cx), F.y(c.cy + c.ch * 0.22), F.size(2.3, 6.8), { color: subCol, weight: 600, maxW: cw - 8 });
    } else {
      put(ctx, c.label, F.x(c.cx), F.y(c.cy), F.size(3.2, 8.5), { color: textCol, weight: 700, maxW: cw - 8 });
    }
  }
}

registerFixture('cellpickgrid', { paint: paintPickGrid, hotspots: gridHotspots });

export function pickGridFixture(id, at, { title = 'Select', items = [], multi = true, cols = null, w = 136, h = 28 } = {}) {
  const dials = {};
  if (multi) {
    items.forEach((it, i) => { dials[`c${i}`] = { min: 0, max: 1, step: 1, value: 0, label: it.label }; });
  } else {
    dials.pick = { min: 0, max: items.length, step: 1, value: 0, label: title };
  }
  return {
    id, kind: 'cellpickgrid', label: title, at: { ...at }, size: { w, h }, noRun: true, dials,
    props: { backdrop: true, items, multi, cols, hidden: Object.keys(dials) }
  };
}

addTourText({
  'cell:cellmicro': { title: 'Close-up', text: 'Watch atoms, ions, and electrons up close.' },
  'cell:cellpickgrid': { title: 'Selector', text: 'Tap each card that matches your answer, then press Submit.' }
});
