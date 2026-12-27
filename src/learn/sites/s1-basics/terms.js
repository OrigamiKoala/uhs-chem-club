/** Words Site 1 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's1-basics', stage, re });

export const S1_TERMS = [
  T(4, 'lone-pair', 'lone pair', 'Two electrons that stay on one atom and are in no bond.', /\blone pairs?\b/i),
  T(4, 'amine', 'amine', 'A molecule in which nitrogen is joined to carbon by single bonds.', /\bamines?\b/i),
  T(7, 'formal-charge', 'formal charge', 'The outer electrons an atom has on its own, minus the electrons in its lone pairs, minus one for each bond.', /\bformal charges?\b/i),
  T(9, 'skeletal-drawing', 'skeletal drawing', 'A drawing in which every corner and free end is a carbon, and hydrogens on carbon are left out.', /\bskeletal drawings?\b/i),
  T(12, 'isomer', 'isomer', 'One of several molecules that have the same formula but whose atoms are joined in a different order.', /\bisomers?\b/i),
  T(14, 'alcohol', 'alcohol', 'A molecule with an OH group on a carbon that has only single bonds.', /\balcohols?\b/i),
  T(21, 'sigma-bond', 'sigma bond', 'A shared pair that lies straight between two atoms. Every two joined atoms have one.', /\bsigma bonds?\b/i),
  T(21, 'pi-bond', 'pi bond', 'A shared pair that lies on both sides of the line between two atoms. It is the second or third pair of a double or triple bond.', /\bpi bonds?\b/i),
  T(24, 'hybridization', 'hybridization', 'The mixing of s and p orbitals of one atom into one mixed orbital for each group around it.', /\bhybridi[sz]ation\b/i),
  T(27, 'electronegativity', 'electronegativity', 'How strongly an atom pulls on the electrons it shares. A higher number is a stronger pull.', /\belectronegativity\b/i),
  T(29, 'carbonyl', 'carbonyl', 'A carbon joined to an oxygen by a double bond.', /\bcarbonyls?\b/i),
  T(30, 'hydrogen-bond', 'hydrogen bond', 'The attraction between a hydrogen on oxygen, nitrogen or fluorine and a lone pair on another such atom.', /\bhydrogen bonds?\b/i),
  T(35, 'curved-arrow', 'curved arrow', 'An arrow that shows where a pair of electrons goes. It starts at the pair and ends where the pair is going.', /\bcurved arrows?\b/i),
  T(35, 'resonance', 'resonance', 'One molecule or ion that takes two or more drawings to describe, because its electrons are spread over several atoms.', /\bresonance\b/i),
  T(39, 'proton', 'proton', 'A hydrogen nucleus without an electron, written H with a plus charge.', /\bprotons?\b/i),
  T(46, 'carboxylic-acid', 'carboxylic acid', 'A molecule with an OH group on a carbonyl carbon.', /\bcarboxylic acids?\b/i),
  T(46, 'conjugate-base', 'conjugate base', 'What is left of an acid once it has given up a proton.', /\bconjugate bases?\b/i),
  T(51, 'pka-organic', '$\\text{p}K_a$', 'A number for how readily an acid gives up a proton. The lower it is, the stronger the acid.', /\bpKa\b/)
];
