/**
 * unit13-organic.js — Learn world 13: Thornmere (organic chemistry), seven sites and a finale. Plan and build record:
 * `docs/plans/thornmere-mega-world.md`.
 *
 * A SITE is one quest of 50 to 78 stages played in the chamber (`src/learn/chamber/`), cut into SECTIONS of seven to ten stages. A section
 * has its own station on the ground, and stations open one after another. The last section of a site is its small boss: it is flagged
 * `boss` and stands at the station of the section before it (`station`, 0-based; a section's own place in the list when left out).
 *
 * To put a site live: build `src/learn/sites/<id>/index.js`, then give its record `status: 'live'` and
 * `module: () => import('../sites/<id>/index.js')`. `verify:chamber` holds the module to the sections written here.
 */

const site = (id, title, line, sections) => ({ id, title, line, arena: 'chamber', sections, stageCount: sections.reduce((n, s) => n + s.stages, 0) });

export const UNIT_13 = {
  id: 'unit13',
  order: 13,
  code: '13',
  unit: 'Unit 13',
  world: 'Thornmere',
  place: 'Tar swamps',
  title: 'Organic Chemistry',
  beyondAp: true,
  line: 'Seven sites: the basics, nucleophilic attacks, functional groups, stereochemistry, rings, spectroscopy, and biochemistry.',
  brief: 'Work through seven sites in order, from reading a carbon skeleton to following an enzyme\'s mechanism.',

  quests: [
    {
      ...site('s1-basics', 'The Basics', 'Read carbon skeletons, find where the electrons are, and draw the first curved arrows.', [
        { id: 'bonds', title: 'Bonds and Lone Pairs', stages: 8 },
        { id: 'skeletons', title: 'Skeletal Drawings', stages: 9 },
        { id: 'shapes', title: 'Shapes and Hybrid Orbitals', stages: 9 },
        { id: 'polarity', title: 'Uneven Sharing', stages: 8 },
        { id: 'resonance', title: 'Resonance', stages: 10 },
        { id: 'acids', title: 'Acids and Bases', stages: 10 },
        { id: 'boss', title: 'The Bogwalker', stages: 5, boss: true, station: 5 }
      ]),
      status: 'live',
      module: () => import('../sites/s1-basics/index.js')
    },
    {
      ...site('s2-nucleophiles', 'Nucleophilic Attacks', 'Follow electron pairs as one group replaces another, or leaves a double bond behind.', [
        { id: 'partners', title: 'Nucleophiles and Electrophiles', stages: 8 },
        { id: 'sn2', title: 'One-Step Substitution', stages: 9 },
        { id: 'leaving', title: 'Leaving Groups and Solvents', stages: 9 },
        { id: 'sn1', title: 'Carbocations and Two-Step Substitution', stages: 10 },
        { id: 'elimination', title: 'Elimination', stages: 10 },
        { id: 'compete', title: 'Substitution or Elimination', stages: 7 },
        { id: 'boss', title: 'The Flanker', stages: 5, boss: true, station: 5 }
      ]),
      status: 'live',
      module: () => import('../sites/s2-nucleophiles/index.js')
    },
    {
      ...site('s3-groups', 'Functional Groups', 'Learn how each group of atoms reacts, then make one group react while another is left alone.', [
        { id: 'families', title: 'Recognizing the Groups', stages: 8 },
        { id: 'names', title: 'From a Name to a Structure', stages: 7 },
        { id: 'carbonyls', title: 'Adding to a Carbonyl', stages: 10 },
        { id: 'acyl', title: 'Acids, Esters, and Amides', stages: 9 },
        { id: 'redox', title: 'Oxidation and Reduction', stages: 9 },
        { id: 'enolates', title: 'Enolates', stages: 10 },
        { id: 'nextcarbon', title: 'More From the Next Carbon', stages: 10 },
        { id: 'selective', title: 'Reacting Only One Group', stages: 10 },
        { id: 'boss', title: 'The Sorter', stages: 5, boss: true, station: 7 }
      ]),
      status: 'live',
      module: () => import('../sites/s3-groups/index.js')
    },
    {
      ...site('s4-stereo', 'Stereochemistry and Regioselectivity', 'Predict which end of a molecule reacts, and which mirror form comes out.', [
        { id: 'mirrors', title: 'Mirror Images', stages: 9 },
        { id: 'several', title: 'Several Stereocenters', stages: 8 },
        { id: 'rotation', title: 'Rotation and Double Bonds', stages: 9 },
        { id: 'ends', title: 'Which End Reacts', stages: 10 },
        { id: 'radicals', title: 'One Electron at a Time', stages: 7 },
        { id: 'control', title: 'Kinetic and Thermodynamic Control', stages: 10 },
        { id: 'faces', title: 'Which Face Reacts', stages: 9 },
        { id: 'cutting', title: 'Alkynes and Cutting Double Bonds', stages: 9 },
        { id: 'boss', title: 'The Twin', stages: 5, boss: true, station: 7 }
      ]),
      status: 'live',
      module: () => import('../sites/s4-stereo/index.js')
    },
    {
      ...site('s5-rings', 'Rings', 'Find out why some rings strain, why others resist change, and how rings are made.', [
        { id: 'strain', title: 'Ring Strain and Chairs', stages: 9 },
        { id: 'aromatic', title: 'Aromatic Rings', stages: 8 },
        { id: 'nitrogen', title: 'Nitrogen Bases and Extraction', stages: 7 },
        { id: 'eas', title: 'Substitution on Benzene', stages: 8 },
        { id: 'directing', title: 'Directing Groups', stages: 10 },
        { id: 'closing', title: 'Closing a Ring', stages: 7 },
        { id: 'diels-alder', title: 'The Diels–Alder Reaction', stages: 10 },
        { id: 'boss', title: 'The Knot', stages: 5, boss: true, station: 6 }
      ]),
      status: 'live',
      module: () => import('../sites/s5-rings/index.js')
    },
    {
      ...site('s6-spectra', 'Spectroscopy', 'Work out an unknown molecule\'s structure from the signals it gives.', [
        { id: 'mass', title: 'Mass Spectra', stages: 9 },
        { id: 'infrared', title: 'Infrared Spectra', stages: 8 },
        { id: 'carbon', title: 'Carbon-13 NMR', stages: 8 },
        { id: 'proton', title: 'Proton NMR', stages: 8 },
        { id: 'splitting', title: 'Splitting', stages: 8 },
        { id: 'tests', title: 'Chemical Tests', stages: 7 },
        { id: 'combined', title: 'Combining Spectra', stages: 8 },
        { id: 'boss', title: 'The Static', stages: 5, boss: true, station: 6 }
      ]),
      status: 'live',
      module: () => import('../sites/s6-spectra/index.js')
    },
    {
      ...site('s7-biochem', 'Biochemistry', 'Follow the same electron moves through proteins, sugars, fats, enzymes, and polymers.', [
        { id: 'amino', title: 'Amino Acids', stages: 7 },
        { id: 'peptides', title: 'Peptides and Proteins', stages: 10 },
        { id: 'sugars', title: 'Sugars', stages: 11 },
        { id: 'lipids', title: 'Fats and Membranes', stages: 10 },
        { id: 'enzymes', title: 'Enzyme Mechanisms', stages: 9 },
        { id: 'nucleic', title: 'DNA and RNA', stages: 8 },
        { id: 'polymers', title: 'Polymers', stages: 8 },
        { id: 'boss', title: 'The Weaver', stages: 5, boss: true, station: 6 }
      ]),
      status: 'live',
      module: () => import('../sites/s7-biochem/index.js')
    },
    {
      id: 'boss-carapace', title: 'The Carapace', line: 'Break through the Fifth\'s armored gate.', arena: 'boss', play: 'chamber', stageCount: 5,
      sections: [{ id: 'boss', title: 'The Carapace', stages: 5, boss: true }],
      status: 'live',
      module: () => import('../sites/boss-carapace/index.js')
    }
  ]
};
