/**
 * engine/matterdata-fraction.js — the figures of Mirrowen's optional bench q8-fraction (Mole Fraction and Vapor). Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. Densities at 20 °C: water 0.9982, ethanol 0.7893 g/mL; 50.0 mL of each make 96.4 mL. Ethylene glycol at
 * 4.00 mol/L is 1.030 g/mL. Water's vapor pressure at 60 °C is the Antoine value, 19.9 kPa, and its solutions follow Raoult's law. Pure
 * pentane is 68.3 kPa and hexane 20.2 kPa at 25 °C. The three pairs of the last stage follow Raoult's law with one interaction constant
 * (a regular solution), set from measured mixtures: acetone and chloroform fall below the straight line, ethanol and hexane rise above it.
 */

import { waterP } from './matterdata-closed.js';

export const COUNTS = Object.freeze([{ a: 3, w: 12 }, { a: 5, w: 15 }, { a: 8, w: 12 }]);
export const fractionOf = ({ a, w }) => a / (a + w);

/** 0.500 mol of salt in 0.500 kg of water, warmed: the mass stays, the volume grows. */
export const WARM = Object.freeze({ mol: 0.500, kg: 0.500, runs: [{ t: 20, mL: 509 }, { t: 50, mL: 515 }, { t: 80, mL: 524 }] });

export const GLYCOL = Object.freeze({ mol: 4.00, M: 62.07, mL: 1000, density: 1.030 });
export const GLYCOL_G = GLYCOL.mL * GLYCOL.density;
export const GLYCOL_M = GLYCOL.mol / ((GLYCOL_G - GLYCOL.mol * GLYCOL.M) / 1000);

export const POURED = Object.freeze({ ethanol: { mL: 50.0, d: 0.7893 }, water: { mL: 50.0, d: 0.9982 }, total: 96.4 });
export const BY_VOLUME = (100 * POURED.ethanol.mL) / POURED.total;
export const BY_MASS = (100 * POURED.ethanol.mL * POURED.ethanol.d) / (POURED.ethanol.mL * POURED.ethanol.d + POURED.water.mL * POURED.water.d);

/** Solids that do not boil off, dissolved in 1.00 mol (18.0 g) of water at 60 °C. */
export const SOLIDS = Object.freeze({ urea: { f: 'CO(NH2)2', M: 60.06 }, glucose: { f: 'C6H12O6', M: 180.16 } });
export const STILL_T = 60;
export const PURE_WATER = Math.round(waterP(STILL_T) * 10) / 10;
export const LOADS = Object.freeze([{ s: 'urea', g: 6.67 }, { s: 'glucose', g: 6.67 }, { s: 'urea', g: 15.0 }, { s: 'glucose', g: 45.0 }]);
export const loadAt = ({ s, g }) => { const n = g / SOLIDS[s].M; const x = 1 / (1 + n); return { s, g, n, x, P: PURE_WATER * x }; };

/* ------------------------------------------------ two liquids that both leave */

export const DUO = Object.freeze({ pentane: 68.3, hexane: 20.2, asked: 0.25, shown: [0, 0.5, 1] });
export const duoAt = x => { const a = x * DUO.pentane; const b = (1 - x) * DUO.hexane; return { x, a, b, P: a + b, y: a / (a + b) }; };
export const DUO_ASKED = duoAt(DUO.asked);

/* ------------------------------------------------ pairs that do not mix ideally: ln γ = A x² */

export const PAIRS = Object.freeze({
  steady: { a: 'pentane', b: 'hexane', fa: 'C5H12', fb: 'C6H14', Pa: 68.3, Pb: 20.2, A: 0 },
  high: { a: 'ethanol', b: 'hexane', fa: 'C2H5OH', fb: 'C6H14', Pa: 7.9, Pb: 20.2, A: 1.9 },
  low: { a: 'chloroform', b: 'acetone', fa: 'CHCl3', fb: 'C3H6O', Pa: 26.3, Pb: 30.6, A: -0.75 }
});
export const pairAt = (id, x) => { const p = PAIRS[id]; const a = x * p.Pa * Math.exp(p.A * (1 - x) ** 2); const b = (1 - x) * p.Pb * Math.exp(p.A * x ** 2); return { P: a + b, line: x * p.Pa + (1 - x) * p.Pb }; };
/** The three unlabelled flasks, in the order they stand on the bench. */
export const FLASKS = Object.freeze(['low', 'steady', 'high']);
