/** Words Site 4 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's4-stereo', stage, re });

export const S4_TERMS = [
  T(1, 'chiral', 'chiral', 'Not matching its own mirror image, however it is turned.', /\bchiral\b/i),
  T(1, 'enantiomer', 'enantiomer', 'One of two molecules that are mirror images of each other and do not match.', /\benantiomers?\b/i),
  T(3, 'stereocenter', 'stereocenter', 'A carbon that holds four different groups. Its two forms are named R and S: with the lowest-ranked group behind, first to third runs clockwise for R and counterclockwise for S.', /\bstereocenters?\b/i),
  T(10, 'diastereomer', 'diastereomer', 'One of two molecules whose atoms are joined in the same order and which are neither the same nor mirror images.', /\bdiastereomers?\b/i),
  T(12, 'cis-and-trans', 'cis and trans', 'On a ring, cis means that two groups are on the same side and trans that they are on opposite sides.', /\b(cis|trans)\b/),
  T(14, 'meso-compound', 'meso compound', 'A molecule that has stereocenters but matches its own mirror image, because one half is the reflection of the other.', /\bmeso( compounds?)?\b/i),
  T(18, 'conformation', 'conformation', 'One of the shapes a molecule takes as it turns about its single bonds. No bond breaks between one and the next.', /\bconformations?\b/i),
  T(20, 'e-and-z', 'E and Z', 'The two forms of a double bond. The higher-ranked groups of its two ends are on the same side in Z and on opposite sides in E.', /\bE and Z\b/),
  T(27, 'regioselectivity', 'regioselectivity', 'How strongly a reaction favors one end of a double bond, or one place in a molecule, over another.', /\bregioselectiv(e|ity)\b/i),
  T(28, 'markovnikov', "Markovnikov's rule", 'When a hydrogen halide or water adds to a double bond, hydrogen joins the end that already holds more hydrogens, because that leaves the better carbocation.', /\bMarkovnikov/),
  T(32, 'hydroboration', 'hydroboration', 'The addition of boron and hydrogen to a double bond in one step, with boron at the less crowded end. Peroxide then puts an OH where boron was.', /\bhydroboration\b/i),
  T(37, 'homolysis', 'homolysis', 'The even splitting of a bond, in which each atom keeps one of its two electrons.', /\bhomolysis\b/i),
  T(37, 'radical', 'radical', 'An atom or molecule with a single electron that is not part of a pair.', /\bradicals?\b/i),
  T(45, 'kinetic-product', 'kinetic product', 'The product that forms fastest, over the lowest barrier.', /\bkinetic products?\b/i),
  T(45, 'thermodynamic-product', 'thermodynamic product', 'The product at the lowest energy.', /\bthermodynamic products?\b/i),
  T(54, 'syn', 'syn', 'On the same side. In a syn addition both new groups join one face of the double bond.', /\bsyn\b/),
  T(54, 'anti', 'anti', 'On opposite sides. In an anti addition the two new groups join opposite faces of the double bond.', /\banti\b/),
  T(56, 'epoxide', 'epoxide', 'A ring of three with one oxygen and two carbons. Its bonds are bent far from their usual angles, so it opens easily.', /\bepoxides?\b/i),
  T(63, 'alkyne', 'alkyne', 'A molecule with a triple bond between two carbons.', /\balkynes?\b/i),
  T(68, 'ozonolysis', 'ozonolysis', 'The cutting of a C=C by ozone. Each of its carbons ends with a double bond to oxygen.', /\bozonolysis\b/i)
];
