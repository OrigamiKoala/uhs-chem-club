/**
 * sites/s1-basics — Site 1 of Thornmere, The Basics: bonds and lone pairs, skeletal drawings, shapes and hybrid orbitals, uneven sharing,
 * resonance, acids and bases, and the Bogwalker. Stage plan and why it is in this order: `docs/plans/thornmere-s1-basics.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import bonds from './sections/bonds.js';
import skeletons from './sections/skeletons.js';
import shapes from './sections/shapes.js';
import polarity from './sections/polarity.js';
import resonance from './sections/resonance.js';
import acids from './sections/acids.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's1-basics',
  ideas: {
    fourbonds: 'Carbon makes four bonds, and hydrogens fill the ones that are not to other atoms.',
    lonepairs: 'Outer electrons that are in no bond stay on their atom in pairs.',
    formal: 'An atom is charged when it counts more or fewer electrons than it has on its own.',
    corners: 'In a skeletal drawing every corner and free end is a carbon with enough hydrogens for four bonds.',
    isomers: 'One formula can belong to several molecules, and one molecule can be drawn in several ways.',
    unsat: 'Every ring or double bond costs a molecule two hydrogens.',
    spread: 'Groups of electrons around an atom repel each other and spread as far apart as they can.',
    sigmapi: 'The first pair two atoms share lies between them, and any further pair lies on both sides.',
    hybrid: 'An atom has one mixed orbital for each group around it.',
    pull: 'The atom that pulls harder leaves the other end of the bond short of electrons.',
    attract: 'Molecules that attract each other more strongly boil at a higher temperature.',
    arrows: 'A curved arrow starts at a pair of electrons and ends where the pair goes.',
    onlyelectrons: 'Between two drawings of one molecule only electrons move, and no atom does.',
    bestdrawing: 'The drawing that counts most has full shells first and the fewest charges next.',
    protonmove: 'A base takes a proton with a lone pair, and the bond that held the proton leaves its pair behind.',
    steady: 'An acid is stronger when its conjugate base holds the charge at lower energy.',
    pka: 'A proton ends up mostly on the base whose acid has the higher number.'
  },
  names: [],
  sections: [bonds, skeletons, shapes, polarity, resonance, acids, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
