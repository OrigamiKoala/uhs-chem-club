/**
 * glossary/verdigris.js — the words of Verdigris (Unit 9, acids and bases): one term per concept, a one-clause gloss, and the stage where it is
 * first used (`quest`, `stage` 1-based). Prompts, hints, misses, rewards, captions, the Tour and the bank use these terms and no synonym of them.
 * `recap: <world>` marks a term from an earlier world, re-glossed here because nothing guarantees that world was played.
 * `verify:teaching` (Verdigris section) holds it.
 */

export const QUESTS = ['q1-handover', 'q2-scale', 'q3-weak', 'q4-structure', 'q5-salts', 'q9-titrate', 'q6-titrate', 'q7-buffer', 'q8-capacity', 'q10-polyprotic', 'q11-solids', 'boss-leach'];

export const TERMS = [
  { id: 'proton', term: 'proton', gloss: 'a hydrogen ion, $\\ce{H+}$: a hydrogen atom that has lost its electron', quest: 'q1-handover', stage: 1, recap: 'Tallow', re: /\bprotons?\b/i },
  { id: 'acid', term: 'acid', gloss: 'a substance that donates a proton ($\\ce{H+}$) to another particle', quest: 'q1-handover', stage: 1, re: /\bacids?\b/i },
  { id: 'base', term: 'base', gloss: 'a substance that accepts a proton from another substance', quest: 'q1-handover', stage: 2, re: /\bbases?\b/i },
  { id: 'hydronium', term: 'hydronium', gloss: '$\\ce{H3O+}$: a water molecule that has taken a proton', quest: 'q1-handover', stage: 1, re: /\bhydronium\b|H₃O⁺/i },
  { id: 'hydroxide', term: 'hydroxide', gloss: '$\\ce{OH-}$: what is left of a water molecule that has given a proton away', quest: 'q1-handover', stage: 2, re: /\bhydroxide\b|OH⁻/i },
  { id: 'conjugate', term: 'conjugate pair', gloss: 'an acid and the base it becomes after donating a proton', quest: 'q1-handover', stage: 4, re: /\bconjugate\b/i },
  { id: 'amphoteric', term: 'amphoteric', gloss: 'a substance that can act as either an acid or a base', quest: 'q1-handover', stage: 5, re: /\bamphoteric\b/i },
  { id: 'autoionization', term: 'autoionization', gloss: 'one water molecule donating a proton to another water molecule', quest: 'q1-handover', stage: 6, re: /\bautoioniz\w*/i },
  { id: 'concentration', term: 'concentration', gloss: 'how many moles of a substance are in each liter of solution, in $\\text{mol}/\\text{L}$ (M)', quest: 'q1-handover', stage: 6, recap: 'Tallow', re: /\bconcentrations?\b/i },
  { id: 'kw', term: '$K_w$', gloss: 'the ion-product constant for water: $[\\ce{H3O+}][\\ce{OH-}] = 1.0 \\times 10^{-14}$ at $25\\,^{\\circ}\\text{C}$', quest: 'q1-handover', stage: 6, re: /\bKw\b|K_w/ },
  { id: 'lewis', term: 'Lewis acid and base', gloss: 'an electron-pair acceptor (acid) and electron-pair donor (base)', quest: 'q1-handover', stage: 7, re: /\bLewis\b/i },
  { id: 'dilution', term: 'dilution', gloss: 'adding water, which lowers the concentration', quest: 'q2-scale', stage: 1, re: /\bdilut(ion|ed|e|ing)\b/i },
  { id: 'ph', term: 'pH', gloss: 'a number for how acidic a solution is: the negative logarithm of the hydronium concentration', quest: 'q2-scale', stage: 1, re: /\bpH\b/ },
  { id: 'poh', term: 'pOH', gloss: 'the same scale for hydroxide: the negative logarithm of the hydroxide concentration', quest: 'q2-scale', stage: 4, re: /\bpOH\b/ },
  { id: 'neutral', term: 'neutral', gloss: 'a solution with equal concentrations of $\\ce{H3O+}$ and $\\ce{OH-}$ ($\\text{pH} = \\text{pOH}$)', quest: 'q2-scale', stage: 7, re: /\bneutral\b/i },
  { id: 'ionize', term: 'ionize', gloss: 'donate a proton to water (an acid) or accept one from water (a base), forming ions', quest: 'q3-weak', stage: 2, re: /\bioniz(e|es|ed|ing|ation)\b/i },
  { id: 'strong-weak', term: 'strong and weak', gloss: 'a strong acid donates nearly all its protons; a weak acid donates only a small fraction', quest: 'q3-weak', stage: 2, re: /\b(weak|strong|strongest|weakest)\b/i },
  { id: 'percent-ionization', term: 'percent ionization', gloss: 'the share of starting acid molecules that donated a proton, as a percent', quest: 'q3-weak', stage: 3, re: /\bpercent ionization\b/i },
  { id: 'ka', term: '$K_a$', gloss: 'the acid dissociation constant: how far an acid ionizes, as a fixed ratio of products to reactant', quest: 'q3-weak', stage: 5, re: /\bKa\b|K_a/ },
  { id: 'kb', term: '$K_b$', gloss: 'the base dissociation constant: how far a weak base takes a proton from water', quest: 'q3-weak', stage: 7, re: /\bKb\b|K_b/ },
  { id: 'electronegativity', term: 'electronegativity', gloss: 'how strongly an atom pulls on the electrons it shares', quest: 'q4-structure', stage: 3, recap: 'Ligar', re: /\belectronegativ/i },
  { id: 'resonance', term: 'resonance', gloss: 'sharing a negative charge across two or more atoms, stabilizing the conjugate base', quest: 'q4-structure', stage: 5, recap: 'Ligar', re: /\bresonance\b/i },
  { id: 'neutralization', term: 'neutralization', gloss: 'an acid and a base reacting until neither is left over', quest: 'q5-salts', stage: 1, re: /\bneutrali[sz]/i },
  { id: 'salt', term: 'salt', gloss: 'an ionic compound made of the positive ion of a base and the negative ion of an acid', quest: 'q5-salts', stage: 3, re: /\bsalts?\b/i },
  { id: 'salt-hydrolysis', term: 'salt hydrolysis', gloss: 'a dissolved salt ion reacting with water to shift the pH', quest: 'q5-salts', stage: 3, re: /\bsalt hydrolysis\b/i },
  { id: 'titration', term: 'titration', gloss: 'adding a solution of known concentration, a little at a time, until a reaction is just complete', quest: 'q9-titrate', stage: 2, re: /\btitrat/i },
  { id: 'burette', term: 'burette', gloss: 'a tall glass tube marked in milliliters for adding a measured volume of solution', quest: 'q9-titrate', stage: 2, re: /\bburettes?\b/i },
  { id: 'indicator', term: 'indicator', gloss: 'a dye that changes color when its molecules lose or gain a proton ($\\ce{H+}$)', quest: 'q9-titrate', stage: 2, re: /\b(indicator|dye)s?\b/i },
  { id: 'equivalence', term: 'equivalence point', gloss: 'the moment the added base has exactly used up the acid', quest: 'q9-titrate', stage: 3, re: /\bequivalence point\b/i },
  { id: 'endpoint', term: 'endpoint', gloss: 'the point in a titration where the indicator changes color', quest: 'q9-titrate', stage: 7, re: /\bendpoint\b/i },
  { id: 'pka', term: '$\\text{p}K_a$', gloss: 'the negative logarithm of $K_a$; the pH where half the acid is ionized', quest: 'q6-titrate', stage: 4, re: /\bpKa\b|p\}K_a/ },
  { id: 'half-equivalence', term: 'half-equivalence point', gloss: 'the point where half the acid has been neutralized, so $\\text{pH} = \\text{p}K_a$', quest: 'q6-titrate', stage: 4, re: /\bhalf-equivalence/i },
  { id: 'polyprotic', term: 'polyprotic', gloss: 'an acid with more than one proton ($\\ce{H+}$) to donate, one step at a time', quest: 'q6-titrate', stage: 8, re: /\bpolyprotic\b/i },
  { id: 'buffer', term: 'buffer', gloss: 'a mixture of a weak acid and its conjugate base that keeps the pH almost steady', quest: 'q7-buffer', stage: 1, re: /\bbuffers?\b/i },
  { id: 'le-chatelier', term: 'Le Chatelier’s principle', gloss: 'disturbing an equilibrium shifts it in the direction that uses up the change', quest: 'q7-buffer', stage: 2, recap: 'Teeter', re: /\bLe Chatelier/i },
  { id: 'henderson-hasselbalch', term: 'Henderson–Hasselbalch', gloss: 'the buffer equation $\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$', quest: 'q7-buffer', stage: 5, re: /\bHenderson.Hasselbalch\b/i },
  { id: 'protonated', term: 'protonated', gloss: 'holding its proton ($\\ce{HA}$); losing the proton gives the deprotonated form ($\\ce{A-}$)', quest: 'q8-capacity', stage: 2, re: /\b(de)?protonated\b/i },
  { id: 'buffer-capacity', term: 'buffer capacity', gloss: 'how much added acid or base a buffer can absorb before its pH shifts sharply', quest: 'q8-capacity', stage: 5, re: /\bbuffer capacity\b/i },
  { id: 'ligand', term: 'ligand', gloss: 'a molecule or ion that gives a lone pair to a metal ion and holds on to it', quest: 'q11-solids', stage: 5, recap: 'Teeter', re: /\bligands?\b/i }
];

/** Words that must not stand in for a glossary term inside Verdigris's play text (`verify:teaching`). Story and bosses are exempt. */
export const BANNED = [
  { re: /\brigs?\b/i, use: 'expression board', why: 'fiction name' },
  { re: /\btiles?\b/i, use: 'card', why: 'fiction name' },
  { re: /\bchips?\b/i, use: 'formula card', why: 'fiction name' },
  { re: /\blens\b/i, use: 'counter', why: 'fiction name' },
  { re: /\bstrengths?\b/i, use: 'concentration (or strong/weak)', why: 'two meanings in one word', skip: /acid strength|What Sets Strength|whose strength/ },
  { re: /\b(push|pushes|knock|knocks|squeeze)\b/i, use: 'real term', why: 'vague word' },
  { re: /\bcrates?\b|\bdrums?\b|\bholders?\b|\bslates?\b|\bjars?\b/i, use: 'a real lab name', why: 'fiction name' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' },
  { re: /\b(?:a|an|one|two|three|four|five|six|each|every|first|second|third|another|same|extra|more|fewer|single|next|last|half|full|per|the|\d+)\s+pours?\b|\bpours\b(?!\s+(?:into|out|through|in|down|over|onto|again|three|four|two|a|the|each))/i, use: 'addition / aliquot / volume (never "pour" as a noun)', why: 'pour used as a noun' }
];

/** What each stage assumes the student can do, and the primer (`engine/primers.js`) that teaches it. Keyed `<quest>:<stage number>`. */
export const NEEDS = {
  'q1-handover:1': ['ions'],
  'q1-handover:6': ['tens'],
  'q2-scale:1': ['tens'],
  'q2-scale:2': ['tens', 'log'],
  'q2-scale:3': ['log'],
  'q2-scale:5': ['log'],
  'q2-scale:8': ['log'],
  'q3-weak:3': ['log', 'ratio'],
  'q3-weak:4': ['ratio'],
  'q3-weak:5': ['log', 'ratio'],
  'q3-weak:7': ['ratio'],
  'q3-weak:8': ['tens'],
  'q5-salts:7': ['amount', 'log'],
  'q5-salts:8': ['log', 'ratio'],
  'q9-titrate:1': ['amount'],
  'q9-titrate:4': ['amount', 'ratio'],
  'q9-titrate:5': ['amount', 'ratio'],
  'q6-titrate:4': ['log'],
  'q6-titrate:10': ['log'],
  'q7-buffer:5': ['log', 'ratio'],
  'q7-buffer:6': ['log', 'ratio'],
  'q8-capacity:6': ['amount']
};
