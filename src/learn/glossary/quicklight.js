/**
 * glossary/quicklight.js — the words of Quicklight (Unit 11, kinetics): one term per concept, a one-clause gloss, and the stage where
 * it is first used (`quest`, `stage` 1-based). Prompts, hints, misses, rewards, captions, the Tour and the bank use these terms and no
 * banned synonym of them.
 */

export const QUESTS = ['q1-watch', 'q2-law', 'q3-time', 'q4-collide', 'q5-steps', 'q6-shortcut', 'q7-orders', 'q8-steady', 'q9-paths', 'boss-flare'];

export const TERMS = [
  { id: 'concentration', term: 'concentration', gloss: 'how many moles of a substance are dissolved in each liter, written $[\\ce{A}]$ in $\\text{mol}/\\text{L}$', quest: 'q1-watch', stage: 2, re: /\bconcentrations?\b/i },
  { id: 'reaction-rate', term: 'reaction rate', gloss: 'how fast the concentration of a reactant or product changes each second', quest: 'q1-watch', stage: 2, re: /\breaction rates?\b/i },
  { id: 'initial-rate', term: 'initial rate', gloss: 'the reaction speed at the very start, before any reactant is used up', quest: 'q2-law', stage: 1, re: /\binitial rates?\b/i },
  { id: 'rate-law', term: 'rate law', gloss: 'an equation linking reaction rate to each reactant\'s concentration raised to its order, times a constant $k$', quest: 'q2-law', stage: 3, re: /\brate laws?\b/i },
  { id: 'order', term: 'order', gloss: 'the exponent on a reactant\'s concentration in the rate law, found by experiment', quest: 'q2-law', stage: 3, re: /\borders?\b/i },
  { id: 'rate-constant', term: 'rate constant', gloss: 'the constant $k$ in a rate law at a fixed temperature', quest: 'q2-law', stage: 3, re: /\brate constants?\b/i },
  { id: 'half-life', term: 'half-life', gloss: 'the time it takes for half of the remaining reactant to be used up', quest: 'q3-time', stage: 1, re: /\bhalf-li(fe|ves)\b/i },
  { id: 'first-order', term: 'first order', gloss: 'a reaction whose rate scales directly with $[\\ce{A}]$ and whose $\\ln[\\ce{A}]$ vs time plot is straight', quest: 'q3-time', stage: 3, re: /\bfirst[- ]order\b/i },
  { id: 'zero-order', term: 'zero order', gloss: 'a reaction whose rate stays constant as reactant is used up and whose $[\\ce{A}]$ vs time plot is straight', quest: 'q3-time', stage: 5, re: /\bzero[- ]order\b/i },
  { id: 'second-order', term: 'second order', gloss: 'a reaction whose rate scales with $[\\ce{A}]^2$ and whose $\\frac{1}{[\\ce{A}]}$ vs time plot is straight', quest: 'q3-time', stage: 5, re: /\bsecond[- ]order\b/i },
  { id: 'collision-model', term: 'collision model', gloss: 'the rule that particles react only when they collide with enough energy and the right alignment', quest: 'q4-collide', stage: 3, re: /\bcollision model\b/i },
  { id: 'kelvin', term: 'kelvin', gloss: 'the absolute temperature scale (K), where 300 K is about 27 °C', quest: 'q4-collide', stage: 4, re: /\bkelvins?\b/i },
  { id: 'activation-energy', term: 'activation energy', gloss: 'the minimum energy colliding particles need to break old bonds and react', quest: 'q4-collide', stage: 2, re: /\bactivation energ(y|ies)\b/i },
  { id: 'energy-profile', term: 'energy profile', gloss: 'a graph of energy from reactants, over the barrier, to products', quest: 'q4-collide', stage: 5, re: /\benergy profiles?\b/i },
  { id: 'transition-state', term: 'transition state', gloss: 'the high-energy peak on an energy profile, halfway between reactants and products', quest: 'q4-collide', stage: 5, re: /\btransition states?\b/i },
  { id: 'elementary-step', term: 'elementary step', gloss: 'a single collision event in a reaction mechanism', quest: 'q5-steps', stage: 1, re: /\belementary steps?\b/i },
  { id: 'mechanism', term: 'mechanism', gloss: 'the sequence of elementary steps that add up to the overall reaction', quest: 'q5-steps', stage: 1, re: /\bmechanisms?\b/i },
  { id: 'intermediate', term: 'intermediate', gloss: 'a substance made in one elementary step and used up in a later step', quest: 'q5-steps', stage: 2, re: /\bintermediates?\b/i },
  { id: 'rate-determining-step', term: 'rate-determining step', gloss: 'the slowest elementary step, which sets the speed of the whole reaction', quest: 'q5-steps', stage: 3, re: /\brate-determining steps?\b/i },
  { id: 'catalyst', term: 'catalyst', gloss: 'a substance that speeds up a reaction via a lower-energy path and comes out unchanged', quest: 'q6-shortcut', stage: 1, re: /\bcatalysts?\b/i },
  { id: 'adsorb', term: 'adsorb', gloss: 'to stick onto the outside surface of a solid catalyst instead of soaking inside', quest: 'q6-shortcut', stage: 5, re: /\badsorbs?(ed|ing)?\b/i },
  { id: 'heterogeneous-catalyst', term: 'heterogeneous catalyst', gloss: 'a catalyst in a different phase from the reactants, like a solid metal with a gas', quest: 'q6-shortcut', stage: 5, re: /\bheterogeneous catalysts?\b/i },
  { id: 'enzyme', term: 'enzyme', gloss: 'a biological catalyst, usually a protein, that binds reactants at an active site', quest: 'q6-shortcut', stage: 5, re: /\benzymes?\b/i },
  { id: 'active-site', term: 'active site', gloss: 'the binding site on an enzyme where the reacting molecule attaches and reacts', quest: 'q6-shortcut', stage: 5, re: /\bactive sites?\b/i },
  { id: 'pseudo-first-order', term: 'pseudo-first-order', gloss: 'behaving as first order because every other reactant is in such excess that its concentration stays constant', quest: 'q7-orders', stage: 4, re: /\bpseudo-first-order\b/i },
  { id: 'clock-reaction', term: 'clock reaction', gloss: 'a reaction whose color appears suddenly, once a fixed small amount of a second reactant is used up', quest: 'q7-orders', stage: 5, re: /\bclock reactions?\b/i },
  { id: 'kinetic-control', term: 'kinetic control', gloss: 'conditions where the products cannot turn back, so the one that forms fastest is the main product', quest: 'q9-paths', stage: 4, re: /\bkinetic control\b/i },
  { id: 'thermodynamic-control', term: 'thermodynamic control', gloss: 'conditions where products can turn back into reactants, so the most stable one is the main product', quest: 'q9-paths', stage: 4, re: /\bthermodynamic control\b/i },
  { id: 'frequency-factor', term: 'frequency factor', gloss: 'the number $A$ in the Arrhenius equation: how often particles collide while facing the right way', quest: 'q9-paths', stage: 7, re: /\bfrequency factors?\b/i },
  { id: 'deuterium', term: 'deuterium', gloss: 'hydrogen with one neutron, $\\ce{^{2}H}$, about twice the mass of ordinary hydrogen', quest: 'q9-paths', stage: 8, re: /\bdeuterium\b/i },
  { id: 'isotope-effect', term: 'isotope effect', gloss: 'a change in rate when an atom is swapped for a heavier isotope of the same element', quest: 'q9-paths', stage: 8, re: /\bisotope effects?\b/i },
  { id: 'steady-state', term: 'steady state', gloss: 'when an intermediate is made exactly as fast as it is used, so its concentration holds level', quest: 'q8-steady', stage: 2, re: /\bsteady states?\b/i },
  { id: 'substrate', term: 'substrate', gloss: 'the reactant that an enzyme holds and changes', quest: 'q8-steady', stage: 7, re: /\bsubstrates?\b/i },
  { id: 'michaelis-constant', term: 'Michaelis constant', gloss: '$K_M$, the concentration of substrate at which an enzyme runs at half its top speed', quest: 'q8-steady', stage: 8, re: /\bMichaelis constants?\b/i },
  { id: 'competitive-inhibitor', term: 'competitive inhibitor', gloss: 'a molecule that takes up an active site without reacting, so the substrate has to wait', quest: 'q8-steady', stage: 9, re: /\bcompetitive inhibitors?\b/i }
];

export const BANNED = [
  { re: /\bknock(s|ed)?\b/i, use: 'collision', why: 'vague word' },
  { re: /\bpush(es|ed)?\b/i, use: 'energy / concentration', why: 'vague word' },
  { re: /\broom\b/i, use: 'volume', why: 'vague word' },
  { re: /\bwants to react\b/i, use: 'has enough energy to react', why: 'anthropomorphic motive' },
  { re: /\bjars?\b/i, use: 'flask or vessel', why: 'stand-in word' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, transfer, or dispense', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' }
];

export const STORY_ALLOW = ['tower', 'manifold', 'flare'];

export const NEEDS = {
  'q1-watch:2': ['amount'],
  'q3-time:3': ['log']
};
