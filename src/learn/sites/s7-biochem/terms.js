/** Words Site 7 teaches, each at the stage whose card first uses it. `stage` counts through the whole site, from 1. */
const T = (stage, id, term, gloss, re) => ({ id, term, gloss, quest: 's7-biochem', stage, re });

export const S7_TERMS = [
  T(1, 'amino-acid', 'amino acid', 'A molecule with an amine and a carboxylic acid on the same carbon. Proteins are chains of them.', /\bamino acids?\b/i),
  T(1, 'side-chain', 'side chain', 'The group on the middle carbon of an amino acid that differs from one amino acid to the next.', /\bside chains?\b/i),
  T(7, 'isoelectric-point', 'isoelectric point', 'The pH at which the charges of all the molecules of a substance average to zero.', /\bisoelectric points?\b/i),
  T(8, 'peptide-bond', 'peptide bond', 'The amide that joins one amino acid to the next.', /\bpeptide bonds?\b/i),
  T(11, 'alpha-helix', 'alpha helix', 'A coil of a protein chain, held by hydrogen bonds from each N–H to a C=O one turn back.', /\balpha helix|\balpha helices\b/i),
  T(12, 'beta-sheet', 'beta sheet', 'Stretched strands of a protein that lie side by side, held by hydrogen bonds from strand to strand.', /\bbeta sheets?\b/i),
  T(18, 'glucose', 'glucose', 'The commonest sugar: six carbons, five of them with an O–H group and one a carbonyl.', /\bglucose\b/i),
  T(19, 'anomer', 'anomer', 'One of the two forms of a sugar\'s ring. They differ only at the carbon that was the carbonyl.', /\banomers?\b/i),
  T(22, 'fischer-projection', 'Fischer projection', 'A flat drawing of an open chain that runs up and down. Bonds to the left and right point toward you, and bonds up and down point away.', /\bFischer projections?\b/i),
  T(24, 'glycosidic-bond', 'glycosidic bond', 'The bond from the old carbonyl carbon of a sugar to the oxygen of another molecule.', /\bglycosidic bonds?\b/i),
  T(29, 'triglyceride', 'triglyceride', 'A fat: three carbon chains, each held by an ester on one small molecule with three O–H groups.', /\btriglycerides?\b/i),
  T(31, 'phospholipid', 'phospholipid', 'A molecule with two long chains held as esters and a charged phosphate. Cell membranes are made of them.', /\bphospholipids?\b/i),
  T(37, 'bilayer', 'bilayer', 'Two sheets of phospholipids whose chains meet in the middle, with water outside both.', /\bbilayers?\b/i),
  T(39, 'active-site', 'active site', 'The binding cavity of an enzyme that holds the reacting substrate, lined with the side chains that take part.', /\bactive sites?\b/i),
  T(46, 'inhibitor', 'inhibitor', 'A molecule that slows or stops an enzyme, for example by filling its active site.', /\binhibitors?\b/i),
  T(48, 'nucleotide', 'nucleotide', 'One link of DNA or RNA: a sugar with a phosphate on one side and a base on the other.', /\bnucleotides?\b/i),
  T(52, 'base-pair', 'base pair', 'Two bases held edge to edge by hydrogen bonds.', /\bbase pairs?\b/i),
  T(56, 'monomer', 'monomer', 'A small molecule that joins to others again and again to make a polymer.', /\bmonomers?\b/i),
  T(56, 'polymer', 'polymer', 'A long chain made of many small molecules joined one after another.', /\bpolymers?\b/i),
  T(63, 'cross-link', 'cross-link', 'A bond, or a short bridge, that ties one polymer chain to another.', /\bcross-links?\b/i)
];
