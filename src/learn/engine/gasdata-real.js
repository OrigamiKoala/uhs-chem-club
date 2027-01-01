/**
 * engine/gasdata-real.js — the figures of the four stages added to Bellows' q3-ideal and q6-real. Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. van der Waals constants (CRC): CO₂ a = 365.8 kPa·L²/mol², b = 0.0429 L/mol; N₂ a = 137.0, b = 0.0387. The pressed
 * carbon dioxide (`PRESS`) is measured CO₂, rounded: vapor pressures 4.16 MPa at 280 K and 6.71 at 300 K, with the densities of its vapor and
 * liquid there (2.76 and 20.1, 6.1 and 15.4 mol/L). Its critical point is 304.1 K.
 */

export const R = 8.314;
export const FLASK = Object.freeze({ V: 1.0, P: 100.0, TC: 25, empty: 152.314, M: 44.01, air: 28.97 });
const moles = (FLASK.P * FLASK.V) / (R * (FLASK.TC + 273.15));
export const gasIn = M => moles * M;
export const FULL = Math.round((FLASK.empty + gasIn(FLASK.M)) * 1000) / 1000;
export const WEIGHED = Math.round((FULL - FLASK.empty) * 1000) / 1000;
export const FLASK_M = ((WEIGHED / FLASK.V) * R * (FLASK.TC + 273.15)) / FLASK.P;

export const CO2 = Object.freeze({ a: 365.8, b: 0.0429, T: 320, V: 0.500 });
export const IDEAL_P = (R * CO2.T) / CO2.V;
export const REAL_P = Math.round((R * CO2.T) / (CO2.V - CO2.b) - CO2.a / CO2.V ** 2);
export const Z = REAL_P / IDEAL_P;

export const N2 = Object.freeze({ a: 137.0, b: 0.0387, T: 200 });
/** Z at c moles a liter, with each correction on or off. */
export const zAt = (c, { a = true, b = true } = {}) => (b ? 1 / (1 - N2.b * c) : 1) - (a ? (N2.a * c) / (R * N2.T) : 0);

export const PRESS_V = Object.freeze([0.60, 0.30, 0.15, 0.10]);
export const PRESS = Object.freeze([
  { T: 280, P: [3.03, 4.16, 4.16, 4.16], gas: 2.76, liq: 20.1 }, { T: 300, P: [3.37, 5.35, 6.71, 6.71], gas: 6.1, liq: 15.4 }, { T: 310, P: [3.54, 5.83, 7.95, 8.6], gas: null, liq: null }
]);
/** The share of the cylinder filled with liquid. */
export const liquidShare = (row, V) => (row.gas == null ? 0 : Math.max(0, Math.min(1, (1 / V - row.gas) / (row.liq - row.gas))));
