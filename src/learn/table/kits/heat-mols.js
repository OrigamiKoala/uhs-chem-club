/**
 * kits/heat-mols.js — the molecules Ember Reach's reaction views draw: their atoms, which atoms are bonded, how many lines each bond has,
 * and where each atom sits (flat for the 2D bench, in space for the 3D glass).
 *
 * Before this file each view built a molecule as a star round its first-listed atom, so H₂O came out as H–H–O. A species listed here is
 * drawn from its real structure; one that is not falls back to a star round the atom that forms the most bonds (C, then N, O, Cl, H),
 * which is right for the simple molecules the benches use.
 *
 * Positions are in bond lengths about the molecule's centre. Pure: no DOM, no THREE.
 */

import { BOND_ENTHALPIES } from '../../engine/thermodata.js';

/** Atom inks and radii (units) the reaction views share. */
export const ATOM_INK = Object.freeze({ H: '#e6e0d2', C: '#5a554d', O: '#c0652b', N: '#6f8fb0', Cl: '#c9b66a', Ca: '#9aa89a', Na: '#9fa4c0', Fe: '#8a8f94', S: '#c9b66a', Mg: '#9aa89a' });
export const atomRadius = el => ({ H: 0.62, C: 0.9, N: 0.88, O: 0.88, Cl: 1.05, Ca: 1.2, Na: 1.1, Fe: 1.1, S: 1.05, Mg: 1.1 }[el] || 0.95);

const SUB = { '₀': 0, '₁': 1, '₂': 2, '₃': 3, '₄': 4, '₅': 5, '₆': 6, '₇': 7, '₈': 8, '₉': 9 };
/** The bare formula: state symbols and charges dropped. */
export const bareFormula = species => String(species).replace(/\((?:s|l|g|aq|s, graphite)\)/g, '').replace(/[⁺⁻²³]+$/g, '').trim();

/** The atoms of a formula in the order written: "CaCO₃(s)" is Ca, C, O, O, O. */
export function atomsOf(species) {
  const s = bareFormula(species).replace(/[⁺⁻]/g, '');
  const out = [];
  const re = /([A-Z][a-z]?)([₀-₉0-9]*)/g;
  let m;
  while ((m = re.exec(s))) {
    const num = m[2] ? Number([...m[2]].map(ch => (ch in SUB ? SUB[ch] : ch)).join('')) : 1;
    for (let i = 0; i < num; i++) out.push(m[1]);
  }
  return out;
}

const S3 = Math.sqrt(3) / 2;
/**
 * Known structures. `atoms` in drawing order, `bonds` as [i, j, order], `xy` flat places, `xyz` places in space (y up). Ionic solids list
 * their ions with no bond between them (CaO), or the carbonate's own bonds only (CaCO₃).
 */
const KNOWN = {
  'H₂': { atoms: ['H', 'H'], bonds: [[0, 1, 1]], xy: [[-0.5, 0], [0.5, 0]] },
  'O₂': { atoms: ['O', 'O'], bonds: [[0, 1, 2]], xy: [[-0.5, 0], [0.5, 0]] },
  'N₂': { atoms: ['N', 'N'], bonds: [[0, 1, 3]], xy: [[-0.5, 0], [0.5, 0]] },
  'Cl₂': { atoms: ['Cl', 'Cl'], bonds: [[0, 1, 1]], xy: [[-0.55, 0], [0.55, 0]] },
  'HCl': { atoms: ['H', 'Cl'], bonds: [[0, 1, 1]], xy: [[-0.5, 0], [0.55, 0]] },
  'NO': { atoms: ['N', 'O'], bonds: [[0, 1, 2]], xy: [[-0.5, 0], [0.5, 0]] },
  'CO': { atoms: ['C', 'O'], bonds: [[0, 1, 3]], xy: [[-0.5, 0], [0.5, 0]] },
  'H₂O': { atoms: ['O', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1]], xy: [[0, -0.3], [-0.8, 0.3], [0.8, 0.3]] },
  'CO₂': { atoms: ['C', 'O', 'O'], bonds: [[0, 1, 2], [0, 2, 2]], xy: [[0, 0], [-1, 0], [1, 0]] },
  'NH₃': { atoms: ['N', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], xy: [[0, -0.2], [-0.9, 0.45], [0, 0.85], [0.9, 0.45]], xyz: [[0, 0.3, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]] },
  'CH₄': { atoms: ['C', 'H', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], xy: [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]], xyz: [[0, 0, 0], [0.58, 0.58, 0.58], [-0.58, -0.58, 0.58], [-0.58, 0.58, -0.58], [0.58, -0.58, -0.58]] },
  'CH₃OH': { atoms: ['C', 'O', 'H', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1]], xy: [[-0.5, 0], [0.5, 0], [-1.4, 0], [-0.5, -1], [-0.5, 1], [1.2, -0.7]] },
  'C₂H₅OH': {
    atoms: ['C', 'C', 'O', 'H', 'H', 'H', 'H', 'H', 'H'],
    bonds: [[0, 1, 1], [1, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1], [1, 6, 1], [1, 7, 1], [2, 8, 1]],
    xy: [[-1, 0], [0, 0], [1, 0], [-1.9, 0], [-1, -1], [-1, 1], [0, -1], [0, 1], [1.7, -0.7]]
  },
  'CaO': { ionic: true, atoms: ['Ca', 'O'], bonds: [], xy: [[-0.6, 0], [0.6, 0]] },
  'CaCO₃': { ionic: true, atoms: ['Ca', 'C', 'O', 'O', 'O'], bonds: [[1, 2, 2], [1, 3, 1], [1, 4, 1]], xy: [[-1.9, 0], [0.4, 0], [0.4, -1], [0.4 - S3, 0.5], [0.4 + S3, 0.5]] },
  'C': { atoms: ['C'], bonds: [], xy: [[0, 0]] }
};

const VALENCE = { C: 4, N: 3, O: 2, Cl: 1, H: 1, Ca: 2, Fe: 3, Na: 1, Mg: 2, S: 2 };

/** A star round the atom that forms the most bonds; the rest on a ring. */
function fallback(atoms) {
  const order = atoms.map((el, i) => i).sort((a, b) => (VALENCE[atoms[b]] || 1) - (VALENCE[atoms[a]] || 1) || a - b);
  const c = order[0];
  const sorted = [c, ...order.slice(1)];
  const els = sorted.map(i => atoms[i]);
  const n = els.length;
  const xy = els.map((_, k) => (k === 0 ? [0, 0] : n === 2 ? [1, 0] : [Math.cos(((k - 1) / (n - 1)) * Math.PI * 2), Math.sin(((k - 1) / (n - 1)) * Math.PI * 2)]));
  if (n === 2) { xy[0] = [-0.5, 0]; xy[1] = [0.5, 0]; }
  return { atoms: els, bonds: els.slice(1).map((_, k) => [0, k + 1, 1]), xy };
}

const memo = new Map();
/** The molecule of a species: `{ atoms, bonds: [i, j, order][], xy, xyz }`. */
export function moleculeOf(species) {
  const key = bareFormula(species);
  if (memo.has(key)) return memo.get(key);
  const k = KNOWN[key];
  const base = k ? { ...k } : fallback(atomsOf(key));
  if (!base.xyz) base.xyz = base.xy.map(([x, y]) => [x, -y, 0]);
  memo.set(key, base);
  return base;
}

const LINE = { 1: '-', 2: '=', 3: '≡' };
/** The bond enthalpy, kJ/mol, of a bond between `a` and `b` with `order` lines; the bond table's own figure, or null. */
export function bondEnthalpy(a, b, order) {
  const sym = LINE[order] || '-';
  const hit = BOND_ENTHALPIES[`${a}${sym}${b}`] || BOND_ENTHALPIES[`${b}${sym}${a}`];
  if (hit) return hit.dH;
  if ((a === 'N' && b === 'O') || (a === 'O' && b === 'N')) return order === 2 ? 631 : null;
  return null;
}

/**
 * A reaction's molecules, in the order written, each copy listed: `[{ species, mol }]` per side. `n` copies of a species with a fractional
 * coefficient are rounded, as every reaction view here draws whole molecules.
 */
export function moleculesOf(side) {
  const out = [];
  for (const [n, sp] of side) for (let i = 0; i < Math.max(1, Math.round(n)); i++) out.push({ species: sp, mol: moleculeOf(sp) });
  return out;
}
