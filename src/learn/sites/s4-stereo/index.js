/**
 * sites/s4-stereo — Site 4 of Thornmere, Stereochemistry and Regioselectivity: mirror images, several stereocenters, rotation and double bonds,
 * which end reacts, kinetic and thermodynamic control, which face reacts, and the Twin. Stage plan: `docs/plans/thornmere-s4-stereo.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import '../../chamber/energy.js';
import '../../chamber/twist.js';
import mirrors from './sections/mirrors.js';
import several from './sections/several.js';
import rotation from './sections/rotation.js';
import ends from './sections/ends.js';
import control from './sections/control.js';
import faces from './sections/faces.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's4-stereo',
  ideas: {
    image: 'Some molecules do not match their mirror image.',
    center: 'A stereocenter holds four different groups.',
    rs: 'R and S name the two forms of a stereocenter.',
    diast: 'Forms that are not mirror images of each other have different properties.',
    meso: 'A mirror plane inside a molecule makes it match its image.',
    turn: 'Turning about a single bond changes the energy.',
    ez: 'A double bond does not turn, so E and Z are different molecules.',
    stable: 'More carbon groups on a double bond put an alkene at lower energy.',
    proton: 'The proton joins the carbon that leaves the better carbocation.',
    bromine: 'Bromine makes a bridge, which is opened at the more branched end.',
    boron: 'Boron joins the less crowded end, so the OH ends up there.',
    differ: 'The product that forms fastest and the one at lowest energy can be different molecules.',
    runback: 'If a reaction can run back, the lowest energy decides; if it cannot, the lower barrier does.',
    enolate: 'The conditions choose which enolate forms.',
    sides: 'A reaction adds to one side of a double bond or to both sides.',
    epox: 'Base and acid open an epoxide at different ends.',
    openface: 'A molecule is attacked on its less crowded face.'
  },
  names: [],
  sections: [mirrors, several, rotation, ends, control, faces, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
