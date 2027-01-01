/**
 * engine/structdata-mo.js — molecular orbitals of two unlike atoms, for Ligar's q12-unlike. Pure.
 *
 * Orbital energies of the free atoms in eV: C 2p -10.7, N 2p -13.2, O 2p -15.9, F 2p -18.7. Distances between 2s and 2p: N 12.4, O 16.5,
 * F 21.5 eV. Bond lengths: CN 117 pm, CN- 115, CN+ about 117; NO 115 pm and NO+ 106; N2 110, NF 132.
 */

import { rowsMO } from './mo.js';

export const VALENCE = Object.freeze({ B: 3, C: 4, N: 5, O: 6, F: 7 });
export const E2P = Object.freeze({ C: -10.7, O: -15.9 });
export const GAPS = Object.freeze([['N2', 12.4], ['O2', 16.5], ['F2', 21.5]]);
/** The gap under which 2s and 2p mix enough to lift σ2p over π2p. */
export const mixes = gap => gap < 14;

/** Fill `n` valence electrons from the bottom, in the order given ('b2n2' has π2p under σ2p). */
export function fillMO(n, order = 'b2n2') {
  let left = n;
  return rowsMO(order).map(r => { const take = Math.min(left, r.boxes * 2); left -= take; return { ...r, n: take }; });
}
export const orderOf = rows => rows.reduce((s, r) => s + (r.anti ? -r.n : r.n), 0) / 2;
export const unpairedOf = rows => rows.reduce((s, r) => s + (r.n <= r.boxes ? r.n : 2 * r.boxes - r.n), 0);

const bo = (n, order) => orderOf(fillMO(n, order));
export const BO_CO = bo(10);
export const CN = Object.freeze([['CN+', 8], ['CN', 9], ['CN-', 10]].map(([f, n]) => Object.freeze({ f, n, order: bo(n) })));
export const NO = Object.freeze({ n: 11, order: bo(11), ion: bo(10) });
export const UNPAIRED_B2 = unpairedOf(fillMO(6, 'b2n2'));
export const BO_NF = bo(12, 'o2f2');
