/**
 * engine/celldata-ladder.js — the figures of Brinewire's optional bench q9-ladder (Reduction Ladders). Pure: no drawing, no state.
 *
 * Standard reduction potentials in acid at 25 °C, CRC Handbook. A step between two states that are not neighbors is worked out from the steps
 * between, by adding n E° (the energies), never read from a second table. The iron map is drawn for 1.0e-6 M dissolved iron, with iron(III)
 * oxide as the solid: its two border lines are the CRC's Fe3+/Fe2+ and Fe2+/Fe2O3 couples and the solubility of the oxide.
 */

import { COUPLES, METALS, NERNST_LOG } from './celldata.js';

/** E° of a jump over several steps: [[n, E], ...]. */
export const jump = steps => steps.reduce((s, [n, E]) => s + n * E, 0) / steps.reduce((s, [n]) => s + n, 0);

export const COPPER = Object.freeze({ first: 0.15, second: 0.52 });
export const E_CU = jump([[1, COPPER.first], [1, COPPER.second]]);

export const MANGANESE = Object.freeze({ all: COUPLES.mno4.E0, low: 1.23, metal: -1.18 });
export const E_MNO2 = (5 * MANGANESE.all - 2 * MANGANESE.low) / 3;

/** Three ions in the middle of a ladder: the step above and the step below each. */
export const MIDDLES = Object.freeze([
  { id: 'fe', ion: 'Fe 2+', tex: '\\ce{Fe^2+}', up: COUPLES.fe3.E0, down: METALS.fe.E0, ends: ['\\ce{Fe^3+}', '\\ce{Fe}'] },
  { id: 'cu', ion: 'Cu+', tex: '\\ce{Cu+}', up: COPPER.first, down: COPPER.second, ends: ['\\ce{Cu^2+}', '\\ce{Cu}'] },
  { id: 'sn', ion: 'Sn 2+', tex: '\\ce{Sn^2+}', up: 0.15, down: METALS.sn.E0, ends: ['\\ce{Sn^4+}', '\\ce{Sn}'] }
].map(m => Object.freeze({ ...m, E: m.down - m.up })));

/* ---- n E° against oxidation state */
export const FROST_MN = Object.freeze([[0, 0], [2, 2 * MANGANESE.metal], [4, 2 * MANGANESE.metal + 2 * MANGANESE.low], [7, 2 * MANGANESE.metal + 2 * MANGANESE.low + 3 * E_MNO2]]);
export const OXYGEN = Object.freeze({ up: 0.70 });
export const FROST_O = Object.freeze([[-2, -2 * COUPLES.o2.E0], [-1, -OXYGEN.up], [0, 0]]);
export const E_H2O2 = FROST_O[1][1] - FROST_O[0][1];

/* ---- voltage against pH */
export const oxygenAt = pH => COUPLES.o2.E0 - NERNST_LOG * pH;
export const SEA_PH = 7.0;

export const MAP = Object.freeze({ c: 1.0e-6, corner: 1.76, slope: 3 * NERNST_LOG });
export const mapTop = COUPLES.fe3.E0;
export const mapOxide = pH => mapTop - MAP.slope * (pH - MAP.corner);
export const ironAt = c => METALS.fe.E0 + (NERNST_LOG / 2) * Math.log10(c);
export const mapMetal = ironAt(MAP.c);

export const PILE = Object.freeze({ c: 1.0e-4 });
export const E_PILE = ironAt(PILE.c);
