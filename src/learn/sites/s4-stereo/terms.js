/** Words Site 4 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's4-stereo', stage, re });

export const S4_TERMS = [
  T(1, 'chiral', 'chiral', 'Not matching its own mirror image, however it is turned.', /\bchiral\b/i),
  T(1, 'enantiomer', 'enantiomer', 'One of two molecules that are mirror images of each other and do not match.', /\benantiomers?\b/i),
  T(3, 'stereocenter', 'stereocenter', 'A carbon that holds four different groups. Its two forms are named R and S: with the lowest-ranked group behind, first to third runs clockwise for R and counterclockwise for S.', /\bstereocenters?\b/i),
  T(10, 'diastereomer', 'diastereomer', 'One of two molecules whose atoms are joined in the same order and which are neither the same nor mirror images.', /\bdiastereomers?\b/i),
  T(13, 'meso-compound', 'meso compound', 'A molecule that has stereocenters but matches its own mirror image, because one half is the reflection of the other.', /\bmeso( compounds?)?\b/i),
  T(17, 'conformation', 'conformation', 'One of the shapes a molecule takes as it turns about its single bonds. No bond breaks between one and the next.', /\bconformations?\b/i),
  T(19, 'e-and-z', 'E and Z', 'The two forms of a double bond. The higher-ranked groups of its two ends are on the same side in Z and on opposite sides in E.', /\bE and Z\b/),
  T(26, 'regioselectivity', 'regioselectivity', 'How strongly a reaction favors one end of a double bond, or one place in a molecule, over another.', /\bregioselectiv(e|ity)\b/i),
  T(27, 'markovnikov', "Markovnikov's rule", 'When a hydrogen halide or water adds to a double bond, hydrogen joins the end that already holds more hydrogens, because that leaves the better carbocation.', /\bMarkovnikov/),
  T(31, 'hydroboration', 'hydroboration', 'The addition of boron and hydrogen to a double bond in one step, with boron at the less crowded end. Peroxide then puts an OH where boron was.', /\bhydroboration\b/i),
  T(37, 'kinetic-product', 'kinetic product', 'The product that forms fastest, over the lowest barrier.', /\bkinetic products?\b/i),
  T(37, 'thermodynamic-product', 'thermodynamic product', 'The product at the lowest energy.', /\bthermodynamic products?\b/i),
  T(46, 'syn', 'syn', 'On the same side. In a syn addition both new groups join one face of the double bond.', /\bsyn\b/),
  T(46, 'anti', 'anti', 'On opposite sides. In an anti addition the two new groups join opposite faces of the double bond.', /\banti\b/),
  T(48, 'epoxide', 'epoxide', 'A ring of three with one oxygen and two carbons. Its bonds are bent far from their usual angles, so it opens easily.', /\bepoxides?\b/i)
];
