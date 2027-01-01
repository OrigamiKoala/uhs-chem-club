/**
 * glossary/kettle.js — the words of Kettle (Unit 07, stoichiometry and reactions): one term per concept, a one-clause gloss,
 * and the stage where it is first used (`quest`, `stage` 1-based). Prompts, hints, misses, rewards, captions, the Tour and
 * the bank use these terms and no synonym of them. `re` finds the term in play text; `BANNED` lists the vague words and
 * stand-in names that must not stand in for one (`verify:teaching:kettle`). `recap` marks a term from an earlier world,
 * re-glossed because nothing guarantees that world was played.
 */

export const QUESTS = ['q2-names', 'q3-change', 'q4-balance', 'q5-ionic', 'q6-stoich', 'q8-kinds', 'q12-predict', 'q11-leftover', 'q10-formula', 'q9-hsab', 'q13-colors', 'q14-tests', 'q15-metals', 'q16-nonmetals', 'boss-golem'];

export const TERMS = [
  { id: 'ionic-compound', term: 'ionic compound', gloss: 'a compound made of positive and negative ions held together, with no net charge', quest: 'q2-names', stage: 1, re: /\bionic compounds?\b/i },
  { id: 'charge-meter', term: 'charge meter', gloss: 'an instrument that adds up the charges of the ions in the sample', quest: 'q2-names', stage: 2, re: /\bcharge meters?\b/i },
  { id: 'roman-numeral', term: 'Roman numeral', gloss: 'the number in parentheses after a metal\'s name that gives the charge of one metal ion', quest: 'q2-names', stage: 4, re: /\bRoman numerals?\b/i },
  { id: 'polyatomic-ion', term: 'polyatomic ion', gloss: 'a group of atoms that stays together and carries one charge', quest: 'q2-names', stage: 5, re: /\bpolyatomic ions?\b/i },

  { id: 'physical-change', term: 'physical change', gloss: 'a change in which the substance is the same afterwards', quest: 'q3-change', stage: 1, re: /\bphysical changes?\b/i },
  { id: 'chemical-change', term: 'chemical change', gloss: 'a change in which a new substance forms', quest: 'q3-change', stage: 1, re: /\bchemical changes?\b/i },
  { id: 'conservation-of-mass', term: 'conservation of mass', gloss: 'mass is neither created nor destroyed when nothing enters or leaves', quest: 'q3-change', stage: 6, re: /\bconservation of mass\b|\bmass is conserved\b/i },

  { id: 'chemical-equation', term: 'chemical equation', gloss: 'a written record of a chemical change, with reactants before the arrow and products after it', quest: 'q4-balance', stage: 1, re: /\bchemical equations?\b/i },
  { id: 'reactant', term: 'reactant', gloss: 'a starting substance before the arrow in a chemical equation', quest: 'q4-balance', stage: 1, re: /\breactants?\b/i },
  { id: 'product', term: 'product', gloss: 'a substance formed in a reaction, written after the arrow', quest: 'q4-balance', stage: 1, re: /\bproducts?\b/i },
  { id: 'coefficient', term: 'coefficient', gloss: 'the number in front of a formula that counts molecules or formula units', quest: 'q4-balance', stage: 3, re: /\bcoefficients?\b/i },
  { id: 'subscript', term: 'subscript', gloss: 'the small number inside a formula that says how many atoms of that element are in one unit', quest: 'q4-balance', stage: 3, re: /\bsubscripts?\b/i },
  { id: 'state-symbol', term: 'state symbol', gloss: 'a letter in parentheses: (s) solid, (l) liquid, (g) gas, or (aq) dissolved in water', quest: 'q4-balance', stage: 7, re: /\bstate symbols?\b/i },

  { id: 'solution', term: 'solution', gloss: 'a mixture of one substance dissolved evenly in another, usually water', quest: 'q5-ionic', stage: 1, re: /\bsolutions?\b/i },
  { id: 'precipitate', term: 'precipitate', gloss: 'a solid that forms when two solutions are mixed', quest: 'q5-ionic', stage: 1, re: /\bprecipitates?\b/i },
  { id: 'spectator-ion', term: 'spectator ion', gloss: 'an ion that stays dissolved and unchanged during a reaction', quest: 'q5-ionic', stage: 3, re: /\bspectator ions?\b|\bspectators\b/i },
  { id: 'solubility-rules', term: 'solubility rules', gloss: 'patterns saying which pairs of ions stay dissolved and which form a solid', quest: 'q5-ionic', stage: 4, re: /\bsolubility rules\b/i },
  { id: 'complete-ionic-equation', term: 'complete ionic equation', gloss: 'an equation showing every dissolved ion on both sides and any solid as one formula', quest: 'q5-ionic', stage: 6, re: /\bcomplete ionic equations?\b/i },
  { id: 'net-ionic-equation', term: 'net ionic equation', gloss: 'an equation showing only the ions that reacted and the product they formed', quest: 'q5-ionic', stage: 7, re: /\bnet ionic equations?\b/i },

  { id: 'mole', term: 'mole (mol)', gloss: 'a fixed number of particles, $6.022 \\times 10^{23}$ of them', quest: 'q6-stoich', stage: 4, recap: 'Tallow', re: /\bmoles?\b|\bmol\b/i },
  { id: 'mole-ratio', term: 'mole ratio', gloss: 'the ratio of moles in which substances react, given by the coefficients of a balanced equation', quest: 'q6-stoich', stage: 4, re: /\bmole ratios?\b/i },
  { id: 'molar-mass', term: 'molar mass', gloss: 'the mass of one mole of a substance, in $\\text{g/mol}$', quest: 'q6-stoich', stage: 5, recap: 'Tallow', re: /\bmolar mass(?:es)?\b/i },
  { id: 'limiting-reactant', term: 'limiting reactant', gloss: 'the reactant that runs out first and stops the reaction', quest: 'q6-stoich', stage: 6, re: /\blimiting reactants?\b/i },
  { id: 'excess', term: 'excess', gloss: 'what is left over of a reactant after the limiting reactant runs out', quest: 'q6-stoich', stage: 6, re: /\bexcess\b/i },
  { id: 'molar-volume', term: 'molar volume', gloss: 'the volume filled by one mole of any gas ($24.5\\text{ L}$ at $25\\,^\\circ\\text{C}$ and $1.00\\text{ atm}$)', quest: 'q6-stoich', stage: 8, re: /\bmolar volumes?\b/i },
  { id: 'theoretical-yield', term: 'theoretical yield', gloss: 'the most product a balanced equation allows from the reactants used', quest: 'q6-stoich', stage: 10, re: /\btheoretical yield\b/i },
  { id: 'actual-yield', term: 'actual yield', gloss: 'the mass of product a real reaction actually produces', quest: 'q6-stoich', stage: 10, re: /\bactual yield\b/i },
  { id: 'percent-yield', term: 'percent yield', gloss: 'the mass actually made divided by the theoretical yield, times 100', quest: 'q6-stoich', stage: 11, re: /\bpercent yield\b/i },
  { id: 'percent-purity', term: 'percent purity', gloss: 'the percent of a sample\'s mass that is the pure target compound', quest: 'q6-stoich', stage: 12, re: /\bpercent purity\b/i },

  { id: 'synthesis', term: 'synthesis', gloss: 'a reaction in which two or more substances join into one', quest: 'q8-kinds', stage: 1, re: /\bsynthesis\b/i },
  { id: 'decomposition', term: 'decomposition', gloss: 'a reaction in which one substance breaks into two or more', quest: 'q8-kinds', stage: 1, re: /\bdecomposition\b/i },
  { id: 'combustion', term: 'combustion', gloss: 'burning a fuel in oxygen to make carbon dioxide and water', quest: 'q8-kinds', stage: 2, re: /\bcombustion\b/i },
  { id: 'acid', term: 'acid', gloss: 'a substance that passes a proton ($\\ce{H+}$) to another molecule', quest: 'q8-kinds', stage: 3, re: /\bacids?\b/i },
  { id: 'base', term: 'base', gloss: 'a substance that takes a proton ($\\ce{H+}$) from an acid', quest: 'q8-kinds', stage: 3, re: /\bbases?\b/i },
  { id: 'precipitation-reaction', term: 'precipitation reaction', gloss: 'a reaction in which ions from two solutions lock together into a solid', quest: 'q8-kinds', stage: 4, re: /\bprecipitation\b/i },
  { id: 'oxidation', term: 'oxidation', gloss: 'losing electrons (a rise in oxidation number)', quest: 'q8-kinds', stage: 5, re: /\boxidation\b(?! number)/i },
  { id: 'reduction', term: 'reduction', gloss: 'gaining electrons (a fall in oxidation number)', quest: 'q8-kinds', stage: 5, re: /\breduction\b/i },
  { id: 'redox-reaction', term: 'redox reaction', gloss: 'a reaction in which electrons move from one species to another', quest: 'q8-kinds', stage: 5, re: /\bredox\b/i },
  { id: 'oxidation-number', term: 'oxidation number', gloss: 'the charge an atom would have if every shared electron went to the atom that attracts electrons more', quest: 'q8-kinds', stage: 6, re: /\boxidation numbers?\b/i },
  { id: 'single-replacement', term: 'single replacement', gloss: 'a reaction in which one element takes the place of another in a compound', quest: 'q8-kinds', stage: 8, re: /\bsingle replacements?\b/i },
  { id: 'double-replacement', term: 'double replacement', gloss: 'a reaction in which two compounds swap ions', quest: 'q8-kinds', stage: 8, re: /\bdouble replacements?\b/i },

  { id: 'strong-acid', term: 'strong acid', gloss: 'an acid whose molecules all come apart into ions in water', quest: 'q12-predict', stage: 3, re: /\bstrong acids?\b/i },
  { id: 'weak-acid', term: 'weak acid', gloss: 'an acid whose molecules mostly stay whole in water', quest: 'q12-predict', stage: 3, re: /\bweak acids?\b/i },
  { id: 'activity-series', term: 'activity series', gloss: 'metals listed from most to least ready to lose electrons', quest: 'q12-predict', stage: 6, re: /\bactivity series\b/i },

  { id: 'gravimetric-analysis', term: 'gravimetric analysis', gloss: 'finding how much of an ion was dissolved by turning all of it into a solid and measuring the solid\'s mass', quest: 'q11-leftover', stage: 4, re: /\bgravimetric analysis\b/i },

  { id: 'combustion-analysis', term: 'combustion analysis', gloss: 'burning a compound and finding its formula from the masses of $\\ce{CO2}$ and $\\ce{H2O}$ it makes', quest: 'q10-formula', stage: 1, re: /\bcombustion analysis\b/i },
  { id: 'hydrate', term: 'hydrate', gloss: 'a solid with a fixed number of water molecules built into its crystal', quest: 'q10-formula', stage: 4, re: /\bhydrates?\b/i },

  { id: 'electron-cloud', term: 'electron cloud', gloss: 'the region around a nucleus where an ion\'s electrons sit', quest: 'q9-hsab', stage: 1, re: /\belectron clouds?\b/i },
  { id: 'hard-ion', term: 'hard ion', gloss: 'a small, often highly charged ion whose electron cloud keeps its shape near another charge', quest: 'q9-hsab', stage: 1, re: /\bhard ions?\b/i },
  { id: 'soft-ion', term: 'soft ion', gloss: 'a large ion, or one with many outer electrons, whose electron cloud is easily pulled out of shape', quest: 'q9-hsab', stage: 1, re: /\bsoft ions?\b/i },

  { id: 'flame-test', term: 'flame test', gloss: 'holding a salt in a hot flame and naming its metal from the color', quest: 'q13-colors', stage: 1, re: /\bflame tests?\b/i },
  { id: 'qualitative-analysis', term: 'qualitative analysis', gloss: 'finding out which ions are in a sample, and not how much of each', quest: 'q14-tests', stage: 1, re: /\bqualitative analysis\b/i },
  { id: 'peroxide', term: 'peroxide', gloss: 'a compound of the ion $\\ce{O2^2-}$, two oxygen atoms joined by a single bond', quest: 'q15-metals', stage: 2, re: /\bperoxides?\b/i },
  { id: 'superoxide', term: 'superoxide', gloss: 'a compound of the ion $\\ce{O2-}$, two oxygen atoms sharing one extra electron', quest: 'q15-metals', stage: 2, re: /\bsuperoxides?\b/i },
  { id: 'solvated-electron', term: 'solvated electron', gloss: 'an electron held among the molecules of a liquid and not by any one atom', quest: 'q15-metals', stage: 4, re: /\bsolvated electrons?\b/i },
  { id: 'amphoteric', term: 'amphoteric', gloss: 'able to react with both acids and bases', quest: 'q15-metals', stage: 6, re: /\bamphoteric\b/i },
  { id: 'disproportionation', term: 'disproportionation', gloss: 'one element going both up and down in oxidation number in the same reaction', quest: 'q16-nonmetals', stage: 3, re: /\bdisproportionat(?:ion|es?|ing)\b/i }
];

/** Words that are not glossary terms and must not stand in for one inside Kettle's play text (the Golem and the story keep their fiction). */
export const BANNED = [
  { re: /\bpots?\b/i, use: 'vessel', why: 'stand-in name' },
  { re: /\bwindows?\b/i, use: 'particle view', why: 'stand-in name' },
  { re: /\bheaps?\b/i, use: 'supply', why: 'stand-in name' },
  { re: /\brecipes?\b/i, use: 'formula, equation or ratio', why: 'stand-in name' },
  { re: /\b(chips?|pucks?|discs?)\b/i, use: 'ions, molecules, cards or circles', why: 'stand-in name' },
  { re: /\bneedles?\b/i, use: 'charge meter', why: 'stand-in name' },
  { re: /\blamps?\b/i, use: 'signs', why: 'stand-in name' },
  { re: /\bweights?\b|\bweighs\b/i, use: 'mass or has a mass of', why: 'vague word' },
  { re: /\b(firmness|squishy|rigid|prefers?)\b/i, use: 'hard/soft electron cloud', why: 'stand-in or motive word' },
  { re: /\bjars?\b/i, use: 'flask or vessel', why: 'stand-in word' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, transfer, or dispense', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' }
];

export const STORY_ALLOW = ['pot', 'recipe', 'heap'];

/** What each stage assumes the student can do, and the primer (`engine/primers.js`) offered by the Primer key on that stage. */
export const NEEDS = {
  'q2-names:1': ['ions'],
  'q2-names:4': ['ratio'],
  'q2-names:8': ['ratio'],
  'q6-stoich:2': ['ratio'],
  'q6-stoich:3': ['ratio'],
  'q6-stoich:4': ['mole', 'ratio'],
  'q6-stoich:5': ['mole', 'ratio'],
  'q6-stoich:7': ['mole', 'ratio'],
  'q6-stoich:8': ['mole', 'ratio'],
  'q6-stoich:9': ['mole', 'ratio'],
  'q6-stoich:11': ['ratio'],
  'q6-stoich:12': ['mole', 'ratio'],
  'q6-stoich:13': ['mole', 'ratio'],
  'q11-leftover:1': ['mole'],
  'q11-leftover:3': ['mole', 'ratio'],
  'q11-leftover:4': ['mole'],
  'q11-leftover:6': ['mole'],
  'q11-leftover:8': ['mole', 'ratio'],
  'q11-leftover:9': ['mole'],
  'q10-formula:1': ['mole', 'ratio'],
  'q10-formula:2': ['mole', 'ratio'],
  'q10-formula:3': ['mole'],
  'q10-formula:4': ['mole', 'ratio'],
  'q10-formula:5': ['mole', 'ratio'],
  'q10-formula:6': ['mole', 'ratio'],
  'q10-formula:7': ['mole'],
  'q10-formula:8': ['mole', 'ratio'],
  'boss-golem:4': ['mole', 'ratio'],
  'boss-golem:5': ['ratio']
};
