/**
 * Unit 11 · Bench 4 — Collisions and the Hill (q4-collide)
 *
 * CED 5.5 (Collision Model), 5.6 (Reaction Energy Profile).
 * Seven stages teaching collision energy + orientation, Maxwell-Boltzmann shift,
 * transition state peak, reverse activation energy, and kinetic vs thermodynamic control.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { planMB } from '../../engine/ratedata.js';
import {
  rateTable,
  rateLeadFixture,
  collviewFixture,
  mbhistFixture,
  kprofileFixture,
  arrplotFixture,
  arrprobeFixture,
  arrlinearFixture,
  stmt
} from '../../table/kits/rate.js';

const QUEST_KEY = 'unit11/q4-collide';
const GUESS_LABELS = {
  all: 'All of them',
  half: 'About half',
  few: 'A small share'
};
const MB_300 = planMB({ T: 300, Ea: 12, eMax: 24, nBins: 36 });
const MB_360 = planMB({ T: 360, Ea: 12, eMax: 24, nBins: 36 });
const MB_FACTOR = MB_360.percentAbove / MB_300.percentAbove;
/** Symbols for the Arrhenius math explainers (`ui/math-explainer.js`). */
const EA_KEY = [['E_a', 'activation energy'], ['R', 'gas constant, $8.314\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$'], ['T', 'temperature, in K']];
/** Synthetic Arrhenius data (Ea = 60 kJ/mol, A = 1e10 s^-1) for discovering the linear plot. */
const ARR_PTS = [290, 305, 320, 335, 350].map(T => ({ T, k: 1e10 * Math.exp(-60000 / (8.314 * T)) }));

export const meta = { stageCount: 11 };

export const VOCABULARY = [
  { term: /\bactivation energy\b/i, introducedAt: 2 },
  { term: /\borientation\b/i, introducedAt: 3 },
  { term: /\btransition state\b/i, introducedAt: 5 }
];

const SPEAKER = 'Vess';

const widget = {
  type: 'table',
  inspect() { return []; }
};

function toolNoteFor() {
  return '';
}

const DEBRIEF = {
  title: 'Bench 4 cleared',
  body: 'Collisions react only when they bring at least the activation energy $E_a$ and meet at the right angle. Warming moves more particles past the fixed $E_a$ barrier.',
  filed: 'Filed: cold fuel sits safely because few collisions clear the activation energy hill until warming raises the spread.'
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-lead',
    title: 'Every Collision?',
    choice: { slot: 'ans', options: ['all', 'half', 'few'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Reactants are the starting particles. Watch them collide and see how many collisions produce product.'
    },
    prompt: 'Predict: Out of all the collisions between reactant particles, how many lead to a reaction?',
    widget,
    table: rateTable({
      pieces: [
        stmt('all', 'All of them', { x: 20, y: 75 }),
        stmt('half', 'About half', { x: 56, y: 75 }),
        stmt('few', 'A small share', { x: 92, y: 75 })
      ],
      fixtures: [
        rateLeadFixture('lead', { x: 74, y: 35 }, {
          scene: 'collide',
          title: '',
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'My prediction', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Watch the reactant particles moving and colliding inside the chamber.',
      'Think about whether every collision between reactants is strong enough and lined up to react.',
      'Pick the share you expect, then test slow-motion collisions on the next bench.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked for the collision tests.',
      title: 'Prediction Locked',
      body: 'The next stages slow single collisions down so you can watch what happens in each one.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-energy',
    title: 'Energy Threshold',
    choice: { slot: 'ans', options: ['below', 'angle', 'count'] },
    briefing: {
      speaker: SPEAKER,
      body: 'To react, colliding particles must break old bonds. The minimum energy needed is the activation energy, $E_a$ (marked by the amber bar on the right).'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      return g
        ? `You predicted "${GUESS_LABELS[g]}". Why did the slow pair bounce back while the fast pair reacted?`
        : 'Why did the slow pair bounce back unchanged while the fast pair reacted?';
    },
    widget,
    table: rateTable({
      pieces: [
        stmt('below', 'Below activation energy', { x: 20, y: 75 }),
        stmt('angle', 'Wrong collision angle', { x: 56, y: 75 }),
        stmt('count', 'Particles are too heavy', { x: 92, y: 75 })
      ],
      fixtures: [
        collviewFixture('view', { x: 74, y: 35 }, {
          title: '',
          mode: 'energy',
          pairs: [
            { label: 'Slow', speed: 0.4, angle: 0, reacts: false, note: 'Too slow: bounces apart' },
            { label: 'Fast', speed: 1.0, angle: 0, reacts: true, note: 'Above Ea: bonds rearrange' }
          ],
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Compare each pair\'s energy bar on the right against the amber $E_a$ line.',
      'Watch which pair reaches the $E_a$ line and which stays below it.',
      'Breaking old bonds takes a minimum amount of collision energy.'
    ],
    check(state) {
      if (!state.table.fixtures.view.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Play" to watch the collision test first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'angle') return { ok: false, msg: 'Both pairs collide head-on along the same line.' };
      if (card.id === 'count') return { ok: false, msg: 'Both pairs use the exact same particles, so only their speed differs.' };
      return { ok: true };
    },
    reward: {
      log: 'Collisions below $E_a$ bounce back unchanged.',
      title: 'Activation Energy',
      get body() {
        const g = recall(QUEST_KEY);
        const tail = g === 'all' ? ' Not every collision reacts: slow ones bounce off.' : '';
        return `A collision must reach the activation energy ($E_a$) before old bonds can stretch and break.${tail}`;
      },
      model: { type: 'quicklight-scene', scene: 'energy' }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-orientation',
    title: 'Geometry Matters',
    choice: { slot: 'ans', options: ['orient', 'lowerEa', 'hotter'] },
    briefing: {
      speaker: SPEAKER,
      body: 'The amber atom on each molecule is its reactive end: the atom that can form the new bond.'
    },
    prompt: 'Why does only one of these equal-speed pairs react?',
    widget,
    table: rateTable({
      pieces: [
        stmt('orient', 'Only one pair is lined up', { x: 20, y: 75 }),
        stmt('lowerEa', 'One pair has a different bond', { x: 56, y: 75 }),
        stmt('hotter', 'One pair is heavier', { x: 92, y: 75 })
      ],
      fixtures: [
        collviewFixture('view', { x: 74, y: 35 }, {
          title: '',
          mode: 'orientation',
          pairs: [
            { label: 'Sideways', speed: 1.0, angle: 90, reacts: false, note: 'Reactive ends miss' },
            { label: 'Head-on', speed: 1.0, angle: 0, reacts: true, note: 'Reactive ends meet' }
          ],
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at the amber atoms of both molecules as they meet.',
      'Watch whether the two amber atoms touch on impact.',
      'Both pairs have the same molecules and speed; only how they line up differs.'
    ],
    check(state) {
      if (!state.table.fixtures.view.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Play" to watch the collision test first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'lowerEa') return { ok: false, msg: 'Both pairs are the same molecules with the same bonds.' };
      if (card.id === 'hotter') return { ok: false, msg: 'Both pairs have the same molecules and the same speed.' };
      return { ok: true };
    },
    reward: {
      log: 'Orientation determines whether reactive atoms meet.',
      title: 'Collision Orientation',
      body: 'Molecules must line up so their reactive ends meet. Sideways hits bounce apart without reacting.',
      model: { type: 'quicklight-scene', scene: 'facing' }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-maxwell-boltzmann',
    title: 'Warming the Spread',
    choice: { slot: 'ans', options: ['more', 'eaDrops', 'all'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Temperature is in kelvin (K), where 300 K is about 27 °C and 360 K is about 87 °C. The bars show how many particles have each energy, and the amber bars are past $E_a$.'
    },
    prompt: 'Why does warming from 300 K to 360 K speed up the reaction?',
    widget,
    table: rateTable({
      pieces: [
        stmt('more', 'More particles clear $E_a$', { x: 20, y: 75 }),
        stmt('eaDrops', '$E_a$ itself drops with $T$', { x: 56, y: 75 }),
        stmt('all', 'Every particle clears $E_a$', { x: 92, y: 75 })
      ],
      fixtures: [
        mbhistFixture('mb', { x: 74, y: 35 }, {
          title: '',
          Ts: [300, 330, 360],
          Ea: 12,
          eMax: 24,
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Watch the $E_a = 12\\,\\frac{\\text{kJ}}{\\text{mol}}$ line and the amber bars to its right as temperature rises.',
      'Compare the percentage past $E_a$ at 300 K, 330 K, and 360 K.',
      'Check how the amber share changes with temperature, and whether the $E_a$ line moves.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'eaDrops') return { ok: false, msg: 'The $E_a$ line stays fixed at $12\\,\\frac{\\text{kJ}}{\\text{mol}}$ at every temperature.' };
      if (card.id === 'all') return { ok: false, msg: `At 360 K, most particles are still below $E_a$ (only ${MB_360.percentAbove.toFixed(2)}% are above).` };
      return { ok: true };
    },
    reward: {
      log: 'Higher $T$ shifts more particles past the fixed $E_a$ threshold.',
      title: 'More Particles Past $E_a$',
      body: 'Raising temperature leaves the $E_a$ line fixed at $12\\,\\frac{\\text{kJ}}{\\text{mol}}$, while shifting a larger share of particles past it.',
      model: { type: 'quicklight-scene', scene: 'warming' }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-profile-tap',
    title: 'Top of the Hill',
    briefing: {
      speaker: SPEAKER,
      body: 'An energy profile plots potential energy (vertical axis) against reaction progress from reactants to products (horizontal axis). Energy climbs as old bonds stretch to the peak (the transition state), then falls as new bonds form.'
    },
    prompt: 'How much energy must the reactants gain to reach the top of the hill?',
    entry: { id: 'ea_fwd', label: 'Forward $E_a$', unit: '$\\frac{\\text{kJ}}{\\text{mol}}$' },
    widget,
    table: rateTable({
      fixtures: [
        kprofileFixture('prof', { x: 58, y: 34 }, {
          title: '',
          reactants: 40,
          ts: 110,
          products: 10,
          showLevels: true,
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Look at the dashed energy levels at the start (reactants) and at the top (transition state).',
      'Compare the starting reactant energy with the peak energy (transition state).',
      'The climb is the difference between the peak and where the reactants start.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'ea_fwd');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the activation energy in $\\frac{\\text{kJ}}{\\text{mol}}$.' };
      if (Math.abs(val - 70) <= 0.5) return { ok: true };
      if (Math.abs(val - 110) <= 0.5) return { ok: false, msg: 'The top is at $110\\,\\frac{\\text{kJ}}{\\text{mol}}$, but the reactants start above zero.' };
      if (Math.abs(val - 40) <= 0.5) return { ok: false, msg: '$40\\,\\frac{\\text{kJ}}{\\text{mol}}$ is where the reactants start, not how far they must climb.' };
      return { ok: false, msg: 'Compare the start level and the top of the hill.' };
    },
    reward: {
      log: 'Forward $E_a = 110 - 40 = 70\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Activation Energy',
      body: 'The transition state peak is at $110\\,\\frac{\\text{kJ}}{\\text{mol}}$ and the reactants start at $40\\,\\frac{\\text{kJ}}{\\text{mol}}$, so they must climb $70\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      math: {
        find: 'the forward activation energy: the climb from the reactants to the peak',
        steps: [
          { tex: 'E_a = E_{\\text{peak}} - E_{\\text{reactants}}', say: 'The barrier is how far the reactants climb, so start from their level, not from zero.' },
          { tex: 'E_a = \\hl{110} - \\hl{40}', say: 'Read the peak and the reactant level off the dashed lines.' },
          { tex: 'E_a = \\hl{70\\,\\frac{\\text{kJ}}{\\text{mol}}}', say: 'Subtract. Where the products end plays no part in the forward climb.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-reverse-ea',
    title: 'Climbing Back',
    briefing: {
      speaker: SPEAKER,
      body: 'The reverse reaction starts from the products and climbs back up to the same peak.',
      worked: {
        find: 'the forward barrier: reactants at 20, peak at 70, products at 5 $\\frac{\\text{kJ}}{\\text{mol}}$',
        steps: [
          { tex: 'E_a = E_{\\text{peak}} - E_{\\text{start}}', say: 'Activation energy is the climb from where the reaction starts up to the peak.' },
          { tex: 'E_a = \\hl{70} - \\hl{20}', say: 'Going forward, the reaction starts from the reactants at 20.' },
          { tex: 'E_a = \\hl{50\\,\\frac{\\text{kJ}}{\\text{mol}}}', say: 'Subtract. The products at 5 play no part in the forward climb.' }
        ]
      }
    },
    prompt: 'What is the activation energy for the reverse reaction?',
    entry: { id: 'ea_rev', label: 'Reverse $E_a$', unit: '$\\frac{\\text{kJ}}{\\text{mol}}$' },
    widget,
    table: rateTable({
      fixtures: [
        kprofileFixture('prof', { x: 58, y: 34 }, {
          title: '',
          reactants: 30,
          ts: 95,
          products: 15,
          noProgress: true,
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Read the product level and the peak level from the dashed lines.',
      'The reverse reaction starts at the products and climbs to the same peak.',
      'Its activation energy is the height from the products level up to the peak.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'ea_rev');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Enter the reverse activation energy in $\\frac{\\text{kJ}}{\\text{mol}}$.' };
      if (Math.abs(val - 65) < 0.5) return { ok: false, msg: '$65\\,\\frac{\\text{kJ}}{\\text{mol}}$ is the forward climb from the reactants. The reverse reaction starts from the products.' };
      if (Math.abs(val - 15) < 0.5) return { ok: false, msg: '$15\\,\\frac{\\text{kJ}}{\\text{mol}}$ is where the products sit, not the climb up to the peak.' };
      if (Math.abs(val - 95) < 0.5) return { ok: false, msg: '$95\\,\\frac{\\text{kJ}}{\\text{mol}}$ is the peak height from zero, not the climb from products.' };
      if (Math.abs(val - 80) > 0.5) return { ok: false, msg: 'The reverse climb starts at the products level and ends at the top; check both on the profile.' };
      return { ok: true };
    },
    reward: {
      log: 'Reverse $E_a = 95 - 15 = 80\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Reverse Barrier',
      body: 'Products sit at $15\\,\\frac{\\text{kJ}}{\\text{mol}}$ and the peak is at $95\\,\\frac{\\text{kJ}}{\\text{mol}}$, so the reverse climb is $80\\,\\frac{\\text{kJ}}{\\text{mol}}$. The reverse climb is the longer one here because the products sit lower than the reactants.',
      math: {
        find: 'the activation energy of the reverse reaction',
        steps: [
          { tex: 'E_{a,\\,\\text{reverse}} = E_{\\text{peak}} - E_{\\text{products}}', say: 'Run backwards, the reaction starts from the products and climbs to the same peak.' },
          { tex: 'E_{a,\\,\\text{reverse}} = \\hl{95} - \\hl{15}', say: 'The peak is at 95 and the products sit at 15.' },
          { tex: 'E_{a,\\,\\text{reverse}} = \\hl{80\\,\\frac{\\text{kJ}}{\\text{mol}}}', say: 'Subtract.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-kinetic-control',
    title: 'Fastest Path vs Lowest Product',
    choice: { slot: 'ans', options: ['pathA', 'pathB'] },
    briefing: {
      speaker: SPEAKER,
      body: 'The same reactant, at $40\\,\\frac{\\text{kJ}}{\\text{mol}}$, can react by two different paths. Each path has its own hill.'
    },
    prompt: 'Which path forms product faster?',
    widget,
    table: rateTable({
      pieces: [
        stmt('pathA', 'Path A', { x: 24, y: 70 }),
        stmt('pathB', 'Path B', { x: 108, y: 70 })
      ],
      fixtures: [
        kprofileFixture('profA', { x: 34, y: 32 }, {
          title: 'Path A',
          axisMax: 120,
          reactants: 40,
          ts: 75,
          products: 25,
          noProgress: true,
          w: 60,
          h: 56
        }),
        kprofileFixture('profB', { x: 98, y: 32 }, {
          title: 'Path B',
          axisMax: 120,
          reactants: 40,
          ts: 105,
          products: 10,
          noProgress: true,
          w: 60,
          h: 56
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 66, y: 70 }, size: { w: 36, h: 10 } }]
      }
    }, { w: 132, h: 82, recorder: { at: { x: 4, y: 79.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Compare how high each path climbs above the $40\\,\\frac{\\text{kJ}}{\\text{mol}}$ starting level.',
      'Speed depends on the height of the hill to climb, not on how low the product ends.',
      'A lower activation hill lets more collisions cross each second.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'pathB') return { ok: false, msg: 'Compare the heights of the two hills above the reactant level, not where the products end.' };
      return { ok: true };
    },
    reward: {
      log: 'Path A is faster because its $E_a$ ($35\\,\\frac{\\text{kJ}}{\\text{mol}}$) is lower.',
      title: 'Lower Hill Wins',
      body: 'Path A has a lower activation hill (35 vs $65\\,\\frac{\\text{kJ}}{\\text{mol}}$), so it forms product faster even though Path B ends lower in energy.',
      model: { type: 'quicklight-scene', scene: 'two-paths' }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-temperature-factor',
    title: 'How Much Faster When Warmer',
    briefing: {
      speaker: SPEAKER,
      body: 'Reaction rate scales with the share of collisions that have at least $E_a$. Doubling that share doubles the rate.',
      worked: {
        find: 'how many times faster a reaction runs when its share rises from 1.5% to 3.0%',
        steps: [
          { tex: '\\text{factor} = \\frac{\\text{share past } E_a \\text{ (hot)}}{\\text{share past } E_a \\text{ (cold)}}', say: 'Rate follows the share of collisions with enough energy, so compare the two shares by dividing.' },
          { tex: '\\text{factor} = \\frac{\\hl{3.0\\%}}{\\hl{1.5\\%}}', say: 'Put the hotter share on top.' },
          { tex: '\\text{factor} = \\hl{2}', say: 'The percent signs cancel. The rate doubled.' }
        ]
      }
    },
    prompt: 'By what factor does the rate rise when the reactor warms from 300 K to 360 K?',
    entry: { id: 'factor', label: 'Rate factor', unit: '×' },
    widget,
    table: rateTable({
      fixtures: [
        mbhistFixture('mb', { x: 58, y: 34 }, {
          title: '',
          Ts: [300, 360],
          Ea: 12,
          eMax: 24,
          showGhost: true,
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Look at the percentage past $E_a$ at 300 K and at 360 K.',
      'The rate scales directly with the share of collisions past $E_a$.',
      'Compare how many times larger the 360 K share is than the 300 K share.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'factor');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the factor the rate rises by.' };
      if (Math.abs(val - MB_FACTOR) <= 0.12) return { ok: true };
      const diff = MB_360.percentAbove - MB_300.percentAbove;
      if (Math.abs(val - diff) <= 0.08) return { ok: false, msg: `${diff.toFixed(2)} is the difference between the two percentages, not how many times larger the hotter share is.` };
      if (val < 1) return { ok: false, msg: 'Warming raises the share of collisions past $E_a$, so the factor must be greater than 1.' };
      return { ok: false, msg: 'Divide the 360 K share by the 300 K share.' };
    },
    reward: {
      log: `Rate factor $\\frac{${MB_360.percentAbove.toFixed(2)}}{${MB_300.percentAbove.toFixed(2)}} \\approx ${MB_FACTOR.toFixed(1)}$.`,
      title: 'Temperature and Rate',
      body: `Warming from 300 K to 360 K raised the share past $E_a$ from ${MB_300.percentAbove.toFixed(2)}% to ${MB_360.percentAbove.toFixed(2)}%, about ${MB_FACTOR.toFixed(1)} times as fast.`,
      math: {
        find: 'how many times faster the reaction runs at 360 K than at 300 K',
        steps: [
          { tex: '\\text{factor} = \\frac{\\text{share past } E_a \\text{ (360 K)}}{\\text{share past } E_a \\text{ (300 K)}}', say: 'Same rule as the example: divide the hot share by the cold one.' },
          { tex: `\\text{factor} = \\frac{\\hl{${MB_360.percentAbove.toFixed(2)}\\%}}{\\hl{${MB_300.percentAbove.toFixed(2)}\\%}}`, say: 'Put in the two shares read from the curves.' },
          { tex: `\\text{factor} \\approx \\hl{${MB_FACTOR.toFixed(1)}}`, say: 'Divide. A 60 K rise roughly doubles the rate.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-arrhenius-ratio',
    title: 'Barrier vs Temperature',
    beyondAp: true,
    choice: { slot: 'ans', options: ['same', 'double', 'half'] },
    briefing: {
      speaker: SPEAKER,
      body: 'How fast a reaction runs depends on how often well-oriented collisions happen ($A$) times the fraction with enough energy to clear $E_a$. Test different $E_a$ and $T$ values to see how they combine.'
    },
    prompt: 'When both $E_a$ and $T$ double at once, what happens to the fraction clearing the barrier?',
    widget,
    table: rateTable({
      pieces: [
        stmt('same', 'Stays the same', { x: 20, y: 75 }),
        stmt('double', 'Doubles', { x: 56, y: 75 }),
        stmt('half', 'Drops by half', { x: 92, y: 75 })
      ],
      fixtures: [
        arrprobeFixture('probe', { x: 74, y: 35 }, {
          title: '',
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Compare $E_a = 20\\,\\frac{\\text{kJ}}{\\text{mol}}$, $T = 300\\text{ K}$ with $E_a = 40\\,\\frac{\\text{kJ}}{\\text{mol}}$, $T = 600\\text{ K}$.',
      'Watch both the ratio $\\frac{E_a}{RT}$ and the fraction clearing $E_a$ in the readout bar.',
      'Only the ratio of $E_a$ to $RT$ determines the reactive fraction.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'double') return { ok: false, msg: 'Compare the readout at $(20, 300)$ and $(40, 600)$: the reactive fraction does not double.' };
      if (card.id === 'half') return { ok: false, msg: 'Compare the readout at $(20, 300)$ and $(40, 600)$: the reactive fraction does not drop.' };
      return { ok: true };
    },
    reward: {
      log: 'Reactive fraction depends on the ratio $\\frac{E_a}{RT}$: $k = A e^{-E_a/(RT)}$.',
      title: 'The Arrhenius Equation',
      body: 'Because doubling both $E_a$ and $T$ keeps $\\frac{E_a}{RT}$ unchanged, the fraction clearing the barrier stays identical. Combining that fraction with the collision factor $A$ gives the Arrhenius equation.',
      math: {
        find: 'the Arrhenius equation linking $k$, $E_a$, and $T$',
        key: [['A', 'collision rate and orientation factor'], ...EA_KEY],
        steps: [
          { tex: '\\text{fraction} = e^{-\\frac{E_a}{RT}}', say: 'The share of collisions with energy at least $E_a$ falls exponentially with the ratio $\\frac{E_a}{RT}$.' },
          { tex: '\\frac{\\hl{2}E_a}{R(\\hl{2}T)} = \\frac{E_a}{RT}', say: 'Doubling both $E_a$ and $T$ cancels the 2, leaving the fraction unchanged.' },
          { tex: 'k = \\hl{A}\\,e^{-\\frac{E_a}{RT}}', say: 'Multiply by $A$ (how often collisions meet lined up) to get the rate constant $k$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 10 */
  {
    id: 's10-arrhenius-linear',
    title: 'Straightening Arrhenius Data',
    beyondAp: true,
    choice: { slot: 'ans', options: ['k_T', 'lnk_T', 'lnk_invT'] },
    briefing: {
      speaker: SPEAKER,
      body: 'You just found that $k = A e^{-\\frac{E_a}{RT}}$ curves sharply with temperature. Just like exponential decay earlier, test which plot turns these $(T, k)$ readings into a straight line.'
    },
    prompt: 'Which plot of this reaction\'s rate constant data forms a straight line?',
    widget,
    table: rateTable({
      pieces: [
        stmt('k_T', '$k$ vs $T$', { x: 20, y: 75 }),
        stmt('lnk_T', '$\\ln k$ vs $T$', { x: 56, y: 75 }),
        stmt('lnk_invT', '$\\ln k$ vs $\\frac{1}{T}$', { x: 92, y: 75 })
      ],
      fixtures: [
        arrlinearFixture('lin', { x: 74, y: 35 }, {
          title: '',
          points: ARR_PTS,
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Tap all three plot buttons and compare the points with the dashed amber straightedge.',
      'Taking $\\ln$ undoes the exponential $e^{-\\frac{E_a}{RT}}$, leaving $\\frac{1}{T}$ on the right.',
      'Find the plot where every point sits directly on the dashed straightedge.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'k_T') return { ok: false, msg: 'Against the straightedge, $k$ vs $T$ curves steeply upward.' };
      if (card.id === 'lnk_T') return { ok: false, msg: 'Against the straightedge, $\\ln k$ vs $T$ still bends slightly because $T$ is in the denominator.' };
      return { ok: true };
    },
    reward: {
      log: '$\\ln k$ vs $\\frac{1}{T}$ is linear with slope $-\\frac{E_a}{R}$.',
      title: 'Linear Arrhenius Equation',
      body: 'Plotting $\\ln k$ against $\\frac{1}{T}$ produces a straight line whose slope is $-\\frac{E_a}{R}$.',
      math: {
        find: 'why $\\ln k$ against $\\frac{1}{T}$ makes a straight line',
        key: [['A', 'collision and orientation factor'], ...EA_KEY],
        steps: [
          { tex: 'k = A\\,e^{-\\frac{E_a}{RT}}', say: 'Start from the Arrhenius equation.' },
          { tex: '\\hl{\\ln k} = \\ln A + \\ln\\left(e^{-\\frac{E_a}{RT}}\\right)', say: 'Take $\\ln$ of both sides; $\\ln(ab) = \\ln a + \\ln b$.' },
          { tex: '\\ln k = \\ln A \\hl{- \\frac{E_a}{RT}}', say: 'The natural log and $e^x$ undo each other.' },
          { tex: '\\ln k = \\ln A + \\left(\\hl{-\\frac{E_a}{R}}\\right)\\hl{\\frac{1}{T}}', say: 'Match $y = b + mx$: slope is $-\\frac{E_a}{R}$ when $\\ln k$ is plotted against $\\frac{1}{T}$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 11 */
  {
    id: 's11-arrhenius',
    title: 'Activation Energy From Two Temperatures',
    beyondAp: true,
    briefing: {
      speaker: SPEAKER,
      body: 'From the linear Arrhenius equation $\\ln k = \\ln A - \\frac{E_a}{R}\\cdot\\frac{1}{T}$ you just derived, the slope is $-\\frac{E_a}{R}$ ($R = 8.314\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$). Divide $\\frac{\\text{J}}{\\text{mol}}$ by 1000 for $\\frac{\\text{kJ}}{\\text{mol}}$.',
      worked: {
        find: '$E_a$ of another reaction, whose Arrhenius plot has a slope of $-6000\\text{ K}$',
        key: EA_KEY,
        steps: [
          { tex: '\\text{slope} = -\\frac{E_a}{R}', say: 'The line of $\\ln k$ against $\\frac{1}{T}$ has this slope.' },
          { tex: '\\hl{E_a = -\\text{slope} \\times R}', say: 'To get $E_a$ alone, multiply both sides by $-R$.' },
          { tex: 'E_a = -(\\hl{-6000\\text{ K}})(\\hl{8.314\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}})', say: 'Put in the slope and $R$. Kelvin cancels.' },
          { tex: 'E_a = \\hl{49{,}884\\,\\frac{\\text{J}}{\\text{mol}}} \\approx \\hl{49.9\\,\\frac{\\text{kJ}}{\\text{mol}}}', say: 'The two minus signs make a plus. Divide by 1000 for kJ.' }
        ]
      }
    },
    prompt: 'What is the activation energy of this reaction, in $\\frac{\\text{kJ}}{\\text{mol}}$?',
    entry: { id: 'ea_arr', label: 'Activation energy', unit: '$\\frac{\\text{kJ}}{\\text{mol}}$' },
    widget,
    table: rateTable({
      fixtures: [
        arrplotFixture('arr', { x: 58, y: 34 }, {
          title: '',
          pts: [
            { x: 3.33, y: -6.0, label: '(3.33, −6.0)' },
            { x: 3.23, y: -5.1, label: '(3.23, −5.1)' }
          ],
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Read the two points on the graph; the $\\frac{1}{T}$ axis is in units of $10^{-3}$ per K.',
      'Slope is the change in $\\ln k$ divided by the change in $\\frac{1}{T}$.',
      'Because $\\text{slope} = -\\frac{E_a}{R}$, multiplying the slope by $-R$ gives $E_a$ in $\\frac{\\text{J}}{\\text{mol}}$.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'ea_arr');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the activation energy in $\\frac{\\text{kJ}}{\\text{mol}}$.' };
      if (Math.abs(val - 74.8) <= 3) return { ok: true };
      if (Math.abs(val - 74800) <= 3000) return { ok: false, msg: 'That is in $\\frac{\\text{J}}{\\text{mol}}$; the field is in $\\frac{\\text{kJ}}{\\text{mol}}$.' };
      if (Math.abs(val - 9) <= 0.5) return { ok: false, msg: 'That is the change in $\\ln k$; the slope divides it by the change in $\\frac{1}{T}$, then $R$ converts it to energy.' };
      if (val < 0) return { ok: false, msg: 'An activation energy is a climb, so it is positive.' };
      return { ok: false, msg: 'Check the slope: the change in $\\ln k$ over the change in $\\frac{1}{T}$, then multiply by $R$.' };
    },
    reward: {
      log: '$E_a = 9000\\text{ K} \\times 8.314 = 75\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Arrhenius Slope',
      body: 'The slope is $-9000\\text{ K}$, so $E_a \\approx 75\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      math: {
        find: 'the activation energy of this reaction from its two points',
        key: EA_KEY,
        steps: [
          { tex: '\\text{slope} = \\frac{\\text{change in } \\ln k}{\\text{change in } \\frac{1}{T}}', say: 'Slope is rise over run on the graph.' },
          { tex: '\\text{slope} = \\frac{\\hl{+0.9}}{\\hl{-0.10 \\times 10^{-3}\\,\\frac{1}{\\text{K}}}} = \\hl{-9000\\text{ K}}', say: '$\\ln k$ rose 0.9 while $\\frac{1}{T}$ fell $0.10 \\times 10^{-3}$, so the slope is negative.' },
          { tex: 'E_a = -\\text{slope} \\times R = -(\\hl{-9000})(\\hl{8.314})', say: 'Same rearranged rule as the example.' },
          { tex: 'E_a = \\hl{74{,}826\\,\\frac{\\text{J}}{\\text{mol}}} \\approx \\hl{75\\,\\frac{\\text{kJ}}{\\text{mol}}}', say: 'Multiply, then divide by 1000 for kJ.' }
        ]
      }
    }
  }
];

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runFx = fixture => ({ run: { fixture } });

export const SOLUTIONS = [
  [put('few', 'slot:ans')],
  [runFx('view'), put('below', 'slot:ans')],
  [dial('view', 'pair', 2), runFx('view'), put('orient', 'slot:ans')],
  [dial('mb', 'T', 360), put('more', 'slot:ans')],
  [{ type: { entry: 'ea_fwd', value: '70' } }],
  [{ type: { entry: 'ea_rev', value: '80' } }],
  [put('pathA', 'slot:ans')],
  [{ type: { entry: 'factor', value: MB_FACTOR.toFixed(2) } }],
  [dial('probe', 'ea', 2), dial('probe', 'T', 3), put('same', 'slot:ans')],
  [dial('lin', 'plot', 3), put('lnk_invT', 'slot:ans')],
  [{ type: { entry: 'ea_arr', value: '75' } }]
];

export const MISSES = [
  [],
  [runFx('view'), put('angle', 'slot:ans')],
  [runFx('view'), put('lowerEa', 'slot:ans')],
  [put('eaDrops', 'slot:ans')],
  [{ type: { entry: 'ea_fwd', value: '110' } }],
  [{ type: { entry: 'ea_rev', value: '65' } }],
  [put('pathB', 'slot:ans')],
  [{ type: { entry: 'factor', value: (MB_360.percentAbove - MB_300.percentAbove).toFixed(2) } }],
  [put('double', 'slot:ans')],
  [dial('lin', 'plot', 1), put('k_T', 'slot:ans')],
  [{ type: { entry: 'ea_arr', value: '9' } }]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() {}
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}
