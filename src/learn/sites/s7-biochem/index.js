/**
 * sites/s7-biochem — Site 7 of Thornmere, Biochemistry: amino acids, peptides and proteins, sugars, fats and membranes, enzymes, DNA and RNA,
 * polymers, and the Weaver. Stage plan and why it is in this order: `docs/plans/thornmere-s7-biochem.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import '../../chamber/energy.js';
import '../../chamber/ph.js';
import '../../chamber/sketch.js';
import amino from './sections/amino.js';
import peptides from './sections/peptides.js';
import sugars from './sections/sugars.js';
import lipids from './sections/lipids.js';
import enzymes from './sections/enzymes.js';
import nucleic from './sections/nucleic.js';
import polymers from './sections/polymers.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's7-biochem',
  ideas: {
    core: 'Every amino acid has an amine and an acid on one carbon, and only the side chain on that carbon differs.',
    ph: 'Below its pKa a group mostly holds its proton, and above it the proton is mostly gone.',
    flatbond: 'Amino acids are joined by amides, whose nitrogen shares its lone pair with the carbonyl.',
    folds: 'Hydrogen bonds between N–H and C=O groups hold a protein chain in coils and sheets.',
    order: 'A chain of amino acids has a free amine at one end and a free acid at the other, so it can be read in one order.',
    ring: 'A sugar closes a ring when one of its O–H groups attacks its own carbonyl, and the old carbonyl carbon can come out in two forms.',
    cross: 'A Fischer projection shows every stereocenter of an open chain flat, with the sideways bonds toward you.',
    link: 'Two sugars are joined through the carbon that holds two oxygens, and the form of that carbon sets the shape of the chain.',
    fast: 'A reaction can be downhill and still slow, because its rate depends on the height of its barrier.',
    esters: 'Fats and membrane molecules are held together by esters, which hydroxide can break.',
    pack: 'Straight chains lie close together and melt high, and a cis double bond keeps them apart.',
    water: 'Water turns nonpolar chains together and leaves charged groups facing it.',
    steps: 'An enzyme breaks a bond in familiar steps: nucleophilic attack, collapse, and proton transfer.',
    known: 'Reactions in cells are reactions of carbonyls and phosphates that also run in a flask.',
    chain: 'Nucleotides are joined through a phosphate that links the sugar of one to the sugar of the next.',
    pairs: 'Two bases pair when the hydrogens of one stand opposite the lone pairs of the other.',
    joins: 'Monomers with two ends join into chains, by opening a pi bond or by losing water, and one with more ends ties chains together.',
    unit: 'The piece that repeats along a polymer shows which monomers made it.'
  },
  names: [],
  sections: [amino, peptides, sugars, lipids, enzymes, nucleic, polymers, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
