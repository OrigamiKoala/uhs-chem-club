/**
 * engine/eqdata-pressure.js — the figures of Teeter's optional bench q10-pressure (Equilibrium in Pressures). Pure: no drawing, no state.
 *
 * PCl5(g) <=> PCl3(g) + Cl2(g) at 523 K, K_P = 1.80 (tabulated K_c 0.042 at 250 °C); NH4HS(s) <=> NH3(g) + H2S(g) at 298 K, K_P = 0.108;
 * and, sealed, the water-gas shift at 1000 K from the splitting of water and of carbon dioxide (from ΔG°f at 1000 K, NIST-JANAF).
 * Pressures are in atm, taken as activities against 1 atm; the gases are ideal.
 */

export const R_ATM = 0.08206;

/* ------------------------------------------------------------------ phosphorus pentachloride */

export const PCL = Object.freeze({ KP: 1.80, T: 523 });
export const RT_PCL = R_ATM * PCL.T;
export const KC_PCL = PCL.KP / RT_PCL; // one more mole of gas on the right: K_c = K_P / RT

/** PCl5 put in alone at P0 behind fixed walls: what is there once it has settled. */
export function settleFixed(P0, K = PCL.KP) {
  const x = (-K + Math.sqrt(K * K + 4 * K * P0)) / 2;
  return { pcl5: P0 - x, pcl3: x, cl2: x, total: P0 + x, split: x / P0, V: 1 };
}
/** The same PCl5 under a piston that holds the total pressure at P. V is against the volume it started in. */
export function settlePiston(P, K = PCL.KP) {
  const a = Math.sqrt(K / (K + P));
  return { pcl5: ((1 - a) / (1 + a)) * P, pcl3: (a / (1 + a)) * P, cl2: (a / (1 + a)) * P, total: P, split: a, V: 1 + a };
}
export const P_START = 2.00;
export const FIXED = settleFixed(P_START);
export const PISTON = settlePiston(P_START);

/** The moment argon is in, before anything has reacted: behind fixed walls the shares stay; under the piston the volume doubles. */
export const ARGON = Object.freeze({
  fixed: { pcl5: FIXED.pcl5, pcl3: FIXED.pcl3, cl2: FIXED.cl2, ar: 2.00, V: 1 },
  piston: { pcl5: PISTON.pcl5 / 2, pcl3: PISTON.pcl3 / 2, cl2: PISTON.cl2 / 2, ar: P_START / 2, V: PISTON.V * 2 }
});
export const qOf = g => (g.pcl3 * g.cl2) / g.pcl5;

/* ------------------------------------------------------------------ ammonium hydrogen sulfide */

export const NHS = Object.freeze({ T: 298, total: 0.658, n0: 0.0500 });
export const KP_NHS = (NHS.total / 2) ** 2;
export const RT_NHS = R_ATM * NHS.T;
export const VOLUMES = Object.freeze([1, 2, 3, 5, 6]);
export const V_GONE = (NHS.n0 * RT_NHS) / (NHS.total / 2);
export function overSolid(V) {
  const gas = Math.min(NHS.n0, ((NHS.total / 2) * V) / RT_NHS);
  return { V, solid: NHS.n0 - gas, each: gas, total: (2 * gas * RT_NHS) / V };
}

/* ------------------------------------------------------------------ the shift reaction, from two others */

export const SHIFT = Object.freeze({ T: 1000, water: 7.6e-21, dioxide: 3.7e-21 });
export const K_SHIFT = Math.sqrt(SHIFT.water / SHIFT.dioxide);
