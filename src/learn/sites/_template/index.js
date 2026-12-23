/**
 * sites/_template — A two-section practice site with one stage of every kind. No player reaches it: `verify:chamber` plays it, and a new
 * site starts as a copy of it. The stage format is written out in `chamber/site.js`; the brief is `docs/prompts/thornmere-site.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import '../../chamber/energy.js'; // the two kinds a site has to ask for
import '../../chamber/twist.js';
import donors from './sections/donors.js';
import boss from './sections/boss.js';

/**
 * `ideas`: what the site teaches, one plain sentence each. A real site works each in three stages or more, on different molecules.
 * `names`: the few molecule names it teaches, each on a lead card with its drawing. This one needs none.
 */
export const SITE = {
  id: '_template',
  ideas: {
    pairs: 'Outer electrons that are in no bond stay on their atom in pairs.',
    poles: 'The atom that pulls harder leaves the other end of the bond short of electrons.',
    attack: 'A pair moves from a place rich in electrons to a place short of them.'
  },
  names: [],
  sections: [donors, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);

/** What the chart entry of this site would say (a real site's is in `worlds/unit13-organic.js`). */
export const CHART = {
  id: '_template', worldId: 'unit13', title: 'Template',
  sections: [{ id: 'donors', title: 'Pairs That Move', stages: 14, station: 0 }, { id: 'boss', title: 'The Practice Boss', stages: 2, boss: true, station: 0 }]
};
