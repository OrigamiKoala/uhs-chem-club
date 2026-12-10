/**
 * kits/pot-gaslens.js — two cylinders of gas side by side (Kettle, `q6-stoich` 8): why a mole of any gas fills the same volume.
 *
 * The same number of molecules in each, at the same temperature and pressure: hydrogen (H₂) in one, carbon dioxide (CO₂) in the other.
 * The pistons stand at the same place. The molecules and the gaps between them are drawn to one scale (the gap from the volume a molecule
 * has to itself at 25 °C and 1.00 atm, 24.5 L over a mole, about 3.4 nm; the molecules at their own sizes), so both kinds show as specks:
 * a gas is nearly all empty space, and the size of its molecules hardly changes the room the crowd needs. The CO₂ molecules are heavier
 * and move more slowly (each kind at its own speed at 25 °C, the speed going as 1 / √(molar mass)).
 *
 * Positions are pure functions of the clock (`gasScene`), drawn flat; at 3D On the same crowd moves in two glass barrels
 * (`ParticleField`, each molecule its own shape, at its own size against the barrel: the share of the room the molecules fill is the
 * van der Waals b / 4 over the molar volume).
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pot-registry.js';
import { frameOf, say } from './pot-draw.js';
import { addTourText } from '../tour.js';
import { ParticleField, speedQuantiles } from '../../engine/gas-particles.js';
import { buildBarrel } from '../../engine/gas-props.js';
import { GASES } from '../../engine/gasdata.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const INK = Object.freeze({ H: '#f2eee6', C: '#8c8a80', O: '#c0652b' });
const N = 12;
const GAP_NM = 3.44;         // (24.5 L / 6.022e23)^(1/3)
const T = 298;
const h01 = (i, k) => { let a = Math.imul((i + 1) * 7919 + (k + 1) * 104729, 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };

/** Each gas: its atoms along the molecule's axis, in nm from its middle, with their radii in nm. */
const GAS = Object.freeze({
  H2: { atoms: [['H', -0.037, 0.12], ['H', 0.037, 0.12]] },
  CO2: { atoms: [['O', -0.116, 0.152], ['C', 0, 0.17], ['O', 0.116, 0.152]] }
});

/** The two barrels, in fixture units: where each starts and ends, its top and bottom, and where its piston stands. */
export function barrels(f) {
  const x0 = 10; const x1 = f.size.w - 3;
  const piston = x0 + (x1 - x0) * 0.82;
  return f.props.gases.map((g, j) => ({ gas: g, x0, x1, y0: 10.6 + j * 9, y1: 17.6 + j * 9, piston }));
}

/** Every atom at `t`: `[x, y, el, r]` in fixture units. Speeds go as 1 / √M, hydrogen's crossing a barrel in about ten seconds. */
export function gasScene(f, t) {
  const out = [];
  for (const B of barrels(f)) {
    const W = B.piston - B.x0 - 1; const H = B.y1 - B.y0 - 1;
    const per = Math.sqrt((W * H) / N) / GAP_NM;         // fixture units for each nm
    const v = 3.4 * Math.sqrt(GASES.H2.M / GASES[B.gas].M);
    for (let i = 0; i < N; i++) {
      const sp = v * (0.55 + 0.9 * h01(i, 5));
      const ang = h01(i, 6) * Math.PI * 2;
      const x = B.x0 + 0.5 + tri(h01(i, 1) * 2 + (t * sp * Math.cos(ang)) / W) * W;
      const y = B.y0 + 0.5 + tri(h01(i, 2) * 2 + (t * sp * Math.sin(ang)) / H) * H;
      const turn = h01(i, 3) * 6 + t * (0.6 + h01(i, 4)) * (sp / v);
      for (const [el, d, r] of GAS[B.gas].atoms) out.push([x + Math.cos(turn) * d * per, y + Math.sin(turn) * d * per, el, r * per]);
    }
  }
  return out;
}

function paintGasLens(ctx, f, state, b) {
  const F = frameOf(b);
  const t = b.clock > 0 ? b.clock : 0;
  say(ctx, 'Same count · 25 °C · 1.00 atm', F.x(3), F.y(8.0), F.size(1.5, 5.2), { color: DUST, maxW: F.len(f.size.w - 6) });
  for (const B of barrels(f)) {
    say(ctx, GASES[B.gas].sym, F.x(3), F.y((B.y0 + B.y1) / 2), F.size(2.2, 6.5), { color: DUST, weight: 700 });
    if (b.bodies) continue;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(B.x0), F.y(B.y0), F.len(B.piston - B.x0), F.len(B.y1 - B.y0));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(F.x(B.x1), F.y(B.y0)); ctx.lineTo(F.x(B.x0), F.y(B.y0)); ctx.lineTo(F.x(B.x0), F.y(B.y1)); ctx.lineTo(F.x(B.x1), F.y(B.y1)); ctx.stroke();
    // The piston and its rod.
    ctx.fillStyle = STEEL; ctx.fillRect(F.x(B.piston), F.y(B.y0 + 0.2), F.len(0.9), F.len(B.y1 - B.y0 - 0.4));
    ctx.fillRect(F.x(B.piston + 0.9), F.y((B.y0 + B.y1) / 2 - 0.3), F.len(B.x1 - B.piston - 0.9), F.len(0.6));
  }
  if (!b.bodies) {
    for (const [x, y, el, r] of gasScene(f, t)) {
      ctx.fillStyle = INK[el]; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(0.9, F.len(r)), 0, Math.PI * 2); ctx.fill();
    }
  }
  say(ctx, 'Molecules and gaps to scale', F.x(3), F.y(f.size.h - 2.6), F.size(1.35, 5), { color: DIM, maxW: F.len(f.size.w - 6) });
}

/** The cylinders: `gases` are two `GASES` keys. */
export function gasLensFixture(id, at, { gases = ['H2', 'CO2'], w = 56, h = 31, title = 'Two gases' } = {}) {
  return { id, kind: 'gaslens', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { gases: gases.slice() } };
}

/** Two glass barrels on the bench, a piston in each at the same place, the crowd of each gas moving inside at its own speed. */
function dressGasLens(f, state, c) {
  const { scale: s, toPlate, box } = c;
  const g = new THREE.Group();
  const fields = [];
  for (const B of barrels(f)) {
    const len = (B.x1 - B.x0) * s; const dia = (B.y1 - B.y0) * s; const r = dia / 2;
    const at = toPlate({ x: box.x0 + (B.x0 + B.x1) / 2, y: box.y0 + (B.y0 + B.y1) / 2 });
    const cyl = new THREE.Group(); cyl.position.set(at.x, c.ground + 0.002, at.z); g.add(cyl);
    cyl.add(buildBarrel(len, dia, { mats: c.mats }));
    const px = -len / 2 + (B.piston - B.x0) * s;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.008, 28), c.mats.labSteel);
    plate.rotation.z = Math.PI / 2; plate.position.set(px, r, 0); cyl.add(plate);
    const rodLen = len / 2 - px + 0.01;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, rodLen, 8), c.mats.labSteel);
    rod.rotation.z = Math.PI / 2; rod.position.set(px + rodLen / 2, r, 0); cyl.add(rod);
    const field = new ParticleField({ own: c.own, kinds: [{ shape: 'circle', color: 0xd6cfb8 }], cap: N });
    cyl.add(field.group);
    const inner = dia * 0.31;
    const room = { x0: -len / 2 + 0.006, x1: px - 0.006, y0: r - inner, y1: r + inner, z0: -inner, z1: inner };
    const vol = (room.x1 - room.x0) * (room.y1 - room.y0) * (room.z1 - room.z0);
    // The molecules' own share of the room: b / 4 of each mole's 24.5 L.
    const share = GASES[B.gas].b / 4 / 24.5;
    const radius = Math.max(dia * 0.012, Math.cbrt((3 * share * vol) / (4 * Math.PI * N)));
    field.set({ box: room, radius, groups: [{ count: N, speeds: speedQuantiles(B.gas, T, N), species: B.gas }] });
    fields.push(field);
  }
  g.userData.sync = () => {};
  g.userData.tick = (dt, still) => fields.forEach(q => q.tick(dt, still));
  return g;
}

registerFixture('gaslens', { paint: paintGasLens, dress3d: dressGasLens });
addTourText({ 'pot:gaslens': { title: 'Two gases', dials: false, text: 'The same number of molecules of each gas, at the same temperature and pressure. Compare where the pistons stand.' } }, {});
