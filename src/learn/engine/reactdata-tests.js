/**
 * engine/reactdata-tests.js — the figures of Kettle's optional bench q14-tests (Naming an Unknown). Pure: no drawing, no state.
 *
 * Which ions fall with chloride, with sulfide in acid and in base, and with carbonate is the classical separation scheme, at the concentrations it uses
 * (0.01 to 0.1 M of each ion, 0.3 M acid). Molar masses from the table in every periodic chart; radii are Shannon's, six-coordinate, in pm.
 */

export const M_AGCL = 143.3;
export const M_PBCL2 = 278.1;

/* ---- hydrochloric acid on five ions, one tube each */
export const CHLORIDE = Object.freeze([
  { id: 'Ag', ion: 'Ag+', tex: '\\ce{Ag+}', solid: 'AgCl', tint: null }, { id: 'Ba', ion: 'Ba 2+', tex: '\\ce{Ba^2+}', solid: null, tint: null }, { id: 'Cu', ion: 'Cu 2+', tex: '\\ce{Cu^2+}', solid: null, tint: '#1560b4' },
  { id: 'Pb', ion: 'Pb 2+', tex: '\\ce{Pb^2+}', solid: 'PbCl2', tint: null }, { id: 'Zn', ion: 'Zn 2+', tex: '\\ce{Zn^2+}', solid: null, tint: null }
]);

/* ---- the chloride solid: its mass dry, after hot water, after ammonia */
export const CAKE = Object.freeze({ ag: 3.00e-3, pb: 2.00e-3 });
export const M_TOTAL = Number((CAKE.ag * M_AGCL + CAKE.pb * M_PBCL2).toFixed(3));
export const M_AFTER_HOT = Number((CAKE.ag * M_AGCL).toFixed(3));
export const N_PB = (M_TOTAL - M_AFTER_HOT) / M_PBCL2;

/* ---- hydrogen sulfide in acid and in base */
export const SULFIDE = Object.freeze({ Cu: { acid: 'CuS', base: 'CuS' }, Zn: { acid: null, base: 'ZnS' } });

/* ---- sodium hydroxide run into aluminum ion: one solid, then none */
export const AL = Object.freeze({ v: 20.0, c: 0.100, cOH: 0.500, stops: [0, 6, 12] });
const nAl = AL.v * AL.c;
export const V_CLEAR = (4 * nAl) / AL.cOH;
export const V_MOST = (3 * nAl) / AL.cOH;
/** mmol after `v` mL: aluminum still free, in the solid, and back in solution as Al(OH)4-. */
export function alAt(v) { const oh = v * AL.cOH, solid = oh <= 3 * nAl ? oh / 3 : Math.max(0, nAl - (oh - 3 * nAl)); const back = oh <= 3 * nAl ? 0 : nAl - solid; return { free: nAl - solid - back, solid, back }; }

/* ---- radius and outermost electrons: which partner an ion falls with */
export const SEEN = Object.freeze([
  { id: 'Mg', tex: '\\ce{Mg^2+}', pm: 72, outer: 8, with: 'OH' }, { id: 'Al', tex: '\\ce{Al^3+}', pm: 54, outer: 8, with: 'OH' }, { id: 'Ag', tex: '\\ce{Ag+}', pm: 115, outer: 18, with: 'S' }, { id: 'Pb', tex: '\\ce{Pb^2+}', pm: 119, outer: 20, with: 'S' }
]);
export const NEW_IONS = Object.freeze([
  { id: 'Hg', tex: '\\ce{Hg^2+}', pm: 102, outer: 18 }, { id: 'Sc', tex: '\\ce{Sc^3+}', pm: 75, outer: 8 }, { id: 'Cd', tex: '\\ce{Cd^2+}', pm: 95, outer: 18 }, { id: 'Be', tex: '\\ce{Be^2+}', pm: 45, outer: 2 }
]);
export const fallsWith = ion => (ion.outer >= 18 ? 'S' : 'OH');

/* ---- four tests on a negative ion, each at 0.010 M: what the tube shows */
export const ANIONS = Object.freeze([
  { id: 'SO4', tex: '\\ce{SO4^2-}', ba: 'White solid', acid: 'The solid stays', ag: 'Stays clear', nh3: 'Stays clear' },
  { id: 'CO3', tex: '\\ce{CO3^2-}', ba: 'White solid', acid: 'The solid dissolves, with gas', ag: 'White solid', nh3: 'The solid dissolves' },
  { id: 'Cl', tex: '\\ce{Cl-}', ba: 'Stays clear', acid: 'Stays clear', ag: 'White solid', nh3: 'The solid dissolves' },
  { id: 'X', tex: '?', ba: 'Stays clear', acid: 'Stays clear', ag: 'Yellow solid', nh3: 'The solid stays' }
]);
export const X_IS = 'I';

/* ---- one report on a solution: what it proves and what it leaves open */
export const REPORT = Object.freeze([['Color of the solution', 'None'], ['$\\ce{HCl}$ added', 'Stays clear'], ['$\\ce{H2SO4}$ added', 'White solid'], ['Flame', 'Strong yellow']]);
export const VERDICT = Object.freeze({ Ba: 'must', Na: 'must', K: 'may', Ag: 'cannot', Cu: 'cannot' });

/* ---- four ions in one flask, four reagents in an order */
export const TAKES = Object.freeze({ HCl: ['Ag'], acid: ['Ag', 'Cd'], base: ['Ag', 'Cd', 'Mn'], CO3: ['Ag', 'Cd', 'Mn', 'Ba'] });
/** What each reagent takes out when they are used in this order: one list an entry. */
export function train(order) { const left = new Set(['Ag', 'Cd', 'Mn', 'Ba']); return order.map(r => { const out = (TAKES[r] || []).filter(i => left.has(i)); out.forEach(i => left.delete(i)); return out; }); }
export const onePer = order => train(order).every(l => l.length === 1);
