/**
 * engine/structdata-shapes.js — the figures and the solid models of Ligar's q10-angles (Odd Molecular Shapes) and q11-deficient (Boron and
 * Three-Center Bonds). Pure.
 *
 * Measured angles: NO2+ 180°, NO2 134°, NO2- 115°; NH3 107°, NF3 102°, PH3 93.5°. Bond lengths: B-F 131 pm in BF3, 140 pm in BF4-; C-N 135 pm
 * in formamide, 147 pm in methylamine; B-H 119 pm at the ends of diborane, 133 pm in its bridges. Heats with pyridine: BF3 -105, BCl3 -128,
 * BBr3 -134 kJ/mol. Aluminum chloride's vapor at its boiling point: 267 g/mol.
 */

import { icosa } from './structdata-solids.js';

export const ANGLE = Object.freeze({ plus: 180, none: 134, minus: 115, NH3: 107, NF3: 102, PH3: 93.5, tetra: 109.5 });

/* ------------------------------------------------------------------ five places round chlorine */

/** The five corners of a trigonal bipyramid: two on the axis, three round the middle. */
const S = Math.sqrt(3) / 2;
export const PLACES = Object.freeze([['Top', [0, 1, 0]], ['Bottom', [0, -1, 0]], ['Left', [-S, 0, 0.5]], ['Right', [S, 0, 0.5]], ['Back', [0, 0, -1]]]);
const right = (a, b) => Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) < 1e-6;
/** With lone pairs at places `i` and `j`: how many right angles lie between the two of them, and between a lone pair and a bond. */
export function crowding(i, j) {
  const lone = [i, j]; let ll = right(PLACES[i][1], PLACES[j][1]) ? 1 : 0; let lb = 0;
  PLACES.forEach((p, k) => { if (!lone.includes(k)) for (const q of lone) if (right(p[1], PLACES[q][1])) lb++; });
  return { ll: i === j ? 0 : ll, lb };
}

/* ------------------------------------------------------------------ charges on an atom */

/** Formal charge: valence electrons less those on the atom alone and half of those it shares. */
export const formal = (valence, alone, bonds) => valence - alone - bonds;
export const ORDERS = Object.freeze([
  { id: 'C', atoms: [['S', 6, 4, 2], ['C', 4, 0, 4], ['N', 5, 4, 2]] },
  { id: 'S', atoms: [['C', 4, 4, 2], ['S', 6, 0, 4], ['N', 5, 4, 2]] },
  { id: 'N', atoms: [['C', 4, 4, 2], ['N', 5, 0, 4], ['S', 6, 4, 2]] }
].map(o => ({ ...o, charges: o.atoms.map(([, v, a, b]) => formal(v, a, b)) })));
export const FULMINATE_C = formal(4, 2, 3);

/* ------------------------------------------------------------------ boron and aluminum */

export const B2H6 = Object.freeze({ hydrogens: 6, touching: 4, bridging: 2, electrons: 12, left: 12 - 4 * 2, order: 0.5, end: 119, bridge: 133 });
export const ACIDS = Object.freeze([['BF3', -105], ['BCl3', -128], ['BBr3', -134]]);
export const AL2CL6 = Object.freeze({ single: 133.3, vapour: 267, electrons: 8 });

/** Different ways to put a second carbon on a cage whose every corner is alike: one for each distance from the first. */
export function cageIsomers(points) {
  const far = new Set(points.slice(1).map(p => Math.hypot(...p.map((v, i) => v - points[0][i])).toFixed(3)));
  return far.size;
}
export const CARBORANES = cageIsomers(icosa);
