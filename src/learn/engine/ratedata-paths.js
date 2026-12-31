/**
 * engine/ratedata-paths.js — the planners behind Quicklight's q9-paths (Competing Reactions). Pure numbers.
 *
 * WHERE THE NUMBERS COME FROM. Ethanol vapor over hot alumina gives ethene (with water) and, over the bed's metal sites, ethanal (with
 * hydrogen); the rate constants here are a model bed whose barriers differ by 30 kJ/mol. Half-lives of bismuth-210 (5.01 d) and
 * polonium-210 (138.4 d) are the evaluated values. Frequency factors are the usual gas-phase table's: K + Br₂ 1.0e12, 2 NO₂ 2.0e9,
 * H₂ + C₂H₄ 1.24e6 L/(mol·s). Zero-point energies are half h·nu for a C-H stretch at 2900 cm⁻¹ and a C-D stretch at 2100 cm⁻¹.
 */

export const R = 8.314;

/* ------------------------------------------------ side by side: A -> B, A -> C */

export const BED = Object.freeze({ T0: 500, k0: 0.0139, ratio0: 2.0, gap: 30000, n: 12, a0: 1.00 });
/** Ethene made for each ethanal at a temperature: the taller barrier gains more. */
export const bedRatio = T => BED.ratio0 * Math.exp((BED.gap / R) * (1 / BED.T0 - 1 / T));
export function bedAt(T, t) {
  const r = bedRatio(T); const speed = T === BED.T0 ? 1 : 6;
  const a = BED.a0 * Math.exp(-BED.k0 * speed * t);
  const made = BED.a0 - a;
  return { a, ethene: (made * r) / (1 + r), ethanal: made / (1 + r), ratio: r };
}
export const BED_TIMES = Object.freeze([0, 20, 50, 100, 300]);

/* ------------------------------------------------ with time to go back: B <-> A <-> C */

const KB_H = 2.0837e10;
export const eyring = (dE, T) => KB_H * T * Math.exp(-dE / (R * T));
/** Two products of one reactant, both able to go back. Energies in kJ/mol, A at 0. */
export const HILLS = Object.freeze({ b: -15, c: -35, tsB: 95, tsC: 110 });
export function hillsAfter(T, seconds, h = HILLS) {
  const [ab, ba, ac, ca] = [h.tsB, h.tsB - h.b, h.tsC, h.tsC - h.c].map(d => eyring(d * 1000, T));
  // A is in balance with what flows in and out of it; stepped implicitly so a fast pair cannot make it unstable.
  let a = 1; let b = 0; let c = 0; const n = 4000; const dt = seconds / n;
  for (let i = 0; i < n; i++) {
    const fb = 1 / (1 + ba * dt); const fc = 1 / (1 + ca * dt);
    // b' = (b + ab a' dt) fb ; c' = (c + ac a' dt) fc ; a' = a + ba b' dt + ca c' dt - (ab + ac) a' dt
    const aNew = (a + ba * dt * b * fb + ca * dt * c * fc) / (1 + (ab + ac) * dt - ba * dt * ab * dt * fb - ca * dt * ac * dt * fc);
    b = (b + ab * aNew * dt) * fb; c = (c + ac * aNew * dt) * fc; a = aNew;
  }
  return { a, b, c };
}
export const COLD = hillsAfter(300, 6 * 3600);
export const HOT = hillsAfter(400, 6 * 3600);

/* ------------------------------------------------ one feeding the next: A -> B -> C */

export function chainAt(k1, k2, t) {
  const a = Math.exp(-k1 * t); const b = (k1 / (k2 - k1)) * (Math.exp(-k1 * t) - Math.exp(-k2 * t));
  return { a, b, c: 1 - a - b };
}
export const peakTime = (k1, k2) => Math.log(k1 / k2) / (k1 - k2);
export const STEPS = Object.freeze({ k1: 0.050, k2: 0.020, times: [0, 10, 30, 60, 120] });
export const DECAY = Object.freeze({ h1: 5.01, h2: 138.4, times: [0, 5, 25, 100, 300] });
export const DECAY_K = Object.freeze({ k1: Math.LN2 / DECAY.h1, k2: Math.LN2 / DECAY.h2 });
export const DECAY_RATIO = DECAY.h2 / DECAY.h1;

/* ------------------------------------------------ what sets A, and heavy hydrogen */

export const MEETINGS = Object.freeze([
  { id: 'no2', A: 2.0e9, ways: [1, 0, 0, 1, 0, 0] },
  { id: 'ethene', A: 1.24e6, ways: [0, 0, 1, 0, 0, 0] },
  { id: 'k', A: 1.0e12, ways: [1, 1, 1, 1, 1, 1] }
]);
const HC_NA_HALF = 0.5 * 0.0119627; // kJ/mol per cm⁻¹, halved
export const ZPE = Object.freeze({ H: 2900 * HC_NA_HALF, D: 2100 * HC_NA_HALF, top: 82 });
export const ISOTOPE_RATIO = Math.exp(((ZPE.H - ZPE.D) * 1000) / (R * 298));

/* ------------------------------------------------ a solvent that lowers one barrier */

export const SOLVENTS = Object.freeze({ old: { b: 80, c: 75 }, new: { b: 65, c: 75 }, T: 298 });
export const productRatio = ({ b, c }, T) => Math.exp(((c - b) * 1000) / (R * T));
export const SOLVENT_RATIO = productRatio(SOLVENTS.new, SOLVENTS.T);
