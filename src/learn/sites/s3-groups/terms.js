/** Words Site 3 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's3-groups', stage, re });

export const S3_TERMS = [
  T(1, 'aldehyde', 'aldehyde', 'A molecule whose carbonyl carbon is joined to at least one hydrogen.', /\baldehydes?\b/i),
  T(1, 'ketone', 'ketone', 'A molecule whose carbonyl carbon is joined to two carbons.', /\bketones?\b/i),
  T(4, 'ether', 'ether', 'A molecule in which one oxygen is joined to two carbons by single bonds.', /\bethers?\b/i),
  T(12, 'nitrile', 'nitrile', 'A molecule with a triple bond between a carbon and a nitrogen.', /\bnitriles?\b/i),
  T(13, 'anhydride', 'anhydride', 'Two carboxylic acids joined with one water taken out. One oxygen stands between two carbonyl carbons.', /\banhydrides?\b/i),
  T(14, 'thiol', 'thiol', 'A molecule with a sulfur that holds one hydrogen and is joined to one carbon. It is an alcohol with sulfur in place of oxygen.', /\bthiols?\b/i),
  T(17, 'grignard-reagent', 'Grignard reagent', 'A molecule with a carbon joined to magnesium. That carbon is rich in electrons and adds to carbonyls.', /\bGrignard reagents?\b/i),
  T(22, 'acetal', 'acetal', 'A molecule in which one carbon holds two oxygens by single bonds, and each oxygen goes on to another carbon.', /\bacetals?\b/i),
  T(23, 'imine', 'imine', 'A molecule with a double bond between carbon and nitrogen.', /\bimines?\b/i),
  T(26, 'acid-chloride', 'acid chloride', 'A molecule whose carbonyl carbon is joined to chlorine.', /\bacid chlorides?\b/i),
  T(27, 'ester', 'ester', 'A molecule whose carbonyl carbon is joined to an oxygen that goes on to another carbon.', /\besters?\b/i),
  T(28, 'amide', 'amide', 'A molecule whose carbonyl carbon is joined to a nitrogen.', /\bamides?\b/i),
  T(35, 'oxidation-organic', 'oxidation', 'A change in which a carbon gains bonds to oxygen, or loses bonds to hydrogen.', /\boxidations?\b/i),
  T(35, 'reduction-organic', 'reduction', 'A change in which a carbon loses bonds to oxygen, or gains bonds to hydrogen.', /\breductions?\b/i),
  T(41, 'hydride', 'hydride', 'A hydrogen that carries the pair of its bond with it, written H with a minus charge.', /\bhydrides?\b/i),
  T(44, 'enolate', 'enolate', 'The ion left when a carbon beside a carbonyl loses a proton. Carbon and oxygen share its charge.', /\benolates?\b/i),
  T(47, 'aldol-reaction', 'aldol reaction', 'The attack of an enolate on an aldehyde or ketone. The product has an OH two carbons from a carbonyl.', /\baldol reactions?\b/i),
  T(51, 'claisen-condensation', 'Claisen condensation', 'The attack of an ester\'s enolate on another ester, which then displaces a leaving group.', /\bClaisen condensations?\b/i),
  T(54, 'enol', 'enol', 'The form of a ketone or aldehyde with an OH on a carbon of a double bond.', /\benols?\b/i),
  T(59, 'michael-addition', 'Michael addition', 'The attack of an enolate or another mild nucleophile on the far end of a C=C that stands next to a carbonyl.', /\bMichael additions?\b/i),
  T(62, 'wittig-reaction', 'Wittig reaction', 'A reaction in which a carbon joined to phosphorus takes the place of the oxygen of a carbonyl, so C=O becomes C=C.', /\bWittig reactions?\b/i),
  T(64, 'chemoselectivity', 'chemoselectivity', 'Making one group of a molecule react while another is left alone.', /\bchemoselectiv(?:ity|e)\b/i),
  T(67, 'protecting-group', 'protecting group', 'A cover put on one group so that it does not react, and taken off at the end.', /\bprotecting groups?\b/i)
];
