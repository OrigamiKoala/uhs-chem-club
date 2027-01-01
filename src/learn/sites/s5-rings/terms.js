/** Words Site 5 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's5-rings', stage, re });

export const S5_TERMS = [
  T(1, 'ring-strain', 'ring strain', 'The extra energy a ring has because its bonds are held at angles far from the ones they would take in a chain.', /\bring strain\b/i),
  T(4, 'axial', 'axial', 'Pointing straight up or straight down from a chair, at a right angle to the ring.', /\baxial\b/i),
  T(4, 'equatorial', 'equatorial', 'Pointing outward from the edge of a chair.', /\bequatorial\b/i),
  T(10, 'benzene', 'benzene', 'A flat ring of six carbons, each with one hydrogen, that share six pi electrons.', /\bbenzene\b/i),
  T(10, 'aromatic', 'aromatic', 'Having unusually low energy because $4n + 2$ pi electrons are spread all the way around a flat ring.', /\baromatic\b/i),
  T(22, 'extraction', 'extraction', 'Moving a molecule from one liquid layer into another that does not mix with it, often by adding or taking off a proton.', /\bextractions?\b/i),
  T(23, 'phenol', 'phenol', 'A molecule with an OH group on a benzene ring. It is a stronger acid than an alcohol.', /\bphenols?\b/i),
  T(25, 'electrophilic-aromatic-substitution', 'electrophilic aromatic substitution', 'A reaction in which an electrophile takes the place of a hydrogen on an aromatic ring, and the ring stays aromatic.', /\belectrophilic aromatic substitutions?\b/i),
  T(28, 'friedel-crafts-reaction', 'Friedel–Crafts reaction', 'A reaction that joins a carbon to an aromatic ring, using a chloride and $\\ce{AlCl3}$.', /\bFriedel[–-]Crafts reactions?\b/i),
  T(33, 'ortho', 'ortho', 'On the ring carbon next to a given group.', /\bortho\b/i),
  T(33, 'meta', 'meta', 'Two ring carbons away from a given group.', /\bmeta\b/i),
  T(33, 'para', 'para', 'Straight across the ring from a given group.', /\bpara\b/i),
  T(50, 'diene', 'diene', 'A molecule with two double bonds.', /\bdienes?\b/i),
  T(50, 'dienophile', 'dienophile', 'The alkene or alkyne that joins a diene in a Diels–Alder reaction.', /\bdienophiles?\b/i),
  T(50, 'diels-alder-reaction', 'Diels–Alder reaction', 'A one-step reaction in which a diene and a dienophile join at both ends and make a ring of six.', /\bDiels[–-]Alder reactions?\b/i)
];
