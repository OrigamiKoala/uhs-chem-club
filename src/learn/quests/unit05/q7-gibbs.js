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
  heatTable, note, leadFixture, rxnFixture, gCard, plotFixture, gibbsBarsFixture, plaqueFixture, waysFixture,
  whereIs, plotRead, plotAt, gibbsFreeEnergy, crossingTemperature, fixed, FORMATION_TABLE
} from '../../table/kits/heat.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bspontaneous\b/i, introducedAt: 2 },
  { term: /\bfree energy\b/i, introducedAt: 2 }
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

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'A Pack That Chills',
    choice: { slot: 'guess', options: ['on', 'off', 'warm'] },
    predict: true,
    prompt: 'Like a cold pack, this salt absorbs heat as it dissolves, so will it dissolve on its own at room temperature?',
    widget,
    table: heatTable({
      pieces: [
        note('on', 'It dissolves on its own', { x: 24, y: 16 }),
        note('off', 'It stays solid', { x: 70, y: 16 }),
        note('warm', 'Only if heated', { x: 116, y: 16 })
      ],
      fixtures: [leadFixture('lead', { x: 36, y: 44 }, { scene: 'salt', w: 62, h: 30 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 114, y: 46 }, size: { w: 48, h: 20 } }] }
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
      body: 'A spontaneous change happens on its own, without being driven from outside, and two things favour it: releasing heat ($\\Delta H < 0$) and gaining entropy ($\\Delta S > 0$). Gibbs free energy combines both as $\\Delta G = \\Delta H - T\\Delta S$, where $T\\Delta S$ is the entropy gain in energy units.'
    },
    prompt: 'When $\\Delta G = \\Delta H - T\\Delta S$ is calculated for a process, which sign of $\\Delta G$ means the process is spontaneous?',
    widget,
    table: heatTable({
      pieces: [
        note('neg', 'Negative ($\\Delta G < 0$)', { x: 112, y: 14 }),
        note('pos', 'Positive ($\\Delta G > 0$)', { x: 112, y: 31 }),
        note('zero', 'Always zero ($\\Delta G = 0$)', { x: 112, y: 48 })
      ],
      fixtures: [
        plaqueFixture('gdef', 'Gibbs Free Energy ($G$)', { x: 38, y: 10.4 }, [
          '$\\Delta G = \\Delta H - T\\Delta S$',
          'Releasing heat ($-\\Delta H$) and gaining entropy ($+\\Delta S$)',
          'both push $\\Delta G$ below zero.'
        ], { w: 68 }),
        waysFixture('ways', { x: 38, y: 33.5 }, { dH: SALT.dH, dS: SALT.dS, system: 'salt', T: 298, w: 68, h: 25, title: 'Cold-pack salt dissolving at 298 K' })
      ],
      zones: { slots: [{ id: 'answer', label: 'Spontaneous when', at: { x: 38, y: 53 }, size: { w: 48, h: 12 } }] }
    }),
    hints: [
      'Read $\\Delta G = \\Delta H - T\\Delta S$ on the plaque on the left.',
      'Releasing heat makes $\\Delta H$ negative, and gaining entropy makes $-T\\Delta S$ negative.',
      'Work out what sign each favourable effect gives $\\Delta H$ and $-T\\Delta S$, then what that does to their sum.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'neg') return { ok: true };
      return { ok: false, msg: 'Both releasing heat ($\\Delta H < 0$) and gaining entropy ($\\Delta S > 0$) make $\\Delta G = \\Delta H - T\\Delta S$ negative.' };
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
      body: '$T\\Delta S$ grows with temperature, so the hotter it is, the more weight the entropy gain carries. The two bars show the heat to absorb ($\\Delta H$) and the entropy drive ($T\\Delta S$) at the dial\'s temperature.'
    },
    prompt: 'At what temperature does the salt switch from staying solid to dissolving on its own?',
    widget,
    table: heatTable({
      fixtures: [
        plotFixture('plot', { x: 44, y: 30 }, { dH: SALT.dH, dS: SALT.dS, Ts: SALT.Ts, tempStart: 1, hideCrossing: true, hideDG: true, bars: true, words: true, title: 'Cold-pack salt in water', w: 68 }),
        plaqueFixture('key', 'Free energy balance', { x: 118, y: 15 }, [
          'HEAT ($\\Delta H$): heat absorbed',
          'ENTROPY ($T\\Delta S$): $T \\times$ entropy gained',
          'NET ($\\Delta G = \\Delta H - T\\Delta S$)',
          'Kelvin: $\\text{K} = {}^\\circ\\text{C} + 273$',
          'Below zero: spontaneous'
        ], { w: 58 }),
        waysFixture('ways', { x: 116.5, y: 47 }, { dH: SALT.dH, dS: SALT.dS, system: 'salt', follows: 'plot', Ts: SALT.Ts, w: 55, h: 32, title: 'Arrangements on both sides' })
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
      body: 'Below 238 K, $\\Delta{H}$ outweighs $T\\Delta{S}$, so $\\Delta{G}$ is positive and the salt stays solid. Above 238 K — including room temperature (298 K) — $T\\Delta{S}$ outweighs $\\Delta{H}$, making $\\Delta{G}$ negative so dissolving is spontaneous.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-four-signs',
    title: 'The Four Cases',
    briefing: {
      speaker: SPEAKER,
      body: 'Each card plots $\\Delta G$ against temperature, with the shaded region showing where $\\Delta G < 0$ (spontaneous). Sort the four combinations of heat and entropy by when they are spontaneous.'
    },
    prompt: 'At which temperatures is each kind of change spontaneous?',
    widget,
    table: heatTable({
      pieces: [
        gCard('both-help', 'Heat out, entropy increases', { x: 20, y: 14 }, { dH: -40, dS: 100 }),
        gCard('both-oppose', 'Heat in, entropy decreases', { x: 54, y: 14 }, { dH: 40, dS: -100 }),
        gCard('high-t', 'Heat in, entropy increases', { x: 88, y: 14 }, { dH: 40, dS: 100 }),
        gCard('low-t', 'Heat out, entropy decreases', { x: 122, y: 14 }, { dH: -40, dS: -100 })
      ],
      zones: {
        trays: [
          { id: 'always', label: 'At every temperature', labelBelow: true, at: { x: 20, y: 45 }, size: { w: 32, h: 22 }, cell: 31, cellH: 22 },
          { id: 'never', label: 'At no temperature', labelBelow: true, at: { x: 54, y: 45 }, size: { w: 32, h: 22 }, cell: 31, cellH: 22 },
          { id: 'high', label: 'Only when hot', labelBelow: true, at: { x: 88, y: 45 }, size: { w: 32, h: 22 }, cell: 31, cellH: 22 },
          { id: 'low', label: 'Only when cold', labelBelow: true, at: { x: 122, y: 45 }, size: { w: 32, h: 22 }, cell: 31, cellH: 22 }
        ]
      }
    }),
    hints: [
      'Look at the shaded green region under zero on each card: that shows the temperatures where $\\Delta G < 0$.',
      'When heat is released ($\\Delta H < 0$) and entropy increases ($\\Delta S > 0$), $\\Delta G$ stays below zero at every temperature.',
      'When $\\Delta H$ and $\\Delta S$ have the same sign, the line crosses zero: $T\\Delta S$ dominates at high temperatures, while $\\Delta H$ dominates at low temperatures.'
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
      body: 'Before subtracting $T\\Delta S$ from $\\Delta H$, make sure both terms are in the same units — $\\Delta H$ is in kJ while $\\Delta S$ is in $\\text{J/(mol}\\cdot\\text{K)}$, so express $T\\Delta S$ in kJ. Here is an example; your bench has a different reaction.',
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
      fixtures: [
        plaqueFixture('facts', '$\\ce{N2 + 3 H2 -> 2 NH3}$', { x: 48, y: 27 }, [
          '$\\Delta H = -92\\text{ kJ}$',
          '$\\Delta S = -199\\text{ J/(mol}\\cdot\\text{K)}$',
          '$T = 298\\text{ K}$'
        ], { w: 72 }),
        rxnFixture('atoms', { x: 121, y: 28 }, { lhs: [[1, 'N₂'], [3, 'H₂']], rhs: [[2, 'NH₃']], dH: -92, w: 50, h: 34 })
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
    prompt: 'Using its $\\Delta H$ and $\\Delta S$, at what temperature in kelvin does ice start to melt?',
    entry: { id: 'T', label: 'Ice starts to melt at', unit: 'K' },
    widget,
    table: heatTable({
      fixtures: [
        plotFixture('plot', { x: 44, y: 30 }, { dH: ICE.dH, dS: ICE.dS, Ts: ICE.Ts, tempStart: 1, hideCrossing: true, title: 'Melting ice', w: 64 }),
        plaqueFixture('facts', 'Melting ice', { x: 118, y: 18 }, ['$\\Delta H = +6.01\\text{ kJ}$', '$\\Delta S = +22.0\\text{ J/(mol}\\cdot\\text{K)}$', 'At $\\Delta G = 0$: $T = \\frac{\\Delta H}{\\Delta S}$'], { w: 54 }),
        waysFixture('ways', { x: 116.5, y: 46.5 }, { dH: ICE.dH, dS: ICE.dS, system: 'ice', follows: 'plot', Ts: ICE.Ts, w: 55, h: 32, title: 'Arrangements on both sides' })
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
      body: '$\\Delta G$ equals zero where $\\Delta H = T\\Delta S$, so $T = \\frac{6{,}010}{22.0} = 273\\text{ K}$ (0 °C). Below 273 K ice stays solid; above 273 K melting is spontaneous.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-formation',
    title: 'Free Energy From Formation',
    briefing: {
      speaker: SPEAKER,
      body: 'Because Gibbs free energy ($G$) is a state function — just like enthalpy ($H$) — $\\Delta G^\\circ$ depends only on reactants and products, never the path between them. So $\\Delta G^\\circ_{\\text{rxn}} = \\sum \\Delta G^\\circ_f(\\text{products}) - \\sum \\Delta G^\\circ_f(\\text{reactants})$, with $\\Delta G^\\circ_f = 0$ for elements in their standard states.',
      worked: (() => {
        const p = 2 * DGF('CO2(g)'); const r = 2 * DGF('CO(g)') + DGF('O2(g)');
        return {
          find: '$\\Delta G^\\circ$ for $\\ce{2 CO(g) + O2(g) -> 2 CO2(g)}$ at 298 K',
          key: GF_KEY,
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
      fixtures: [
        plaqueFixture('facts', 'Standard free energy of formation, $\\Delta G^\\circ_f$ (298 K)', { x: 48, y: 27 }, [
          `$\\ce{CH4(g)}$: ${DGF('CH4(g)')} kJ/mol`,
          `$\\ce{O2(g)}$: ${DGF('O2(g)')} kJ/mol (standard state)`,
          `$\\ce{CO2(g)}$: ${DGF('CO2(g)')} kJ/mol`,
          `$\\ce{H2O(l)}$: ${DGF('H2O(l)')} kJ/mol`,
          '$\\Delta G^\\circ_{\\text{rxn}} = \\sum \\Delta G^\\circ_f(\\text{products}) - \\sum \\Delta G^\\circ_f(\\text{reactants})$'
        ], { w: 86 }),
        rxnFixture('atoms', { x: 121, y: 28 }, { lhs: [[1, 'CH₄'], [2, 'O₂']], rhs: [[1, 'CO₂'], [2, 'H₂O']], dH: -890, w: 50, h: 34 })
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
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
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
  [{ type: { entry: 'dgf', value: '-818.1' } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('pos', 'slot:answer')],
  [dial('plot', 'temp', 4)],
  [...sort({ 'both-help': 'always', 'both-oppose': 'never', 'high-t': 'low', 'low-t': 'high' })],
  [{ type: { entry: 'dg', value: '59210' } }],
  [dial('plot', 'temp', 5), { type: { entry: 'T', value: '303' } }],
  [{ type: { entry: 'dgf', value: '818.1' } }]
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
export const CHECKS = { SALT, T_SALT, ICE, T_ICE, HABER, HABER_DG, GF_DG };
export { plotRead, plotAt };
