/**
 * glossary/ember.js — the words of Ember Reach (Unit 05, thermodynamics): one term per concept, a one-clause gloss, and the stage where it
 * is first used (`quest`, `stage` 1-based). Prompts, hints, misses, rewards, captions, the Tour and the bank use these terms and no synonym
 * of them. `re` finds the term in play text; `BANNED` lists the vague words and fiction names that must not stand in for one
 * (`verify:teaching:ember`). `recap` marks a term from an earlier world, re-glossed because nothing guarantees that world was played.
 */

export const QUESTS = ['q1-flow', 'q2-calorimetry', 'q3-enthalpy', 'q4-bonds', 'q5-hess', 'q6-entropy', 'q7-gibbs', 'q8-work', 'q9-lattice', 'boss-crucible'];

export const TERMS = [
  { id: 'temperature', term: 'temperature', gloss: 'how hot something is, measured by the average motion of its particles', quest: 'q1-flow', stage: 1, re: /\btemperatures?\b/i },
  { id: 'heat', term: 'heat', gloss: 'energy flowing from a hotter object to a colder one', quest: 'q1-flow', stage: 1, re: /\bheat\b(?! of)/i },
  { id: 'joule', term: 'joule (J)', gloss: 'the unit of energy; 1 kilojoule (kJ) equals 1,000 J', quest: 'q2-calorimetry', stage: 2, re: /\bjoules?\b|\bkJ\b/ },
  { id: 'thermal-equilibrium', term: 'thermal equilibrium', gloss: 'when touching objects reach the same temperature and heat stops flowing', quest: 'q1-flow', stage: 1, re: /\bthermal equilibrium\b/i },
  { id: 'system', term: 'system', gloss: 'the chemicals or reaction being studied', quest: 'q1-flow', stage: 4, re: /\bsystem\b/i },
  { id: 'surroundings', term: 'surroundings', gloss: 'everything outside the system, such as the water bath around it', quest: 'q1-flow', stage: 4, re: /\bsurroundings\b/i },
  { id: 'exothermic', term: 'exothermic', gloss: 'releasing heat to the surroundings', quest: 'q1-flow', stage: 4, re: /\bexothermic\b/i },
  { id: 'endothermic', term: 'endothermic', gloss: 'absorbing heat from the surroundings', quest: 'q1-flow', stage: 4, re: /\bendothermic\b/i },
  { id: 'heat-capacity', term: 'heat capacity ($C$)', gloss: 'the heat needed to raise an entire object by 1 °C', quest: 'q2-calorimetry', stage: 2, re: /\bheat capacity\b/i },
  { id: 'specific-heat-capacity', term: 'specific heat capacity ($c$)', gloss: 'the heat needed to raise 1 g of a substance by 1 °C', quest: 'q2-calorimetry', stage: 3, re: /\bspecific heat capacity\b/i },
  { id: 'calorimeter', term: 'calorimeter', gloss: 'an insulated vessel of water with a thermometer used to measure heat', quest: 'q2-calorimetry', stage: 5, re: /\bcalorimeters?\b/i },
  { id: 'heat-of-fusion', term: 'heat of fusion', gloss: 'the heat needed to melt 1 g of a solid at its melting point', quest: 'q2-calorimetry', stage: 9, re: /\bheat of fusion\b/i },
  { id: 'heat-of-vaporization', term: 'heat of vaporization', gloss: 'the heat needed to boil 1 g of a liquid at its boiling point', quest: 'q2-calorimetry', stage: 10, re: /\bheat of vaporization\b/i },
  { id: 'mole', term: 'mole (mol)', gloss: 'a fixed count of $6.02 \\times 10^{23}$ particles', quest: 'q3-enthalpy', stage: 1, recap: 'Tallow', re: /\bmoles?\b|\bmol\b/i },
  { id: 'molar-mass', term: 'molar mass', gloss: 'the mass of one mole of a substance, in g/mol', quest: 'q3-enthalpy', stage: 4, recap: 'Tallow', re: /\bmolar mass\b/i },
  { id: 'enthalpy', term: 'enthalpy change ($\\Delta H$)', gloss: 'the heat a reaction releases or absorbs per mole at constant pressure', quest: 'q3-enthalpy', stage: 1, re: /\benthalpy\b|ΔH/i },
  { id: 'bond-enthalpy', term: 'bond enthalpy', gloss: 'the energy needed to break one mole of a specific bond', quest: 'q4-bonds', stage: 2, re: /\bbond enthalpy\b/i },
  { id: 'state-function', term: 'state function', gloss: 'a property that depends only on the starting and ending states, not the path', quest: 'q5-hess', stage: 2, re: /\bstate functions?\b/i },
  { id: 'hess', term: 'Hess\'s law', gloss: 'a reaction\'s total enthalpy change is the same no matter which steps it takes', quest: 'q5-hess', stage: 2, re: /\bHess/i },
  { id: 'standard-state', term: 'standard state', gloss: 'an element\'s normal form at 25 °C and 1 atm', quest: 'q5-hess', stage: 4, re: /\bstandard states?\b/i },
  { id: 'formation', term: 'enthalpy of formation', gloss: 'the enthalpy change of forming one mole of a compound from its elements', quest: 'q5-hess', stage: 4, re: /\benthalpy of formation\b|\bformation\b/i },
  { id: 'entropy', term: 'entropy ($S$)', gloss: 'a measure of how many ways particles and their energy can be arranged', quest: 'q6-entropy', stage: 4, re: /\bentropy\b|ΔS/i },
  { id: 'kelvin', term: 'kelvin (K)', gloss: 'the temperature scale starting at absolute zero: $\\text{K} = {}^\\circ\\text{C} + 273$', quest: 'q6-entropy', stage: 7, recap: 'Bellows', re: /\bkelvin\b|\d\s?K\b/ },
  { id: 'third-law', term: 'third law of thermodynamics', gloss: 'a perfect crystal at absolute zero (0 K) has an entropy of zero', quest: 'q6-entropy', stage: 7, re: /\bthird law\b/i },
  { id: 'spontaneous', term: 'spontaneous', gloss: 'happening on its own without continuous outside input', quest: 'q7-gibbs', stage: 2, re: /\bspontaneous\b/i },
  { id: 'free-energy', term: 'free energy change ($\\Delta G$)', gloss: '$\\Delta H - T\\Delta S$; a negative value means the change is spontaneous', quest: 'q7-gibbs', stage: 2, re: /\bfree energy\b|ΔG/i },
  { id: 'coupled-reactions', term: 'coupled reactions', gloss: 'two reactions sharing an intermediate whose $\\Delta G$ values add together', quest: 'q7-gibbs', stage: 8, re: /\bcoupled\b/i },
  { id: 'reactant', term: 'reactant', gloss: 'a starting substance on the left side of a chemical equation', quest: 'q3-enthalpy', stage: 1, re: /\breactants?\b/i },
  { id: 'product', term: 'product', gloss: 'a substance formed on the right side of a chemical equation', quest: 'q3-enthalpy', stage: 1, re: /\bproducts?\b/i },
  { id: 'internal-energy', term: 'internal energy', gloss: '$U$, all the energy a sample holds in the motion and attractions of its particles', quest: 'q8-work', stage: 3, re: /\binternal energy\b/i },
  { id: 'work-energy', term: 'work', gloss: 'energy that crosses by a push through a distance: $w = -P\\Delta V$ for a gas against a steady pressure', quest: 'q8-work', stage: 3, re: /\b(?:does|did|do|no|the|does no|counts the) work\b|\bwork done\b/i },
  { id: 'bomb-calorimeter', term: 'bomb calorimeter', gloss: 'a sealed steel vessel under water, used to measure the energy a fuel gives out at fixed volume', quest: 'q8-work', stage: 5, re: /\bbomb(?: calorimeters?)?\b/i },
  { id: 'adiabatic', term: 'adiabatic', gloss: 'with no heat going in or out', quest: 'q8-work', stage: 7, re: /\badiabatic\b/i },
  { id: 'electron-affinity', term: 'electron affinity', gloss: 'the energy change when a gas atom gains an electron', quest: 'q9-lattice', stage: 1, re: /\belectron affinit(?:y|ies)\b/i },
  { id: 'lattice-energy', term: 'lattice energy', gloss: 'the energy change when separate gas ions come together as a solid crystal', quest: 'q9-lattice', stage: 2, re: /\blattice energ(?:y|ies)\b/i },
  { id: 'heat-of-solution', term: 'heat of solution', gloss: 'the enthalpy change when one mole of a substance dissolves', quest: 'q9-lattice', stage: 7, re: /\bheat of solution\b/i },
  { id: 'hydration', term: 'hydration', gloss: 'water molecules gathering round a dissolved ion or molecule', quest: 'q9-lattice', stage: 7, re: /\bhydration\b/i },
  { id: 'hydrophobic-effect', term: 'hydrophobic effect', gloss: 'nonpolar molecules gathering together in water because the water around them loses less entropy that way', quest: 'q9-lattice', stage: 9, re: /\bhydrophobic effect\b/i }
];

/** Words that are not glossary terms and must not stand in for one inside Ember Reach's play text (the Crucible and the story keep their fiction). */
export const BANNED = [
  { re: /\b(push|pushes|pushed)\b/i, use: 'pressure, or a plain verb', why: 'vague word' },
  { re: /\bknock(s|ed)?\b/i, use: 'collision', why: 'vague word' },
  { re: /\bsqueez(e|es|ed|ing)\b/i, use: 'compress', why: 'vague word' },
  { re: /\broom\b(?! temperature)/i, use: 'volume', why: 'vague word' },
  { re: /\btins?\b/i, use: 'sample', why: 'fiction name' },
  { re: /\bshel(f|ves)\b/i, use: 'energy level', why: 'fiction name' },
  { re: /\bledgers?\b/i, use: 'bond table', why: 'fiction name' },
  { re: /\bcranks?\b/i, use: 'pull the atoms apart', why: 'fiction name' },
  { re: /\bchips?\b|\btiles?\b/i, use: 'card', why: 'fiction name' },
  { re: /\bmarkers?\b/i, use: 'dial', why: 'fiction name' },
  { re: /\b(pans?|pots?|jars?|rigs?|crates?|drums?|holders?|slates?)\b/i, use: 'a real lab name', why: 'fiction name' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, mix, or transfer', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' }
];

export const STORY_ALLOW = ['marker', 'ledger', 'room', 'push'];

/** What each stage assumes the student can do, and the primer (`engine/primers.js`) offered by the Primer key on that stage. */
export const NEEDS = {
  'q2-calorimetry:3': ['ratio'],
  'q2-calorimetry:4': ['ratio'],
  'q2-calorimetry:8': ['ratio'],
  'q3-enthalpy:1': ['mole', 'ratio'],
  'q3-enthalpy:2': ['mole', 'ratio'],
  'q3-enthalpy:3': ['mole', 'ratio'],
  'q3-enthalpy:4': ['mole', 'ratio'],
  'q3-enthalpy:6': ['mole'],
  'q3-enthalpy:7': ['mole'],
  'q5-hess:3': ['ratio'],
  'q6-entropy:3': ['tens']
};
