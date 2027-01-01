/**
 * field-manual-terms.js — The Field Manual's terms, and which a player has earned.
 *
 * Kept apart from the overlay (`field-manual.js`) because the commendations read the counts on every session
 * change, from the first page load on: importing the overlay for them put the maths typesetter (KaTeX) into the
 * script every visitor downloads before the ship appears. The overlay re-exports all of this.
 */

export const FIELD_MANUAL_TERMS = [
  // --- Campaign (the Charge Gardens of Erebus, archived): shown only to a player who earned them (`manualTermsFor`) ---
  {
    id: 'camp_0',
    term: 'Opposites Attract',
    road: 'campaign',
    stageLabel: 'Pylon 1',
    stageIndex: 0,
    title: 'Opposite Charges Attract',
    body: 'Regions with high electron density (red) attract electron-deficient positive regions (blue) to form a chemical bond.'
  },
  {
    id: 'camp_1',
    term: 'Leaving-Group Displacement',
    road: 'campaign',
    stageLabel: 'Pylon 2',
    stageIndex: 1,
    title: 'Displacing an Existing Bond',
    body: 'Atoms have a fixed valence capacity. When a nucleophile forms a new bond, it displaces a leaving group so there is enough room.'
  },
  {
    id: 'camp_2',
    term: 'Nucleophiles & Electrophiles',
    road: 'campaign',
    stageLabel: 'Pylon 3',
    stageIndex: 2,
    title: 'Electron Donors and Acceptors',
    body: 'Electron-rich sites (red) donate electron pairs; electron-deficient centers (blue) accept them to form new bonds.'
  },
  {
    id: 'camp_3',
    term: 'Steric Hindrance',
    road: 'campaign',
    stageLabel: 'Pylon 4',
    stageIndex: 3,
    title: 'Atoms Occupy 3D Space',
    body: 'Atoms have physical size. Bulky neighboring groups can crowd around a reactive center and physically block an incoming nucleophile from reaching it.'
  },
  {
    id: 'camp_4',
    term: 'Steric Accessibility',
    road: 'campaign',
    stageLabel: 'Pylon 5',
    stageIndex: 4,
    title: 'Reacting at the Unhindered Site',
    body: 'When a molecule has several electron-deficient centers, an incoming nucleophile reacts preferentially at the least sterically hindered site.'
  },
  {
    id: 'camp_5',
    term: 'Unfilled Orbitals Attract Electrons',
    road: 'campaign',
    stageLabel: 'Pylon 6',
    stageIndex: 5,
    title: 'Vacant Orbitals Are Strongly Electrophilic',
    body: 'When a leaving group departs and leaves an unfilled orbital behind, the resulting positively charged center strongly attracts an incoming electron donor.'
  },
  {
    id: 'camp_6',
    term: 'Proton Transfer',
    road: 'campaign',
    stageLabel: 'Pylon 7',
    stageIndex: 6,
    title: 'Stepwise Proton Transfer',
    body: 'Protons transfer rapidly between donor and acceptor atoms in reversible proton transfer steps.'
  },
  {
    id: 'camp_10',
    term: 'Concerted Substitution',
    road: 'campaign',
    stageLabel: 'Pylon 11',
    stageIndex: 10,
    title: 'Backside Attack and Simultaneous Departure',
    body: 'In a single-step substitution, the incoming nucleophile attacks from the open back side at the exact moment the leaving group departs.'
  },
  {
    id: 'camp_18',
    term: 'Stepwise Substitution',
    road: 'campaign',
    stageLabel: 'Pylon 19',
    stageIndex: 18,
    title: 'Ionization Before Nucleophilic Attack',
    body: 'When a reactive center is sterically hindered by bulky groups, the leaving group must depart first to form an open intermediate before a nucleophile can bond.'
  },

  // --- Learn Unit 1: Tallow (Atoms, Elements, Core) ---
  {
    id: 'u1_atom',
    term: 'Atom',
    road: 'unit01',
    questKey: 'unit01/q1-grain',
    stageLabel: 'Bench 1, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit01/q1-grain',
    title: 'The Discrete Floor of Matter',
    body: 'The indivisible building block of ordinary matter, retaining chemical identity.'
  },
  {
    id: 'u1_element',
    term: 'Element',
    road: 'unit01',
    questKey: 'unit01/q1-grain',
    stageLabel: 'Bench 1, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit01/q1-grain',
    title: 'Single-Kind Substance',
    body: 'A pure chemical substance composed entirely of atoms having the same atomic number.'
  },
  {
    id: 'u1_mixture',
    term: 'Mixture',
    road: 'unit01',
    questKey: 'unit01/q1-grain',
    stageLabel: 'Bench 1, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit01/q1-grain',
    title: 'Physical Combination',
    body: 'Two or more distinct substances mingled without forming chemical bonds, separable by physical means.'
  },
  {
    id: 'u1_molecule',
    term: 'Molecule',
    road: 'unit01',
    questKey: 'unit01/q1-grain',
    stageLabel: 'Bench 1, Stage 5',
    stageIndex: 4,
    route: '#/learn/unit01/q1-grain',
    title: 'Bonded Atomic Cluster',
    body: 'An electrically neutral group of two or more atoms held together by covalent chemical bonds.'
  },
  {
    id: 'u1_compound',
    term: 'Compound',
    road: 'unit01',
    questKey: 'unit01/q1-grain',
    stageLabel: 'Bench 1, Stage 6',
    stageIndex: 5,
    route: '#/learn/unit01/q1-grain',
    title: 'Fixed Stoichiometric Substance',
    body: 'A chemical substance composed of atoms from two or more elements joined in fixed proportions.'
  },
  {
    id: 'u1_nucleus',
    term: 'Nucleus',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit01/q2-core',
    title: 'Dense Atomic Center',
    body: 'The small, heavy, positively charged core of an atom containing protons and neutrons.'
  },
  {
    id: 'u1_proton',
    term: 'Proton',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit01/q2-core',
    title: 'Positive Nuclear Grain',
    body: 'A subatomic particle bearing a positive unit charge, defining the elemental identity of the atom.'
  },
  {
    id: 'u1_neutron',
    term: 'Neutron',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit01/q2-core',
    title: 'Neutral Nuclear Mass',
    body: 'An uncharged subatomic particle present in atomic nuclei, contributing mass without changing charge.'
  },
  {
    id: 'u1_shell',
    term: 'Electron Shell',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit01/q2-core',
    title: 'Quantized Orbit Levels',
    body: 'Concentric energy levels surrounding the nucleus populated by orbiting electrons.'
  },
  {
    id: 'u1_valence',
    term: 'Valence Electron',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 5',
    stageIndex: 4,
    route: '#/learn/unit01/q2-core',
    title: 'Outermost Reactive Shell',
    body: 'Electrons in the outermost shell that participate in chemical bond formation.'
  },
  {
    id: 'u1_isotope',
    term: 'Isotope',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 6',
    stageIndex: 5,
    route: '#/learn/unit01/q2-core',
    title: 'Varying Neutron Count',
    body: 'Forms of the same chemical element having identical proton counts but different mass numbers.'
  },
  {
    id: 'u1_ion',
    term: 'Ion',
    road: 'unit01',
    questKey: 'unit01/q2-core',
    stageLabel: 'Bench 2, Stage 7',
    stageIndex: 6,
    route: '#/learn/unit01/q2-core',
    title: 'Charged Particle',
    body: 'An atom or group of atoms that has gained or lost one or more valence electrons, carrying a net electric charge.'
  },

  // --- Learn Unit 2: Lanternfall (Light and Electrons) ---
  {
    id: 'u2l_wavelength',
    term: 'Wavelength',
    road: 'unit02',
    questKey: 'unit02/q1-wave',
    stageLabel: 'Bench 1, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit02/q1-wave',
    title: 'Distance Between Crests',
    body: 'The distance from one crest of a wave to the next, which sets its colour in visible light.'
  },
  {
    id: 'u2l_frequency',
    term: 'Frequency',
    road: 'unit02',
    questKey: 'unit02/q1-wave',
    stageLabel: 'Bench 1, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit02/q1-wave',
    title: 'Crests Per Second',
    body: 'The number of wave crests that pass a point each second, measured in hertz.'
  },
  {
    id: 'u2l_c',
    term: 'Speed of Light',
    road: 'unit02',
    questKey: 'unit02/q1-wave',
    stageLabel: 'Bench 1, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit02/q1-wave',
    title: 'One Fixed Product',
    body: 'Wavelength times frequency equals $3.00 \\times 10^8\\text{ m/s}$ for every colour of light in a vacuum.'
  },
  {
    id: 'u2l_em',
    term: 'Electromagnetic Spectrum',
    road: 'unit02',
    questKey: 'unit02/q1-wave',
    stageLabel: 'Bench 1, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit02/q1-wave',
    title: 'Every Kind of Light',
    body: 'The full range of wavelengths of light, from radio waves through visible light to X-rays and gamma rays.'
  },
  {
    id: 'u2l_threshold',
    term: 'Threshold Frequency',
    road: 'unit02',
    questKey: 'unit02/q2-photon',
    stageLabel: 'Bench 2, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit02/q2-photon',
    title: 'Where the Counter Wakes',
    body: 'The lowest frequency of light that frees any electron from a given metal.'
  },
  {
    id: 'u2l_photon',
    term: 'Photon',
    road: 'unit02',
    questKey: 'unit02/q2-photon',
    stageLabel: 'Bench 2, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit02/q2-photon',
    title: 'A Packet of Light',
    body: 'A single quantum of light, carrying an energy fixed by its frequency, E = hν.'
  },
  {
    id: 'u2l_workfunction',
    term: 'Work Function',
    road: 'unit02',
    questKey: 'unit02/q2-photon',
    stageLabel: 'Bench 2, Stage 5',
    stageIndex: 4,
    route: '#/learn/unit02/q2-photon',
    title: 'What the Metal Holds Back',
    body: 'The least energy needed to free an electron from the surface of a metal.'
  },
  {
    id: 'u2l_linespectrum',
    term: 'Line Spectrum',
    road: 'unit02',
    questKey: 'unit02/q3-lines',
    stageLabel: 'Bench 3, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit02/q3-lines',
    title: 'A Few Exact Colours',
    body: 'The bright lines a glowing gas gives out, which no other gas shares.'
  },
  {
    id: 'u2l_energylevel',
    term: 'Energy Level',
    road: 'unit02',
    questKey: 'unit02/q3-lines',
    stageLabel: 'Bench 3, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit02/q3-lines',
    title: 'The Rungs of an Atom',
    body: 'One of the fixed energies an electron in an atom can have; light is given out or taken in as it moves between two of them.'
  },
  {
    id: 'u2l_bohr',
    term: "Emission Spectrum",
    road: 'unit02',
    questKey: 'unit02/q3-lines',
    stageLabel: 'Bench 3, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit02/q3-lines',
    title: "Light a Gas Gives Out",
    body: "The bright lines a glowing gas gives out. Every gas has its own set, so the lines work as a fingerprint for the gas."
  },
  {
    id: 'u2l_orbital',
    term: 'Orbital',
    road: 'unit02',
    questKey: 'unit02/q4-cloud',
    stageLabel: 'Bench 4, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit02/q4-cloud',
    title: 'A Cloud of Probability',
    body: 'A region around the nucleus where an electron is likely to be found, mapped from many position measurements.'
  },
  {
    id: 'u2l_node',
    term: 'Node',
    road: 'unit02',
    questKey: 'unit02/q4-cloud',
    stageLabel: 'Bench 4, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit02/q4-cloud',
    title: 'Where It Is Never Found',
    body: 'A shell or plane inside an orbital where the electron is never found.'
  },
  {
    id: 'u2l_uncertainty',
    term: "Standing Wave",
    road: 'unit02',
    questKey: 'unit02/q4-cloud',
    stageLabel: 'Bench 4, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit02/q4-cloud',
    title: "A Wave That Fits",
    body: "A wave on a ring that survives only if a whole number of its wavelengths fit round it. Electrons follow the same rule, which is why they have only certain energies."
  },
  {
    id: 'u2l_pauli',
    term: 'Pauli Exclusion Principle',
    road: 'unit02',
    questKey: 'unit02/q5-numbers',
    stageLabel: 'Bench 5, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit02/q5-numbers',
    title: 'One Address Each',
    body: 'No two electrons in an atom can share all four quantum numbers.'
  },
  {
    id: 'u2l_hund',
    term: "Hund's Rule",
    road: 'unit02',
    questKey: 'unit02/q6-filling',
    stageLabel: 'Bench 6, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit02/q6-filling',
    title: 'Spread Before Pairing',
    body: 'Electrons occupy equal-energy orbitals singly, with parallel spins, before any pair up.'
  },
  {
    id: 'u2l_noblegas',
    term: "Hund's Rule",
    road: 'unit02',
    questKey: 'unit02/q6-filling',
    stageLabel: 'Bench 6, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit02/q6-filling',
    title: "Spread Out Before Pairing",
    body: "In a set of equal-energy orbitals, electrons occupy each orbital singly with parallel spins before any pair up."
  },
  {
    id: 'u2l_binding',
    term: 'Binding Energy',
    road: 'unit02',
    questKey: 'unit02/q7-pes',
    stageLabel: 'Bench 7, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit02/q7-pes',
    title: 'How Tightly It Is Held',
    body: 'The energy needed to remove an electron from an atom; the closer to the nucleus, the larger.'
  },
  {
    id: 'u2l_zeff',
    term: 'Effective Nuclear Charge',
    road: 'unit02',
    questKey: 'unit02/q8-trends',
    stageLabel: 'Bench 8, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit02/q8-trends',
    title: 'The Charge It Feels',
    body: 'The nuclear charge an outer electron actually feels after the electrons in between have shielded it.'
  },
  {
    id: 'u2l_ie',
    term: 'Ionization Energy',
    road: 'unit02',
    questKey: 'unit02/q8-trends',
    stageLabel: 'Bench 8, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit02/q8-trends',
    title: 'The Cost of One Electron',
    body: 'The energy needed to strip the outermost electron from a gaseous atom.'
  },
  {
    id: 'u2l_en',
    term: "Atomic Radius",
    road: 'unit02',
    questKey: 'unit02/q8-trends',
    stageLabel: 'Bench 8, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit02/q8-trends',
    title: "How Big an Atom Is",
    body: "How far an atom's outer electrons sit from its nucleus. Across a row of the table it gets smaller."
  },
  {
    id: 'u2l_absorbance',
    term: 'Absorbance',
    road: 'unit02',
    questKey: 'unit02/q9-absorb',
    stageLabel: 'Bench 9, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit02/q9-absorb',
    title: 'How Much the Cuvette Dims',
    body: 'The logarithmic measure of how much light a sample takes out of a beam.'
  },
  {
    id: 'u2l_beer',
    term: "Calibration Curve",
    road: 'unit02',
    questKey: 'unit02/q9-absorb',
    stageLabel: 'Bench 9, Stage 5',
    stageIndex: 4,
    route: '#/learn/unit02/q9-absorb',
    title: "Reading Back Off a Line",
    body: "A line of absorbance against concentration drawn from standards, used to read an unknown sample's concentration back off it."
  },

  // --- Learn Unit 3: Ligar (Bonds, Lattices) ---
  {
    id: 'u2_bond',
    term: 'Chemical Bond',
    road: 'unit03',
    questKey: 'unit03/q1-joins',
    stageLabel: 'Bench 1, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit03/q1-joins',
    title: 'Attractive Force',
    body: 'An enduring attractive interaction between atoms, ions, or molecules enabling formation of chemical compounds.'
  },
  {
    id: 'u2_covalent',
    term: 'Covalent Bond',
    road: 'unit03',
    questKey: 'unit03/q1-joins',
    stageLabel: 'Bench 1, Stage 2',
    stageIndex: 1,
    route: '#/learn/unit03/q1-joins',
    title: 'Shared Electron Pair',
    body: 'A chemical linkage formed by the mutual sharing of one or more pairs of electrons between atoms.'
  },
  {
    id: 'u2_ionic',
    term: 'Ionic Bond',
    road: 'unit03',
    questKey: 'unit03/q1-joins',
    stageLabel: 'Bench 1, Stage 4',
    stageIndex: 3,
    route: '#/learn/unit03/q1-joins',
    title: 'Electrostatic Attraction',
    body: 'A chemical bond formed through electrostatic attraction between oppositely charged ions.'
  },
  {
    id: 'u2_lattice',
    term: 'Crystal Lattice',
    road: 'unit03',
    questKey: 'unit03/q2-lattice',
    stageLabel: 'Bench 2, Stage 1',
    stageIndex: 0,
    route: '#/learn/unit03/q2-lattice',
    title: 'Ordered 3D Framework',
    body: 'A symmetrical, repeating three-dimensional arrangement of atoms, ions, or molecules in a crystalline solid.'
  },
  {
    id: 'u2_mole',
    term: 'The Mole',
    road: 'unit01',
    questKey: 'unit01/q6-weigh',
    stageLabel: 'Bench 6, Stage 3',
    stageIndex: 2,
    route: '#/learn/unit01/q6-weigh',
    title: 'Counting by Mass',
    body: 'The SI unit of amount of substance containing exactly $6.02214076 \\times 10^{23}$ elementary entities.'
  }
];


/**
 * Ligar's later benches. Each term sits at the stage whose reward card earns it,
 * so the Manual is a record of the same schedule the quests keep.
 * [quest id, bench number, stage number, term, title, body]
 */
const LIGAR_LATER = [
  ['q3-distance', 3, 1, 'Potential Energy Curve', 'Energy at Every Separation', 'A plot of the energy of two atoms against the distance between them. Its lowest point marks where the pair is most stable.'],
  ['q3-distance', 3, 1, 'Bond Length', 'The Bottom of the Well', 'The separation between two bonded nuclei at which the potential energy is a minimum.'],
  ['q3-distance', 3, 2, 'Bond Energy', 'The Depth of the Well', 'The energy needed to pull two bonded atoms completely apart, measured from the bottom of the potential energy curve to zero.'],
  ['q3-distance', 3, 6, 'Bond Order (Length and Strength)', 'More Pairs, Shorter Bond', 'The number of shared pairs between two atoms. A higher bond order gives a shorter, stronger bond.'],
  ['q3-distance', 3, 8, 'Lattice Energy', 'What Holds a Lattice', 'The energy needed to separate an ionic solid into its gaseous ions. It rises with ion charge and falls with ion size.'],
  ['q4-dots', 4, 1, 'Valence Electrons', 'The Outer Shell', 'The electrons in an atom\'s outermost shell, the only ones used in bonding. Atoms in one column of the periodic table have the same number.'],
  ['q4-dots', 4, 4, 'Lewis Structure', 'Every Electron Placed', 'A drawing that shows each valence electron of a molecule as a bond or as a lone pair on an atom.'],
  ['q4-dots', 4, 4, 'Lone Pair', 'A Pair on One Atom', 'A pair of valence electrons kept by one atom and not shared in a bond. It still counts toward that atom\'s outer shell.'],
  ['q4-dots', 4, 4, 'Octet Rule', 'Eight Round an Atom', 'Atoms tend to end with eight electrons in their outer shell, counting shared and lone pairs; hydrogen ends with two.'],
  ['q4-dots', 4, 7, 'Central Atom', 'The Atom in the Middle', 'The atom that the others attach to. An atom that can share only one pair, like hydrogen or fluorine, can never be it.'],
  ['q4-dots', 4, 8, 'Incomplete Octet', 'Fewer Than Eight', 'An atom with fewer than eight electrons round it in a stable molecule, as boron in BF₃.'],
  ['q4-dots', 4, 9, 'Expanded Octet', 'Past Eight', 'An atom on the third period or below holding more than eight electrons, as sulfur in SF₄.'],
  ['q4-dots', 4, 10, 'Free Radical', 'An Unpaired Electron', 'A species with an odd number of electrons, so one electron is left unpaired. Free radicals are highly reactive.'],
  ['q5-resonance', 5, 1, 'Formal Charge', 'Brought Minus Owned', 'The valence electrons an atom brings minus the electrons it owns in a drawing, counting each bond as one and each lone pair as two.'],
  ['q5-resonance', 5, 4, 'Resonance', 'A Blend of Drawings', 'When no single drawing fits a measured molecule, the real molecule is a blend of equivalent drawings, as in ozone.'],
  ['q5-resonance', 5, 5, 'Resonance Structures', 'Same Atoms, Electrons Elsewhere', 'Drawings of one molecule that differ only in where the electrons sit.'],
  ['q5-resonance', 5, 6, 'Fractional Bond Order', 'Four Pairs over Three Bonds', 'A bond order that is not a whole number, which arises when electrons are shared among several bonds.'],
  ['q5-resonance', 5, 7, 'Delocalized Electrons', 'Spread over Several Atoms', 'Electrons that are shared among more than two atoms rather than held in a single bond.'],
  ['q6-shape', 6, 1, 'Electron Domain', 'A Region of Electrons', 'A bond (single, double or triple) or a lone pair on a central atom. Each domain pushes the others away.'],
  ['q6-shape', 6, 2, 'VSEPR Theory', 'Domains Push Apart', 'Electron domains arrange themselves as far apart as possible, which fixes the shape of a molecule.'],
  ['q6-shape', 6, 3, 'Trigonal Pyramidal', 'Three Atoms and a Lone Pair', 'The shape of a molecule with three atoms and one lone pair on the central atom, as in NH₃.'],
  ['q6-shape', 6, 4, 'Bent', 'Two Atoms and Lone Pairs', 'The shape of a molecule with two atoms and one or two lone pairs on the central atom, as in water.'],
  ['q6-shape', 6, 6, 'Trigonal Bipyramidal and Seesaw', 'Five Domains', 'Five domains form a trigonal bipyramid. A lone pair takes a place round the middle, giving the seesaw shape of SF₄.'],
  ['q6-shape', 6, 8, 'Octahedral and Square Planar', 'Six Domains', 'Six domains point to the corners of an octahedron. Two opposite lone pairs leave four atoms in a square plane.'],
  ['q6-shape', 6, 9, 'Electron and Molecular Geometry', 'Domains versus Atoms', 'The electron geometry names the arrangement of all domains; the molecular geometry names only where the atoms are.'],
  ['q7-polarity', 7, 1, 'Polar Bond', 'An Uneven Pull', 'A bond in which the atom that pulls the shared pair harder carries a partial negative charge and the other a partial positive one.'],
  ['q7-polarity', 7, 2, 'Nonpolar Covalent, Polar Covalent', 'From Equal Sharing to Transfer', 'Equal sharing is nonpolar covalent, unequal sharing is polar covalent, and complete transfer is ionic.'],
  ['q7-polarity', 7, 3, 'Molecular Dipole', 'A Net Pull', 'The overall separation of charge in a molecule whose bond pulls do not cancel. Such a molecule turns in an electric field.'],
  ['q7-polarity', 7, 4, 'Bond Dipole', 'An Arrow Along a Bond', 'The pull of one polar bond, drawn as an arrow toward the more electronegative atom. Bond dipoles add or cancel.'],
  ['q8-hybrid', 8, 2, 'Hybrid Orbital (sp³)', 'Four Equal Lobes', 'One s and three p orbitals blend into four equivalent sp³ orbitals at 109.5 degrees.'],
  ['q8-hybrid', 8, 3, 'sp² Hybridization', 'Three Lobes and a p Orbital', 'One s and two p orbitals blend into three sp² orbitals at 120 degrees, leaving one p orbital.'],
  ['q8-hybrid', 8, 4, 'sp Hybridization', 'Two Lobes and Two p Orbitals', 'One s and one p orbital blend into two sp orbitals at 180 degrees, leaving two p orbitals.'],
  ['q8-hybrid', 8, 5, 'Sigma and Pi Bonds', 'End-on and Side-on', 'A sigma bond is overlap along the bond axis; a pi bond is side-to-side overlap of p orbitals above and below it.'],
  ['q8-hybrid', 8, 7, 'Restricted Rotation', 'Double Bonds Hold Still', 'A pi bond is broken by twisting, so groups cannot turn freely about a double bond.'],
  ['q9-orbitals', 9, 1, 'Bonding and Antibonding Orbitals', 'Two Boxes from Two', 'Combining two atomic orbitals makes a lower bonding orbital and a higher antibonding orbital.'],
  ['q9-orbitals', 9, 8, 'The Order Switch', 'π below σ up to Nitrogen', 'In diatomic molecules up to N₂ the π2p orbitals lie below σ2p, because the 2s and 2p orbitals mix. From O₂ up the order is reversed.']
];

for (const [questId, bench, stage, term, title, body] of LIGAR_LATER) {
  FIELD_MANUAL_TERMS.push({
    id: `u3_${questId.split('-')[0]}_s${stage}_${term.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    term,
    road: 'unit03',
    questKey: `unit03/${questId}`,
    stageLabel: `Bench ${bench}, Stage ${stage}`,
    stageIndex: stage - 1,
    route: `#/learn/unit03/${questId}`,
    title,
    body
  });
}


/**
 * Bellows. Each term sits at the stage whose reward card earns it, so the Manual is
 * a record of the same schedule the quests keep.
 * [quest id, bench number, stage number, term, title, body]
 */
const BELLOWS = [
  ['q1-knocks', 1, 2, 'Pressure', 'Pressure from Molecular Collisions', 'The combined force of all the particles of a gas striking a wall, divided by the area of the wall. It rises when the particles collide more often or with greater force.'],
  ['q1-knocks', 1, 3, 'Maxwell–Boltzmann Distribution', 'A Spread of Speeds', 'The spread of particle speeds in a gas: a curve with a peak. Heating moves the peak to higher speeds and flattens the curve.'],
  ['q1-knocks', 1, 5, 'Absolute Zero and Kelvin', 'The Coldest Possible', 'The temperature, $-273.15\\,^\\circ\\text{C}$, at which an ideal gas\'s pressure heads to zero. The kelvin scale counts from it, so $0\\text{ K}$ is absolute zero.'],
  ['q1-knocks', 1, 6, 'Kinetic Energy', 'The Energy of Motion', 'The energy a particle has because it is moving. Temperature measures the average kinetic energy of the particles of a substance.'],
  ['q1-knocks', 1, 6, 'Kinetic Molecular Theory', 'Gas as Moving Particles', 'A gas consists of tiny particles in constant random motion, far apart, whose collisions cause pressure and whose average kinetic energy sets temperature.'],
  ['q1-knocks', 1, 7, "Boyle's Law", 'Pressure Against Volume', 'At a fixed temperature and amount, the pressure of a gas rises as its volume falls: $P_1 V_1 = P_2 V_2$.'],
  ['q1-knocks', 1, 7, 'Inversely Proportional', 'As One Falls, the Other Rises', 'Two quantities are inversely proportional when their product stays constant, so one rises by the factor the other falls.'],
  ['q2-laws', 2, 2, "Charles's Law", 'Volume Against Temperature', 'At a fixed pressure and amount, the volume of a gas is proportional to its kelvin temperature: $\\frac{V_1}{T_1} = \\frac{V_2}{T_2}$.'],
  ['q2-laws', 2, 5, "Gay-Lussac's Law", 'Pressure Against Temperature', 'At a fixed volume and amount, the pressure of a gas is proportional to its kelvin temperature: $\\frac{P_1}{T_1} = \\frac{P_2}{T_2}$.'],
  ['q2-laws', 2, 7, 'Combined Gas Law', 'Three Quantities at Once', 'For a fixed amount of gas, pressure times volume over kelvin temperature is constant: $\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}$.'],
  ['q3-ideal', 3, 2, "Avogadro's Law", 'Volume Against Amount', 'At a fixed temperature and pressure, the volume of a gas is proportional to the amount of gas: equal moles fill equal volumes.'],
  ['q3-ideal', 3, 2, 'Molar Volume', 'What a Mole Fills', 'The volume of one mole of a gas: about $22.4\\text{ L}$ at $0\\,^\\circ\\text{C}$ and $1\\text{ atm}$, whichever gas it is.'],
  ['q3-ideal', 3, 3, 'Gas Constant and the Ideal Gas Law', 'One Number for Every Gas', '$PV = nRT$. The gas constant $R$ is $8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$, or $0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$, matching the units of pressure and volume.'],
  ['q3-ideal', 3, 6, 'Atmospheres, Kilopascals, mmHg', 'One Pressure, Three Units', 'Three units of pressure: $1\\text{ atm} = 101.3\\text{ kPa} = 760\\text{ mmHg}$ (millimeters of mercury).'],
  ['q4-mixtures', 4, 2, 'Partial Pressure', 'A Gas\'s Share of Total Pressure', 'The pressure a gas in a mixture would produce if it were alone in the container.'],
  ['q4-mixtures', 4, 2, "Dalton's Law", 'Partial Pressures Add', 'The total pressure of a mixture of gases is the sum of the partial pressures of its gases.'],
  ['q4-mixtures', 4, 4, 'Mole Fraction', 'A Share of the Moles', 'The moles of one substance in a mixture divided by the total moles. A partial pressure is the mole fraction times the total pressure.'],
  ['q4-mixtures', 4, 6, 'Vapor Pressure', 'Evaporated Liquid Pressure', 'The partial pressure added by evaporated liquid molecules above the liquid, subtracted when collecting a gas over water.'],
  ['q5-speed', 5, 2, 'Effusion', 'Through a Pinhole', 'The escape of a gas through a very small hole into a vacuum. A lighter gas effuses faster because its particles move faster.'],
  ['q5-speed', 5, 5, 'Diffusion', 'A Random Walk of Collisions', 'The spreading of one substance through another by the random motion of its particles. It is slow because each collision turns the particle aside.'],
  ['q5-speed', 5, 6, "Graham's Law", 'Rate Against Molar Mass', 'The rate of effusion is inversely proportional to the square root of the molar mass, so half-empty time scales with $\\sqrt{M}$.'],
  ['q6-real', 6, 2, 'Ideal Gas and Real Gas', 'Where the Law Stops', 'An ideal gas has particles with no size and no attractions. Every actual gas is a real gas, which departs from the gas law at high pressure and low temperature.'],
  ['q6-real', 6, 3, 'van der Waals Equation', 'Two Corrections', 'The gas law corrected for particle volume and attractions between particles: $\\left(P + \\frac{a n^2}{V^2}\\right)(V - nb) = nRT$.'],
  ['q3-ideal', 3, 8, 'Density of a Gas', 'Molar Mass From a Density', 'The mass of a gas over its volume. Putting $n = \\frac{m}{M}$ into the ideal gas law gives $d = \\frac{PM}{RT}$.'],
  ['q6-real', 6, 6, 'Compressibility Factor', 'How Far a Gas Is From Ideal', 'The measured value of $\\frac{PV}{nRT}$. It is 1 for an ideal gas, below 1 where attractions matter most and above 1 where the particles\' own volume does.'],
  ['q6-real', 6, 7, 'Van der Waals Equation', 'Two Corrections to One Law', 'The ideal gas law with $a$ for the attractions between particles and $b$ for the volume they take up.'],
  ['q6-real', 6, 8, 'Critical Temperature', 'No Liquid Above It', 'The temperature above which a gas cannot be pressed into a liquid. It is higher where the attractions are stronger.']
];

for (const [questId, bench, stage, term, title, body] of BELLOWS) {
  FIELD_MANUAL_TERMS.push({
    id: `u4_${questId.split('-')[0]}_s${stage}_${term.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    term,
    road: 'unit04',
    questKey: `unit04/${questId}`,
    stageLabel: `Bench ${bench}, Stage ${stage}`,
    stageIndex: stage - 1,
    route: `#/learn/unit04/${questId}`,
    title,
    body
  });
}

const EMBER_REACH = [
  ['q1-flow', 1, 1, 'Thermal Equilibrium', 'One Shared Temperature', 'When two bodies in contact reach the same temperature, net heat flow between them stops because random collisions trade equal energy both ways.'],
  ['q1-flow', 1, 1, 'Heat (q)', 'Energy in Transit', 'Energy moving from a hotter body to a colder one because of their temperature difference, written q and measured in joules.'],
  ['q1-flow', 1, 3, 'Temperature vs Heat', 'Average Kinetic Energy vs Total Energy', 'A measure of the average kinetic energy per particle, whereas total thermal energy also depends on mass (m) and particle count.'],
  ['q1-flow', 1, 4, 'Exothermic and Endothermic', 'Heat Released vs Absorbed', 'An exothermic change gives heat out to the surroundings (warming them); an endothermic change takes heat in (cooling them).'],
  ['q1-flow', 1, 4, 'System and Surroundings', 'What Reacts vs What Catches', 'The system is the sample or reaction being studied; the surroundings are the water bath and everything outside it.'],
  ['q2-calorimetry', 2, 2, 'Heat Capacity (C)', 'Joules per Degree', 'The heat needed to raise an entire object by 1 °C, written C and measured in J/°C.'],
  ['q2-calorimetry', 2, 3, 'Specific Heat Capacity (c)', 'Joules per Gram per Degree', 'The heat needed to warm 1 g of a substance by 1 °C, written c and measured in J/(g·°C).'],
  ['q2-calorimetry', 2, 4, 'The Heat Equation', 'q = mcΔT', 'The heat gained or lost by a sample is its mass (m) times its specific heat capacity (c) times its temperature change (ΔT).'],
  ['q2-calorimetry', 2, 8, 'Heat Conservation', 'Gain Equals Loss', 'In an insulated cup, the heat the water gains equals the heat the hotter sample loses.'],
  ['q2-calorimetry', 2, 5, 'Calorimeter', 'Measuring Heat in Water', 'An insulated cup of water with a thermometer that measures how much heat a change gives out or takes in.'],
  ['q3-enthalpy', 3, 1, 'Exothermic', 'Heat Leaves the System', 'A change that gives heat out to the surroundings, warming them up, with a negative $\\Delta H$.'],
  ['q3-enthalpy', 3, 1, 'Endothermic', 'Heat Enters the System', 'A change that takes heat in from the surroundings, cooling them down, with a positive $\\Delta H$.'],
  ['q3-enthalpy', 3, 1, 'Enthalpy Change ($\\Delta H$)', 'Heat of a Reaction', 'The heat a reaction gives out or takes in for each mole of reaction at constant pressure.'],
  ['q3-enthalpy', 3, 1, 'Enthalpy Diagram', 'Energy Levels', 'A chart comparing the energy of reactants and products: stepping down gives heat out and stepping up takes heat in.'],
  ['q3-enthalpy', 3, 4, 'Reaction Heat Scaling', 'Flipping and Scaling $\\Delta H$', 'Reversing a reaction flips the sign of $\\Delta H$, and multiplying the reaction multiplies $\\Delta H$ by the same number.'],
  ['q4-bonds', 4, 2, 'Bond Enthalpy', 'Pulling Two Atoms Apart', 'The energy needed to pull apart one mole of a covalent bond in gas molecules, always positive.'],
  ['q4-bonds', 4, 6, 'Average Bond Enthalpy', 'Comparing Bonds Broken and Formed', 'Estimate a reaction\'s $\\Delta H$ by subtracting the energy given out when new bonds form from the energy taken in to break old bonds.'],
  ['q5-hess', 5, 2, 'Path Independence', 'Same Start and Finish', 'The total $\\Delta H$ of a reaction depends only on the starting reactants and final products, not on which steps it takes.'],
  ['q5-hess', 5, 2, "Hess's Law", 'Steps Add to the Same Total', 'If a reaction is the sum of several steps, its overall $\\Delta H$ is the sum of those steps\' $\\Delta H$ values.'],
  ['q5-hess', 5, 4, 'Enthalpy of Formation', 'Making a Compound from Elements', 'The heat change when one mole of a compound is made from its elements; pure elements start at 0 kJ/mol.'],
  ['q7-gibbs', 7, 2, 'Spontaneous Change', 'Runs on Its Own', 'A change that happens by itself without anything keeping it going.'],
  ['q6-entropy', 6, 2, 'Arrangement', 'One Way to Place Particles', 'One way of arranging the particles and their energy in a sample.'],
  ['q6-entropy', 6, 4, 'Entropy (S)', 'Counting the Arrangements', 'A measure of how many ways a sample\'s particles and energy can be arranged.'],
  ['q6-entropy', 6, 4, 'Phase and Entropy', 'Solid to Liquid to Gas', 'Entropy rises from solid to liquid to gas, and when a gas expands or a reaction makes more gas molecules.'],
  ['q7-gibbs', 7, 2, 'Total Entropy', 'Why Spontaneous Changes Happen', 'A change is spontaneous when the combined entropy of the system and its surroundings rises.'],
  ['q7-gibbs', 7, 2, 'Free Energy Change ($\\Delta G$)', '$\\Delta H - T\\Delta S$', '$\\Delta G = \\Delta H - T\\Delta S$ combines heat taken in ($\\Delta H$) and temperature times entropy gained ($T\\Delta S$); when $\\Delta G$ is negative, the change is spontaneous.'],
  ['q7-gibbs', 7, 6, 'Crossover Temperature', 'Where $\\Delta H$ and $T\\Delta S$ Balance', 'The temperature $T = \\frac{\\Delta H}{\\Delta S}$ where $\\Delta H$ equals $T\\Delta S$ and $\\Delta G$ switches sign.'],
  ['q7-gibbs', 7, 8, 'Coupled Reactions', 'Pairing Changes', 'Driving a non-spontaneous change ($\\Delta G > 0$) by pairing it with a spontaneous one so the combined $\\Delta G$ is negative.'],
  ['q8-work', 8, 3, 'Internal Energy', 'Heat and Work, Added', 'All the energy a sample holds. It changes by the heat put in plus the work done on it, $\\Delta U = q + w$.'],
  ['q8-work', 8, 5, 'Bomb Calorimeter', 'Burning at Fixed Volume', 'A sealed steel vessel under water. With no change in volume there is no work, so the heat it reads is $\\Delta U$.'],
  ['q8-work', 8, 7, 'Adiabatic', 'No Heat In or Out', 'A change with no heat crossing the walls. A gas warms when it is pressed this way and cools when it pushes out.'],
  ['q9-lattice', 9, 1, 'Electron Affinity', 'An Electron Added to a Gas Atom', 'The energy change when an atom in the gas gains an electron.'],
  ['q9-lattice', 9, 2, 'Lattice Energy', 'Ions Into a Crystal', 'The energy change when separate gas ions come together as a solid. Higher charges and smaller ions make it larger.'],
  ['q9-lattice', 9, 7, 'Heat of Solution', 'Crystal Apart, Water Around', 'The enthalpy change when one mole dissolves: what it takes to part the ions, and what water gives back as it gathers round them.'],
  ['q9-lattice', 9, 9, 'Hydrophobic Effect', 'Why Oil Stays Out of Water', 'Water around a nonpolar molecule is held in order, which costs entropy. Nonpolar molecules that gather together leave less water held that way.']
];

for (const [questId, bench, stage, term, title, body] of EMBER_REACH) {
  FIELD_MANUAL_TERMS.push({
    id: `u5_${questId.split('-')[0]}_s${stage}_${term.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    term,
    road: 'unit05',
    questKey: `unit05/${questId}`,
    stageLabel: `Bench ${bench}, Stage ${stage}`,
    stageIndex: stage - 1,
    route: `#/learn/unit05/${questId}`,
    title,
    body
  });
}

/**
 * Mirrowen. Each term sits at the stage whose reward card earns it, as in the other roads. Terms that are
 * not listed yet (the heating curve's) wait for their quests' final vocabulary.
 * [quest id, bench number, stage number, term, title, body]
 */
const MIRROWEN = [
  ['q1-states', 1, 5, 'Intermolecular Forces', 'What Holds Molecules to Each Other', 'The attractions between neighboring molecules. They are much weaker than the bonds inside a molecule, so melting or boiling pulls molecules apart and leaves each one whole.'],
  ['q2-grip', 2, 1, 'London Dispersion Forces', 'Temporary Dipole Attractions', 'A weak attraction between any two neighboring atoms or molecules, from momentary uneven charge in their electron clouds. Larger clouds attract harder.'],
  ['q2-grip', 2, 1, 'Polarizability', 'How Easily an Electron Cloud Distorts', 'How easily an electron cloud is distorted by neighboring charges. A larger cloud is more polarizable, so its dispersion forces are stronger.'],
  ['q2-grip', 2, 2, 'Dipole–Dipole Forces', 'Partial Charges Pulling', 'The attraction between the partly positive end of one polar molecule and the partly negative end of its neighbor.'],
  ['q2-grip', 2, 4, 'Hydrogen Bonding', 'A Hydrogen Between Two Atoms', 'A strong dipole–dipole attraction between a hydrogen bonded to nitrogen, oxygen or fluorine and a lone pair on nitrogen, oxygen or fluorine in a neighboring molecule.'],
  ['q2-grip', 2, 6, 'Ion–Dipole Forces', 'An Ion and the Water Around It', 'The attraction between an ion and the oppositely charged end of a polar molecule, such as a sodium ion and the oxygen end of water.'],
  ['q3-boil', 3, 1, 'Vapor Pressure', 'Pressure of Vapor Above a Liquid', 'The pressure of the vapor over a liquid in a sealed container once it stops rising. It grows with temperature and is lower where the intermolecular forces are stronger.'],
  ['q4-solids', 4, 3, 'Crystalline and Amorphous', 'Repeating Pattern vs. Jumbled Order', 'Crystalline solids arrange particles in a repeating pattern and melt at one sharp temperature. Amorphous solids like glass have no repeating pattern and soften over a range.'],
  ['q5-crossing', 5, 1, 'Heating Curve', 'Temperature vs. Heat Added', 'A graph showing temperature against total heat added. Slopes warm one state; flat stretches change state at a steady temperature.'],
  ['q5-crossing', 5, 4, 'Heat of Fusion', 'Heat to Melt One Mole', 'The heat needed to melt one mole of a solid at its melting point ($6.01\\text{ kJ/mol}$ for ice).'],
  ['q5-crossing', 5, 5, 'Specific Heat Capacity', 'Heat to Warm One Gram', 'The heat needed to raise one gram of a substance by $1\\,^\\circ\\text{C}$ ($4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$ for liquid water).'],
  ['q5-crossing', 5, 6, 'Heat of Vaporization', 'Heat to Boil One Mole', 'The heat needed to boil one mole of a liquid at its boiling point ($40.65\\text{ kJ/mol}$ for water).'],
  ['q6-solution', 6, 2, 'Molarity', 'Moles in Each Liter', 'The moles of solute in one liter of solution, $M = \\frac{n}{V}$.'],
  ['q6-solution', 6, 3, 'Dilution', 'Same Moles, More Water', 'Adding solvent lowers the concentration but not the moles of solute, so $M_1 V_1 = M_2 V_2$.'],
  ['q11-measure', 7, 1, 'Reading a Scale', 'One Digit Past the Marks', 'A scale is read to one digit past its smallest marks. In a glass tube, read the bottom of the meniscus.'],
  ['q11-measure', 7, 3, 'Making a Solution', 'Dissolve, Fill, Mix', 'Dissolve the solid in part of the water, add water to the mark of a volumetric flask, then turn the flask over to mix.'],
  ['q11-measure', 7, 6, 'Significant Figures', 'Digits That Were Measured', 'When multiplying or dividing, keep the fewest significant figures. When adding or subtracting, keep the fewest decimal places.'],
  ['q7-separate', 8, 3, 'Chromatography', 'Parts Traveling at Different Speeds', 'A way to separate a mixture because its parts are carried along by a moving solvent at different speeds.'],
  ['q7-separate', 8, 3, 'Rf', 'How Far a Spot Traveled', 'The distance a spot moved divided by the distance the solvent front moved, a number between 0 and 1.'],
  ['q10-closed', 9, 5, 'Clausius-Clapeyron Equation', 'A Heat Read From Pressures', 'A plot of $\\ln P$ against $\\frac{1}{T}$ is a straight line for a liquid in equilibrium with its vapor. Its slope is $-\\frac{\\Delta H_{vap}}{R}$.'],
  ['q10-closed', 9, 7, 'Entropy of Vaporization', 'Spreading Out on Boiling', 'The entropy gained when one mole of a liquid becomes vapor. At the boiling point it equals $\\frac{\\Delta H_{vap}}{T}$.'],
  ['q8-fraction', 10, 1, 'Mole Fraction', 'A Share of the Particles', 'The moles of one substance over all the moles in the mixture, a number from 0 to 1.'],
  ['q8-fraction', 10, 2, 'Molality', 'Moles for Each Kilogram of Solvent', 'The moles of solute over the kilograms of solvent. It does not change with temperature, because masses do not.'],
  ['q8-fraction', 10, 6, 'Raoult\'s Law', 'A Share of the Vapor Pressure', 'The vapor pressure of a liquid in a mixture is its mole fraction times its vapor pressure when pure, $P = x P^{\\circ}$.'],
  ['q8-fraction', 10, 8, 'Fractional Distillation', 'Richer Each Time', 'Vapor is richer than its liquid in whatever evaporates more easily. Condensing and boiling again and again separates the two.'],
  ['q9-particles', 11, 1, 'Freezing Point Depression', 'Dissolved Particles Lower It', 'The drop in freezing point when something dissolves, $\\Delta T_f = i K_f m$, where $i$ counts the separate particles from each unit.'],
  ['q9-particles', 11, 6, 'Supercooling', 'Cold, but Still Liquid', 'A liquid cooled below its freezing point before a crystal has formed. Its temperature jumps back up once freezing starts.'],
  ['q9-particles', 11, 7, 'Osmosis', 'Water Toward the Solute', 'The net movement of water through a membrane toward the side with more dissolved particles.'],
  ['q9-particles', 11, 8, 'Osmotic Pressure', 'The Push That Stops It', 'The pressure on a solution that just stops osmosis into it. For a dilute one it is $\\Pi = cRT$.']
];

for (const [questId, bench, stage, term, title, body] of MIRROWEN) {
  FIELD_MANUAL_TERMS.push({
    id: `u6_${questId.split('-')[0]}_s${stage}_${term.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    term,
    road: 'unit06',
    questKey: `unit06/${questId}`,
    stageLabel: `Bench ${bench}, Stage ${stage}`,
    stageIndex: stage - 1,
    route: `#/learn/unit06/${questId}`,
    title,
    body
  });
}

/**
 * Checks whether a term is earned based on session state.
 */
export function isTermEarned(term, sessionState = {}) {
  if (term.road === 'campaign') {
    const q1Prog = (sessionState.progress || []).find(p => p.quest_id === 'q1');
    const reached = q1Prog ? Number(q1Prog.stage_reached || 0) : 0;
    return reached > term.stageIndex;
  }
  if (term.questKey && sessionState.learn) {
    const rec = sessionState.learn[term.questKey];
    if (!rec) return false;
    if (rec.completedAt) return true;
    return Array.isArray(rec.stages) && rec.stages.includes(term.stageIndex);
  }
  return false;
}

/** The terms this player's Manual holds: every Learn term, and the archived campaign's only where already earned. */
export function manualTermsFor(sessionState = {}) {
  return FIELD_MANUAL_TERMS.filter(t => t.road !== 'campaign' || isTermEarned(t, sessionState));
}

/**
 * Computes logged term stats for the player.
 */
export function getFieldManualStats(sessionState = {}) {
  let earnedCount = 0;
  const byRoad = {
    campaign: { total: 0, earned: 0 },
    unit01: { total: 0, earned: 0 },
    unit02: { total: 0, earned: 0 },
    unit03: { total: 0, earned: 0 },
    unit04: { total: 0, earned: 0 },
    unit05: { total: 0, earned: 0 },
    unit06: { total: 0, earned: 0 }
  };

  const terms = manualTermsFor(sessionState);
  for (const t of terms) {
    const r = byRoad[t.road] || byRoad.campaign;
    r.total++;
    if (isTermEarned(t, sessionState)) {
      earnedCount++;
      r.earned++;
    }
  }

  return {
    total: terms.length,
    earned: earnedCount,
    byRoad
  };
}
