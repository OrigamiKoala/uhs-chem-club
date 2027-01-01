/**
 * topics.mjs — what each unit's public page (/topics/<slug>, made by pages.mjs) is called and which practice questions it shows.
 *
 * The definitions come from src/learn/glossary/ and the questions from src/learn/bank/; nothing is written twice. A question is
 * listed here only if it makes sense to someone who has never opened the game: no benches, no places, no "what you saw".
 * `line` replaces the unit's own one-line summary, and `leaveOut` drops glossary terms, where those only make sense in the game.
 * Changing a slug breaks every link to the page, so add a redirect in vercel.json if you must.
 */

export const TOPICS = {
  unit01: {
    slug: 'atomic-structure',
    name: 'Atomic Structure',
    description: "Protons, neutrons, isotopes, ions, average atomic mass and molar mass: plain definitions and practice problems with explained answers.",
    questions: [
      'q1-grain#b2', 'q1-grain#b1', 'q2-core#b2', 'q2-core#4', 'q3-catalogue#b2', 'q3-catalogue#6',
      'q4-ledger#b2', 'q4-ledger#2', 'q5-assay#4', 'q5-assay#0', 'q6-weigh#4', 'q6-weigh#2'
    ]
  },
  unit02: {
    slug: 'electrons-and-periodic-trends',
    name: 'Electrons and Periodic Trends',
    description: "Photons, line spectra, orbitals, quantum numbers, electron configuration and periodic trends: definitions and practice problems with explained answers.",
    questions: [
      'q1-wave#0', 'q1-wave#4', 'q2-photon#0', 'q2-photon#1', 'q3-lines#0', 'q3-lines#3',
      'q4-cloud#4', 'q4-cloud#3', 'q5-numbers#0', 'q6-filling#5', 'q6-filling#1', 'q7-pes#0',
      'q7-pes#b2', 'q8-trends#b1', 'q8-trends#5', 'q9-absorb#4', 'q9-absorb#2', 'q10-wavefunctions#b2',
      'q10-wavefunctions#b1', 'q11-hydrogen#b1', 'q12-exceptions#b1'
    ]
  },
  unit03: {
    slug: 'chemical-bonding',
    name: 'Chemical Bonding',
    description: "Ionic and covalent bonds, Lewis structures, resonance, VSEPR shapes, polarity and hybridization: definitions and practice problems with explained answers.",
    questions: [
      'q1-joins#b1', 'q1-joins#3', 'q2-lattice#3', 'q2-lattice#2', 'q3-distance#0', 'q3-distance#b1',
      'q4-dots#b2', 'q4-dots#3', 'q5-resonance#0', 'q5-resonance#1', 'q6-shape#b2', 'q6-shape#b1',
      'q7-polarity#b2', 'q7-polarity#0', 'q8-hybrid#5', 'q8-hybrid#4', 'q9-orbitals#b2', 'q9-orbitals#1', 'q10-angles#b1', 'q11-deficient#b2', 'q12-unlike#b2', 'q13-cells#b1', 'q14-ionic#b2'
    ]
  },
  unit04: {
    slug: 'gas-laws',
    name: 'Gas Laws',
    description: "Boyle's, Charles's and Gay-Lussac's laws, the ideal gas law, partial pressure and effusion: definitions and practice problems with explained answers.",
    questions: [
      'q1-knocks#b2', 'q1-knocks#4', 'q2-laws#2', 'q2-laws#0', 'q3-ideal#b2', 'q3-ideal#5',
      'q4-mixtures#3', 'q4-mixtures#b1', 'q5-speed#b2', 'q5-speed#4', 'q6-real#b2', 'q6-real#b1'
    ]
  },
  unit05: {
    slug: 'thermodynamics',
    name: 'Thermodynamics',
    description: "Heat, calorimetry, enthalpy, Hess's law, entropy and Gibbs free energy: definitions and practice problems with explained answers.",
    questions: [
      'q1-flow#4', 'q1-flow#b1', 'q2-calorimetry#2', 'q2-calorimetry#0', 'q3-enthalpy#2', 'q3-enthalpy#1',
      'q4-bonds#1', 'q4-bonds#2', 'q5-hess#2', 'q5-hess#3', 'q6-entropy#b2', 'q6-entropy#2',
      'q7-gibbs#8', 'q7-gibbs#4', 'q8-work#b1', 'q9-lattice#b1'
    ]
  },
  unit06: {
    slug: 'intermolecular-forces',
    name: 'Intermolecular Forces',
    description: "Hydrogen bonds, dispersion forces, vapor pressure, phase changes, solids and solutions: definitions and practice problems with explained answers.",
    questions: [
      'q1-states#b2', 'q1-states#0', 'q2-grip#e1', 'q2-grip#0', 'q3-boil#0', 'q3-boil#b1',
      'q4-solids#b1', 'q4-solids#e1', 'q5-crossing#b2', 'q5-crossing#b1', 'q6-solution#b2', 'q6-solution#0',
      'q11-measure#b1', 'q11-measure#b2',
      'q7-separate#2', 'q7-separate#b1', 'q10-closed#b1', 'q8-fraction#b1', 'q9-particles#b1'
    ]
  },
  unit07: {
    slug: 'stoichiometry',
    name: 'Stoichiometry and Reactions',
    leaveOut: ['charge meter'],
    description: "Naming compounds, balancing equations, net ionic equations, stoichiometry and reaction types: definitions and practice problems with explained answers.",
    questions: [
      'q2-names#b2', 'q2-names#b1', 'q3-change#b1', 'q4-balance#b1', 'q4-balance#b2', 'q5-ionic#b2',
      'q6-stoich#b1', 'q6-stoich#e1', 'q8-kinds#b2', 'q8-kinds#b1', 'q12-predict#b1', 'q12-predict#b2', 'q11-leftover#b1', 'q11-leftover#b2', 'q10-formula#b1', 'q10-formula#b2', 'q9-hsab#b1',
      'q13-colors#b1', 'q14-tests#b1', 'q15-metals#b1', 'q16-nonmetals#b1'
    ]
  },
  unit08: {
    slug: 'chemical-equilibrium',
    name: 'Chemical Equilibrium',
    description: "Equilibrium constants, the reaction quotient, ICE tables, Le Chatelier's principle and solubility: definitions and practice problems with explained answers.",
    questions: [
      'q1-both#b2', 'q1-both#b1', 'q2-k#b1', 'q2-k#b2', 'q3-q#b1', 'q3-q#b2',
      'q4-properties#b2', 'q4-properties#b1', 'q5-ice#b2', 'q5-ice#b1', 'q6-lean#b1', 'q7-dissolve#b1', 'q7-dissolve#b2',
      'q8-free#b1', 'q8-free#b2', 'q9-slope#b1', 'q10-pressure#b1', 'q11-select#b1'
    ]
  },
  unit09: {
    slug: 'acids-and-bases',
    name: 'Acids and Bases',
    description: "pH, weak acids and bases, salts, titration curves and buffers: plain definitions and practice problems with explained answers.",
    questions: [
      'q1-handover#b1', 'q1-handover#b2', 'q2-scale#b2', 'q3-weak#e1', 'q3-weak#b1', 'q4-structure#e1',
      'q4-structure#b1', 'q5-salts#b2', 'q5-salts#e1', 'q9-titrate#b2', 'q9-titrate#b1', 'q6-titrate#b1',
      'q6-titrate#e1', 'q7-buffer#e2', 'q7-buffer#b1', 'q8-capacity#b2', 'q8-capacity#e1', 'q10-polyprotic#b1', 'q11-solids#b1'
    ]
  },
  unit10: {
    slug: 'electrochemistry',
    name: 'Electrochemistry',
    description: "Oxidation and reduction, galvanic cells, cell potential, the Nernst equation and electrolysis: definitions and practice problems with explained answers.",
    questions: [
      'q1-halves#b1', 'q1-halves#e1', 'q2-activity#b2', 'q2-activity#e1', 'q3-galvanic#b2', 'q3-galvanic#b1',
      'q4-potential#e2', 'q4-potential#e1', 'q5-load#e1', 'q5-load#b1', 'q6-electrolysis#e1', 'q6-electrolysis#b2', 'q7-agents#b1', 'q8-compete#b1', 'q9-ladder#b1', 'q10-meter#b1'
    ]
  },
  unit11: {
    slug: 'chemical-kinetics',
    name: 'Chemical Kinetics',
    description: "Reaction rates, rate laws, half-life, activation energy, mechanisms and catalysts: definitions and practice problems with explained answers.",
    questions: [
      'q1-watch#e1', 'q1-watch#b1', 'q2-law#e1', 'q2-law#b2', 'q3-time#b1', 'q3-time#b2',
      'q4-collide#b2', 'q4-collide#e1', 'q5-steps#b2', 'q5-steps#e1', 'q6-shortcut#b2', 'q6-shortcut#b1', 'q7-orders#b1', 'q8-steady#b1', 'q9-paths#b1'
    ]
  },
  unit12: {
    slug: 'transition-metals',
    name: 'Transition Metals',
    description: "The d-block, oxidation states, complex ions, isomers, color and magnetism: definitions and practice problems with explained answers.",
    questions: [
      'q1-dblock#b1', 'q1-dblock#b2', 'q2-charges#b1', 'q3-complex#b1', 'q4-shapes#b2', 'q4-shapes#b1',
      'q5-colour#b1', 'q5-colour#b2', 'q6-spin#b1', 'q6-spin#b2', 'q7-isomers#b1', 'q8-field#b1', 'q9-bands#b1'
    ]
  },
  unit13: {
    slug: 'organic-chemistry',
    name: 'Organic Chemistry',
    line: 'Carbon skeletons, substitution and elimination, functional groups, stereochemistry, rings, spectroscopy, and biochemistry.',
    description: "Functional groups, substitution and elimination, stereochemistry, rings, spectroscopy and biochemistry: definitions and practice problems with answers.",
    questions: [
      's1-basics#b8', 's1-basics#b7', 's2-nucleophiles#b9', 's2-nucleophiles#b7', 's3-groups#b6', 's3-groups#b9',
      's4-stereo#b8', 's4-stereo#b1', 's5-rings#b2', 's5-rings#b1', 's6-spectra#b3', 's6-spectra#b2',
      's7-biochem#b12', 's7-biochem#b1'
    ]
  },
  unit14: {
    slug: 'nuclear-chemistry',
    name: 'Nuclear Chemistry',
    description: "Alpha, beta and gamma radiation, nuclear equations, stability, half-life and binding energy: definitions and practice problems with explained answers.",
    questions: [
      'q1-still-warm#b1', 'q1-still-warm#b2', 'q2-what-comes-off#b2', 'q2-what-comes-off#b1', 'q3-equations#b2', 'q3-equations#b1',
      'q4-stability#b2', 'q4-stability#b1', 'q5-half-gone#b2', 'q5-half-gone#b1', 'q6-shortfall#b2', 'q6-shortfall#b1'
    ]
  },
  unit15: {
    slug: 'laboratory-chemistry',
    name: 'Laboratory Chemistry',
    line: 'Solutions, titration, spectrophotometry, calorimetry, gravimetric analysis, kinetics, chromatography, recrystallization, and extraction.',
    description: "Titration, Beer's law, gravimetric analysis, chromatography, recrystallization and extraction: definitions and practice problems with answers.",
    questions: [
      'l01-standard#b1', 'l02-color#b1', 'l03-titrate#b1', 'l04-heat#b1', 'l05-gravimetric#b1', 'l06-rate#b1', 'l07-spots#b1',
      'l08-purify#b3', 'l09-peroxide#b1', 'l10-clock#b1', 'l11-iodometry#b1', 'l12-buffer#b2', 'l13-bottles#b2', 'l14-shell#b1',
      'l15-mixture#b2', 'l16-two-ways#b1'
    ]
  }
};
