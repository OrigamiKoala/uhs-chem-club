/**
 * glossary/touchstone.js — the words of Touchstone (unit15, laboratory work): one term per concept, a one-clause gloss, and the stage
 * (1-based) that first uses it. Most of these are about doing chemistry; the ideas under them (moles, redox, equilibrium) have their
 * terms in the worlds that teach them. The Tools key on a laboratory bench lists the ones met so far.
 */

export const QUESTS = ['l01-standard', 'l02-color', 'l03-titrate', 'l04-heat', 'l05-gravimetric', 'l06-rate', 'l07-spots', 'l08-purify', 'l09-peroxide', 'l10-clock', 'l11-iodometry', 'l12-buffer', 'l13-bottles', 'l14-shell', 'l15-mixture', 'l16-two-ways'];

export const TERMS = [
  { id: 'standard-solution', term: 'standard solution', gloss: 'a solution whose concentration is known closely enough to measure others against', quest: 'l01-standard', stage: 2, re: /\bstandard solutions?\b/i },
  { id: 'stock-solution', term: 'stock solution', gloss: 'a strong solution kept to be thinned to whatever strength is needed', quest: 'l01-standard', stage: 2, re: /\bstock solutions?\b/i },
  { id: 'meniscus', term: 'meniscus', gloss: 'the curved surface of a liquid in glass, read at its lowest point with the eye level with it', quest: 'l01-standard', stage: 2, re: /\bmeniscus\b/i },
  { id: 'molarity-lab', term: 'molarity', gloss: 'moles of solute in each liter of solution', quest: 'l01-standard', stage: 3, re: /\bmolarity\b/i },
  { id: 'molality-lab', term: 'molality', gloss: 'moles of solute for each kilogram of solvent', quest: 'l01-standard', stage: 3, re: /\bmolality\b/i },
  { id: 'absorbance', term: 'absorbance', gloss: 'how strongly a sample takes up light of one color, $A = \\log \\frac{I_0}{I}$', quest: 'l02-color', stage: 1, re: /\babsorbance\b/i },
  { id: 'blank', term: 'blank', gloss: 'everything in the sample except what is being measured, used to set zero', quest: 'l02-color', stage: 2, re: /\bblank\b/i },
  { id: 'beers-law', term: 'Beer\'s law', gloss: 'absorbance rises in proportion to concentration and to the path of the light, $A = \\varepsilon b c$', quest: 'l02-color', stage: 2, re: /\bBeer['’]s law\b/i },
  { id: 'calibration-line', term: 'calibration line', gloss: 'a line through the readings of known samples, used to read an unknown one', quest: 'l02-color', stage: 3, re: /\bcalibration lines?\b/i },
  { id: 'primary-standard', term: 'primary standard', gloss: 'a pure, dry, stable solid that can be weighed to give an exact number of moles', quest: 'l03-titrate', stage: 2, re: /\bprimary standards?\b/i },
  { id: 'end-point', term: 'end point', gloss: 'the moment in a titration when the indicator changes color and stays changed', quest: 'l03-titrate', stage: 2, re: /\bend points?\b/i },
  { id: 'enthalpy-solution', term: 'enthalpy of solution', gloss: 'the heat taken in when one mole of a solid dissolves, negative when heat is given off', quest: 'l04-heat', stage: 3, re: /\benthalpy of solution\b/i },
  { id: 'gravimetric', term: 'gravimetric analysis', gloss: 'finding how much of something there is by turning it into a solid and weighing it', quest: 'l05-gravimetric', stage: 2, re: /\bgravimetric analysis\b/i },
  { id: 'constant-mass', term: 'constant mass', gloss: 'the point where another round of drying no longer changes the mass', quest: 'l05-gravimetric', stage: 2, re: /\bconstant mass\b/i },
  { id: 'reaction-order', term: 'order', gloss: 'the power to which a concentration is raised in the rate law', quest: 'l06-rate', stage: 1, re: /\border\b/i },
  { id: 'solvent-front', term: 'solvent front', gloss: 'how far up the paper the liquid has climbed', quest: 'l07-spots', stage: 2, re: /\bsolvent front\b/i },
  { id: 'rf-value', term: '$R_f$', gloss: 'the distance a spot moved divided by the distance the solvent moved', quest: 'l07-spots', stage: 3, re: /\bR_f\b/ },
  { id: 'recrystallization', term: 'recrystallization', gloss: 'dissolving a solid in hot solvent and letting it come back out pure as the solvent cools', quest: 'l08-purify', stage: 2, re: /\brecrystalliz/i },
  { id: 'melting-range', term: 'melting range', gloss: 'the temperatures at which a solid begins and finishes melting, narrow when it is pure', quest: 'l08-purify', stage: 2, re: /\bmelting range\b/i },
  { id: 'clock-reaction', term: 'clock reaction', gloss: 'a reaction that shows nothing until a fixed amount of product has formed, so the time measures the rate', quest: 'l10-clock', stage: 2, re: /\bclock reactions?\b/i },
  { id: 'indirect-titration', term: 'indirect titration', gloss: 'counting a substance by titrating something that it frees', quest: 'l11-iodometry', stage: 5, re: /\bindirect titrations?\b/i },
  { id: 'buffer-capacity', term: 'buffer capacity', gloss: 'how much acid or base a buffer can take up before its pH moves far', quest: 'l12-buffer', stage: 3, re: /\bbuffer capacity\b/i },
  { id: 'qualitative-analysis', term: 'qualitative analysis', gloss: 'finding out what is there, as opposed to how much', quest: 'l13-bottles', stage: 3, re: /\bqualitative analysis\b/i },
  { id: 'back-titration', term: 'back titration', gloss: 'adding a known excess of a reactant and titrating what is left over', quest: 'l14-shell', stage: 3, re: /\bback titrations?\b/i },
  { id: 'extraction', term: 'extraction', gloss: 'moving one substance from one liquid into another that does not mix with it', quest: 'l15-mixture', stage: 3, re: /\bextractions?\b/i }
];

export const BANNED = [];

/** Maths and recaps a stage offers (`engine/primers.js`). None: a laboratory bench has its own worked numbers in the reward. */
export const NEEDS = {};
