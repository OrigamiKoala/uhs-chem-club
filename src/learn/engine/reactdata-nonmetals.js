/**
 * engine/reactdata-nonmetals.js — the figures of Kettle's optional bench q16-nonmetals (Reactions of Nonmetals). Pure: no drawing, no state.
 *
 * Every ratio is worked from oxidation numbers here, so a stage and its check never hold two copies of one. Colors are those of the gases and solutions
 * themselves: chlorine yellow-green, bromine and nitrogen dioxide brown, iodine in water brown.
 */

/* ---- oxides of the third period in water with universal indicator */
export const OXIDES = Object.freeze([
  { id: 'Na', f: 'Na2O', tint: '#33348f', seen: 'Strongly basic', eats: 'acid' }, { id: 'Mg', f: 'MgO', tint: '#16566e', seen: 'Weakly basic', eats: 'acid' }, { id: 'Al', f: 'Al2O3', tint: '#3f7d12', seen: 'Neutral', eats: 'both' },
  { id: 'P', f: 'P4O10', tint: '#c23526', seen: 'Strongly acidic', eats: 'base' }, { id: 'S', f: 'SO3', tint: '#b92a22', seen: 'Strongly acidic', eats: 'base' }
]);
/** The new oxides, each under a neighbor already tested: Sr below Mg, Ga below Al, Se below S. */
export const NEW_OXIDES = Object.freeze([{ id: 'Ga', f: 'Ga2O3', over: 'Al' }, { id: 'Se', f: 'SeO3', over: 'S' }, { id: 'Sr', f: 'SrO', over: 'Mg' }]);
export const eatsLike = o => OXIDES.find(x => x.id === o.over).eats;

/* ---- halogens and halide ions: the one higher in the group takes the electrons */
export const HALOGENS = Object.freeze(['Cl', 'Br', 'I']);
export const displaces = (x, y) => HALOGENS.indexOf(x) < HALOGENS.indexOf(y);
export const MIX2 = Object.freeze({ adds: 'Br', holds: ['Cl', 'I'] });
export const MADE2 = MIX2.holds.filter(h => displaces(MIX2.adds, h));

/* ---- chlorine in base: some atoms go down to -1, the others up to `up` */
export const downPerUp = up => up;
export const CL_PER_CLO3 = downPerUp(5);

/* ---- halides in water: the oxidation number stays */
export const HALIDES = Object.freeze([{ id: 'PCl3', ox: 3, acid: 'H3PO3', hcl: 3 }, { id: 'SOCl2', ox: 4, acid: 'H2SO3', hcl: 2 }, { id: 'PCl5', ox: 5, acid: 'H3PO4', hcl: 5 }]);
export const ACID_OX = Object.freeze({ H3PO4: 5, H3PO3: 3, H3PO2: 1, PH3: -3 });

/* ---- copper in nitric acid: electrons from copper, electrons into nitrogen */
export const N_CU = 0.0300;
export const gasFrom = (nCu, ends) => (nCu * 2) / (5 - ends);
export const N_NO2 = gasFrom(N_CU, 4);
export const N_NO = gasFrom(N_CU, 2);

/* ---- the unlabeled powder */
export const POWDER = Object.freeze({ g: 0.310, oxide: 0.710 });
export const MOLAR = Object.freeze({ P: 30.97, S: 32.06, I: 126.9, Cu: 63.55, O: 16.00 });
/** Oxygen atoms for each atom of the element, if the powder were that element. */
export const oxygenEach = id => ((POWDER.oxide - POWDER.g) / MOLAR.O) / (POWDER.g / MOLAR[id]);
