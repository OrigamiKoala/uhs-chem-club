/**
 * sites/s3-groups — Site 3 of Thornmere, Functional Groups: recognizing the groups, from a name to a structure, adding to a carbonyl, acids,
 * esters and amides, oxidation and reduction, enolates, more from the next carbon, making only one group react, and the Sorter. Stage plan and why it is in this order:
 * `docs/plans/thornmere-s3-groups.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import families from './sections/families.js';
import '../../chamber/sketch.js';
import names from './sections/names.js';
import carbonyls from './sections/carbonyls.js';
import acyl from './sections/acyl.js';
import redox from './sections/redox.js';
import enolates from './sections/enolates.js';
import nextcarbon from './sections/nextcarbon.js';
import selective from './sections/selective.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's3-groups',
  ideas: {
    family: 'What a carbonyl carbon is joined to decides which group it belongs to.',
    samegroup: 'A group reacts much the same way in a large molecule as in a small one.',
    naming: 'A name lists the main chain, its most important group, and the branches, each with the number of its carbon.',
    cousins: 'Nitrogen and sulfur stand in for oxygen in groups of their own, and each group has an ending in the name.',
    readily: 'The neighbors of a carbonyl decide how readily its carbon takes a pair.',
    adds: 'A nucleophile adds to a carbonyl carbon, and oxygen takes the second pair of the double bond.',
    acidhelps: 'A proton on the oxygen makes a carbonyl easier to attack.',
    nitrogen: 'When nitrogen adds to a carbonyl, water can leave.',
    addpush: 'A nucleophile adds to the carbonyl, and then a lone pair from oxygen displaces a leaving group.',
    reactive: 'The better a group leaves, the more readily its carbonyl reacts.',
    countO: 'A carbon is oxidized when it gains bonds to oxygen and reduced when it loses them.',
    limit: 'The hydrogens on the carbon that holds an OH decide how far it can be oxidized.',
    hydrides: 'A strong hydride reduces carbonyls that a mild one leaves alone.',
    alpha: 'A base can take the hydrogen beside a carbonyl, because oxygen shares the charge.',
    aldol: 'The carbon of an enolate attacks another carbonyl.',
    claisen: 'When an enolate attacks an ester, a leaving group is displaced.',
    enol: 'A carbonyl has an enol form, and its carbon next to the carbonyl attacks as an enolate does.',
    far: 'When a C=C stands next to a carbonyl, a nucleophile can attack its far end.',
    faster: 'When two groups can react, the faster one uses up a small amount of reagent.',
    protect: 'A protecting group covers one group until the others have reacted.',
    order: 'Each reagent meets every group that is in the flask at that moment, so the order of steps matters.'
  },
  names: [],
  sections: [families, names, carbonyls, acyl, redox, enolates, nextcarbon, selective, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
