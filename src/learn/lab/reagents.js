/**
 * lab/reagents.js — Everything that stands on the laboratory's shelves, and what the engine has to be told about it.
 *
 * A REAGENT is a bottle or a jar: `{ label, state: 'liquid'|'solid', perMl: {ions, mol in 1 mL}, solid: 'id', color?, hazard? }`. `label` is what is printed on it.
 * A SOLID the engine does not keep as a crystal is listed in SALTS: it goes in as grains and dissolves into the ions named there.
 * DYES are colors the engine has no spectrum for: gaussian bands [nm, L/mol/cm, full width in nm].
 * REGISTER is what is handed to the engine when it loads, each constant with its source.
 */

const R = 8.314; const T0 = 298.15;
/** Arrhenius factor from a rate constant at 25 C. */
const from298 = (k, ea) => k * Math.exp(ea / (R * T0));

export const REGISTER = {
  species: [],
  equilibria: [
    { id: 'lab_phthalate', name: 'Hydrogen phthalate dissociation', equation: 'C8H5O4- <=> H+ + C8H4O4-2', reactants: { 'C8H5O4-': 1 }, products: { 'H+': 1, 'C8H4O4-2': 1 }, log_k_298: -5.408, delta_h_kj: -2.1, tier: 'tabulated', source: 'Hamer, Pinching, Acree 1945, J. Res. NBS 35, 539: pK2 of phthalic acid 5.408 at 25 C' }
  ],
  reactions: [
    { id: 'lab_permanganate_peroxide', equation: '2 MnO4- + 5 H2O2 + 6 H+ -> 2 Mn+2 + 5 O2 + 8 H2O', reactants: { 'MnO4-': 2, 'H2O2': 5, 'H+': 6 }, products: { 'Mn+2': 2, 'H2O': 8 }, gas_products: { 'O2(g)': 5 }, orders: { 'MnO4-': 1, 'H2O2': 1 }, arrhenius_a: from298(3000, 30000), arrhenius_n: 0, arrhenius_ea: 30000, delta_h_kj: -610, tier: 'tabulated', source: 'Stoichiometry: Harris, Quantitative Chemical Analysis, 9th ed., sec. 16-4. The rate is set to finish within a swirl, as it does in warm acid once manganese(II) is present' },
    { id: 'lab_copper_iodide', equation: '2 Cu+2 + 4 I- -> 2 CuI(s) + I2(aq)', reactants: { 'Cu+2': 2, 'I-': 4 }, products: { 'CuI(s)': 2, 'I2(aq)': 1 }, gas_products: {}, orders: { 'Cu+2': 1, 'I-': 1 }, arrhenius_a: from298(600, 40000), arrhenius_n: 0, arrhenius_ea: 40000, delta_h_kj: -24, tier: 'tabulated', source: 'Stoichiometry: Harris, sec. 16-7. The rate is set to finish within a minute with excess iodide, as it does' },
    { id: 'lab_copper_chloride_iodide', equation: '2 CuCl+ + 4 I- -> 2 CuI(s) + I2(aq) + 2 Cl-', reactants: { 'CuCl+': 2, 'I-': 4 }, products: { 'CuI(s)': 2, 'I2(aq)': 1, 'Cl-': 2 }, gas_products: {}, orders: { 'CuCl+': 1, 'I-': 1 }, arrhenius_a: from298(600, 40000), arrhenius_n: 0, arrhenius_ea: 40000, delta_h_kj: -24, tier: 'tabulated', source: 'As above: the copper that chloride holds loosely reacts as well' },
    { id: 'lab_iodate_iodide', equation: 'IO3- + 5 I- + 6 H+ -> 3 I2(aq) + 3 H2O', reactants: { 'IO3-': 1, 'I-': 5, 'H+': 6 }, products: { 'I2(aq)': 3, 'H2O': 3 }, gas_products: {}, orders: { 'IO3-': 1, 'I-': 1 }, arrhenius_a: from298(400, 30000), arrhenius_n: 0, arrhenius_ea: 30000, delta_h_kj: -245, tier: 'tabulated', source: 'Dushman reaction, Harris sec. 16-7. Complete on mixing in acid' },
    { id: 'lab_persulfate_iodide', equation: 'S2O8-2 + 2 I- -> 2 SO4-2 + I2(aq)', reactants: { 'S2O8-2': 1, 'I-': 2 }, products: { 'SO4-2': 2, 'I2(aq)': 1 }, gas_products: {}, orders: { 'S2O8-2': 1, 'I-': 1 }, arrhenius_a: from298(0.00127, 50000), arrhenius_n: 0, arrhenius_ea: 50000, delta_h_kj: -140, tier: 'tabulated', source: 'House, Principles of Chemical Kinetics, 2nd ed.; Shakhashiri vol. 4: first order in each, 0.005 to 0.007 L/mol/s near ionic strength 0.2 at 25 C, 50 to 53 kJ/mol. The engine raises the constant at zero ionic strength, given here, for the salts in the flask, and that adds about 2 kJ/mol to what the flask shows' },
    { id: 'lab_crystal_violet', equation: 'C25H30N3+ + OH- -> C25H31N3O', reactants: { 'C25H30N3+': 1, 'OH-': 1 }, products: { 'C25H31N3O': 1 }, gas_products: {}, orders: { 'C25H30N3+': 1, 'OH-': 1 }, arrhenius_a: from298(0.2, 63000), arrhenius_n: 0, arrhenius_ea: 63000, delta_h_kj: -40, tier: 'tabulated', source: 'Corsaro 1964, J. Chem. Educ. 41, 48: first order in each, about 0.2 L/mol/s at 25 C' }
  ]
};

/** Gaussian bands the engine has no data for. */
export const DYES = {
  'In_phph-': [[478, 3000, 78], [410, 1800, 90]], // phenolphthalein's red form also takes some blue, which is why it is pink and not violet
  'C25H30N3+': [[590, 87000, 48], [545, 38000, 42]] // crystal violet: Corsaro 1964; the shoulder is the usual vibronic one
};

/** Crystals that are kept as grains until water reaches them: molar mass, the ions they give, what they look like. */
export const SALTS = {
  'KHP(s)': { M: 204.22, gives: { 'K+': 1, 'C8H5O4-': 1 }, rgb: [0.95, 0.95, 0.94] },
  'CuSO4.5H2O(s)': { M: 249.69, gives: { 'Cu+2': 1, 'SO4-2': 1, H2O: 5 }, rgb: [0.06, 0.24, 0.62] },
  'KIO3(s)': { M: 214.0, gives: { 'K+': 1, 'IO3-': 1 }, rgb: [0.95, 0.95, 0.94] },
  'copper-salt(s)': { M: 1, gives: {}, rgb: [0.13, 0.42, 0.55] },   // its make-up is the lab's sample, set by the lab
  'shell(s)': { M: 1, gives: {}, rgb: [0.9, 0.86, 0.78] },
  'soda(s)': { M: 1, gives: {}, rgb: [0.94, 0.94, 0.92] }
};

/** Molar masses of the solids that are weighed. */
export const MASS = {
  'KHP(s)': 204.22, 'CuSO4.5H2O(s)': 249.69, 'KIO3(s)': 214.0, 'CaCl2(s)': 110.98, 'MgSO4(s)': 120.37, 'NH4NO3(s)': 80.04, 'KI(s)': 166.0, 'BaSO4(s)': 233.39, 'CaCO3(s)': 100.09,
  'Na2CO3(s)': 105.99, 'K2CO3(s)': 138.21, 'Li2CO3(s)': 73.89, 'NaHCO3(s)': 84.01, 'CuI(s)': 190.45, 'BaCO3(s)': 197.34, 'AgCl(s)': 143.32, 'NaCl(s)': 58.44
};

const W = 0.05534;
/** One milliliter of a water solution of these molarities. */
export const perMl = ions => ({ H2O: W, ...Object.fromEntries(Object.entries(ions).map(([k, c]) => [k, c / 1000])) });

/** The bottles any lab may ask for; a lab adds its own sample beside them. */
export const REAGENTS = {
  water: { label: 'Distilled water', kind: 'wash', perMl: { H2O: W } },
  'h2so4-conc': { label: '$\\ce{H2SO4}$, $18\\ \\mathrm{M}$', kind: 'acid', perMl: { 'H+': 0.018, 'HSO4-': 0.018, H2O: 0.0011 }, conc: true, hazard: 'Concentrated acid' },
  'h2so4-3': { label: '$\\ce{H2SO4}$, $3\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ 'H+': 3, 'HSO4-': 3 }) },
  'hcl-1': { label: '$\\ce{HCl}$, $1.000\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ 'H+': 1, 'Cl-': 1 }) },
  'hcl-3': { label: '$\\ce{HCl}$, $3\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ 'H+': 3, 'Cl-': 3 }) },
  'naoh-1': { label: '$\\ce{NaOH}$, $1.00\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ 'Na+': 1, 'OH-': 1 }) },
  'nh3-6': { label: '$\\ce{NH3}$, $6\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ NH3: 6 }) },
  phph: { label: 'Phenolphthalein', kind: 'dropper', perMl: { C2H5OH: 0.008, H2O: 0.03, HIn_phph: 3e-5 } },
  'methyl-orange': { label: 'Methyl orange', kind: 'dropper', perMl: { H2O: W, HIn_mo: 3e-6 } },
  starch: { label: 'Starch', kind: 'dropper', perMl: { H2O: W, starch: 1e-4 } },
  'agno3-dropper': { label: '$\\ce{AgNO3}$', kind: 'dropper', perMl: perMl({ 'Ag+': 0.1, 'NO3-': 0.1 }) },
  cuso4: { label: '$\\ce{CuSO4*5H2O}$', kind: 'jar', solid: 'CuSO4.5H2O(s)' },
  khp: { label: 'KHP', kind: 'jar', solid: 'KHP(s)' },
  cacl2: { label: '$\\ce{CaCl2}$', kind: 'jar', solid: 'CaCl2(s)' },
  mgso4: { label: '$\\ce{MgSO4}$', kind: 'jar', solid: 'MgSO4(s)' },
  nh4no3: { label: '$\\ce{NH4NO3}$', kind: 'jar', solid: 'NH4NO3(s)' },
  kio3: { label: '$\\ce{KIO3}$', kind: 'jar', solid: 'KIO3(s)' },
  ki: { label: '$\\ce{KI}$', kind: 'jar', solid: 'KI(s)' }
};
