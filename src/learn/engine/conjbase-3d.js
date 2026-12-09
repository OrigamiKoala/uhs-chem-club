/**
 * engine/conjbase-3d.js — an acid card of the proton race (`table/kits/ph-race.js`) as a solid, with the base it leaves standing on it:
 * the atoms as balls, and the base's negative charge as a see-through cloud round the atom(s) that hold it. The cloud is the flat card's
 * shade stood up, same size and same strength: small and dense on F⁻, wide and thin on Br⁻; on the O that keeps the charge, thinned as
 * more oxygens are added round the Cl; one long cloud over both oxygens of a carboxylate. The clouds swell and settle slowly (an electron
 * cloud is not still), and hold still under reduced motion.
 */

import * as THREE from 'three';
import { buildCard } from './table-props.js';
import { CONJ_STYLE, CARD, SHADE_AT } from '../table/kits/ph-race.js';

const CLOUD = '#daa544';
const INK = { X: '#7c766c', Cl: '#8aa070', O: '#b5645a', C: '#5a5650' };

/** The atoms and clouds of a base, card units from the shade's centre: atoms [{x, z, r, ink}], clouds [{x, z, rx, rz, a}]. */
export function conjParts(spec) {
  if (spec.kind === 'ion') return { atoms: [{ x: 0, z: 0, r: 0.5, ink: INK.X }], clouds: [{ x: 0, z: 0, rx: spec.r, rz: spec.r, a: spec.alpha }] };
  if (spec.kind === 'oxy') {
    const atoms = [{ x: -1.8, z: 0, r: 0.5, ink: INK.O }, { x: -0.45, z: 0, r: 0.6, ink: INK.Cl }];
    const clouds = [{ x: -1.8, z: 0, rx: 1.3, rz: 1.3, a: Math.max(0.16, 0.55 - spec.extra * 0.13) }];
    for (let i = 0; i < spec.extra; i++) {
      atoms.push({ x: 0.9 + i * 1.45, z: 0, r: 0.45, ink: INK.O });
      clouds.push({ x: 0.9 + i * 1.45, z: 0, rx: 0.65, rz: 0.65, a: 0.18 });
    }
    return { atoms, clouds };
  }
  if (spec.shared) {
    return {
      atoms: [{ x: -1.5, z: 0, r: 0.5, ink: INK.O }, { x: 1.5, z: 0, r: 0.5, ink: INK.O }, { x: 0, z: -0.9, r: 0.55, ink: INK.C }],
      clouds: [{ x: 0, z: 0, rx: 2.9, rz: 1.15, a: 0.28 }]
    };
  }
  return { atoms: [{ x: -1.1, z: 0, r: 0.5, ink: INK.O }, { x: 0.6, z: 0, r: 0.55, ink: INK.C }], clouds: [{ x: -1.1, z: 0, rx: 1.35, rz: 1.35, a: 0.56 }] };
}

export function buildAcidCard(p, c) {
  const { hw, hh, mats: m, own } = c;
  const g = buildCard(hw, hh, c.face(), m.paper);
  const spec = p.props.conj !== false && CONJ_STYLE[p.props.acid];
  if (!spec) return g;
  const k = hw / CARD.hw;
  const parts = conjParts(spec);
  const base = (g.userData.height || 0.004);
  const cx = SHADE_AT.x; const cz = SHADE_AT.y - CARD.hh;
  const ball = new THREE.SphereGeometry(1, 14, 10);
  // The atoms sit at the middle height of the tallest cloud, so no cloud dips into the card.
  const lift = base + Math.max(0.65, ...parts.clouds.map(cl => Math.min(cl.rx, cl.rz))) * k * 1.08;
  for (const a of parts.atoms) {
    const mesh = new THREE.Mesh(ball, own(new THREE.MeshStandardMaterial({ color: a.ink, roughness: 0.45, metalness: 0.08 })));
    mesh.scale.setScalar(a.r * k);
    mesh.position.set((cx + a.x) * k, lift, (cz + a.z) * k);
    mesh.castShadow = true;
    g.add(mesh);
  }
  const clouds = parts.clouds.map((cl, i) => {
    const mat = own(new THREE.MeshStandardMaterial({ color: CLOUD, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.12 + cl.a * 0.6, depthWrite: false }));
    const mesh = new THREE.Mesh(ball, mat);
    mesh.position.set((cx + cl.x) * k, lift, (cz + cl.z) * k);
    mesh.renderOrder = 2;
    g.add(mesh);
    return { mesh, cl, phase: i * 1.3 };
  });
  let clock = 0;
  const place = () => {
    for (const { mesh, cl, phase } of clouds) {
      const s = 1 + 0.06 * Math.sin(clock * 2.1 + phase);
      // Round in depth as across: the cloud is a ball (or, shared, a long ball) round the atom, not a disc.
      mesh.scale.set(cl.rx * k * s, Math.min(cl.rx, cl.rz) * k * s, cl.rz * k * s);
    }
  };
  place();
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  g.userData.height = 2 * lift - base;
  return g;
}
