/**
 * engine/ratedata-steady.js — the planners behind Quicklight's q8-steady (A Steady Middle). Pure numbers.
 *
 * WHERE THE NUMBERS COME FROM. Ozone comes apart by O₃ ⇌ O₂ + O and O + O₃ → 2 O₂; the three rate constants here are a model hot tank, set
 * so the oxygen atoms reach their level in tens of microseconds while the ozone lasts for minutes, as the real pair of time scales does.
 * CO + Cl₂ ⇌ COCl₂ is measured forward as k[CO][Cl₂]^(3/2) and backward as k[COCl₂][Cl₂]^(1/2) (Bodenstein); its constants are a model
 * plant's. The enzyme is a model one: K_M 6.0 mmol/L, top speed 12.0 µmol/(L·s), and a rival that raises K_M to 14 and leaves the top alone.
 */

/* ------------------------------------------------ O3 <=> O2 + O ; O + O3 -> 2 O2 */

export const OZONE = Object.freeze({ k1: 0.020, kBack: 3.0e6, k2: 4.0e6 });
export const makes = (o3, k = OZONE) => k.k1 * o3;
/** How fast each oxygen atom goes, by either way out (1/s). */
export const lossOf = (o3, o2, k = OZONE) => k.kBack * o2 + k.k2 * o3;
export const steadyO = (o3, o2, k = OZONE) => makes(o3, k) / lossOf(o3, o2, k);
/** [O] a time after a tank with none is made hot; the ozone and the oxygen have not moved yet. */
export const oAfter = (o3, o2, t, k = OZONE) => steadyO(o3, o2, k) * (1 - Math.exp(-lossOf(o3, o2, k) * t));
/** How fast ozone goes at the steady level: two for every atom that takes the second step. */
export const ozoneLoss = (o3, o2, k = OZONE) => 2 * k.k2 * steadyO(o3, o2, k) * o3;
/** Of 100 oxygen atoms, how many go back to ozone. */
export const goBack = (o3, o2, k = OZONE) => 100 * (k.kBack * o2) / lossOf(o3, o2, k);

export const START = Object.freeze({ o3: 0.010, o2: 0.020, timesUs: [0, 5, 10, 20, 50], endUs: 60 });
/** Three tanks: two with their level measured, one to work out. */
export const TANKS = Object.freeze([{ o3: 0.010, o2: 0.020 }, { o3: 0.010, o2: 0.080 }, { o3: 0.030, o2: 0.020 }]);
export const ASKED = 2;
export const O2_RUNS = Object.freeze([0.0002, 0.0004, 1.0, 2.0]);

/* ------------------------------------------------ CO + Cl2 <=> COCl2 */

export const GAS = Object.freeze({ K: 25, kf: 1.25, mixes: [{ co: 0.10, cl2: 0.040 }, { co: 0.20, cl2: 0.040 }, { co: 0.10, cl2: 0.16 }] });
export const gasAt = ({ co, cl2 }) => ({ co, cl2, cocl2: GAS.K * co * cl2, rate: GAS.kf * co * cl2 ** 1.5 });
export const GAS_KR = GAS.kf / GAS.K;

/* ------------------------------------------------ an enzyme: v = Vmax [S] / (K + [S]) */

export const ENZYME = Object.freeze({ Vmax: 12.0, KM: 6.0, KMblocked: 14.0, sites: 8, fill: [1, 3, 10, 30, 100], read: [2, 4, 10, 'flood'] });
export const speed = (S, K = ENZYME.KM) => (S === 'flood' ? ENZYME.Vmax : (ENZYME.Vmax * S) / (K + S));
export const filled = (S, K = ENZYME.KM) => (S === 'flood' ? 1 : S / (K + S));
