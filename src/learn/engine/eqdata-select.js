/**
 * engine/eqdata-select.js — the figures of Teeter's optional bench q11-select (Which Solid Forms First). Pure: no drawing, no state.
 *
 * Solubility products at 25 °C are `eqdata.js`'s where it has them; lanthanum oxalate, calcium sulfate, calcium carbonate and silver iodide are
 * CRC Handbook values. Formation constants: Ag(NH3)2+ 1.7e7 (CRC), AgCl2- 1.1e5 (Smith & Martell). Activities are taken as concentrations.
 */

import { KSP } from './eqdata.js';

/* ---- a salt of two and three ions */
export const OXALATE = Object.freeze({ ksp: 2.5e-27 });
export const S_OXALATE = (OXALATE.ksp / 108) ** (1 / 5);

/* ---- two ions, one precipitant */
export const PAIR = Object.freeze({ cl: 0.10, cro4: 0.010, kCl: KSP.AgCl.ksp, kCro4: KSP.Ag2CrO4.ksp });
export const AG_FOR_CL = PAIR.kCl / PAIR.cl;
export const AG_FOR_CRO4 = Math.sqrt(PAIR.kCro4 / PAIR.cro4);
export const CL_LEFT = PAIR.kCl / AG_FOR_CRO4;
/** Free silver as the drops go in: nothing yet, then more and more silver chloride, the first silver chromate, and past it. */
export const DRIP = Object.freeze([1.0e-9, 1.0e-8, 1.0e-7, 1.0e-6, AG_FOR_CRO4, 3.0e-5].map(ag => Object.freeze({
  ag, cl: Math.min(PAIR.cl, PAIR.kCl / ag), cro4: Math.min(PAIR.cro4, PAIR.kCro4 / ag ** 2)
})));
export const ASK_STEP = 5;

/* ---- one solid becomes another */
export const SCALE = Object.freeze({ caso4: 4.9e-5, caco3: 3.4e-9 });
export const K_SWAP = SCALE.caso4 / SCALE.caco3;

/* ---- a ligand */
export const KF_AMMINE = 1.7e7;
export const SILVER = Object.freeze({ total: 0.010, nh3: 1.0 });
export const AG_FREE = SILVER.total / (KF_AMMINE * SILVER.nh3 ** 2);

export const HALIDES = Object.freeze([['AgCl', KSP.AgCl.ksp], ['AgBr', KSP.AgBr.ksp], ['AgI', 8.5e-17]].map(([f, ksp]) => Object.freeze({ f, ksp, K: ksp * KF_AMMINE })));
/** The most of a silver halide a litre of ammonia at `c0` can take up: s²/(c0 − 2s)² = K. */
export const inAmmonia = (K, c0) => { const r = Math.sqrt(K); return (r * c0) / (1 + 2 * r); };

export const DOSE = Object.freeze({ n: 0.010 });
export const NH3_FREE = DOSE.n / Math.sqrt(HALIDES[0].K);
export const NH3_NEEDED = NH3_FREE + 2 * DOSE.n;

/* ---- the common ion turns ligand */
export const KF_CHLORO = 1.1e5;
export const agIn = cl => PAIR.kCl / cl;
export const agcl2In = cl => PAIR.kCl * KF_CHLORO * cl;
export const CL_LEAST = 1 / Math.sqrt(KF_CHLORO);
