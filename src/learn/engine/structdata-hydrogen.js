/**
 * engine/structdata-hydrogen.js — one-electron atoms, electron waves and the uncertainty relation, for Lanternfall's q11-hydrogen. Pure.
 *
 * E_n = -2.18e-18 J x Z² / n². Constants as the exam's own data sheet rounds them.
 */

import { RYDBERG_J, PLANCK, LIGHT_SPEED, ELECTRON_MASS } from './lightdata.js';

export { RYDBERG_J, PLANCK, LIGHT_SPEED, ELECTRON_MASS };
export const levelE = (n, Z = 1) => (-RYDBERG_J * Z * Z) / (n * n);
export const photonE = (hi, lo, Z = 1) => levelE(hi, Z) - levelE(lo, Z);
/** Wavelength in nm of a photon of energy `E` joules. */
export const nmOf = E => ((PLANCK * LIGHT_SPEED) / E) * 1e9;

export const E3 = levelE(3);
export const E52 = photonE(5, 2);
export const PASCHEN = Object.freeze({ lo: 3, hi: 4 });
export const SERIES = Object.freeze([['Lyman', 1], ['Balmer', 2], ['Paschen', 3]]);
export const HELIUM = Object.freeze({ hi: 4, lo: 2 });          // the jump in He+ that gives hydrogen's 2 -> 1 light
export const NM_IONIZE = nmOf(-levelE(2));

export const SPEED = 5.0e6;                                     // m/s
export const DE_BROGLIE = (PLANCK / (ELECTRON_MASS * SPEED)) * 1e12;  // pm
export const SLITS = Object.freeze([200, 100, 50]);             // pm
export const spreadOf = pm => PLANCK / (4 * Math.PI * ELECTRON_MASS * pm * 1e-12);
export const DV = spreadOf(50);

/** The sealed lamp: three lines that all end at n = 1. */
export const IONS = Object.freeze([['He', 2], ['Li', 3], ['Be', 4]]);
export const LAMP = Object.freeze([2, 3, 4].map(n => nmOf(photonE(n, 1, 3))));
