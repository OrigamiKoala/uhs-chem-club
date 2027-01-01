/** Words Site 6 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's6-spectra', stage, re });

export const S6_TERMS = [
  T(1, 'molecular-ion', 'molecular ion', 'The whole molecule after it has lost one electron. Its peak stands at the mass of the molecule.', /\bmolecular ions?\b/i),
  T(1, 'm-over-z', 'm/z', 'The mass of an ion divided by its charge. For a charge of $1+$ it is the mass.', /\bm\/z\b/),
  T(7, 'mass-fragment', 'fragment', 'A piece of a molecular ion that broke at a bond. Only a piece that carries the charge gives a peak.', /\bfragments?\b/i),
  T(10, 'wavenumber', 'wavenumber', 'The number of waves of light in one centimeter, in $\\text{cm}^{-1}$. It rises with the rate at which a bond vibrates.', /\bwavenumbers?\b/i),
  T(18, 'nmr', 'NMR', 'Nuclear magnetic resonance: measuring the radio frequencies that nuclei such as $\\ce{^{13}C}$ and $\\ce{^{1}H}$ absorb in a strong magnetic field.', /\bNMR\b/),
  T(18, 'chemical-shift', 'chemical shift', 'Where an NMR signal stands, in parts per million. It is higher when there are fewer electrons around the nucleus.', /\bchemical shifts?\b/i),
  T(26, 'integration', 'integration', 'Measuring the area under each hydrogen signal, which is proportional to the number of hydrogens that give it.', /\bintegrations?\b/i),
  T(34, 'splitting', 'splitting', 'The division of a hydrogen signal into $n + 1$ lines by $n$ matching hydrogens on the next carbon.', /\bsplitting\b/i),
  T(38, 'coupling-constant', 'coupling constant', 'The gap between the lines of a split signal, $J$, in hertz. Two sets of hydrogens that split each other have the same one.', /\bcoupling constants?\b/i),
  T(44, 'tollens-reagent', 'Tollens\' reagent', 'Silver ions held by ammonia in water. An aldehyde turns them into a mirror of silver metal.', /\bTollens['’] reagent\b/i)
];
