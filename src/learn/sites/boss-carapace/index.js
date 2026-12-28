/**
 * sites/boss-carapace — The finale of Thornmere, the Carapace: five phases in the chamber. One for each pair of sites up to the sixth, one for
 * biochemistry, and a last one that joins them in a short synthesis. Not a site to learn from, so it has no lead cards and no practice:
 * every phase needs an idea from each of its two sites at once. Plan: `docs/plans/thornmere-finale.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import '../../chamber/route.js';
import '../../chamber/spectrum.js';
import '../../chamber/sketch.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 'boss-carapace',
  ideas: {
    protonfirst: 'The proton of the stronger acid goes first, and the ion it leaves is the nucleophile.',
    flatagain: 'An enolate is flat, so a stereocenter beside a carbonyl is lost when its proton goes and comes back.',
    whatwhere: 'Directing groups say where a new group can go, and spectra say where it went.',
    builds: 'Enzymes join carbons by the reactions of enolates and imines.',
    plan: 'A synthesis is planned from its target back, and the temperature of one flask can decide the product.'
  },
  names: [],
  sections: [boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
