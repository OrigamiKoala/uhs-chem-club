/**
 * engine/structdata-exceptions.js — where the trends of the table bend, for Lanternfall's q12-exceptions. Pure.
 *
 * Ionization energies and electron affinities in kJ/mol (CRC Handbook), covalent radii in pm (Cordero 2008: Al 121, Ga 122).
 */

import { radialPdf, BOHR_PM } from './orbitals.js';

/** The chance of finding an electron at a distance of `pm` from the nucleus of a hydrogen atom. */
export const chanceAt = (n, l, pm) => radialPdf(n, l, pm / BOHR_PM);
/** Distance of the tallest peak of 2s, in pm: (3 + sqrt 5) bohr. */
export const PEAK_2S = (3 + Math.sqrt(5)) * BOHR_PM;
export const PEAK_2S_IN = (3 - Math.sqrt(5)) * BOHR_PM;
export const NODE_2S = 2 * BOHR_PM;
/** Share of an n = 3 electron inside 80 pm, percent, where the ten inner electrons of sodium are. */
export const INSIDE = Object.freeze([['3s', 0, 1.4], ['3p', 1, 0.6], ['3d', 2, 0.01]]);

export const IE_ROW = Object.freeze([['C', 1086], ['N', 1402], ['O', 1314], ['F', 1681]]);
export const IE_H = 1312;
export const METALS = Object.freeze({ Al: { n: 3, ie: 577.5, r: 121, Z: 13 }, Ga: { n: 4, ie: 578.8, r: 122, Z: 31 } });
export const zeff = m => m.n * Math.sqrt(m.ie / IE_H);
export const Z_GA = zeff(METALS.Ga);
export const Z_AL = zeff(METALS.Al);

export const HALOGENS = Object.freeze([['F', 328], ['Cl', 349], ['Br', 325]]);
/** Ions of one row, one below and two above argon, each with 18 electrons. */
export const SAME = Object.freeze([['S2-', 16, 184], ['Cl-', 17, 181], ['K+', 19, 138], ['Ca^2+', 20, 100]]);
export const LEAD_IE = Object.freeze([716, 1450, 3081, 4083]);
export const NEON = 10;
