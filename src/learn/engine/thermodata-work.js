/**
 * engine/thermodata-work.js — the figures of Ember Reach's optional bench q8-work (Heat and Work). Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. The gases are ideal and monatomic (heat capacity 3R/2 a mole), so every energy follows from PV = nRT. Benzoic
 * acid releases 26.4 kJ a gram in a bomb and sugar 16.5. N2 + 3H2 -> 2NH3 has ΔH = −92.2 kJ at 298 K; the heat capacities are 29.1 (N2),
 * 28.8 (H2) and 35.1 (NH3) J/(mol·K). Water frozen at −10 °C gives out 5.62 kJ a mole and loses 20.6 J/K of entropy.
 */

export const R = 8.314;

/* 0.100 mol of gas at 300 K and 1.00 L, then 2.00 L. Lifting, it does work and only its own energy pays. */
export const PUSH = Object.freeze({ T0: 300, runs: [
  { id: 'locked', name: 'Held in place', V: 1.00, T: 300, lifted: 0 },
  { id: 'empty', name: 'Into a vacuum', V: 2.00, T: 300, lifted: 0 },
  { id: 'load', name: 'Lifting a weight', V: 2.00, T: 189, lifted: 138 }
] });

export const RUNS = Object.freeze([
  { q: 300, P: 0, dV: 0 },
  { q: -50, P: 150, dV: -1.00 },
  { q: 480, P: 110, dV: 2.00 }
]);
export const workOf = r => -r.P * r.dV + 0; // kPa times L is J
export const DU_ASKED = RUNS[2].q + workOf(RUNS[2]);

/* One gas from (10 L, 200 kPa) to (30 L, 100 kPa), three ways. */
export const ENDS = Object.freeze({ a: [10, 200], b: [30, 100] });
export const PATHS = Object.freeze([
  { name: 'Expand, then cool', pts: [[10, 200], [30, 200], [30, 100]], w: -4000 },
  { name: 'Straight across', pts: [[10, 200], [30, 100]], w: -3000 },
  { name: 'Cool, then expand', pts: [[10, 200], [10, 100], [30, 100]], w: -2000 }
]);
export const PATH_DU = 1.5 * (30 * 100 - 10 * 200);
export const pathQ = p => PATH_DU - p.w;

export const BOMB = Object.freeze({ known: { name: 'benzoic acid', g: 1.25, per: 26.4, rise: 5.00 }, asked: { name: 'sugar', g: 1.20, rise: 3.00 } });
export const BOMB_C = (BOMB.known.g * BOMB.known.per) / BOMB.known.rise;
export const SUGAR_PER = (BOMB_C * BOMB.asked.rise) / BOMB.asked.g;

export const NH3 = Object.freeze({ H: -92.2, dn: -2, T: 298 });
export const RT_KJ = Math.round(R * NH3.T / 10) / 100;
export const NH3_U = Math.round((NH3.H - NH3.dn * RT_KJ) * 10) / 10;

/** Squeezing 1.00 L at 100 kPa and 300 K: `lagged` keeps its heat (PV^(5/3) fixed), otherwise the bath holds 300 K. */
export const squeezeP = (V, lagged) => 100 * (1 / V) ** (lagged ? 5 / 3 : 1);
export const squeezeT = (V, lagged) => (lagged ? 300 * (1 / V) ** (2 / 3) : 300);

export const FREEZE = Object.freeze({ T: 263, dH: -5.62, dS: -20.6 });
export const S_ROUND = (-FREEZE.dH * 1000) / FREEZE.T;
export const S_TOTAL = S_ROUND + FREEZE.dS;

export const HOT = Object.freeze({ T0: 298, T1: 498, cp: { N2: 29.1, H2: 28.8, NH3: 35.1 } });
export const CP_BEFORE = HOT.cp.N2 + 3 * HOT.cp.H2;
export const CP_AFTER = 2 * HOT.cp.NH3;
export const LEG_COOL = (CP_BEFORE * (HOT.T0 - HOT.T1)) / 1000;
export const LEG_HEAT = (CP_AFTER * (HOT.T1 - HOT.T0)) / 1000;
export const H_HOT = LEG_COOL + NH3.H + LEG_HEAT;
