/**
 * model-parts.js — the solid models a reward card shows once the player has found out how something is built.
 *
 * PURE DATA. A model is described by a small spec on the stage's `reward.model` and turned here into plain parts (spheres,
 * bonds, rings, electrons). `ui/model-viewer.js` stands those parts up in 3D, or paints them flat when there is no WebGL, from
 * these same numbers, so the picture is the same fact either way. Every count shown is derived from the spec (a proton count
 * gives the shells it fills), never typed in a second place.
 *
 *   { type: 'atom', p, n, charge?, focus?: 'nucleus', caption? }       one atom: a nucleus and its electrons on shells
 *   { type: 'atoms', items: [{ p, n, charge?, label? }], caption? }    atoms side by side (isotopes, ions)
 *   { type: 'molecule', name, caption? }                               a ball-and-stick molecule
 *   { type: 'gas', boxes: [{ label?, w?, h?, d?, parts: [{ kind, n }] }], caption? }   vessels of gas side by side (Bellows)
 *   Lanternfall's wave, photons, ladder, orbital, rack, radii and cuvette are in `model-parts-lanternfall.js`.
 */

import { shellsFor } from '../table/kits/atoms.js';
import { mulberry32 } from './plates.js';
// LIGAR: the shapes, crystals and lobes of Ligar's reward cards live in their own file (added, not altered).
import { ligarParts, ligarCaption, LIGAR_MOLECULES } from './model-parts-ligar.js';
import { emberModelParts, emberCaption } from './model-parts-ember.js';
import { LANTERNFALL_MODELS, lanternfallCaption } from './model-parts-lanternfall.js';
import { lodestoneModelParts } from './model-parts-lodestone.js';

/** Display colours, in the plate's weathered palette. */
const COLOR = { H: '#d8d2c4', C: '#4a4640', O: '#a0522d', Na: '#cfc8b8', Cl: '#c9b66a', proton: '#d99423', neutron: '#8c8376', electron: '#dcd6cc', bond: '#8c8376', ring: '#544e46' };
const RADIUS = { H: 0.26, C: 0.4, O: 0.36, Na: 0.5, Cl: 0.46 };

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** The shells of an atom with `p` protons carrying `charge` (+ lost, - gained), outermost shell changing first. */
export function shellsOf(p, charge = 0) {
  const shells = shellsFor(p).slice();
  let c = charge;
  for (let i = shells.length - 1; i >= 0 && c !== 0; i--) {
    if (c > 0) { const take = Math.min(shells[i], c); shells[i] -= take; c -= take; } else { shells[i] += -c; c = 0; }
  }
  return shells.filter(n => n > 0);
}

/** A nucleus of `p` protons and `n` neutrons as touching spheres packed round the centre. `scale` sets the sphere size. */
export function nucleusParts(p, n, scale = 1, origin = [0, 0, 0]) {
  const total = p + n;
  const r = 0.07 * scale;
  const R = r * Math.cbrt(total) * 1.15;
  const spheres = [];
  // Protons and neutrons interleaved through the lump, in a fixed order, so the same atom is always the same picture.
  let pLeft = p;
  let nLeft = n;
  for (let i = 0; i < total; i++) {
    const rr = R * Math.cbrt((i + 0.5) / total);
    const y = 1 - (2 * (i + 0.5)) / total;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = i * GOLDEN;
    const isProton = nLeft === 0 || (pLeft > 0 && (i % 2 === 0 ? pLeft >= nLeft : pLeft > nLeft));
    if (isProton) pLeft--; else nLeft--;
    spheres.push({ pos: [origin[0] + rr * ring * Math.cos(theta), origin[1] + rr * y, origin[2] + rr * ring * Math.sin(theta)], r, color: isProton ? COLOR.proton : COLOR.neutron, kind: isProton ? 'proton' : 'neutron' });
  }
  return { spheres, radius: R + r };
}

/** One atom: its nucleus, and (unless `focus`) a ring per shell with its electrons spaced round it. */
export function atomParts(spec, origin = [0, 0, 0], extent = 1) {
  const focus = spec.focus === 'nucleus';
  const nuc = nucleusParts(spec.p, spec.n, focus ? 2.2 : 1, origin);
  const parts = { spheres: nuc.spheres, bonds: [], rings: [], electrons: [], radius: nuc.radius };
  if (spec.eject) parts.eject = spec.eject;
  if (focus) return parts;
  const shells = shellsOf(spec.p, spec.charge || 0);
  shells.forEach((count, k) => {
    const rad = (0.55 + k * 0.42) * extent;
    const tilt = [0.0, 0.9, -0.6, 0.4][k % 4];
    parts.rings.push({ center: origin, r: rad, tilt });
    for (let e = 0; e < count; e++) parts.electrons.push({ ring: k, center: origin, r: rad, tilt, phase: (e / count) * Math.PI * 2, speed: 1.2 / (1 + k * 0.6) });
    parts.radius = Math.max(parts.radius, rad);
  });
  return parts;
}

/** Ball-and-stick molecules: atoms with positions (in display units) and bonds [i, j, order]. */
export const MOLECULES = {
  water: { atoms: [['O', 0, 0, 0], ['H', -0.76, -0.59, 0], ['H', 0.76, -0.59, 0]], bonds: [[0, 1, 1], [0, 2, 1]], formula: 'H₂O' },
  methane: { atoms: [['C', 0, 0, 0], ['H', 0.63, 0.63, 0.63], ['H', 0.63, -0.63, -0.63], ['H', -0.63, 0.63, -0.63], ['H', -0.63, -0.63, 0.63]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], formula: 'CH₄' },
  'carbon dioxide': { atoms: [['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]], formula: 'CO₂' },
  peroxide: { atoms: [['O', -0.7, 0, 0], ['O', 0.7, 0, 0], ['H', -1.0, 0.85, 0], ['H', 1.0, -0.43, 0.73]], bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]], formula: 'H₂O₂' }
};

export function moleculeParts(spec) {
  const m = MOLECULES[spec.name] || LIGAR_MOLECULES[spec.name];
  if (!m) throw new Error(`model: no molecule "${spec.name}"`);
  const spheres = m.atoms.map(([el, x, y, z]) => ({ pos: [x, y, z], r: RADIUS[el] || 0.35, color: COLOR[el] || COLOR.H, kind: el }));
  const bonds = m.bonds.map(([a, b, order]) => ({ a: m.atoms[a].slice(1), b: m.atoms[b].slice(1), order }));
  return { spheres, bonds, rings: [], electrons: [], radius: Math.max(...m.atoms.map(a => Math.hypot(a[1], a[2], a[3]))) + 0.5 };
}

/* ---- BELLOWS: vessels of gas (added with the 2026-10-23 Bellows pass; nothing above this block was changed) ---- */

/** A gas particle's colour and its size, by gas: heavier gases are bigger, as their atoms and molecules are. */
const GAS_LOOK = {
  He: ['#e1dccb', 0.1], H2: ['#e1dccb', 0.1], Ne: ['#cfc8b8', 0.12], N2: ['#a59c86', 0.15], O2: ['#a0522d', 0.15], Ar: ['#8c8376', 0.16],
  CO2: ['#6b625a', 0.2], CH4: ['#b8afa0', 0.16], NH3: ['#c9b66a', 0.15], Kr: ['#7b7468', 0.19], Xe: ['#57514a', 0.23]
};

/** `n` particles of each kind in each box: the same count and places every time (a seeded shuffle), none inside another. */
export function gasParts(spec) {
  const boxes = spec.boxes;
  const gap = 0.9;
  const widths = boxes.map(b => b.w ?? 2.4);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (boxes.length - 1);
  const parts = { spheres: [], bonds: [], rings: [], electrons: [], radius: total / 2 + 0.7 };
  let x = -total / 2;
  boxes.forEach((b, bi) => {
    const w = widths[bi];
    const h = b.h ?? 1.7;
    const d = b.d ?? 1.7;
    const cx = x + w / 2;
    x += w + gap;
    const rnd = mulberry32(0x5eed + bi * 97);
    const placed = [];
    for (const part of b.parts) {
      const [color, r] = GAS_LOOK[part.kind] || ['#a59c86', 0.15];
      for (let k = 0; k < part.n; k++) {
        let pos = null;
        for (let tries = 0; tries < 60 && !pos; tries++) {
          const c = [cx + (rnd() - 0.5) * (w - 2 * r), (rnd() - 0.5) * (h - 2 * r), (rnd() - 0.5) * (d - 2 * r)];
          if (placed.every(o => Math.hypot(o.pos[0] - c[0], o.pos[1] - c[1], o.pos[2] - c[2]) >= (o.r + r) * 1.02)) pos = c;
        }
        const at = pos || [cx + (rnd() - 0.5) * (w - 2 * r), (rnd() - 0.5) * (h - 2 * r), (rnd() - 0.5) * (d - 2 * r)];
        const sphere = { pos: at, r, color, kind: part.kind };
        placed.push(sphere);
        parts.spheres.push(sphere);
      }
    }
    // The vessel: its twelve edges as thin rods.
    const [hx, hy, hz] = [w / 2, h / 2, d / 2];
    const corner = (sx, sy, sz) => [cx + sx * hx, sy * hy, sz * hz];
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) parts.bonds.push({ a: corner(-1, sy, sz), b: corner(1, sy, sz), order: 1, r: 0.02 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.bonds.push({ a: corner(sx, -1, sz), b: corner(sx, 1, sz), order: 1, r: 0.02 });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.bonds.push({ a: corner(sx, sy, -1), b: corner(sx, sy, 1), order: 1, r: 0.02 });
  });
  parts.radius = Math.max(parts.radius, total / 2 + 0.7);
  return parts;
}

/** The parts of any model spec, side by side where it lists several atoms. */
export function modelParts(spec) {
  if (spec.type === 'quicklight-scene') {
    return { spheres: [{ pos: [0, 0, 0], r: 0.4, color: '#e59b24', kind: 'core' }], bonds: [], rings: [], electrons: [], radius: 2, quicklightScene: spec };
  }
  if (spec.type === 'cinderhalo-scene') {
    return { spheres: [{ pos: [0, 0, 0], r: 0.4, color: '#e59b24', kind: 'core' }], bonds: [], rings: [], electrons: [], radius: 2, cinderhaloScene: spec };
  }
  if (spec.type === 'lodestone-scene') {
    return { spheres: [{ pos: [0, 0, 0], r: 0.4, color: '#e59b24', kind: 'core' }], bonds: [], rings: [], electrons: [], radius: 2, lodestoneScene: spec };
  }
  if (spec.type === 'verdigris-scene') {
    return { spheres: [{ pos: [0, 0, 0], r: 0.4, color: '#e59b24', kind: 'core' }], bonds: [], rings: [], electrons: [], radius: 2, verdigrisScene: spec };
  }
  if (spec.type === 'complex' || spec.type === 'complexes') return lodestoneModelParts(spec);
  if (spec.type === 'bellows-scene') {
    return { spheres: [{ pos: [0, 0, 0], r: 0.4, color: '#e59b24', kind: 'core' }], bonds: [], rings: [], electrons: [], radius: 2, bellowsScene: spec };
  }
  if (spec.type === 'electronegativity-pull') {
    return {
      spheres: [
        { pos: [-1, 0, 0], r: 0.35, color: '#c8c2b6', kind: 'atom' },
        { pos: [1, 0, 0], r: 0.42, color: '#4b8f5c', kind: 'atom' }
      ],
      bonds: [], rings: [], electrons: [], radius: 2,
      electronegativityPull: spec
    };
  }
  if (spec.type === 'rutherford-beam' || spec.type === 'charge-plates' || spec.type === 'shell-fill' || spec.type === 'mg-cation' || spec.type === 'absorption-ladder') {
    return { spheres: [{ pos: [0, 0, 0], r: 0.4, color: '#e59b24', kind: 'core' }], bonds: [], rings: [], electrons: [], radius: 2, customTallow: spec };
  }
  if (spec.type === 'molecule-pair') {
    const names = spec.items || [];
    const gap = 3.2;
    const all = { spheres: [], bonds: [], rings: [], electrons: [], radius: 0 };
    names.forEach((name, i) => {
      const x = (i - (names.length - 1) / 2) * gap;
      const m = moleculeParts({ name });
      m.spheres.forEach(s => all.spheres.push({ ...s, pos: [s.pos[0] + x, s.pos[1], s.pos[2]] }));
      m.bonds.forEach(b => all.bonds.push({ ...b, a: [b.a[0] + x, b.a[1], b.a[2]], b: [b.b[0] + x, b.b[1], b.b[2]] }));
      all.radius = Math.max(all.radius, Math.abs(x) + m.radius);
    });
    return all;
  }
  if (spec.type === 'gas') return gasParts(spec);
  const ligar = ligarParts(spec);
  if (ligar) return ligar;
  const ember = emberModelParts(spec); // Ember Reach's molecules and boxes (model-parts-ember.js)
  if (ember) return ember;
  if (LANTERNFALL_MODELS[spec.type]) return LANTERNFALL_MODELS[spec.type](spec);
  if (spec.type === 'molecule') return moleculeParts(spec);
  if (spec.type === 'molecules') {
    const names = spec.items || [];
    const gap = 3.2;
    const all = { spheres: [], bonds: [], rings: [], electrons: [], radius: 0 };
    names.forEach((name, i) => {
      const x = (i - (names.length - 1) / 2) * gap;
      const m = moleculeParts({ name });
      m.spheres.forEach(s => all.spheres.push({ ...s, pos: [s.pos[0] + x, s.pos[1], s.pos[2]] }));
      m.bonds.forEach(b => all.bonds.push({ ...b, a: [b.a[0] + x, b.a[1], b.a[2]], b: [b.b[0] + x, b.b[1], b.b[2]] }));
      all.radius = Math.max(all.radius, Math.abs(x) + m.radius);
    });
    return all;
  }
  if (spec.type === 'atoms') {
    const n = spec.items.length;
    const gap = 3.2;
    const all = { spheres: [], bonds: [], rings: [], electrons: [], radius: 0 };
    spec.items.forEach((it, i) => {
      const x = (i - (n - 1) / 2) * gap;
      const a = atomParts({ ...it, focus: spec.focus }, [x, 0, 0], 1);
      all.spheres.push(...a.spheres);
      const base = all.rings.length;
      a.rings.forEach(r => all.rings.push(r));
      a.electrons.forEach(e => all.electrons.push({ ...e, ring: e.ring + base }));
      all.radius = Math.max(all.radius, Math.abs(x) + a.radius);
    });
    return all;
  }
  return atomParts(spec);
}

/** The words under a model: the spec's own caption, else the counts it was built from. */
export function captionOf(spec) {
  if (spec.caption) return spec.caption;
  // A Quicklight animation carries no words, under it or in it.
  if (spec.type === 'quicklight-scene' || spec.type === 'lodestone-scene' || spec.type === 'verdigris-scene' || spec.type === 'cinderhalo-scene') return '';
  if (spec.type === 'gas') return spec.boxes.map(b => `${b.label ? `${b.label}: ` : ''}${b.parts.map(p => `${p.n} ${p.kind}`).join(' and ')}`).join('. ') + '.';
  const emberWords = emberCaption(spec);
  if (emberWords) return emberWords;
  const ligar = ligarCaption(spec);
  if (ligar) return ligar;
  if (spec.type === 'molecule') return `${(MOLECULES[spec.name] || LIGAR_MOLECULES[spec.name])?.formula || spec.name}, as a ball-and-stick model.`;
  if (LANTERNFALL_MODELS[spec.type]) return lanternfallCaption(spec);
  const one = it => `${it.label ? `${it.label}: ` : ''}${it.p} protons, ${it.n} neutrons, ${shellsOf(it.p, it.charge || 0).reduce((a, b) => a + b, 0)} electrons`;
  if (spec.type === 'atoms') return spec.items.map(one).join('. ') + '.';
  return `${one(spec)}.`;
}

/** Where an electron is at time `t` (seconds): a point on its tilted ring. */
export function electronAt(e, t) {
  const a = e.phase + t * e.speed;
  const x = Math.cos(a) * e.r;
  const z = Math.sin(a) * e.r;
  return [e.center[0] + x, e.center[1] + z * Math.sin(e.tilt), e.center[2] + z * Math.cos(e.tilt)];
}

/**
 * Calculates the state of an incoming ray and outermost electron ejection at time `t` (seconds).
 * Used when `parts.eject` is set on an atom model (e.g. Lanternfall PES).
 */
export function ejectionState(parts, t) {
  if (!parts.electrons || parts.electrons.length === 0) return null;
  let outerIdx = 0;
  for (let i = 1; i < parts.electrons.length; i++) {
    if (parts.electrons[i].ring >= parts.electrons[outerIdx].ring) outerIdx = i;
  }
  const outerE = parts.electrons[outerIdx];
  const T = 4.0;
  const cycle = Math.floor(t / T);
  const tau = t - cycle * T;
  const tHitRel = 1.0;
  const tImpactGlobal = cycle * T + tHitRel;
  const hitPos = electronAt(outerE, tImpactGlobal);

  // Ray source point (incoming from top-left outside outer shell)
  const srcPos = [hitPos[0] - 2.6, hitPos[1] + 2.2, hitPos[2] + 1.4];

  let rayVisible = false;
  let rayHead = srcPos;
  let rayTail = srcPos;
  let flash = 0;
  let flashR = 0;

  if (tau >= 0.25 && tau < tHitRel) {
    rayVisible = true;
    const u = (tau - 0.25) / (tHitRel - 0.25);
    rayHead = [
      srcPos[0] + u * (hitPos[0] - srcPos[0]),
      srcPos[1] + u * (hitPos[1] - srcPos[1]),
      srcPos[2] + u * (hitPos[2] - srcPos[2])
    ];
    const uTail = Math.max(0, u - 0.42);
    rayTail = [
      srcPos[0] + uTail * (hitPos[0] - srcPos[0]),
      srcPos[1] + uTail * (hitPos[1] - srcPos[1]),
      srcPos[2] + uTail * (hitPos[2] - srcPos[2])
    ];
  } else if (tau >= tHitRel && tau < tHitRel + 0.12) {
    rayVisible = true;
    const uTail = Math.min(1, (tau - tHitRel) / 0.12);
    rayTail = [
      srcPos[0] + (0.58 + uTail * 0.42) * (hitPos[0] - srcPos[0]),
      srcPos[1] + (0.58 + uTail * 0.42) * (hitPos[1] - srcPos[1]),
      srcPos[2] + (0.58 + uTail * 0.42) * (hitPos[2] - srcPos[2])
    ];
    rayHead = hitPos;
  }

  // Impact flash burst
  if (tau >= tHitRel && tau < tHitRel + 0.26) {
    const fProgress = (tau - tHitRel) / 0.26;
    flash = 1 - fProgress;
    flashR = 0.06 + fProgress * 0.28;
  }

  // Escape direction calculation
  const rx = hitPos[0] - outerE.center[0];
  const ry = hitPos[1] - outerE.center[1];
  const rz = hitPos[2] - outerE.center[2];
  const rLen = Math.hypot(rx, ry, rz) || 1;
  const dx = hitPos[0] - srcPos[0];
  const dy = hitPos[1] - srcPos[1];
  const dz = hitPos[2] - srcPos[2];
  const dLen = Math.hypot(dx, dy, dz) || 1;
  const a = outerE.phase + tImpactGlobal * outerE.speed;
  const vx = -Math.sin(a) * outerE.r * outerE.speed;
  const vz = Math.cos(a) * outerE.r * outerE.speed;
  const vy = vz * Math.sin(outerE.tilt);
  const vzOrb = vz * Math.cos(outerE.tilt);
  const vLen = Math.hypot(vx, vy, vzOrb) || 1;

  let ex = 1.0 * (rx / rLen) + 0.6 * (dx / dLen) + 0.35 * (vx / vLen);
  let ey = 1.0 * (ry / rLen) + 0.6 * (dy / dLen) + 0.35 * (vy / vLen);
  let ez = 1.0 * (rz / rLen) + 0.6 * (dz / dLen) + 0.35 * (vzOrb / vLen);
  const eLen = Math.hypot(ex, ey, ez) || 1;
  ex /= eLen; ey /= eLen; ez /= eLen;

  const speed = 2.4;
  const isEjecting = tau >= tHitRel && tau < 2.8;

  let electronPos;
  let electronScale = 1;
  let electronColor = '#dcd6cc';

  if (tau < tHitRel) {
    electronPos = electronAt(outerE, t);
    electronScale = 1;
  } else if (isEjecting) {
    const dt = tau - tHitRel;
    const dist = speed * dt + 0.25 * dt * dt;
    electronPos = [hitPos[0] + ex * dist, hitPos[1] + ey * dist, hitPos[2] + ez * dist];

    if (dt < 0.18) {
      electronColor = '#ffffff';
      electronScale = 1.25;
    } else if (dt < 0.45) {
      electronColor = '#ffe082';
      electronScale = 1.1;
    } else if (tau < 2.2) {
      electronColor = '#dcd6cc';
      electronScale = 1.0;
    } else {
      electronColor = '#dcd6cc';
      electronScale = Math.max(0, 1 - (tau - 2.2) / 0.6);
    }
  } else if (tau < 3.4) {
    electronPos = electronAt(outerE, t);
    electronScale = 0;
  } else {
    electronPos = electronAt(outerE, t);
    electronScale = Math.min(1, (tau - 3.4) / 0.6);
  }

  const trailPos = dtTrail => {
    if (!isEjecting || tau - dtTrail < tHitRel) return null;
    const prevDt = (tau - dtTrail) - tHitRel;
    const prevDist = speed * prevDt + 0.25 * prevDt * prevDt;
    return [hitPos[0] + ex * prevDist, hitPos[1] + ey * prevDist, hitPos[2] + ez * prevDist];
  };

  return {
    outerIdx,
    rayVisible,
    rayHead,
    rayTail,
    hitPos,
    flash,
    flashR,
    isEjecting,
    electronPos,
    electronScale,
    electronColor,
    trailPos
  };
}
