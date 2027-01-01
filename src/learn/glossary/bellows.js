/**
 * glossary/bellows.js — the words of Bellows (Unit 04, gases): one term per concept, a one-clause gloss, and the stage where it
 * is first used (`quest`, `stage` 1-based). `BANNED` lists the vague stand-in words that must not replace real terms.
 */

export const QUESTS = ['q1-knocks', 'q2-laws', 'q3-ideal', 'q4-mixtures', 'q5-speed', 'q6-real', 'boss-compressor'];

export const TERMS = [
  { id: 'pressure', term: 'pressure', gloss: 'how hard colliding gas particles press on each area of wall, measured in kilopascals (kPa)', quest: 'q1-knocks', stage: 1, re: /\bpressures?\b/i },
  { id: 'collision', term: 'collision', gloss: 'one particle striking a wall or another particle', quest: 'q1-knocks', stage: 2, re: /\bcollisions?\b/i },
  { id: 'absolute-zero', term: 'absolute zero', gloss: '$-273\\,^\\circ\\text{C}$, the temperature where an ideal gas\'s pressure heads to zero', quest: 'q1-knocks', stage: 5, re: /\babsolute zero\b/i },
  { id: 'kelvin', term: 'kelvin (K)', gloss: 'the temperature scale starting at absolute zero: $\\text{K} = {}^\\circ\\text{C} + 273$', quest: 'q1-knocks', stage: 5, re: /\bkelvin\b|\d\s?K\b/ },
  { id: 'kinetic-energy', term: 'kinetic energy', gloss: 'energy of motion; temperature measures the average kinetic energy of particles', quest: 'q1-knocks', stage: 6, re: /\bkinetic energy\b/i },
  { id: 'kinetic-molecular-theory', term: 'kinetic molecular theory', gloss: 'the model describing gases as fast-moving particles whose collisions cause pressure and whose average kinetic energy sets temperature', quest: 'q1-knocks', stage: 6, re: /\bkinetic molecular theory\b/i },
  { id: 'boyle', term: 'Boyle\'s law', gloss: 'at one temperature, $\\text{pressure} \\times \\text{volume}$ stays constant', quest: 'q1-knocks', stage: 7, re: /\bboyle.?s law\b/i },
  { id: 'charles', term: 'Charles\'s law', gloss: 'at constant pressure, gas volume scales directly with kelvin temperature', quest: 'q2-laws', stage: 2, re: /\bcharles.?s law\b/i },
  { id: 'gay-lussac', term: 'Gay-Lussac\'s law', gloss: 'at constant volume, gas pressure scales directly with kelvin temperature', quest: 'q2-laws', stage: 5, re: /\bgay.lussac.?s law\b/i },
  { id: 'combined-gas-law', term: 'combined gas law', gloss: '$\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}$, combining Boyle\'s, Charles\'s, and Gay-Lussac\'s laws for a fixed amount of gas', quest: 'q2-laws', stage: 7, re: /\bcombined gas law\b/i },
  { id: 'mole', term: 'mole (mol)', gloss: 'a fixed number of particles, $6.02 \\times 10^{23}$ of them', quest: 'q3-ideal', stage: 1, recap: 'Tallow', re: /\bmoles?\b|\bmol\b/i },
  { id: 'avogadro', term: 'Avogadro\'s law', gloss: 'equal moles of any gas fill equal volumes at the same temperature and pressure', quest: 'q3-ideal', stage: 2, re: /\bavogadro.?s law\b/i },
  { id: 'gas-constant', term: 'gas constant ($R$)', gloss: '$8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$, or $0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$', quest: 'q3-ideal', stage: 3, re: /\bgas constant\b/i },
  { id: 'ideal-gas-law', term: 'ideal gas law', gloss: '$PV = nRT$, linking pressure, volume, moles, and kelvin temperature', quest: 'q3-ideal', stage: 3, re: /\bideal gas law\b/i },
  { id: 'molar-mass', term: 'molar mass', gloss: 'the mass of one mole of a substance, in $\\text{g/mol}$', quest: 'q3-ideal', stage: 5, recap: 'Tallow', re: /\bmolar mass(?:es)?\b/i },
  { id: 'atmosphere', term: 'atmosphere (atm)', gloss: 'a unit of pressure equal to $101.3\\text{ kPa}$', quest: 'q3-ideal', stage: 6, re: /\batmospheres?\b|\batm\b/ },
  { id: 'gas-density', term: 'density of a gas', gloss: 'its mass divided by its volume, in $\\frac{\\text{g}}{\\text{L}}$', quest: 'q3-ideal', stage: 8, re: /\bdensity\b/i },
  { id: 'partial-pressure', term: 'partial pressure', gloss: 'the pressure one gas in a mixture would have if it were alone', quest: 'q4-mixtures', stage: 2, re: /\bpartial pressures?\b/i },
  { id: 'dalton', term: 'Dalton\'s law', gloss: 'the total pressure of a gas mixture is the sum of its partial pressures', quest: 'q4-mixtures', stage: 2, re: /\bdalton.?s law\b/i },
  { id: 'mole-fraction', term: 'mole fraction', gloss: 'one gas\'s moles divided by all the moles in the mixture', quest: 'q4-mixtures', stage: 4, re: /\bmole fractions?\b/i },
  { id: 'vapor-pressure', term: 'vapor pressure', gloss: 'the partial pressure added by evaporated liquid molecules above the liquid', quest: 'q4-mixtures', stage: 6, recap: 'Mirrowen', re: /\bvapor pressure\b/i },
  { id: 'effusion', term: 'effusion', gloss: 'gas escaping through a tiny pinhole into a vacuum', quest: 'q5-speed', stage: 2, re: /\beffus(e|es|ed|ing|ion)\b/i },
  { id: 'diffusion', term: 'diffusion', gloss: 'one gas spreading through another gas by random motion and collisions', quest: 'q5-speed', stage: 5, re: /\bdiffus(e|es|ed|ing|ion)\b/i },
  { id: 'graham', term: 'Graham\'s law', gloss: 'lighter gases effuse faster: half-empty time scales with the square root of molar mass', quest: 'q5-speed', stage: 6, re: /\bgraham.?s law\b/i },
  { id: 'ideal-gas', term: 'ideal gas', gloss: 'a gas that obeys the ideal gas law at every temperature and volume', quest: 'q6-real', stage: 2, re: /\bideal gas(?:es)?\b/i },
  { id: 'real-gas', term: 'real gas', gloss: 'a gas whose pressure differs from the ideal gas law due to particle size and attractions', quest: 'q6-real', stage: 2, re: /\breal gas(?:es)?\b/i },
  { id: 'compressibility', term: 'compressibility factor ($Z$)', gloss: '$\\frac{PV}{nRT}$ from measured values: 1 for an ideal gas', quest: 'q6-real', stage: 6, re: /\bcompressibility factor\b/i },
  { id: 'van-der-waals', term: 'van der Waals equation', gloss: 'the ideal gas law corrected for attractions ($a$) and for the volume of the particles ($b$)', quest: 'q6-real', stage: 7, re: /\bvan der waals equation\b/i },
  { id: 'critical-temperature', term: 'critical temperature', gloss: 'the temperature above which a gas cannot be pressed into a liquid', quest: 'q6-real', stage: 8, re: /\bcritical temperature\b/i }
];

/** Words that must not stand in for real gas terms in Bellows' play text. */
export const BANNED = [
  { re: /\broom\b(?! temperature)/i, use: 'volume', why: 'vague word' },
  { re: /\b(push|pushes|pushed)\b/i, use: 'pressure or presses', why: 'vague word' },
  { re: /\bknock(s|ed)?\b/i, use: 'collision', why: 'vague word' },
  { re: /\bgauges?\b/i, use: 'pressure meter or pressure', why: 'banned word' },
  { re: /\bsqueez(e|es|ed|ing)\b/i, use: 'compress', why: 'vague word' },
  { re: /\bholders?\b/i, use: 'cylinder or tank', why: 'fiction name' },
  { re: /\bjars?\b/i, use: 'flask or cylinder', why: 'stand-in word' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, transfer, or dispense', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' },
  { re: /\b(wants?|prefers?|happy)\b/i, use: 'lower energy / stable', why: 'anthropomorphic motive' }
];

export const STORY_ALLOW = ['room', 'push', 'holder'];

export const NEEDS = {
  'q1-knocks:6': ['tens'],
  'q1-knocks:8': ['ratio'],
  'q3-ideal:1': ['mole'],
  'q3-ideal:5': ['mole'],
  'q4-mixtures:4': ['ratio'],
  'q4-mixtures:5': ['mole']
};
