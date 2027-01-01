/**
 * engine/structdata-bands.js — bands, gaps and light in solids, for Lodestone's q9-bands. Pure.
 *
 * Gaps at room temperature in eV: C (diamond) 5.5, Si 1.12, Ge 0.67, GaAs 1.42. Free electrons: Cu 8.5e22 per cubic cm; Si 1.0e10 at 300 K
 * and about 5e12 at 400 K.
 */

import { PLANCK, LIGHT_SPEED } from './lightdata.js';

export const EV_J = 1.602e-19;
/** The longest wavelength, nm, whose photons can cross a gap of `eV`. */
export const edgeOf = eV => ((PLANCK * LIGHT_SPEED) / (eV * EV_J)) * 1e9;

export const GAP = Object.freeze({ C: 5.5, GaAs: 1.42, Si: 1.12, Ge: 0.67 });
export const ATOMS = 1.0e20;
export const FILLED = ATOMS / 2;
export const NM_SI = edgeOf(GAP.Si);
export const NM_GAAS = edgeOf(GAP.GaAs);
export const NM_GE = edgeOf(GAP.Ge);

/** Energies, 0 to 1 within the band, of the levels a row of `n` atoms makes of one orbital each. */
export const rowLevels = n => Array.from({ length: n }, (_, k) => 0.5 - 0.5 * Math.cos(((k + 1) * Math.PI) / (n + 1)));
/** Outer electrons an atom gives to a band of s and d orbitals that holds 12. */
export const SD = Object.freeze([['Cs', 1], ['W', 6], ['Hg', 12]]);
export const OUTER = Object.freeze({ Si: 4, B: 3, P: 5, Ge: 4 });
