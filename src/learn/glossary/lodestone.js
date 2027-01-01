/**
 * glossary/lodestone.js — the words of Lodestone (unit12, the transition metals): one term per concept, a one-clause gloss, and the stage
 * (1-based) whose briefing or reward first uses it. Prompts, hints, misses, rewards, captions, the Tour and the bank use these terms and no
 * banned stand-in for them.
 */

export const QUESTS = ['q1-dblock', 'q2-charges', 'q3-complex', 'q4-shapes', 'q5-colour', 'q6-spin', 'q7-isomers', 'q8-field', 'q9-bands', 'boss-coil'];

export const TERMS = [
  { id: 'subshell', term: '3d subshell', gloss: 'five orbitals of equal energy that fill in the fourth row of the periodic table', quest: 'q1-dblock', stage: 1, re: /\b3d subshell\b/i },
  { id: 'ionization-energy', term: 'ionization energy', gloss: 'the energy needed to remove one electron from an atom or ion', quest: 'q2-charges', stage: 1, re: /\bionization energ(y|ies)\b/i },
  { id: 'oxidation-state', term: 'oxidation state', gloss: 'the charge a metal carries in a compound, written as a Roman numeral (such as iron(III))', quest: 'q2-charges', stage: 2, re: /\boxidation states?\b/i },
  { id: 'transition-metal', term: 'transition metal', gloss: 'an element that forms at least one ion with a partly filled 3d subshell', quest: 'q2-charges', stage: 5, re: /\btransition metals?\b/i },
  { id: 'ligand', term: 'ligand', gloss: 'a molecule or ion bonded to a metal ion through a lone pair of electrons', quest: 'q3-complex', stage: 1, re: /\bligands?\b/i },
  { id: 'complex-ion', term: 'complex ion', gloss: 'a metal ion together with the ligands bonded to it', quest: 'q3-complex', stage: 1, re: /\bcomplex(es| ions?)?\b/i },
  { id: 'coordinate-bond', term: 'coordinate bond', gloss: 'a bond where both shared electrons come from one particle, such as a ligand\'s lone pair', quest: 'q3-complex', stage: 3, re: /\bcoordinate bonds?\b/i },
  { id: 'coordination-number', term: 'coordination number', gloss: 'the number of donor atoms bonded directly to the central metal ion', quest: 'q3-complex', stage: 4, re: /\bcoordination numbers?\b/i },
  { id: 'chelate', term: 'chelate', gloss: 'a ligand that bonds to a metal ion through two or more atoms at once', quest: 'q3-complex', stage: 7, re: /\bchelates?\b/i },
  { id: 'octahedron', term: 'octahedron', gloss: 'six positions around a center: four in a flat square, one above, and one below, all 90° apart', quest: 'q4-shapes', stage: 1, re: /\boctahed(ron|ral)\b/i },
  { id: 'square-planar', term: 'square planar', gloss: 'four ligands arranged in a flat square around the metal ion', quest: 'q4-shapes', stage: 2, re: /\bsquare planar\b/i },
  { id: 'tetrahedron', term: 'tetrahedron', gloss: 'four positions arranged evenly around a center, 109.5° apart', quest: 'q4-shapes', stage: 2, re: /\btetrahed(ron|ral)\b/i },
  { id: 'isomer', term: 'isomer', gloss: 'one of two or more molecules with the same atoms arranged differently', quest: 'q4-shapes', stage: 3, re: /\bisomers?\b/i },
  { id: 'cis-trans', term: 'cis and trans', gloss: 'matching ligands placed side by side (cis) or across from each other (trans)', quest: 'q4-shapes', stage: 4, re: /\b(cis|trans)\b/i },
  { id: 'complementary', term: 'complementary color', gloss: 'the color opposite another on the color wheel: the color absorbed from white light when a solution shows the other', quest: 'q5-colour', stage: 1, re: /\bcomplementary\b/i },
  { id: 'crystal-field', term: 'crystal field splitting', gloss: 'the energy gap that opens between d orbitals pointing at ligands and those pointing between them', quest: 'q5-colour', stage: 2, re: /\bcrystal field splitting\b/i },
  { id: 'paramagnetic', term: 'paramagnetic', gloss: 'pulled toward a magnet because of unpaired electrons', quest: 'q6-spin', stage: 1, re: /\bparamagnetic\b/i },
  { id: 'pairing-cost', term: 'pairing cost', gloss: 'the extra energy needed to put two repelling electrons into the same orbital', quest: 'q6-spin', stage: 3, re: /\bpairing cost\b/i },
  { id: 'spin', term: 'high spin and low spin', gloss: 'd electrons spread across both levels (high spin) or paired in the lower level (low spin)', quest: 'q6-spin', stage: 3, re: /\b(high|low) spin\b/i },
  { id: 'linkage-isomers', term: 'linkage isomers', gloss: 'complexes that differ in which atom of a ligand is bonded to the metal', quest: 'q7-isomers', stage: 5, re: /\blinkage isomers?\b/i },
  { id: 'fac', term: 'fac', gloss: 'three like ligands on one face of the octahedron, all side by side', quest: 'q7-isomers', stage: 6, re: /\bfac(?:ial)?\b/ },
  { id: 'mer', term: 'mer', gloss: 'three like ligands in a line round the middle, two of them opposite', quest: 'q7-isomers', stage: 6, re: /\bmer(?:idional)?\b/ },
  { id: 'optical-isomers', term: 'optical isomers', gloss: 'mirror images that cannot be turned to fit each other', quest: 'q7-isomers', stage: 7, re: /\boptical isomers?\b/i },
  { id: 'spectrochemical-series', term: 'spectrochemical series', gloss: 'ligands listed by how far each one splits the d orbitals', quest: 'q8-field', stage: 1, re: /\bspectrochemical series\b/i },
  { id: 'eighteen-electron-rule', term: '18-electron rule', gloss: 'many metals with ligands such as $\\ce{CO}$ stop at 18 outer electrons', quest: 'q8-field', stage: 8, re: /\b18-electron rule\b/i },
  { id: 'lanthanide-contraction', term: 'lanthanide contraction', gloss: 'the steady shrinking across the lanthanides, which leaves the metals after them small', quest: 'q8-field', stage: 9, re: /\blanthanide contraction\b/i },
  { id: 'band', term: 'band', gloss: 'the levels of a crystal\'s many atoms, so close together that they act as one wide level', quest: 'q9-bands', stage: 1, re: /\bbands?\b/i },
  { id: 'band-gap', term: 'band gap', gloss: 'the stretch of energy between a full band and the empty one above it', quest: 'q9-bands', stage: 2, re: /\b(band )?gaps?\b/i },
  { id: 'semiconductor', term: 'semiconductor', gloss: 'a solid with a band gap narrow enough for heat or light to lift electrons across', quest: 'q9-bands', stage: 2, re: /\bsemiconductors?\b/i },
  { id: 'insulator', term: 'insulator', gloss: 'a solid whose band gap is too wide for heat to lift electrons across', quest: 'q9-bands', stage: 2, re: /\binsulators?\b/i },
  { id: 'doping', term: 'doping', gloss: 'replacing a few atoms of a semiconductor to give it spare electrons (n-type) or holes (p-type)', quest: 'q9-bands', stage: 4, re: /\bdop(ed?|ing|ant)\b|\b[np]-type\b/i },
  { id: 'hole', term: 'hole', gloss: 'a place in a full band where an electron is missing; a neighbor can move in, so a hole carries charge', quest: 'q9-bands', stage: 4, re: /\bholes?\b/i },
  { id: 'electronvolt', term: 'electronvolt, eV', gloss: 'the energy an electron gains across one volt: $1.602 \\times 10^{-19}$ J', quest: 'q9-bands', stage: 5, re: /\belectronvolts?\b|\beV\b/i }
];

export const BANNED = [
  { re: /\bgrabs?\b/i, use: 'bonds to', why: 'vague word' },
  { re: /\bwants?\b/i, use: 'attraction / lower energy', why: 'anthropomorphic motive' },
  { re: /\bprefers?\b/i, use: 'lower energy', why: 'anthropomorphic motive' },
  { re: /\bhappy\b/i, use: 'lower energy', why: 'anthropomorphic motive' },
  { re: /\bpockets?\b/i, use: 'place', why: 'vague word' },
  { re: /\bslots? of (an|the) atom\b/i, use: 'orbital', why: 'vague word' },
  { re: /\bjars?\b/i, use: 'flask or vessel', why: 'stand-in word' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, transfer, or dispense', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' }
];

export const STORY_ALLOW = ['drum', 'manifest', 'Coil'];

export const NEEDS = {};
