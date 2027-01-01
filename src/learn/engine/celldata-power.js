/**
 * engine/celldata-power.js — the figures of Brinewire's optional bench q8-compete (Which Ion Goes First). Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. Standard reduction potentials at 25 °C (CRC): Ag⁺ +0.80, Cu²⁺ +0.34, Zn²⁺ −0.76, Mg²⁺ −2.37, Al³⁺ −1.66 V, and
 * water −0.41 V at pH 7. The dry-cell and alkaline discharge curves are typical makers' curves at the same load. Free energies: −237 kJ for
 * one mole of hydrogen burned, −818 for methane. The three light cells carry the gaps of silicon (1.1 eV), an organic–lead film (1.9) and
 * titanium dioxide (3.0), and give the voltages such cells give.
 */

export const F = 96485;
export const E0 = Object.freeze({ Ag: 0.80, Cu: 0.34, Zn: -0.76 });

/** What has coated the cathode at each setting of the supply, in dots of metal. */
export const RAMP = Object.freeze([
  { V: 1.0, Ag: 0, Cu: 0, Zn: 0 }, { V: 0.6, Ag: 9, Cu: 0, Zn: 0 }, { V: 0.0, Ag: 14, Cu: 9, Zn: 0 }, { V: -1.0, Ag: 16, Cu: 13, Zn: 9 }
]);

export const CU_CONC = 0.10;
export const CU_START = E0.Cu + (0.0592 / 2) * Math.log10(CU_CONC);
export const agPotential = lg => E0.Ag + 0.0592 * lg;
export const AG_LEFT = 10 ** ((CU_START - E0.Ag) / 0.0592);

export const WATER_E = -0.41;
export const SALTS = Object.freeze([
  { f: 'CuSO4', ion: 'Cu^{2+}', sp: 'Cu2+', E: 0.34, got: 'copper', solid: '#b5673a' }, { f: 'AgNO3', ion: 'Ag+', sp: 'Ag+', E: 0.80, got: 'silver', solid: '#d8d8d4' },
  { f: 'MgSO4', ion: 'Mg^{2+}', sp: 'Mg2+', E: -2.37, got: 'a gas', solid: null }, { f: 'Al2(SO4)3', ion: 'Al^{3+}', sp: 'Al3+', E: -1.66, got: null, solid: null }
]);

export const YIELD = Object.freeze({ I: 2.00, t: 1930, g: 0.953, M: 63.55 });
export const PASSED = (YIELD.I * YIELD.t) / F;
export const USED = (2 * YIELD.g) / YIELD.M;
export const YIELD_PCT = (100 * USED) / PASSED;

export const LEAD = Object.freeze([{ name: 'Charged', V: 12.6, d: 1.27, acid: 12, white: 0 }, { name: 'Half used', V: 12.2, d: 1.19, acid: 7, white: 6 }, { name: 'Flat', V: 11.6, d: 1.11, acid: 2, white: 12 }]);

/** Volts after h hours at the same steady load, each with 3.0 g of zinc. */
export const dryV = h => 1.52 - 0.075 * h - 0.0035 * h * h;
export const alkaliV = h => 1.52 - 0.14 * (1 - Math.exp(-h / 1.4)) - 0.006 * h;

export const FUELS = Object.freeze([
  { f: 'H2', eq: '$\\ce{2H2 + O2 -> 2H2O}$', G: -237, n: 2 }, { f: 'CH4', eq: '$\\ce{CH4 + 2O2 -> CO2 + 2H2O}$', G: -818, n: 8 }
]);
export const fuelV = u => (-u.G * 1000) / (u.n * F);

export const LIGHTS = Object.freeze([{ name: 'Red', nm: 700, ink: '#c0392b' }, { name: 'Green', nm: 530, ink: '#4f9a4a' }, { name: 'Ultraviolet', nm: 380, ink: '#6a5aa8' }]);
export const CELLS = Object.freeze([{ id: 'A', gap: 1.1, V: 0.6 }, { id: 'B', gap: 1.9, V: 1.4 }, { id: 'C', gap: 3.0, V: 2.3 }]);
export const photonEV = nm => 1240 / nm;
export const lit = (cell, light) => (photonEV(light.nm) >= cell.gap ? cell.V : 0);
