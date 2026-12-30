/**
 * Unit 5 · Bench 7 — Free Energy (q7-gibbs)
 *
 * The turbine hall's control room, on the heat kit (`table/kits/heat.js`). Seven stages:
 *   1  PREDICT: a cold-pack salt absorbs heat as it dissolves — will it dissolve on its own at room temperature?
 *   2  INTRODUCE G: what spontaneity, TΔS, and Gibbs free energy (ΔG = ΔH − TΔS) mean
 *   3  TEST: slide the temperature dial to see where TΔS catches up to ΔH for the cold-pack salt
 *   4  SORT: the four ΔH / ΔS sign combinations (visual ΔG vs T curves)
 *   5  CALCULATE: compute ΔG for N₂ + 3 H₂ → 2 NH₃ at 298 K (ensuring consistent kJ units)
 *   6  CROSSING: find the melting point of ice from ΔH and ΔS
 *   7  FORMATION: compute ΔG° from ΔGf° values (because G is a state function, just like H)
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  heatTable, eqn, note, leadFixture, rxnFixture, gCard, plotFixture, gibbsBarsFixture, plaqueFixture, waysFixture, stackFixture,
  whereIs, plotRead, plotAt, stackRead, gibbsFreeEnergy, crossingTemperature, fixed, FORMATION_TABLE
} from '../../table/kits/heat.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bspontaneous\b/i, introducedAt: 2 },
  { term: /\bfree energy\b/i, introducedAt: 2 },
  { term: /\bcoupled\b/i, introducedAt: 8 }
];

/** Heat, state functions, and entropy are earned in the benches before this one. */
export const BUILDS_ON = ['unit05/q3-enthalpy', 'unit05/q5-hess', 'unit05/q6-entropy'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const QUEST_KEY = 'unit05/q7-gibbs';
const GUESS_LABEL = { on: '"It dissolves on its own"', off: '"It stays solid"', warm: '"Only if heated"' };

// Stage 3: ammonium nitrate dissolving absorbs 25.7 kJ/mol and gains 108 J/(mol·K) of entropy.
const SALT = { dH: 25.7, dS: 108, Ts: [150, 200, 238, 298, 350] };
const T_SALT = crossingTemperature(25.7, 108);
// Stage 5: ammonia synthesis releases 92 kJ and loses 199 J/(mol·K); ΔG at 298 K is -32.7 kJ.
const HABER = { dH: -92, dS: -199, T: 298 };
const HABER_DG = gibbsFreeEnergy(HABER.dH, HABER.dS, HABER.T);
// Stage 6: melting ice absorbs 6.01 kJ/mol and gains 22.0 J/(mol·K).
const ICE = { dH: 6.01, dS: 22.0, Ts: [250, 260, 270, 280, 300] };
const T_ICE = crossingTemperature(ICE.dH, ICE.dS);
// Stage 7: CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l), ΔG°rxn = ΣΔGf°(products) - ΣΔGf°(reactants).
const DGF = id => FORMATION_TABLE[id].dGf;
/** Symbols for the math explainers of stages 5 and 7 (`ui/math-explainer.js`). */
const G_KEY = [['\\Delta G', 'free energy change, in kJ'], ['\\Delta H', 'enthalpy change, in kJ'], ['T', 'temperature, in K'], ['\\Delta S', 'entropy change, in J/K']];
const GF_KEY = [['\\Delta G^\\circ_f', 'free energy to form one mole from its elements, in kJ/mol']];
const GF_DG = DGF('CO2(g)') + 2 * DGF('H2O(l)') - (DGF('CH4(g)') + 2 * DGF('O2(g)'));
// Stage 8: coupled reactions (CED 9.6) using Fe2O3(s), CO(g), CO2(g), C(graphite).
const FE2O3_SPLIT_DG = -DGF('Fe2O3(s)'); // +742.2 kJ
const CO_PAIR_DG = 3 * (DGF('CO2(g)') - DGF('CO(g)')); // -771.6 kJ
const C_PAIR_DG = 1.5 * DGF('CO2(g)'); // -591.6 kJ
const COUPLE_DG = FE2O3_SPLIT_DG + CO_PAIR_DG; // -29.4 kJ

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'A Pack That Chills',
    choice: { slot: 'guess', options: ['on', 'off', 'warm'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Releasing heat ($\\Delta H < 0$) and gaining entropy ($\\Delta S > 0$) both favor a change. A cold-pack salt gains entropy when its ions spread out, yet absorbs heat as it dissolves.',
      parts: [
        { title: SPEAKER, body: 'Earlier benches gave two separate clues: releasing heat ($\\Delta H < 0$) lowers energy, and gaining entropy ($\\Delta S > 0$) spreads particles out.' },
        { title: SPEAKER, body: 'When this salt dissolves, those two drives disagree: heat is absorbed, yet the salt\'s charged particles (ions) spread out in the water. Predict what happens at room temperature.' }
      ]
    },
    prompt: 'Predict: Like a cold pack, this salt absorbs heat as it dissolves, so will it dissolve on its own at room temperature?',
    widget,
    table: heatTable({
      bounds: { w: 122, h: 68 },
      pieces: [
        note('on', 'It dissolves on its own', { x: 25, y: 11 }),
        note('off', 'It stays solid', { x: 71, y: 11 }),
        note('warm', 'Only if heated', { x: 96, y: 31 })
      ],
      fixtures: [leadFixture('lead', { x: 37, y: 42 }, { scene: 'salt', w: 66, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 52 }, size: { w: 44, h: 18 } }] }
    }),
    hints: [
      'Watch the solid crystal sitting in the water.',
      'Think about whether absorbing heat always stops a process from happening on its own.',
      'Consider both the heat absorbed and how much the particles spread out when dissolving.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction recorded.',
      title: 'Hypothesis Recorded',
      body: 'Your prediction for the cold-pack salt is saved. Next, see how heat and entropy combine to decide whether a process happens on its own.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's1b-intro-gibbs',
    title: 'Gibbs Free Energy and Spontaneity',
    choice: { slot: 'answer', options: ['neg', 'pos', 'zero'] },
    briefing: {
      speaker: SPEAKER,
      see: 'spontaneous-bars',
      body: 'A spontaneous change happens on its own when total entropy (system plus surroundings) rises. Gibbs free energy combines heat and entropy as $\\Delta G = \\Delta H - T\\Delta S$, with $T$ in kelvin.',
      parts: [
        { title: SPEAKER, see: 'spontaneous-bars', body: 'A spontaneous change happens on its own without continuous outside input. That happens when total entropy (the system plus its surroundings) increases.' },
        { title: SPEAKER, body: 'When heat enters a cold bath, the bath loses more entropy than a warm bath would. So temperature ($T$ in kelvin) scales how strongly $\\Delta S$ counts.' },
        { title: SPEAKER, body: 'Gibbs free energy combines both sides into one number: $\\Delta G = \\Delta H - T\\Delta S$, where $T\\Delta S$ is the entropy gain in energy units.' }
      ]
    },
    prompt: 'When $\\Delta G = \\Delta H - T\\Delta S$ is calculated for a process, which sign of $\\Delta G$ means the process is spontaneous?',
    widget,
    table: heatTable({
      bounds: { w: 128, h: 76 },
      pieces: [
        note('neg', 'Negative ($\\Delta G < 0$)', { x: 102, y: 11 }),
        note('pos', 'Positive ($\\Delta G > 0$)', { x: 102, y: 29 }),
        note('zero', 'Always zero ($\\Delta G = 0$)', { x: 102, y: 47 })
      ],
      fixtures: [
        plaqueFixture('gdef', 'Gibbs Free Energy ($G$)', { x: 39, y: 12 }, [
          '$\\Delta G = \\Delta H - T\\Delta S$'
        ], { w: 72, h: 16 }),
        waysFixture('ways', { x: 39, y: 42 }, { dH: SALT.dH, dS: SALT.dS, system: 'salt', T: 298, w: 72, h: 38, title: 'Cold-pack salt dissolving at 298 K' })
      ],
      zones: { slots: [{ id: 'answer', label: 'Spontaneous when', at: { x: 102, y: 63 }, size: { w: 44, h: 12 } }] }
    }),
    hints: [
      'Read $\\Delta G = \\Delta H - T\\Delta S$ on the plaque on the left.',
      'Releasing heat gives $\\Delta H < 0$, and gaining entropy gives $\\Delta S > 0$ (with $T$ always positive in kelvin).',
      'Test what sign those two favorable effects produce when substituted into $\\Delta H - T\\Delta S$.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'neg') return { ok: true };
      return { ok: false, msg: 'Substitute a negative $\\Delta H$ and a positive $\\Delta S$ into $\\Delta G = \\Delta H - T\\Delta S$ (with positive $T$ in kelvin) and check the sign.' };
    },
    reward: {
      log: 'Processes with $\\Delta G < 0$ are spontaneous.',
      title: 'Gibbs Free Energy ($G$)',
      body: '$\\Delta{G}=\\Delta{H}-T\\Delta{S}$ balances heat ($\\Delta{H}$) against the entropy drive ($T\\Delta{S}$). When $\\Delta{G}<0$, the process is spontaneous; when $\\Delta{G}>0$, it is not; at $\\Delta{G}=0$, the two balance.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's2-plot',
    title: 'Heat Against Entropy',
    briefing: {
      speaker: SPEAKER,
      body: 'Now test the cold-pack salt from Stage 1. Because $T\\Delta S$ grows with temperature, raising $T$ lets the entropy gain compete with the heat absorbed ($\\Delta H$).',
      parts: [
        { title: SPEAKER, body: 'Now test the cold-pack salt from Stage 1. Because $T\\Delta S$ grows with temperature, the hotter it is, the more the entropy gain matters.' },
        { title: SPEAKER, body: 'Slide the Temperature dial and compare the HEAT ($\\Delta H$) bar with the ENTROPY DRIVE ($T\\Delta S$) bar to find where the salt switches over.' }
      ]
    },
    prompt: 'At what temperature does the salt switch from staying solid to dissolving on its own?',
    widget,
    table: heatTable({
      bounds: { w: 130, h: 70 },
      fixtures: [
        plotFixture('plot', { x: 36, y: 35 }, { dH: SALT.dH, dS: SALT.dS, Ts: SALT.Ts, tempStart: 1, hideCrossing: true, hideDG: true, bars: true, words: true, title: 'Cold-pack salt in water', w: 64, h: 60 }),
        plaqueFixture('key', 'Reference', { x: 99, y: 16 }, [
          'HEAT ($\\Delta H$)   ENTROPY ($T\\Delta S$)',
          'NET ($\\Delta G = \\Delta H - T\\Delta S$)',
          '$\\text{K} = {}^\\circ\\text{C} + 273$   Below 0: spontaneous'
        ], { w: 56, h: 22 }),
        waysFixture('ways', { x: 99, y: 47 }, { dH: SALT.dH, dS: SALT.dS, system: 'salt', follows: 'plot', Ts: SALT.Ts, w: 56, h: 36 })
      ]
    }),
    hints: [
      'Slide the Temperature dial and watch the HEAT and ENTROPY bars.',
      'Notice which bar grows as temperature rises, and find where HEAT and ENTROPY are equal.',
      'The salt switches over at the temperature where the ENTROPY ($T\\Delta S$) bar matches the HEAT ($\\Delta H$) bar.'
    ],
    check(state) {
      const t = state.table;
      const r = plotRead(t, 'plot');
      if (Math.round(t.fixtures.plot.dials.temp.value) === 1) return { ok: false, notYet: true, msg: 'Slide the Temperature dial to change the temperature.' };
      if (Math.abs(r.dG) < 0.05) return { ok: true };
      return { ok: false, msg: `At ${r.T} K, HEAT ($\\Delta H$) is ${fixed(r.dH, 1, true)} kJ and ENTROPY ($T\\Delta S$) is ${fixed(r.TdS, 1, true)} kJ, giving $\\Delta G = ${fixed(r.dG, 1, true)}\\text{ kJ}$, so the salt ${r.dG > 0 ? 'stays solid' : 'already dissolves on its own'}.` };
    },
    reward: {
      log: '$\\Delta G$ reached zero at 238 K.',
      title: 'When Entropy Wins',
      body: 'Below 238 K, $\\Delta{H}$ outweighs $T\\Delta{S}$, so $\\Delta{G}$ is positive and the salt stays solid. Above 238 K (including room temperature, 298 K), $T\\Delta{S}$ outweighs $\\Delta{H}$, so dissolving is spontaneous.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-four-signs',
    title: 'The Four Cases',
    briefing: {
      speaker: SPEAKER,
      body: 'Each card plots $\\Delta G$ against temperature, with the shaded region showing where $\\Delta G < 0$ (spontaneous). Sort the four combinations of $\\Delta H$ and $\\Delta S$ by when they are spontaneous.',
      parts: [
        { title: SPEAKER, body: 'The cold-pack salt was one case where $\\Delta H$ and $\\Delta S$ opposed each other. Now sort all four possible sign combinations of $\\Delta H$ and $\\Delta S$.' },
        { title: SPEAKER, body: 'Each card plots $\\Delta G$ against temperature, with the shaded green region showing where $\\Delta G < 0$ (spontaneous).' }
      ]
    },
    prompt: 'At which temperatures is each kind of change spontaneous?',
    widget,
    table: heatTable({
      bounds: { w: 140, h: 76 },
      pieces: [
        gCard('both-help', 'Heat out, entropy increases', { x: 19, y: 16 }, { dH: -40, dS: 100 }),
        gCard('both-oppose', 'Heat in, entropy decreases', { x: 53, y: 16 }, { dH: 40, dS: -100 }),
        gCard('high-t', 'Heat in, entropy increases', { x: 87, y: 16 }, { dH: 40, dS: 100 }),
        gCard('low-t', 'Heat out, entropy decreases', { x: 121, y: 16 }, { dH: -40, dS: -100 })
      ],
      zones: {
        trays: [
          { id: 'always', label: 'At every temperature', labelBelow: true, at: { x: 19, y: 52 }, size: { w: 32, h: 26 }, cell: 31, cellH: 22 },
          { id: 'never', label: 'At no temperature', labelBelow: true, at: { x: 53, y: 52 }, size: { w: 32, h: 26 }, cell: 31, cellH: 22 },
          { id: 'high', label: 'Only when hot', labelBelow: true, at: { x: 87, y: 52 }, size: { w: 32, h: 26 }, cell: 31, cellH: 22 },
          { id: 'low', label: 'Only when cold', labelBelow: true, at: { x: 121, y: 52 }, size: { w: 32, h: 26 }, cell: 31, cellH: 22 }
        ]
      }
    }),
    hints: [
      'Look at the shaded green region under zero on each card to see where $\\Delta G < 0$.',
      'When heat is released ($\\Delta H < 0$) and entropy increases ($\\Delta S > 0$), $\\Delta G$ stays below zero at every temperature.',
      'When $\\Delta H$ and $\\Delta S$ have the same sign, the line crosses zero, with $T\\Delta S$ winning when hot and $\\Delta H$ winning when cold.'
    ],
    check(state) {
      const t = state.table;
      const want = { 'both-help': 'always', 'both-oppose': 'never', 'high-t': 'high', 'low-t': 'low' };
      if (Object.keys(want).some(k => !['always', 'never', 'high', 'low'].includes(whereIs(t, k)))) return { ok: false, notYet: true, msg: 'Sort all four cards into the trays.' };
      const wrong = Object.entries(want).find(([k, v]) => whereIs(t, k) !== v);
      if (!wrong) return { ok: true };
      const { dH, dS } = t.pieces[wrong[0]].props;
      return { ok: false, msg: `"${t.pieces[wrong[0]].label}" is in "${t.zones.trays[whereIs(t, wrong[0])].label}", yet its $\\Delta G$ is ${fixed(gibbsFreeEnergy(dH, dS, 100), 0, true)} kJ at 100 K and ${fixed(gibbsFreeEnergy(dH, dS, 600), 0, true)} kJ at 600 K.` };
    },
    reward: {
      log: 'All four $\\Delta H$ and $\\Delta S$ combinations sorted.',
      title: 'When Temperature Decides',
      body: 'If both heat and entropy favor the change ($\\Delta H < 0$, $\\Delta S > 0$), it is always spontaneous; if both oppose it, it never is. When they compete, high $T$ favors entropy while low $T$ favors heat.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-number',
    title: 'Free Energy at 298 K',
    briefing: {
      speaker: SPEAKER,
      body: 'Before subtracting $T\\Delta S$ from $\\Delta H$, convert $T\\Delta S$ from joules to kilojoules so both units match. Also remember that $\\Delta G < 0$ means a reaction can occur on its own, not how fast it happens.',
      parts: [
        { title: SPEAKER, body: 'Now calculate $\\Delta G$ for making ammonia ($\\ce{N2 + 3 H2 -> 2 NH3}$), where $\\Delta H$ is negative and $\\Delta S$ is negative.' },
        { title: SPEAKER, body: 'Check the units first: $\\Delta H$ is in kJ while $\\Delta S$ is in J/K for the equation as written, so divide $T\\Delta S$ by 1,000 to convert to kJ before subtracting.' },
        { title: SPEAKER, body: 'One limit to know: $\\Delta G < 0$ says a reaction can happen on its own, not how fast. Without heat or a catalyst (something that speeds a reaction up), ammonia forms too slowly to see at room temperature.' }
      ],
      worked: {
        find: '$\\Delta G$ at 400 K for a reaction with $\\Delta H = +50\\text{ kJ}$ and $\\Delta S = +100\\text{ J/K}$',
        key: G_KEY,
        steps: [
          { tex: '\\Delta G = \\Delta H - T\\Delta S', say: 'Start from the rule that links free energy to enthalpy and entropy.' },
          { tex: 'T\\Delta S = (\\hl{400\\text{ K}})(\\hl{100\\text{ J/K}}) = \\hl{40{,}000\\text{ J}}', say: 'Work out $T\\Delta S$ on its own first. Kelvin cancels, leaving joules.' },
          { tex: '40{,}000\\text{ J} = \\hl{40\\text{ kJ}}', say: '$\\Delta H$ is in kJ, and joules cannot be subtracted from kilojoules, so divide by 1000.' },
          { tex: '\\Delta G = \\hl{50\\text{ kJ}} - \\hl{40\\text{ kJ}} = \\hl{+10\\text{ kJ}}', say: 'Both are in kJ now, so subtract. A positive $\\Delta G$ means it is not spontaneous at 400 K.' }
        ]
      }
    },
    prompt: 'What is the free energy change ($\\Delta G$) of this reaction at 298 K?',
    entry: { id: 'dg', label: '$\\Delta G$ at 298 K', unit: 'kJ' },
    widget,
    table: heatTable({
      bounds: { w: 122, h: 66 },
      fixtures: [
        plaqueFixture('facts', '$\\ce{N2 + 3 H2 -> 2 NH3}$', { x: 33, y: 33 }, [
          '$\\Delta H = -92\\text{ kJ}$',
          '$\\Delta S = -199\\text{ J/(mol}\\cdot\\text{K)}$',
          '$T = 298\\text{ K}$'
        ], { w: 58, h: 48 }),
        rxnFixture('atoms', { x: 92, y: 33 }, { lhs: [[1, 'N₂'], [3, 'H₂']], rhs: [[2, 'NH₃']], dH: -92, w: 52, h: 48 })
      ]
    }),
    hints: [
      'Read $\\Delta H$, $\\Delta S$, and temperature on the reference plate, and make sure $T\\Delta S$ is in kJ to match $\\Delta H$.',
      'Because $\\Delta S$ is negative here, $T\\Delta S$ is also negative.',
      'Subtracting a negative $T\\Delta S$ from $\\Delta H$ makes $\\Delta G$ less negative than $\\Delta H$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'dg');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Enter your calculated $\\Delta G$ in kJ.' };
      if (Math.abs(v - HABER_DG) <= 0.6) return { ok: true };
      if (Math.abs(v - (HABER.dH + (HABER.T * HABER.dS) / 1000)) <= 2) return { ok: false, msg: 'That value is lower than $\\Delta H$, but $\\Delta S$ is negative, so losing entropy cannot make $\\Delta G$ more negative.' };
      if (Math.abs(v - HABER.dH) <= 2) return { ok: false, msg: 'That is $\\Delta H$ alone; include the $T\\Delta S$ term as well.' };
      if (Math.abs(v) > 5000) return { ok: false, msg: `That value is about ${Math.round(Math.abs(v / HABER.dH))} times larger than $\\Delta H$: remember kJ and J are different units.` };
      return { ok: false, msg: `Getting ${fixed(v, 1)} kJ would require $T\\Delta S$ to be ${fixed(HABER.dH - v, 1)} kJ, which does not match 298 K times $\\Delta S$.` };
    },
    reward: {
      log: '$\\Delta G$ at 298 K is $-32.7\\text{ kJ}$.',
      title: '$\\Delta G$ From $\\Delta H$ and $\\Delta S$',
      body: '$\\Delta G = -32.7\\text{ kJ}$. Because $\\Delta G$ is negative, the reaction is spontaneous at 298 K.',
      math: {
        find: '$\\Delta G$ at 298 K for $\\Delta H = -92\\text{ kJ}$ and $\\Delta S = -199\\text{ J/K}$',
        key: G_KEY,
        steps: [
          { tex: '\\Delta G = \\Delta H - T\\Delta S', say: 'Same rule as the example.' },
          { tex: 'T\\Delta S = (\\hl{298\\text{ K}})(\\hl{-199\\text{ J/K}}) = \\hl{-59{,}302\\text{ J}}', say: 'Work out $T\\Delta S$ first, keeping the minus sign of $\\Delta S$.' },
          { tex: '-59{,}302\\text{ J} \\approx \\hl{-59.3\\text{ kJ}}', say: 'Divide by 1000 so it is in kJ, like $\\Delta H$.' },
          { tex: '\\Delta G = \\hl{-92} - (\\hl{-59.3})\\text{ kJ}', say: 'Put both into the rule. Keep the brackets: you are subtracting a negative number.' },
          { tex: '\\Delta G = -92 \\hl{+ 59.3} = \\hl{-32.7\\text{ kJ}}', say: 'Subtracting a negative number is the same as adding it.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-ice',
    title: 'Where Ice Starts to Melt',
    briefing: {
      speaker: SPEAKER,
      body: 'At the crossover temperature where a change starts on its own, $\\Delta G = 0$, so $\\Delta H = T\\Delta S$ and $T = \\frac{\\Delta H}{\\Delta S}$. Keep both energy terms in the same units (joules or kilojoules).',
      parts: [
        { title: SPEAKER, body: 'In Stage 5, you found $\\Delta G$ at one temperature. Now find the crossover temperature where $\\Delta G$ switches sign and ice begins to melt.' },
        { title: SPEAKER, body: 'Setting $\\Delta G = 0$ in $\\Delta G = \\Delta H - T\\Delta S$ gives $\\Delta H = T\\Delta S$, so $T = \\frac{\\Delta H}{\\Delta S}$. Convert $\\Delta H$ to joules first so it matches $\\Delta S$, as in this wax example.' }
      ],
      worked: {
        find: 'the melting point of a wax with $\\Delta H = +10.0\\text{ kJ}$ and $\\Delta S = +30.0\\text{ J/K}$',
        key: [['\\Delta H', 'enthalpy change, in J'], ['\\Delta S', 'entropy change, in J/K'], ['T', 'crossover temperature, in K']],
        steps: [
          { tex: '\\Delta H = +10.0\\text{ kJ} = 10{,}000\\text{ J}', say: 'Multiply by 1,000 so $\\Delta H$ is in joules like $\\Delta S$.' },
          { tex: '\\Delta H - T\\Delta S = 0 \\implies \\hl{T = \\frac{\\Delta H}{\\Delta S}}', say: 'At the crossover point $\\Delta G = 0$, so rearrange to solve for $T$.' },
          { tex: 'T = \\frac{\\hl{10{,}000\\text{ J}}}{\\hl{30.0\\text{ J/K}}} \\approx \\hl{333\\text{ K}}', say: 'Divide. Joules cancel, leaving kelvin.' }
        ]
      }
    },
    prompt: 'Using its $\\Delta H$ and $\\Delta S$, at what temperature in kelvin does ice start to melt?',
    entry: { id: 'T', label: 'Ice starts to melt at', unit: 'K' },
    widget,
    table: heatTable({
      bounds: { w: 130, h: 70 },
      fixtures: [
        plotFixture('plot', { x: 36, y: 35 }, { dH: ICE.dH, dS: ICE.dS, Ts: ICE.Ts, tempStart: 1, hideCrossing: true, title: 'Melting ice', w: 64, h: 60 }),
        plaqueFixture('facts', 'Reference', { x: 99, y: 16 }, ['$\\Delta H = +6.01\\text{ kJ}$', '$\\Delta S = +22.0\\text{ J/(mol}\\cdot\\text{K)}$', '1 kJ = 1,000 J'], { w: 56, h: 22 }),
        waysFixture('ways', { x: 99, y: 47 }, { dH: ICE.dH, dS: ICE.dS, system: 'ice', follows: 'plot', Ts: ICE.Ts, w: 56, h: 36 })
      ]
    }),
    hints: [
      'Slide the Temperature dial to find the two temperatures where $\\Delta G$ switches from positive to negative.',
      'Ice starts to melt at the exact temperature between them where $\\Delta G$ equals zero.',
      'At that crossing temperature, $\\Delta H$ and $T\\Delta S$ are equal once both are in the same units.'
    ],
    check(state) {
      const t = state.table;
      if (Math.round(t.fixtures.plot.dials.temp.value) === 1) return { ok: false, notYet: true, msg: 'Slide the Temperature dial first to inspect the $\\Delta G$ plot.' };
      const v = entryNumber(t, 'T');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the temperature in kelvin.' };
      if (Math.abs(v - T_ICE) <= 2) return { ok: true };
      return { ok: false, msg: `At ${v} K, $T\\Delta S$ is ${fixed((v * ICE.dS) / 1000, 2, true)} kJ and $\\Delta H$ is $+6.01\\text{ kJ}$, giving $\\Delta G = ${fixed(gibbsFreeEnergy(ICE.dH, ICE.dS, v), 2, true)}\\text{ kJ}$.` };
    },
    reward: {
      log: '$\\Delta G$ crossed zero at 273 K, the melting point of ice.',
      title: 'The Melting Point',
      body: '$\\Delta G$ equals zero where $\\Delta H = T\\Delta S$, so $T = \\frac{6{,}010}{22.0} = 273\\text{ K}$ (0 °C). Below 273 K ice stays solid; above 273 K melting is spontaneous.',
      math: {
        find: 'the melting point of ice in kelvin',
        key: [['\\Delta H', 'heat of melting, in J'], ['\\Delta S', 'entropy change, in J/K']],
        steps: [
          { tex: '\\Delta H = +6.01\\text{ kJ} = 6{,}010\\text{ J}', say: 'Convert $\\Delta H$ to joules to match $\\Delta S$.' },
          { tex: 'T = \\frac{\\Delta H}{\\Delta S} = \\frac{\\hl{6{,}010\\text{ J}}}{\\hl{22.0\\text{ J/K}}}', say: 'Set $\\Delta G = 0$ and divide $\\Delta H$ by $\\Delta S$.' },
          { tex: 'T \\approx \\hl{273\\text{ K}}', say: 'That equals 0 °C, the melting point of ice.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-formation',
    title: 'Free Energy From Formation',
    briefing: {
      speaker: SPEAKER,
      body: 'Because Gibbs free energy ($G$) is a state function like enthalpy ($H$), $\\Delta G^\\circ$ depends only on reactants and products. Use $\\Delta G^\\circ_{\\text{rxn}} = \\sum \\Delta G^\\circ_f(\\text{products}) - \\sum \\Delta G^\\circ_f(\\text{reactants})$, with standard-state elements equal to 0.',
      parts: [
        { title: SPEAKER, body: 'You can find $\\Delta G$ from $\\Delta H$ and $\\Delta S$, or skip straight to tabulated $\\Delta G^\\circ_f$ values at 298 K. Just like enthalpy in Bench 5, $G$ is a state function, so only the start and finish matter.' },
        { title: SPEAKER, body: 'So $\\Delta G^\\circ_{\\text{rxn}} = \\sum \\Delta G^\\circ_f(\\text{products}) - \\sum \\Delta G^\\circ_f(\\text{reactants})$, with $\\Delta G^\\circ_f = 0$ for elements in their standard states. Check the worked example first.' }
      ],
      worked: (() => {
        const p = 2 * DGF('CO2(g)'); const r = 2 * DGF('CO(g)') + DGF('O2(g)');
        return {
          find: '$\\Delta G^\\circ$ for $\\ce{2 CO(g) + O2(g) -> 2 CO2(g)}$ at 298 K',
          key: [['\\Delta G^\\circ_f', '$\\ce{CO}$: $-137.2$, $\\ce{CO2}$: $-394.4$, $\\ce{O2}$: $0$ kJ/mol']],
          steps: [
            { tex: '\\Delta G^\\circ = \\Delta G^\\circ_{f,\\,\\text{products}} - \\Delta G^\\circ_{f,\\,\\text{reactants}}', say: 'After minus before, counting each substance as many times as the equation says.' },
            { tex: `\\text{products} = \\hl{2} \\times (\\hl{${DGF('CO2(g)').toFixed(1)}}) = \\hl{${p.toFixed(1)}\\text{ kJ}}`, say: 'Two moles of $\\ce{CO2}$.' },
            { tex: `\\text{reactants} = \\hl{2} \\times (\\hl{${DGF('CO(g)').toFixed(1)}}) + \\hl{0} = \\hl{${r.toFixed(1)}\\text{ kJ}}`, say: 'Two moles of $\\ce{CO}$. $\\ce{O2}$ is an element in its standard state, so it counts as 0.' },
            { tex: `\\Delta G^\\circ = \\hl{${p.toFixed(1)}} - (\\hl{${r.toFixed(1)}})\\text{ kJ}`, say: 'After minus before. Keep the brackets around the negative number.' },
            { tex: `\\Delta G^\\circ = ${p.toFixed(1)} \\hl{+ ${(-r).toFixed(1)}} = \\hl{${(p - r).toFixed(1)}\\text{ kJ}}`, say: 'Subtracting a negative number is the same as adding it.' }
          ]
        };
      })()
    },
    prompt: 'What is $\\Delta G^\\circ$ at 298 K for $\\ce{CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l)}$?',
    entry: { id: 'dgf', label: '$\\Delta G^\\circ$ at 298 K', unit: 'kJ' },
    widget,
    table: heatTable({
      bounds: { w: 132, h: 70 },
      fixtures: [
        plaqueFixture('facts', 'Standard free energy of formation, $\\Delta G^\\circ_f$ (298 K)', { x: 40, y: 35 }, [
          `$\\ce{CH4(g)}$: ${DGF('CH4(g)')} kJ/mol`,
          `$\\ce{O2(g)}$: ${DGF('O2(g)')} kJ/mol (standard state)`,
          `$\\ce{CO2(g)}$: ${DGF('CO2(g)')} kJ/mol`,
          `$\\ce{H2O(l)}$: ${DGF('H2O(l)')} kJ/mol`
        ], { w: 72, h: 48 }),
        rxnFixture('atoms', { x: 104, y: 35 }, { lhs: [[1, 'CH₄'], [2, 'O₂']], rhs: [[1, 'CO₂'], [2, 'H₂O']], dH: -890, w: 48, h: 52 })
      ]
    }),
    hints: [
      'Read the $\\Delta G^\\circ_f$ value for each substance on the reference plate.',
      'Multiply each $\\Delta G^\\circ_f$ by its coefficient in the equation, noting that $\\ce{O2(g)}$ is 0.',
      'Subtract the reactant total from the product total, keeping track of negative signs.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'dgf');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Enter $\\Delta G^\\circ$ at 298 K in kJ.' };
      if (Math.abs(v - GF_DG) <= 1.0) return { ok: true };
      if (Math.abs(v + GF_DG) <= 1.0) return { ok: false, msg: 'The sign is reversed: check that you subtracted reactants from products.' };
      if (Math.abs(v - (DGF('CO2(g)') + DGF('H2O(l)') - DGF('CH4(g)'))) <= 1.0) return { ok: false, msg: 'That uses only 1 mol of $\\ce{H2O(l)}$, but the equation produces 2 mol.' };
      return { ok: false, msg: `${fixed(v, 1)} kJ does not match $\\sum \\Delta G^\\circ_f(\\text{products}) - \\sum \\Delta G^\\circ_f(\\text{reactants})$ for this equation.` };
    },
    reward: {
      log: '$\\Delta G^\\circ$ is $-818.1\\text{ kJ}$.',
      title: '$\\Delta G^\\circ$ From Formation Values',
      body: '$\\Delta G^\\circ = -818.1\\text{ kJ}$. Because $G$ is a state function, formation tables give $\\Delta G^\\circ$ directly.',
      math: (() => {
        const p = DGF('CO2(g)') + 2 * DGF('H2O(l)'); const r = DGF('CH4(g)') + 2 * DGF('O2(g)');
        return {
          find: '$\\Delta G^\\circ$ for $\\ce{CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(l)}$ at 298 K',
          key: GF_KEY,
          steps: [
            { tex: '\\Delta G^\\circ = \\Delta G^\\circ_{f,\\,\\text{products}} - \\Delta G^\\circ_{f,\\,\\text{reactants}}', say: 'After minus before, as in the example.' },
            { tex: `\\text{products} = \\hl{${DGF('CO2(g)').toFixed(1)}} + \\hl{2} \\times (\\hl{${DGF('H2O(l)').toFixed(1)}}) = \\hl{${p.toFixed(1)}\\text{ kJ}}`, say: 'One mole of $\\ce{CO2}$ and two moles of liquid water. Multiply first, then add.' },
            { tex: `\\text{reactants} = \\hl{${DGF('CH4(g)').toFixed(1)}} + \\hl{0} = \\hl{${r.toFixed(1)}\\text{ kJ}}`, say: 'One mole of $\\ce{CH4}$. $\\ce{O2}$ is an element in its standard state, so it counts as 0.' },
            { tex: `\\Delta G^\\circ = \\hl{${p.toFixed(1)}} - (\\hl{${r.toFixed(1)}})\\text{ kJ}`, say: 'After minus before.' },
            { tex: `\\Delta G^\\circ = ${p.toFixed(1)} \\hl{+ ${(-r).toFixed(1)}} = \\hl{${(p - r).toFixed(1)}\\text{ kJ}}`, say: 'Subtracting a negative number is the same as adding it.' }
          ]
        };
      })()
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-couple',
    title: 'Coupling Reactions',
    briefing: {
      speaker: SPEAKER,
      body: 'Because $G$ is a state function, two coupled reactions that share an intermediate add their $\\Delta G^\\circ$ values. Pairing a non-spontaneous step ($\\Delta G^\\circ > 0$) with a spontaneous one can make the combined $\\Delta G^\\circ$ negative.',
      parts: [
        { title: SPEAKER, body: 'What if a reaction you need is non-spontaneous ($\\Delta G^\\circ > 0$), like splitting iron oxide ($\\ce{Fe2O3}$) into iron and oxygen gas ($\\ce{O2}$, $+742.2\\text{ kJ}$)? Alone, it will not run at room temperature.' },
        { title: SPEAKER, body: 'Because $G$ is a state function (just like Hess\'s law in Bench 5), coupled reactions that share an intermediate add their $\\Delta G^\\circ$ values. Stack the splitting step with a partner that cancels $\\ce{O2(g)}$ and makes the total $\\Delta G^\\circ$ negative.' }
      ]
    },
    prompt: 'Which partner step, coupled with splitting $\\ce{Fe2O3(s)}$, cancels $\\ce{O2(g)}$ and makes the combined $\\Delta G^\\circ$ negative?',
    widget,
    table: heatTable({
      bounds: { w: 150, h: 80 },
      pieces: [
        eqn('g1', { x: 26, y: 16 }, [[1, 'Fe₂O₃(s)']], [[2, 'Fe(s)'], [1.5, 'O₂(g)']], FE2O3_SPLIT_DG, { symbol: 'ΔG' }),
        eqn('g2', { x: 26, y: 38 }, [[3, 'CO(g)'], [1.5, 'O₂(g)']], [[3, 'CO₂(g)']], CO_PAIR_DG, { symbol: 'ΔG' }),
        eqn('g3', { x: 26, y: 60 }, [[1.5, 'C(s)'], [1.5, 'O₂(g)']], [[1.5, 'CO₂(g)']], C_PAIR_DG, { symbol: 'ΔG' })
      ],
      fixtures: [
        stackFixture('coupled', { x: 127, y: 40 }, {
          tray: 'stack',
          target: { lhs: [[1, 'Fe₂O₃(s)'], [3, 'CO(g)']], rhs: [[2, 'Fe(s)'], [3, 'CO₂(g)']] },
          hideTarget: true,
          hideSum: false,
          symbol: 'ΔG',
          title: '',
          w: 44,
          h: 68,
          ladder: { lo: -850, hi: 850 }
        })
      ],
      zones: {
        trays: [{ id: 'stack', label: '', at: { x: 78, y: 40 }, size: { w: 50, h: 68 }, cell: 48, cellH: 13 }]
      }
    }),
    hints: [
      'Place the $\\ce{Fe2O3(s)}$ splitting card in the stack, then try each of the other two cards beside it.',
      'Watch both the canceled $\\ce{O2(g)}$ and the combined $\\Delta G$ readout at the bottom of the stack.',
      'The pair works only when $\\ce{O2(g)}$ cancels out and the combined $\\Delta G$ falls below zero.'
    ],
    check(state) {
      const r = stackRead(state.table, 'coupled');
      if (r.empty) return { ok: false, notYet: true, msg: 'Add cards to the stack first.' };
      if (r.cards.length < 2) return { ok: false, notYet: true, msg: 'Add a partner step to couple with splitting $\\ce{Fe2O3(s)}$.' };
      if (r.matches) return { ok: true };
      const o2Left = Math.abs(r.net['O₂(g)'] || 0);
      if (o2Left < 1e-6 && r.dH > 0) return { ok: false, msg: `Those steps cancel $\\ce{O2(g)}$, but their combined $\\Delta G^\\circ$ is $+${fixed(r.dH, 1)}\\text{ kJ}$, still positive.` };
      return { ok: false, msg: 'Make sure your stack splits $\\ce{Fe2O3(s)}$, cancels $\\ce{O2(g)}$, and gives a negative combined $\\Delta G^\\circ$.' };
    },
    reward: {
      log: 'Coupling the two steps made the net $\\Delta G^\\circ$ negative.',
      title: 'Coupled Reactions',
      body: 'Adding the $\\ce{CO}$ step drops the combined $\\Delta G^\\circ$ to $-29.4\\text{ kJ}$. Coupled reactions drive non-spontaneous changes in furnaces and living cells alike.',
      math: {
        find: 'the combined $\\Delta G^\\circ$ of the coupled iron-ore reaction',
        key: [['\\Delta G^\\circ', 'standard free energy change, in kJ']],
        steps: [
          { tex: '\\text{split } \\ce{Fe2O3}: +742.2\\text{ kJ}', say: 'Splitting iron oxide alone has a positive $\\Delta G^\\circ$ and will not run.' },
          { tex: '\\text{partner step}: \\hl{-771.6\\text{ kJ}}', say: 'Reacting $\\ce{3 CO}$ with the $\\ce{1.5 O2}$ releases far more free energy.' },
          { tex: '\\Delta G^\\circ_{\\text{net}} = \\hl{+742.2 + (-771.6) = -29.4\\text{ kJ}}', say: 'The shared $\\ce{O2(g)}$ cancels and the combined $\\Delta G^\\circ$ is negative.' }
        ]
      }
    }
  }
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'A change is spontaneous when its Gibbs free energy change ($\\Delta G = \\Delta H - T\\Delta S$) is negative. Releasing heat and gaining entropy both lower $\\Delta G$; when they oppose each other, temperature decides because $T\\Delta S$ grows as temperature rises.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const sort = spec => Object.entries(spec).map(([id, tray]) => put(id, `tray:${tray}`));

export const SOLUTIONS = [
  [put('on', 'slot:guess')],
  [put('neg', 'slot:answer')],
  [dial('plot', 'temp', 3)],
  [...sort({ 'both-help': 'always', 'both-oppose': 'never', 'high-t': 'high', 'low-t': 'low' })],
  [{ type: { entry: 'dg', value: '-32.7' } }],
  [dial('plot', 'temp', 3), { type: { entry: 'T', value: '273' } }],
  [{ type: { entry: 'dgf', value: '-818.1' } }],
  [put('g1', 'tray:stack'), put('g2', 'tray:stack')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('pos', 'slot:answer')],
  [dial('plot', 'temp', 4)],
  [...sort({ 'both-help': 'always', 'both-oppose': 'never', 'high-t': 'low', 'low-t': 'high' })],
  [{ type: { entry: 'dg', value: '59210' } }],
  [dial('plot', 'temp', 5), { type: { entry: 'T', value: '303' } }],
  [{ type: { entry: 'dgf', value: '818.1' } }],
  [put('g1', 'tray:stack'), put('g3', 'tray:stack')]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad(r) {
      if (r.index === 2) {
        const g = recall(QUEST_KEY);
        if (g && GUESS_LABEL[g]) r.frame.note(`You predicted: ${GUESS_LABEL[g]}. Test it on the plot.`);
      }
    }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { SALT, T_SALT, ICE, T_ICE, HABER, HABER_DG, GF_DG, FE2O3_SPLIT_DG, CO_PAIR_DG, C_PAIR_DG, COUPLE_DG };
export { plotRead, plotAt, stackRead };
