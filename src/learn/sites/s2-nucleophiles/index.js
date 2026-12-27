/**
 * sites/s2-nucleophiles — Site 2 of Thornmere, Nucleophilic Attacks: nucleophiles and electrophiles, substitution in one step and in two,
 * leaving groups and solvents, carbocations, elimination, which path wins, and the Flanker. Stage plan and why it is in this order:
 * `docs/plans/thornmere-s2-nucleophiles.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import partners from './sections/partners.js';
import sn2 from './sections/sn2.js';
import leaving from './sections/leaving.js';
import sn1 from './sections/sn1.js';
import elimination from './sections/elimination.js';
import compete from './sections/compete.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's2-nucleophiles',
  ideas: {
    giveandtake: 'A nucleophile gives a pair of electrons and an electrophile takes it.',
    strength: 'A negative charge and a larger atom make a stronger nucleophile.',
    baseornuc: 'One particle can act as a base or as a nucleophile.',
    behind: 'In a one-step substitution the pair comes in from behind as the other group leaves.',
    crowding: 'Groups around a carbon slow the attack on it.',
    turnover: 'A carbon attacked from behind turns over.',
    leaves: 'A group leaves readily when it holds the pair it takes at low energy.',
    madegood: 'A poor leaving group can be made into a good one.',
    solvent: 'A solvent with hydrogen on oxygen or nitrogen surrounds a nucleophile and slows it.',
    twostep: 'On a crowded carbon the group leaves first, and the flat ion is attacked from both sides.',
    stable: 'Carbon neighbors and resonance lower the energy of a carbocation.',
    shifts: 'A carbocation rearranges when a group moving over gives an ion of lower energy.',
    opposite: 'In a one-step elimination the base takes the hydrogen opposite the leaving group.',
    whichalkene: 'A small base gives the alkene of lower energy, and a bulky base the one that is easier to reach.',
    e1: 'After a leaving group has gone by itself, a proton can leave from the carbon next door.',
    paths: 'The carbon, the base, the solvent and the heat decide together which path wins.'
  },
  names: [],
  sections: [partners, sn2, leaving, sn1, elimination, compete, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
