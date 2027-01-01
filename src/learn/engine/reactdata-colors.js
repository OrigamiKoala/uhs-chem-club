/**
 * engine/reactdata-colors.js — the figures of Kettle's optional bench q13-colors (Colors of Ions). Pure: no drawing, no state.
 *
 * Flame lines are the strongest of each metal's in a gas flame (NIST ASD; barium, calcium, strontium and copper are bands of their small molecules, whose
 * middles are given). Solubilities at 25 °C are in moles of solid per liter of water (CRC Handbook). Solutions are mixed at 0.10 M, at which silver sulfate
 * (Ksp 1.2e-5) still forms a solid. 3d counts are those of the bare ions.
 */

export const H_PLANCK = 6.626e-34;
export const C_LIGHT = 2.998e8;

/* ---- flames: id, what the eye sees, its color for the picture, the wavelength of its strongest line or band in nm */
export const FLAMES = Object.freeze([
  { id: 'Li', seen: 'Crimson red', ink: '#e8203c', nm: 671 }, { id: 'Na', seen: 'Strong yellow', ink: '#ffab1a', nm: 589 }, { id: 'K', seen: 'Pale violet', ink: '#a783dc', nm: 767 },
  { id: 'Ca', seen: 'Orange-red', ink: '#ff6a2a', nm: 622 }, { id: 'Sr', seen: 'Scarlet red', ink: '#ff2b1c', nm: 606 }, { id: 'Ba', seen: 'Yellow-green', ink: '#a6d84e', nm: 524 }, { id: 'Cu', seen: 'Blue-green', ink: '#22c48c', nm: 510 }
]);
export const flameOf = id => FLAMES.find(f => f.id === id);
export const MYSTERY = 'Ba';
export const gapJ = nm => (H_PLANCK * C_LIGHT) / (nm * 1e-9);
export const E_LI = gapJ(671);

/* ---- which ion colors a salt's solution */
export const KNOWN = Object.freeze([
  { f: 'Na2SO4', tint: null, ions: [['Na+', 4], ['SO4 2-', 2]] }, { f: 'NiSO4', tint: '#1c7a3a', ions: [['Ni 2+', 3], ['SO4 2-', 3]] },
  { f: 'CoSO4', tint: '#b32646', ions: [['Co 2+', 3], ['SO4 2-', 3]] }, { f: 'Na2CrO4', tint: '#cf9a00', ions: [['Na+', 4], ['CrO4 2-', 2]] }
]);
export const UNKNOWN = Object.freeze([
  { id: 'A', f: 'Co(NO3)2', tint: '#b32646', ions: [['Co 2+', 2], ['NO3-', 4]] }, { id: 'B', f: 'K2CrO4', tint: '#cf9a00', ions: [['K+', 4], ['CrO4 2-', 2]] },
  { id: 'C', f: 'KNO3', tint: null, ions: [['K+', 3], ['NO3-', 3]] }, { id: 'D', f: 'Ni(NO3)2', tint: '#1c7a3a', ions: [['Ni 2+', 2], ['NO3-', 4]] }
]);

/* ---- electrons in the 3d sublevel */
export const D_IONS = Object.freeze([
  { ion: 'Al 3+', tex: '\\ce{Al^3+}', d: 0, tint: null, seen: 'none' }, { ion: 'Ti 3+', tex: '\\ce{Ti^3+}', d: 1, tint: '#5a2f9a', seen: 'violet' }, { ion: 'Co 2+', tex: '\\ce{Co^2+}', d: 7, tint: '#b32646', seen: 'pink' },
  { ion: 'Ni 2+', tex: '\\ce{Ni^2+}', d: 8, tint: '#1c7a3a', seen: 'green' }, { ion: 'Cu 2+', tex: '\\ce{Cu^2+}', d: 9, tint: '#1560b4', seen: 'blue' }, { ion: 'Zn 2+', tex: '\\ce{Zn^2+}', d: 10, tint: null, seen: 'none' }
]);
/** 3d electrons of a first-row ion: everything over argon's 18, the 4s electrons having left first. */
export const d3 = (Z, charge) => Z - charge - 18;
export const D_CARDS = Object.freeze([{ id: 'V3', Z: 23, q: 3 }, { id: 'Mn3', Z: 25, q: 3 }, { id: 'Fe2', Z: 26, q: 2 }, { id: 'Cu1', Z: 29, q: 1 }]);
export const colorless = (Z, q) => { const d = d3(Z, q); return d === 0 || d === 10; };

/* ---- what falls when two 0.10 M solutions meet */
export const METALS5 = Object.freeze([{ id: 'K', ion: 'K+', tex: '\\ce{K+}' }, { id: 'Mg', ion: 'Mg 2+', tex: '\\ce{Mg^2+}' }, { id: 'Ba', ion: 'Ba 2+', tex: '\\ce{Ba^2+}' }, { id: 'Pb', ion: 'Pb 2+', tex: '\\ce{Pb^2+}' }, { id: 'Ag', ion: 'Ag+', tex: '\\ce{Ag+}' }]);
export const ANIONS4 = Object.freeze([{ id: 'NO3', ion: 'NO3-', tex: '\\ce{NO3-}' }, { id: 'Cl', ion: 'Cl-', tex: '\\ce{Cl-}' }, { id: 'SO4', ion: 'SO4 2-', tex: '\\ce{SO4^2-}' }, { id: 'OH', ion: 'OH-', tex: '\\ce{OH-}' }]);
const FALLS = { Mg: { OH: 'Mg(OH)2' }, Ba: { SO4: 'BaSO4' }, Pb: { Cl: 'PbCl2', SO4: 'PbSO4', OH: 'Pb(OH)2' }, Ag: { Cl: 'AgCl', SO4: 'Ag2SO4', OH: 'Ag2O' } };
export const solidOf = (metal, anion) => FALLS[metal]?.[anion] || null;
export const ONLY_SULFATE = METALS5.filter(m => ANIONS4.every(a => Boolean(solidOf(m.id, a.id)) === (a.id === 'SO4'))).map(m => m.id);

/* ---- barium hydroxide run into copper(II) sulfate: both of the products are solids */
export const RUN = Object.freeze({ vCu: 50.0, cCu: 0.0600, cBa: 0.100, stops: [0, 10, 20] });
export const V_EVEN = (RUN.vCu * RUN.cCu) / RUN.cBa;
/** Ions left in the beaker after `v` mL, in mmol, and the meter's reading as a share of the first one. */
export function runAt(v) { const cu = RUN.vCu * RUN.cCu, ba = v * RUN.cBa, left = Math.max(0, cu - ba), over = Math.max(0, ba - cu); return { left, over, solid: Math.min(cu, ba), reading: (Math.max(left * 2, over * 3) / (RUN.vCu + v)) / ((cu * 2) / RUN.vCu) }; }

/* ---- group 2: sulfates and hydroxides, mol/L of saturated solution at 25 °C */
export const GROUP2 = Object.freeze([
  { id: 'Mg', pm: 72, so4: 3.0, oh: 1.2e-4 }, { id: 'Ca', pm: 100, so4: 1.5e-2, oh: 2.2e-2 }, { id: 'Sr', pm: 118, so4: 7.3e-4, oh: 0.18 }, { id: 'Ba', pm: 135, so4: 1.3e-5, oh: 0.29 }
]);
export const ANION_PM = Object.freeze({ 'SO4 2-': 230, 'OH-': 133, 'CrO4 2-': 240 });
/** Solubility of the group 2 chromates, g per 100 g of water (CRC): the order the bench asks for. */
export const CHROMATES = Object.freeze({ Mg: 54.8, Ca: 13.2, Sr: 0.106, Ba: 2.6e-4 });

/* ---- the bottle with no label */
export const BOTTLE = Object.freeze({ cat: 'Ba', an: 'Cl', f: 'BaCl2' });
export const TESTS = Object.freeze([
  { id: 'look', name: 'Look', seen: 'Clear, with no color' }, { id: 'flame', name: 'Flame', seen: 'Yellow-green flame' }, { id: 'so4', name: '+ sulfate', add: '\\ce{Na2SO4}', solid: 'BaSO4', seen: 'White solid' },
  { id: 'ag', name: '+ silver', add: '\\ce{AgNO3}', solid: 'AgCl', seen: 'White solid' }, { id: 'oh', name: '+ hydroxide', add: '\\ce{NaOH}', solid: null, seen: 'Stays clear' }
]);
