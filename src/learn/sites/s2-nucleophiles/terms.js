/** Words Site 2 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's2-nucleophiles', stage, re });

export const S2_TERMS = [
  T(1, 'nucleophile', 'nucleophile', 'A particle that gives a pair of electrons to make a new bond.', /\bnucleophiles?\b/i),
  T(1, 'electrophile', 'electrophile', 'A particle with an atom that can take a pair of electrons to make a new bond.', /\belectrophiles?\b/i),
  T(3, 'alkene', 'alkene', 'A molecule with a double bond between two carbons.', /\balkenes?\b/i),
  T(9, 'leaving-group', 'leaving group', 'The atom or group that leaves a carbon and takes the pair of its bond along.', /\bleaving groups?\b/i),
  T(9, 'sn2', '$\\mathrm{S_N2}$', 'A substitution in one step. The nucleophile comes in from behind as the leaving group goes.', /\bSN2\b/),
  T(14, 'inversion', 'inversion', 'The turning over of a carbon when it is attacked on the side opposite the leaving group.', /\binversion\b/i),
  T(19, 'sulfonate', 'sulfonate', 'A group joined through oxygen to a sulfur that holds two more oxygens. It is a good leaving group.', /\bsulfonates?\b/i),
  T(20, 'protic', 'protic', 'Said of a solvent that has hydrogen on oxygen or nitrogen, so it can make hydrogen bonds to a negative ion.', /\bprotic\b/i),
  T(20, 'aprotic', 'aprotic', 'Said of a solvent that has no hydrogen on oxygen or nitrogen.', /\baprotic\b/i),
  T(27, 'carbocation', 'carbocation', 'An ion in which a carbon has three bonds, no lone pair and a positive charge.', /\bcarbocations?\b/i),
  T(27, 'sn1', '$\\mathrm{S_N1}$', 'A substitution in which the leaving group goes first, and a nucleophile then attacks the carbocation.', /\bSN1\b/),
  T(32, 'rearrangement', 'rearrangement', 'The move of a hydrogen or a carbon group, with its pair, to the positive carbon next door.', /\brearrange(ment|ments|s|d)?\b/i),
  T(37, 'elimination', 'elimination', 'A reaction in which a molecule loses a hydrogen and a leaving group and gains a double bond.', /\beliminations?\b/i),
  T(37, 'e2', '$\\mathrm{E2}$', 'An elimination in one step. A base takes the hydrogen as the leaving group goes.', /\bE2\b/),
  T(42, 'e1', '$\\mathrm{E1}$', 'An elimination in which the leaving group goes first, and a base then takes a proton.', /\bE1\b/)
];
