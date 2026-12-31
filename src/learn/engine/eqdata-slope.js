/**
 * engine/eqdata-slope.js — the figures of Teeter's optional bench q9-slope (ΔG at Any Moment). Pure: no drawing, no state.
 *
 * One reaction runs through the bench, N2O4(g) <=> 2 NO2(g), with ΔH° = 57.2 kJ/mol and ΔS° = 175.8 J/(mol K) taken as constant; the sealed
 * case is calcium carbonate's breakdown, ΔH° = 178.3 kJ/mol and ΔS° = 160.5 J/(mol K). Pressures are in atm (activities against 1 atm).
 */

export const R = 8.314;
export const NOX = Object.freeze({ dH: 57200, dS: 175.8 });
export const dG0 = (s, T) => s.dH - T * s.dS;
export const lnK = (s, T) => -dG0(s, T) / (R * T);
export const Kof = (s, T) => Math.exp(lnK(s, T));
export const T0 = 298;
export const DG0 = dG0(NOX, T0) / 1000; // +4.8 kJ/mol
export const K0 = Kof(NOX, T0);
export const dGat = Q => DG0 + (R * T0 * Math.log(Q)) / 1000;

/** The mixtures of the gauge: pressures in atm, and the Q they make. */
export const MIXES = Object.freeze([[1.0, 0.032], [1.0, 0.10], [0.70, 0.317], [0.50, 0.71], [0.10, 1.0]].map(([a, b]) => ({ a, b, Q: (b * b) / a })));
export const ASK_MIX = MIXES[1];
export const DG_ASK = dGat(ASK_MIX.Q);

/** Four sealed bulbs, 1.00 atm of N2O4 put in each: what is there once each has settled. */
export const BULB_T = Object.freeze([273, 298, 323, 348]);
export function bulb(T) { const K = Kof(NOX, T); const x = (-K / 2 + Math.sqrt((K * K) / 4 + 4 * K)) / 2; return { T, K, no2: x, n2o4: 1 - x / 2 }; }
export const K_ASK = Kof(NOX, 348);
export const LNK_PTS = [...BULB_T].reverse().map(T => [1000 / T, lnK(NOX, T)]);
export const INTERCEPT = NOX.dS / R;

export const LIME = Object.freeze({ dH: 178300, dS: 160.5 });
export const T_LIME = LIME.dH / LIME.dS;
