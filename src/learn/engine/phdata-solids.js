/**
 * engine/phdata-solids.js — the figures of Verdigris's optional bench q11-solids (Solids That Answer to pH). Pure: no drawing, no state.
 *
 * Metal sulfides are given by the constant that is measured, MS(s) + 2 H+ <=> M2+ + H2S (Myers, J. Chem. Educ. 1986: sphalerite 2e-4, iron(II)
 * sulfide 6e2), since the second Ka of H2S is not known to within a million-fold. Zinc hydroxide Ksp 3.0e-17 and Zn(OH)4 2- Kf 2.8e15,
 * copper(II) hydroxide Ksp 2.2e-20 and Cu(NH3)4 2+ Kf 1.1e13 (CRC). All at 25 °C; activities are taken as concentrations.
 */

import { ACIDS, BASES } from './phdata.js';
import { KSP } from './eqdata.js';
import { KF_AMMINE } from './eqdata-select.js';

/* ---- fluoride and its weak parent acid */
export const FLUORITE = Object.freeze({ ksp: KSP.CaF2.ksp, Ka: ACIDS.hf.Ka, pH: 2.00 });
export const FREE_F = FLUORITE.Ka / (FLUORITE.Ka + 10 ** -FLUORITE.pH);
export const S_ACID = (FLUORITE.ksp / (4 * FREE_F ** 2)) ** (1 / 3);
export const S_WATER = (FLUORITE.ksp / 4) ** (1 / 3);

/* ---- sulfides under hydrogen sulfide */
export const SULFIDE = Object.freeze({ h2s: 0.10, zn: 2.0e-4, fe: 6.0e2, c: 0.010 });
export const metalLeft = (K, pH) => Math.min(SULFIDE.c, (K * 10 ** (-2 * pH)) / SULFIDE.h2s);
export const PH_ZN = 1.00;
export const ZN_LEFT = metalLeft(SULFIDE.zn, PH_ZN);
export const PH_FE = -Math.log10(Math.sqrt((SULFIDE.c * SULFIDE.h2s) / SULFIDE.fe));
export const PH_STEPS = Object.freeze([1.0, 1.5, 2.0, 2.5]);

/* ---- acid takes a ligand back */
export const K_ACID_AGCL = 1 / (KSP.AgCl.ksp * KF_AMMINE * ACIDS.nh4.Ka ** 2);

/* ---- a hydroxide that dissolves at both ends */
export const ZINC = Object.freeze({ ksp: 3.0e-17, kf: 2.8e15, c: 0.010 });
const oh = pH => 10 ** (pH - 14);
export const znFree = pH => ZINC.ksp / oh(pH) ** 2;
export const znHeld = pH => ZINC.ksp * ZINC.kf * oh(pH) ** 2;
export const znMost = pH => znFree(pH) + znHeld(pH);
export const ZN_PH = Object.freeze([5, 7, 10, 13, 14]);
/** Where 0.010 M of zinc is at a pH: the share that is solid, and which dissolved form holds the rest. */
export function zincAt(pH) { const most = znMost(pH); const solid = Math.max(0, 1 - most / ZINC.c); return { solid, form: znFree(pH) > znHeld(pH) ? 'Zn 2+' : 'Zn(OH)4 2-' }; }

/* ---- three constants at once */
export const COPPER = Object.freeze({ ksp: 2.2e-20, kf: 1.1e13, Kb: BASES.nh3.Kb, nh3: 0.10, nh4: 0.10 });
export const OH_BUFFER = (COPPER.Kb * COPPER.nh3) / COPPER.nh4;
export const CU_FREE = COPPER.ksp / OH_BUFFER ** 2;
export const CU_HELD = COPPER.kf * CU_FREE * COPPER.nh3 ** 4;
