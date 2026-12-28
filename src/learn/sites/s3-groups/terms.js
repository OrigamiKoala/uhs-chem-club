/** Words Site 3 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's3-groups', stage, re });

export const S3_TERMS = [
  T(1, 'aldehyde', 'aldehyde', 'A molecule whose carbonyl carbon is joined to at least one hydrogen.', /\baldehydes?\b/i),
  T(1, 'ketone', 'ketone', 'A molecule whose carbonyl carbon is joined to two carbons.', /\bketones?\b/i),
  T(4, 'ether', 'ether', 'A molecule in which one oxygen is joined to two carbons by single bonds.', /\bethers?\b/i),
  T(10, 'grignard-reagent', 'Grignard reagent', 'A molecule with a carbon joined to magnesium. That carbon is rich in electrons and adds to carbonyls.', /\bGrignard reagents?\b/i),
  T(15, 'acetal', 'acetal', 'A molecule in which one carbon holds two oxygens by single bonds, and each oxygen goes on to another carbon.', /\bacetals?\b/i),
  T(16, 'imine', 'imine', 'A molecule with a double bond between carbon and nitrogen.', /\bimines?\b/i),
  T(19, 'acid-chloride', 'acid chloride', 'A molecule whose carbonyl carbon is joined to chlorine.', /\bacid chlorides?\b/i),
  T(20, 'ester', 'ester', 'A molecule whose carbonyl carbon is joined to an oxygen that goes on to another carbon.', /\besters?\b/i),
  T(21, 'amide', 'amide', 'A molecule whose carbonyl carbon is joined to a nitrogen.', /\bamides?\b/i),
  T(27, 'oxidation-organic', 'oxidation', 'A change in which a carbon gains bonds to oxygen, or loses bonds to hydrogen.', /\boxidations?\b/i),
  T(27, 'reduction-organic', 'reduction', 'A change in which a carbon loses bonds to oxygen, or gains bonds to hydrogen.', /\breductions?\b/i),
  T(33, 'hydride', 'hydride', 'A hydrogen that carries the pair of its bond with it, written H with a minus charge.', /\bhydrides?\b/i),
  T(36, 'enolate', 'enolate', 'The ion left when a carbon beside a carbonyl loses a proton. Carbon and oxygen share its charge.', /\benolates?\b/i),
  T(39, 'aldol-reaction', 'aldol reaction', 'The attack of an enolate on an aldehyde or ketone. The product has an OH two carbons from a carbonyl.', /\baldol reactions?\b/i),
  T(43, 'claisen-condensation', 'Claisen condensation', 'The attack of an ester\'s enolate on another ester, which then displaces a leaving group.', /\bClaisen condensations?\b/i),
  T(46, 'chemoselectivity', 'chemoselectivity', 'Making one group of a molecule react while another is left alone.', /\bchemoselectiv(?:ity|e)\b/i),
  T(49, 'protecting-group', 'protecting group', 'A cover put on one group so that it does not react, and taken off at the end.', /\bprotecting groups?\b/i)
];
