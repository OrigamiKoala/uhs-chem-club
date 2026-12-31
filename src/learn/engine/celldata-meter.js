/**
 * engine/celldata-meter.js — the figures of Brinewire's optional bench q10-meter (The Voltmeter as an Analyst). Pure: no drawing, no state.
 *
 * Every voltage the meters show is worked out from the constant the player is asked for (AgI Ksp 8.5e-17, Cu(NH3)4 2+ Kf 1.1e13, CRC) and shown to
 * the millivolt, so an answer worked back from the reading differs from the constant only by the reading's rounding. Gold couples: CRC. The
 * hydrogen–oxygen cell makes liquid water: E° 1.229 V, dE°/dT −0.846 mV/K (entropies of the CRC tables).
 */

import { FARADAY, GAS_R, NERNST_LOG, METALS } from './celldata.js';

const E_DROP = (n, c) => -(NERNST_LOG / n) * Math.log10(c);
const mV = v => Math.round(v * 1000) / 1000;
/** The dilute side of a concentration cell against 1.0 M, from its voltage. */
export const fromVolts = (n, E) => 10 ** (-(n * E) / NERNST_LOG);

/* ---- silver, then silver over its iodide */
export const SILVER = Object.freeze({ E: 0.385 });
export const AG_FOUND = fromVolts(1, SILVER.E);
export const IODIDE = Object.freeze({ ksp: 8.5e-17, c: 0.10 });
export const E_IODIDE = mV(E_DROP(1, IODIDE.ksp / IODIDE.c));
export const KSP_FOUND = fromVolts(1, E_IODIDE) * IODIDE.c;

/* ---- copper held by ammonia */
export const AMMINE = Object.freeze({ kf: 1.1e13, held: 0.010, nh3: 1.0 });
export const E_AMMINE = mV(E_DROP(2, AMMINE.held / (AMMINE.kf * AMMINE.nh3 ** 4)));
export const KF_FOUND = AMMINE.held / fromVolts(2, E_AMMINE);

/* ---- gold */
export const GOLD = Object.freeze({ bare: METALS.au.E0, held: 1.00, nitrate: 0.96 });

/* ---- iron(II) under a cerium(IV) burette */
export const CERIUM = Object.freeze({ fe: 0.77, ce: 1.61, mL: 20.0 });
export const E_EQUIV = (CERIUM.fe + CERIUM.ce) / 2;
export function ceriumAt(v) {
  const f = v / CERIUM.mL; if (f < 1) return CERIUM.fe + NERNST_LOG * Math.log10(Math.max(f, 1e-4) / (1 - f)); if (f > 1) return CERIUM.ce + NERNST_LOG * Math.log10(f - 1); return E_EQUIV;
}

/* ---- a cell against temperature */
export const FUEL = Object.freeze({ E: 1.229, slope: -8.46e-4, n: 2, T: [298, 318, 338, 358] });
export const fuelAt = T => FUEL.E + FUEL.slope * (T - 298);
export const DS_FUEL = FUEL.n * FARADAY * FUEL.slope;
export const DG_FUEL = -(FUEL.n * FARADAY * FUEL.E) / 1000;
export const DH_FUEL = DG_FUEL + (298 * DS_FUEL) / 1000;

/* ---- zinc and copper, the copper ions thinned out */
export const DANIELL = Object.freeze({ E0: 1.10, c: 1.0e-4, T: [298, 348] });
export const daniellAt = T => DANIELL.E0 - ((GAS_R * T) / (2 * FARADAY)) * Math.log(1 / DANIELL.c);
