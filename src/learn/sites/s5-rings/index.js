/**
 * sites/s5-rings — Site 5 of Thornmere, Rings: strain and chairs, aromatic rings, substitution on benzene, directing groups, closing a ring,
 * the Diels–Alder reaction, and the Knot. Stage plan and why it is in this order: `docs/plans/thornmere-s5-rings.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import '../../chamber/energy.js';
import strain from './sections/strain.js';
import aromatic from './sections/aromatic.js';
import nitrogen from './sections/nitrogen.js';
import eas from './sections/eas.js';
import directing from './sections/directing.js';
import closing from './sections/closing.js';
import dielsAlder from './sections/diels-alder.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's5-rings',
  ideas: {
    strain: 'A ring has extra energy when its shape holds bonds at angles far from the ones they would take in a chain.',
    chair: 'A ring of six folds into a chair with six axial and six equatorial places, and a flip exchanges them.',
    crowd: 'An axial group is crowded by the axial groups on its side, so the chair with the larger groups equatorial has lower energy.',
    huckel: 'A flat ring with 4n + 2 pi electrons spread all the way round has unusually low energy.',
    lonering: 'A lone pair counts among the pi electrons of a ring only when it lies above and below the ring.',
    basic: 'A nitrogen is a stronger base the more freely it holds its lone pair.',
    layers: 'Ions go into water and neutral molecules stay in ether, so a proton moves a molecule between the two.',
    eas: 'An aromatic ring gives a pair to a strong electrophile, then loses a proton from the same carbon and is aromatic again.',
    friedel: 'An acid chloride joins a ring once and keeps its chain, and a chloroalkane can do neither.',
    donors: 'A group that gives electrons to the ring speeds up substitution and directs it ortho and para.',
    pullers: 'A group that draws electrons out of the ring slows substitution and leaves meta least affected.',
    order: 'When a ring carries two groups, or needs two, the group that directs the next one decides the order.',
    closing: 'A chain that can react with itself closes most readily into a ring of five or six.',
    ends: 'The nucleophile and the electrophile that meet can be found by counting the atoms of the ring they would make.',
    da: 'A diene and a dienophile join at both ends in one step and make a ring of six.',
    kept: 'Groups on the same side before a Diels–Alder reaction are on the same side after it.',
    cold: 'A low temperature keeps the product that forms fastest, and a high one leads to the product of lowest energy.'
  },
  names: [],
  sections: [strain, aromatic, nitrogen, eas, directing, closing, dielsAlder, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
