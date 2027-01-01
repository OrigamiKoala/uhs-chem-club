/**
 * engine/reactdata-metals.js — the figures of Kettle's optional bench q15-metals (Reactions of Metals). Pure: no drawing, no state.
 *
 * First ionization energies (kJ/mol, NIST), Shannon six-coordinate radii (pm), and the temperature at which each carbonate's carbon dioxide reaches
 * 1 atm (°C, CRC Handbook). What each alkali metal makes when it burns in plenty of oxygen: Li2O, Na2O2 and KO2.
 */

/* ---- alkali metals on water */
export const ALKALI = Object.freeze([
  { id: 'Li', name: 'Lithium', ie: 520, seen: 'Floats and fizzes', speed: 0.25, flame: null }, { id: 'Na', name: 'Sodium', ie: 496, seen: 'Melts to a ball and darts about', speed: 1.1, flame: null }, { id: 'K', name: 'Potassium', ie: 419, seen: 'Catches fire with a violet flame', speed: 2.1, flame: '#a783dc' }
]);
/** First ionization energies of the cards: only rubidium's is under potassium's. */
export const IE_CARDS = Object.freeze({ Rb: 403, Ca: 590, Mg: 738, Cs: 376 });

/* ---- burned in oxygen: g of metal, g of solid after */
export const M_O = 16.00;
export const BURNED = Object.freeze([
  { id: 'Li', M: 6.94, n: 0.0200, perO: 0.5, f: 'Li2O', ink: '#ece9e0', holds: [['Li+', 4], ['O 2-', 2]] }, { id: 'Na', M: 22.99, n: 0.0200, perO: 1, f: 'Na2O2', ink: '#e6ddb4', holds: [['Na+', 4], ['O2 2-', 2]] }, { id: 'K', M: 39.10, n: 0.0200, perO: 2, f: 'KO2', ink: '#d98a2c', holds: null }
].map(b => ({ ...b, metal: Number((b.n * b.M).toFixed(3)), after: Number((b.n * b.M + b.n * b.perO * M_O).toFixed(3)) })));
/** Oxygen atoms for each metal atom, from the two masses. */
export const oxygenPer = b => ((b.after - b.metal) / M_O) / (b.metal / b.M);

/* ---- magnesium in nitrogen, then water */
export const M_MG = 24.31;
export const NITRIDE = Object.freeze({ g: 0.729 });
export const N_MG = NITRIDE.g / M_MG;
export const N_NH3 = (N_MG / 3) * 2;

/* ---- zinc and aluminum give up electrons for hydrogen */
export const ALUM = Object.freeze({ n: 0.0200 });
export const hydrogenFrom = (n, electrons) => (n * electrons) / 2;
export const N_H2 = hydrogenFrom(ALUM.n, 3);

/* ---- charge over radius */
export const DIAG = Object.freeze([{ id: 'Mg', tex: '\\ce{Mg^2+}', q: 2, pm: 72, acid: true, base: false }, { id: 'Al', tex: '\\ce{Al^3+}', q: 3, pm: 54, acid: true, base: true }, { id: 'Be', tex: '\\ce{Be^2+}', q: 2, pm: 45, acid: true, base: true }]);
export const density = i => (100 * i.q) / i.pm;

/* ---- carbonates */
export const CARBONATES = Object.freeze([
  { id: 'Ca', f: 'CaCO3', tex: '\\ce{Ca^2+}', q: 2, pm: 100, T: 900, shown: true }, { id: 'Ba', f: 'BaCO3', tex: '\\ce{Ba^2+}', q: 2, pm: 135, T: 1360, shown: true },
  { id: 'Mg', f: 'MgCO3', tex: '\\ce{Mg^2+}', q: 2, pm: 72, T: 540 }, { id: 'Sr', f: 'SrCO3', tex: '\\ce{Sr^2+}', q: 2, pm: 118, T: 1290 }, { id: 'Na', f: 'Na2CO3', tex: '\\ce{Na+}', q: 1, pm: 102, T: Infinity }
]);
export const bandOf = c => (c.T < 900 ? 'low' : c.T <= 1360 ? 'mid' : 'high');

/* ---- how each metal is won: most ready to lose electrons first */
export const SERIES = Object.freeze(['K', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Sn', 'Pb', 'Cu', 'Hg', 'Ag']);
export const WON = Object.freeze({ K: 'current', Al: 'current', Zn: 'carbon', Pb: 'carbon', Hg: 'heat' });
/** Where a metal not on the list belongs: the way its two neighbors on the list are won. */
export function wayOf(id) {
  const at = SERIES.indexOf(id), known = Object.keys(WON).map(k => [SERIES.indexOf(k), WON[k]]).sort((a, b) => a[0] - b[0]);
  const above = known.filter(k => k[0] < at).pop(), below = known.find(k => k[0] > at);
  return !below ? above[1] : !above || above[1] === below[1] ? below[1] : null;
}
export const TO_WIN = Object.freeze(['Ca', 'Sn', 'Mg', 'Ag']);
