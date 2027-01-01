/**
 * glossary/brinewire.js — the words of Brinewire (Unit 10, electrochemistry): one term per concept, a one-clause gloss, and the stage where
 * it is first used (`quest`, `stage` 1-based). Prompts, hints, misses, rewards, captions, the Tour and the bank use these terms and no
 * synonym of them. `re` finds the term in text; `synonyms` are words that must NOT be used for it (`verify:teaching`).
 * `recap: true` marks a term from an earlier world, re-glossed here because nothing guarantees that world was played.
 */

export const QUESTS = ['q1-halves', 'q2-activity', 'q3-galvanic', 'q4-potential', 'q5-load', 'q6-electrolysis', 'q7-agents', 'q8-compete', 'q9-ladder', 'q10-meter', 'boss-clamp'];

export const TERMS = [
  { id: 'electron', term: 'electron', gloss: 'a tiny particle with a negative charge, found in every atom', quest: 'q1-halves', stage: 1, recap: 'Tallow', re: /\belectrons?\b/i },
  { id: 'ion', term: 'ion', gloss: 'an atom or group of atoms with a charge, because it has lost or gained electrons', quest: 'q1-halves', stage: 1, recap: 'Tallow', re: /\bions?\b/i },
  { id: 'charge', term: 'charge', gloss: 'plus or minus: what an atom has when its electrons and protons are not equal in number', quest: 'q1-halves', stage: 1, recap: 'Tallow', re: /\bcharges?\b/i },
  { id: 'oxidation', term: 'oxidation', gloss: 'losing electrons (OIL: Oxidation Is Loss)', quest: 'q1-halves', stage: 1, re: /\boxidation\b(?! numbers?)/i },
  { id: 'reduction', term: 'reduction', gloss: 'gaining electrons (RIG: Reduction Is Gain)', quest: 'q1-halves', stage: 1, re: /\breduction\b/i },
  { id: 'redox', term: 'redox', gloss: 'a reaction in which one substance loses electrons and another gains them', quest: 'q1-halves', stage: 1, re: /\bredox\b/i },
  { id: 'oxidation-number', term: 'oxidation number', gloss: 'tracks electrons assigned to an atom in a compound or ion', quest: 'q1-halves', stage: 2, re: /\boxidation numbers?\b/i },
  { id: 'reducing-agent', term: 'reducing agent', gloss: 'the reactant that causes another to be reduced, so it is oxidized', quest: 'q1-halves', stage: 6, re: /\breducing agents?\b/i },
  { id: 'oxidizing-agent', term: 'oxidizing agent', gloss: 'the reactant that causes another to be oxidized, so it is reduced', quest: 'q1-halves', stage: 6, re: /\boxidi[sz]ing agents?\b/i },
  { id: 'half-reaction', term: 'half-reaction', gloss: 'one half of a redox reaction: either the oxidation part or the reduction part, showing electrons', quest: 'q2-activity', stage: 2, re: /\bhalf-reactions?\b/i },
  { id: 'displacement', term: 'displacement', gloss: 'a more active metal replacing a less active metal in its solution', quest: 'q3-galvanic', stage: 1, re: /\bdisplacement\b/i },
  { id: 'activity-series', term: 'activity series', gloss: 'metals listed from most to least ready to lose electrons', quest: 'q3-galvanic', stage: 2, re: /\bactivity series\b/i },
  { id: 'ampere', term: 'ampere', gloss: 'the unit of electric current: one coulomb of charge moving each second', quest: 'q3-galvanic', stage: 5, re: /\bamperes?\b/i },
  { id: 'salt-bridge', term: 'salt bridge', gloss: 'a path for ions between two beakers that keeps charge balanced', quest: 'q3-galvanic', stage: 5, re: /\bsalt bridges?\b/i },
  { id: 'anode', term: 'anode', gloss: 'the electrode where oxidation happens', quest: 'q3-galvanic', stage: 6, re: /\banodes?\b/i },
  { id: 'cathode', term: 'cathode', gloss: 'the electrode where reduction happens', quest: 'q3-galvanic', stage: 6, re: /\bcathodes?\b/i },
  { id: 'galvanic-cell', term: 'galvanic cell', gloss: 'two half-cells joined so a redox reaction drives electrons through a wire', quest: 'q3-galvanic', stage: 6, re: /\bgalvanic cells?\b/i },
  { id: 'cell-notation', term: 'cell notation', gloss: 'shorthand listing the anode half, the salt bridge (||), and the cathode half', quest: 'q3-galvanic', stage: 9, re: /\bcell notation\b/i },
  { id: 'volt', term: 'volt', gloss: 'the unit of voltage: electrical energy per unit of charge (1 J per coulomb)', quest: 'q4-potential', stage: 1, re: /\bvolts?\b/i },
  { id: 'molarity', term: 'molarity', gloss: 'concentration measured in moles of dissolved substance per liter (M)', quest: 'q4-potential', stage: 1, recap: 'Mirrowen', re: /\bmolarit(?:y|ies)\b/i },
  { id: 'standard-reduction-potential', term: 'standard reduction potential', gloss: 'a half-reaction\'s voltage measured against a hydrogen reference (0 V)', quest: 'q4-potential', stage: 1, re: /\bstandard reduction potentials?\b/i },
  { id: 'e-cell', term: '$E^\\circ_{\\text{cell}}$', gloss: 'the standard voltage of a whole cell: cathode potential minus anode potential', quest: 'q4-potential', stage: 2, re: /\bE°cell\b/ },
  { id: 'coulomb', term: 'coulomb', gloss: 'the unit of charge: the charge that 1 ampere carries in 1 second', quest: 'q4-potential', stage: 6, re: /\bcoulombs?\b/i },
  { id: 'faraday-constant', term: 'Faraday constant', gloss: 'the charge of one mole of electrons, 96,485 coulombs', quest: 'q4-potential', stage: 6, re: /\bFaraday constant\b/i },
  { id: 'gibbs-free-energy', term: 'free energy', gloss: 'energy available to do useful work; negative $\\Delta G^\\circ$ means the reaction releases energy and runs on its own', quest: 'q4-potential', stage: 6, recap: 'Ember Reach', re: /\bfree energy\b/i },
  { id: 'equilibrium', term: 'equilibrium', gloss: 'the state where forward and reverse changes happen at the same rate', quest: 'q4-potential', stage: 7, recap: 'Teeter', re: /\bequilibrium\b/i },
  { id: 'equilibrium-constant', term: 'equilibrium constant', gloss: '$K$: the ratio of products to reactants at equilibrium', quest: 'q4-potential', stage: 7, recap: 'Teeter', re: /\bequilibrium constants?\b/i },
  { id: 'reaction-quotient', term: 'reaction quotient', gloss: '$Q$: ratio of product ions to reactant ions at any moment', quest: 'q5-load', stage: 3, re: /\breaction quotients?\b/i },
  { id: 'nernst', term: 'Nernst equation', gloss: 'the equation that gives a cell\'s voltage from $E^\\circ_{\\text{cell}}$ and $Q$', quest: 'q5-load', stage: 5, re: /\bNernst\b/i },
  { id: 'concentration-cell', term: 'concentration cell', gloss: 'a cell whose two halves are the same metal, in solutions of different concentration', quest: 'q5-load', stage: 8, re: /\bconcentration cells?\b/i },
  { id: 'electrolysis', term: 'electrolysis', gloss: 'using an outside source of electricity to force a reaction that would not run by itself', quest: 'q6-electrolysis', stage: 1, re: /\belectroly(sis|tic)\b/i },
  { id: 'molar-mass', term: 'molar mass', gloss: 'the mass in grams of one mole of a substance (g/mol)', quest: 'q6-electrolysis', stage: 4, recap: 'Tallow', re: /\bmolar mass(?:es)?\b/i },
  { id: 'faraday-law', term: 'Faraday\'s law', gloss: 'the mass deposited is proportional to the charge passed', quest: 'q6-electrolysis', stage: 4, re: /\bFaraday's law\b/i },
  { id: 'overpotential', term: 'overpotential', gloss: 'extra voltage a reaction needs beyond the textbook value', quest: 'q6-electrolysis', stage: 6, re: /\boverpotential\b/i },
  { id: 'disproportionation', term: 'disproportionation', gloss: 'a reaction in which one element is both oxidized and reduced', quest: 'q7-agents', stage: 4, re: /\bdisproportionation\b/i },
  { id: 'standardize', term: 'standardize', gloss: 'to measure the exact concentration of a solution against a weighed pure solid', quest: 'q7-agents', stage: 7, re: /\bstandardiz(?:e|ed|ing|ation)\b/i },
  { id: 'back-titration', term: 'back-titration', gloss: 'finding what reacted by adding too much of something and measuring what is left', quest: 'q7-agents', stage: 9, re: /\bback-titrations?\b/i },
  { id: 'current-efficiency', term: 'current efficiency', gloss: 'the share of the electrons passed that made the product you wanted', quest: 'q8-compete', stage: 5, re: /\bcurrent efficienc(?:y|ies)\b/i },
  { id: 'fuel-cell', term: 'fuel cell', gloss: 'a cell that is fed fuel and oxygen from outside while it runs', quest: 'q8-compete', stage: 8, re: /\bfuel cells?\b/i },
  { id: 'photon', term: 'photon', gloss: 'one packet of light; the shorter the wavelength, the more energy it has', quest: 'q8-compete', stage: 9, re: /\bphotons?\b/i },
  { id: 'band-gap', term: 'band gap', gloss: 'the energy an electron in a solid needs before it can move freely through it', quest: 'q8-compete', stage: 9, re: /\bband gaps?\b/i },
  { id: 'cathodic-protection', term: 'cathodic protection', gloss: 'keeping a metal from corroding by holding it at a voltage where its ions turn back into metal', quest: 'q9-ladder', stage: 8, re: /\bcathodic protection\b/i },
  { id: 'ligand', term: 'ligand', gloss: 'a molecule or ion that gives a lone pair to a metal ion and holds on to it', quest: 'q10-meter', stage: 3, recap: 'Teeter', re: /\bligands?\b/i },
  { id: 'equivalence-point', term: 'equivalence point', gloss: 'the moment in a titration when just enough has been added to react with everything', quest: 'q10-meter', stage: 5, recap: 'Verdigris', re: /\bequivalence points?\b/i }
];

/**
 * Words that are not glossary terms and must not stand in for one inside Brinewire's play text. Each is a fiction name or a vague
 * synonym of a real thing (`verify:teaching`).
 */
export const BANNED = [
  { re: /\bledgers?\b/i, use: 'half-reaction card', why: 'fiction name' },
  { re: /\b(push|pushes)\b/i, use: 'voltage / pressure', why: 'vague word' },
  { re: /\bknock(s|ed)?\b/i, use: 'collision', why: 'vague word' },
  { re: /\bstrengths?\b/i, use: 'concentration', why: 'vague word' },
  { re: /\bchips?\b/i, use: 'card / token', why: 'fiction name' },
  { re: /\bcrates?\b|\bdrums?\b|\bholders?\b|\bslates?\b|\bjars?\b|\bpots?\b/i, use: 'a real lab name', why: 'fiction name' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, transfer, or dispense', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' }
];

/** Words allowed in the story files and bosses only. */
export const STORY_ALLOW = ['rig'];

/**
 * What each stage assumes the student can do, and the primer (`engine/primers.js`) that teaches it, offered by the Primer key on that stage.
 * Keyed `<quest>:<stage number>`. `verify:teaching` fails a need that names no primer.
 */
export const NEEDS = {
  'q1-halves:1': ['ions'],
  'q4-potential:6': ['mole', 'ladder'],
  'q4-potential:7': ['log'],
  'q5-load:3': ['ratio'],
  'q5-load:5': ['log', 'ratio'],
  'q5-load:7': ['log'],
  'q5-load:9': ['log', 'ratio'],
  'q6-electrolysis:3': ['ladder'],
  'q6-electrolysis:4': ['mole', 'ladder'],
  'q6-electrolysis:7': ['mole', 'ladder']
};
