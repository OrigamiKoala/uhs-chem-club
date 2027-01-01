/**
 * engine/matterdata-osmosis.js — the figures of Mirrowen's optional bench q9-particles (Counting Particles). Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. K_f of water is 1.86 °C·kg/mol. Vapor pressures of ice and of supercooled water are the Magnus fits (Sonntag
 * 1990), in Pa; a solution's is water's times the mole fraction of water. HF ionizes with K_a = 6.8e-4. Osmotic pressure is cRT at 298 K, and
 * a column of water one centimeter tall presses with 0.0981 kPa. The protein's molar mass is hemoglobin's, 64 500 g/mol. The last salt is
 * CaCl₂ with every ion counted as free.
 */

export const KF = 1.86;
export const R = 8.314;
export const KPA_CM = 0.0981;

export const BATH = Object.freeze({ kg: [0, 0.25, 0.50, 1.00], unknown: 0.70 });
export const freezeAt = (molality, i = 1) => -KF * molality * i;

/* ------------------------------------------------ ice beside a solution */

export const iceP = t => 611.15 * Math.exp((22.452 * t) / (272.55 + t));
export const coldWaterP = t => 611.2 * Math.exp((17.62 * t) / (243.12 + t));
/** A solution whose water is this fraction of its particles: at −5.0 °C ice has the same vapor pressure. */
export const BRINE_X = iceP(-5) / coldWaterP(-5);
export const BRINE_TEMPS = Object.freeze([0, -2.5, -5]);
export const brineAt = t => ({ t, ice: iceP(t), brine: BRINE_X * coldWaterP(t) });

/* ------------------------------------------------ ions, and an acid only partly apart */

export const FOUR = Object.freeze([
  { id: 'glucose', name: 'glucose', f: 'C6H12O6', m: 0.30, i: 1, ions: [['C6H12O6', 1]] },
  { id: 'nacl', name: '$\\ce{NaCl}$', f: 'NaCl', m: 0.20, i: 2, ions: [['Na+', 1], ['Cl-', 1]] },
  { id: 'cacl2', name: '$\\ce{CaCl2}$', f: 'CaCl2', m: 0.15, i: 3, ions: [['Ca2+', 1], ['Cl-', 2]] },
  { id: 'ethanol', name: 'ethanol', f: 'C2H5OH', m: 0.35, i: 1, ions: [['C2H5OH', 1]] }
]);
export const particles = s => s.m * s.i;

const KA_HF = 6.8e-4;
export const ACID = Object.freeze({ m: 0.0100 });
export const ACID_PART = (() => { const b = KA_HF; return ((-b + Math.sqrt(b * b + 4 * b * ACID.m)) / 2) / ACID.m; })();
export const ACID_FALL = Math.round(KF * ACID.m * (1 + ACID_PART) * 1e4) / 1e4;
export const ACID_PERCENT = 100 * (ACID_FALL / (KF * ACID.m) - 1);

/* ------------------------------------------------ a solution that cools past its freezing point first */

export const COOL = Object.freeze({ T0: 6, rate: 0.9, low: -4.2, top: -2.2, slope: 0.12, end: 26, freeze: -1.9 });
/** °C at a minute: down in a line, up in a jump as ice forms, then slowly down as the ice takes the water away. */
export function coolAt(min) {
  const drop = (COOL.T0 - COOL.low) / COOL.rate;
  if (min <= drop) return COOL.T0 - COOL.rate * min;
  const rise = Math.min(1, (min - drop) / 1.6);
  if (rise < 1) return COOL.low + (COOL.top - COOL.low) * (1 - (1 - rise) ** 3);
  return COOL.top - COOL.slope * (min - drop - 1.6);
}
/** The slow stretch, run back to earlier times; it meets the first straight stretch at the freezing point. */
export const runBack = min => { const drop = (COOL.T0 - COOL.low) / COOL.rate; return COOL.top - COOL.slope * (min - drop - 1.6); };
export const MEET_MIN = (() => { let a = 0; let b = 14; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (COOL.T0 - COOL.rate * m > runBack(m)) a = m; else b = m; } return a; })();
export const MEET_T = runBack(MEET_MIN);

/* ------------------------------------------------ osmosis */

export const osmotic = (mmol, T = 298) => (mmol / 1000) * R * T; // kPa for mmol/L
export const heightOf = kPa => kPa / KPA_CM;
export const TUBE = Object.freeze({ mmol: 0.80, times: ['At the start', 'After an hour', 'After a day'], share: [0, 0.55, 1] });
export const TUBE_H = heightOf(osmotic(TUBE.mmol));
export const PROTEIN = Object.freeze({ g: 5.00, mL: 100.0, T: 298, M: 64500 });
export const PROTEIN_P = Math.round((PROTEIN.g / PROTEIN.M / (PROTEIN.mL / 1000)) * R * PROTEIN.T * 100) / 100;
export const PROTEIN_M = ((PROTEIN.g / (PROTEIN.mL / 1000)) * R * PROTEIN.T) / PROTEIN_P / 1000;

/* ------------------------------------------------ an unknown MX2 */

export const SALTS = Object.freeze([['mgcl2', 'MgCl2', 95.2], ['cacl2', 'CaCl2', 111.0], ['srcl2', 'SrCl2', 158.5], ['bacl2', 'BaCl2', 208.2]]);
export const UNKNOWN = Object.freeze({ g: 3.33, water: 100.0, fall: Math.round(KF * 3 * (3.33 / 110.98 / 0.1) * 100) / 100 });
