/**
 * engine/celldata-agents.js — the figures of Brinewire's optional bench q7-agents (Redox in Depth). Pure: no drawing, no state.
 *
 * Oxidation numbers are counted from the drawing: each bond's electrons go to the more electronegative atom, and a bond between like atoms is
 * split. The titrations are exact at the figures shown: sodium oxalate 134.0 g/mol, iron 55.85, manganese(IV) oxide 86.94.
 */

/** The carbon on the right of each drawing: `own` electrons counted to it, of the 4 a carbon atom has. */
export const CARBONS = Object.freeze([
  { id: 'ethanol', f: 'C2H5OH', name: 'ethanol', own: 5 }, { id: 'ethanal', f: 'CH3CHO', name: 'ethanal', own: 3 }, { id: 'acid', f: 'CH3COOH', name: 'acetic acid', own: 1 }
]);
export const oxOf = c => 4 - c.own;

export const SULFURS = Object.freeze([{ f: 'S2O3^2-', S: 2, O: 3, z: -2 }, { f: 'S4O6^2-', S: 4, O: 6, z: -2 }]);
export const averageS = s => (s.z + 2 * s.O) / s.S;

/** Two half-reactions in base, by how many times each is taken. */
export const HALVES = Object.freeze({ take: { e: 3, H2O: -2, OH: 4 }, give: { e: 2, H2O: 1, OH: -2 } });
export const balanceAt = (a, b) => ({ taken: 3 * a, given: 2 * b, OH: 4 * a - 2 * b, H2O: 2 * a - b });
export const BASE_OH = balanceAt(2, 3).OH;

export const MEDIA = Object.freeze([
  { id: 'acid', name: 'Acid', f: 'Mn^{2+}', sp: 'Mn2+', look: 'nearly colorless', tint: '#d9cfd2', ox: 2 },
  { id: 'neutral', name: 'Neutral', f: 'MnO2', sp: 'MnO2', look: 'brown solid', tint: '#8f7a62', ox: 4 },
  { id: 'base', name: 'Strong base', f: 'MnO4^{2-}', sp: 'MnO4^2-', look: 'dark green', tint: '#2f5a3a', ox: 6 }
]);

export const OXALATE = Object.freeze({ g: 0.2680, M: 134.0, mL: 40.00 });
export const PERM = (OXALATE.g / OXALATE.M) * (2 / 5) / (OXALATE.mL / 1000);

export const ORE = Object.freeze({ g: 0.700, mL: 25.00, c: 0.0200, M: 55.85 });
export const ORE_FE = (ORE.c * ORE.mL / 1000) * 5;
export const ORE_PCT = (100 * ORE_FE * ORE.M) / ORE.g;

export const BACK = Object.freeze({ g: 0.200, feL: 50.00, feC: 0.100, mL: 20.00, c: 0.0200, M: 86.94 });
export const BACK_LEFT = (BACK.c * BACK.mL) * 5; // mmol
export const BACK_MN = (BACK.feL * BACK.feC - BACK_LEFT) / 2; // mmol
export const BACK_PCT = (100 * BACK_MN * BACK.M) / 1000 / BACK.g;
