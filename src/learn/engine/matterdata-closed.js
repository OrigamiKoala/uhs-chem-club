/**
 * engine/matterdata-closed.js — the figures of Mirrowen's optional bench q10-closed (Closed Containers). Pure: no drawing, no state.
 *
 * Water's vapor pressure is the Antoine equation (NIST, 1 to 100 °C); a vapor away from its liquid is an ideal gas. Ethanol's follows one
 * straight line of ln P against 1/T through its normal boiling point, with the average heat of vaporization over 20 to 78 °C. Carbon dioxide's
 * melting line is Span and Wagner's; sulfur's three triple points are Tisza's measured ones.
 */

export const R = 8.314;
export const M_WATER = 18.015;
const K0 = 273.15;

/* ------------------------------------------------ water in a closed container (kPa, L, °C, g) */

export const waterP = t => 10 ** (8.07131 - 1730.63 / (233.426 + t)) * 0.1333224;
/** What `g` grams of water does in `V` litres at `t` °C: the pressure of its vapor, and the liquid left. */
export function closedWater(g, V, t) {
  const n = g / M_WATER; const sat = waterP(t); const full = (sat * V) / (R * (t + K0));
  const gas = Math.min(n, full);
  return { P: (gas * R * (t + K0)) / V, sat, vapor: gas * M_WATER, liquid: (n - gas) * M_WATER, wet: n > full };
}
export const FLASK = Object.freeze({ V: 10, t: 60, masses: [0.5, 1, 1.5, 5, 20] });
export const LEAST_MASS = ((waterP(FLASK.t) * FLASK.V) / (R * (FLASK.t + K0))) * M_WATER;

export const HEATED = Object.freeze({ V: 10, g: 1, temps: [40, 45, 50, 55, 60, 70, 80] });
/** The temperature at which the last of the liquid in the heated flask is gone. */
export const BEND = (() => { let a = 40; let b = 80; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (closedWater(HEATED.g, HEATED.V, m).wet) a = m; else b = m; } return a; })();

export const PISTON = Object.freeze({ V0: 10, P0: 8, t: 60, vols: [10, 8, 6, 5, 3, 2] });
export const PISTON_G = ((PISTON.P0 * PISTON.V0) / (R * (PISTON.t + K0))) * M_WATER;
export const FIRST_DROP = (PISTON.P0 * PISTON.V0) / waterP(PISTON.t);
export const pistonAt = V => closedWater(PISTON_G, V, PISTON.t);

/* ------------------------------------------------ ethanol's line */

export const ETHANOL = Object.freeze({ Tb: 351.44, Pb: 101.3, dH: 41900, temps: [293.15, 303.15, 313.15, 323.15, 333.15] });
export const ethanolLnP = T => Math.log(ETHANOL.Pb) - (ETHANOL.dH / R) * (1 / T - 1 / ETHANOL.Tb);
export const ethanolTb = P => 1 / (1 / ETHANOL.Tb - (R / ETHANOL.dH) * Math.log(P / ETHANOL.Pb));
/** The line's points as plotted: x is 1000/T, y is ln(P / kPa). */
export const ETHANOL_PTS = ETHANOL.temps.map(T => [1000 / T, ethanolLnP(T)]).reverse();
export const OUTSIDE = Object.freeze([101.3, 70]);
export const TB_70 = ethanolTb(OUTSIDE[1]);
/** Entropy of vaporization at the normal boiling point, J/(mol K): there the two phases have equal free energy. */
export const DS_VAP = ETHANOL.dH / ETHANOL.Tb;

/* ------------------------------------------------ two phase diagrams */

/** Carbon dioxide: T in K, P in bar. */
export const CO2 = Object.freeze({ Tt: 216.59, Pt: 5.18, T: 220, presses: [50, 100, 250, 400] });
export const co2Melt = T => { const x = T / CO2.Tt - 1; return CO2.Pt * (1 + 1955.539 * x + 2055.4593 * x * x); };
export const co2Phase = P => (P > co2Melt(CO2.T) ? 'solid' : 'liquid');

/** Sulfur: T in °C, pressures in atm. Lines between triple points are straight in T, the vapor lines straight in log P. */
export const SULFUR = Object.freeze({ t1: [95.4, 5.1e-6], t2: [115.2, 3.2e-5], t3: [153, 1420], temps: [80, 105, 130], presses: [1e-7, 1, 700, 3000] });
const lerp = (x, [x0, y0], [x1, y1]) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
export const sulfurVapor = t => 10 ** (t < 115.2 ? lerp(t, [95.4, Math.log10(5.1e-6)], [115.2, Math.log10(3.2e-5)]) : lerp(t, [115.2, Math.log10(3.2e-5)], [160, -3.15]));
/** The pressure above which the rhombic solid is the stable one, and above which a solid (not the liquid) is. */
export const rhombicFrom = t => (t <= 95.4 ? 0 : t <= 153 ? lerp(t, SULFUR.t1, SULFUR.t3) : lerp(t, SULFUR.t3, [190, 3000]));
export const solidFrom = t => (t <= 115.2 ? 0 : t <= 153 ? lerp(t, SULFUR.t2, SULFUR.t3) : rhombicFrom(t));
export function sulfurPhase(t, P) {
  if (P < sulfurVapor(t)) return 'vapor';
  if (P >= rhombicFrom(t)) return 'rhombic';
  return P >= solidFrom(t) ? 'monoclinic' : 'liquid';
}
