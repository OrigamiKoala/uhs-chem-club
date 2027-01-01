/**
 * Unit 9 · Bench 11 — Solids That Answer to pH (q11-solids), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, VER-2).
 *
 * Solubility, acids and ligands acting on one beaker. Eight stages:
 *   1  PREDICT: acid goes on three solids; which one dissolves more?       -> the one whose anion has a weak parent acid
 *   2  TYPED: the solubility of calcium fluoride at pH 2.00
 *   3  TYPED: zinc left in solution under hydrogen sulfide at pH 1.00
 *   4  TYPED: the highest pH that keeps iron dissolved while zinc leaves
 *   5  acid goes into silver held by ammonia: what is seen?
 *   6  zinc at three pH values: ion, solid, or held by hydroxide?
 *   7  TYPED: K_f from both ends of a solubility graph
 *   8  SEALED, TYPED: copper(II) hydroxide in an ammonia buffer, three constants at once
 *
 * Every number is `engine/phdata-solids.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { phTable } from '../../table/kits/ph.js';
import { stmt } from '../../table/kits/heat.js';
import { psthreeFixture, psfluorFixture, pssulfFixture, psbackFixture, pszincFixture, pscopperFixture } from '../../table/kits/ph-solids.js';
import { FLUORITE, FREE_F, S_ACID, S_WATER, SULFIDE, ZN_LEFT, PH_FE, ZINC, znMost, COPPER, CU_FREE, CU_HELD, K_ACID_AGCL } from '../../engine/phdata-solids.js';
import { choiceShape, picked, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const QUEST_KEY = 'unit09/q11-solids';
const GUESS = { CaF2: '$\\ce{CaF2}$', AgBr: '$\\ce{AgBr}$', PbI2: '$\\ce{PbI2}$' };
const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [];

export const BUILDS_ON = ['unit09/q10-polyprotic', 'unit08/q11-select'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => phTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const slotOf = (state, id) => { const z = Object.values(state.table.pieces).find(p => p.id === id)?.zone; return String(z).startsWith('slot:') ? z.slice(5) : null; };

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const seen = choiceShape(stmt, [['solid', 'White $\\ce{AgCl}$ forms'], ['gas', '$\\ce{NH3}$ gas leaves'], ['none', 'It stays clear']]);
const ZN_CARDS = [5, 10, 14];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Acid on Three Solids',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Each of these solids sits in a little of its own dissolved ions. Acid brings in $\\ce{H3O+}$, which can only matter to an ion that will hold on to a proton.'
    },
    prompt: 'Predict: which solid dissolves much more once acid is added?',
    widget,
    table: phTable({ pieces: guess.pieces, zones: guess.zones, fixtures: [psthreeFixture('three', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Find the acid that each negative ion comes from.',
      'Compare a strong acid with a weak one: which of them stays whole in water?',
      'If a negative ion is taken away as it dissolves, the solid has to make up for it.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked: which solid acid dissolves.', title: 'Prediction Locked', body: 'Next, one of these solids in a buffer at pH 2.00, where its solubility can be worked out.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-fluorite',
    title: 'Fluoride Held as $\\ce{HF}$',
    briefing: {
      speaker: SPEAKER,
      body: 'In acid, most of the fluoride that dissolves turns into $\\ce{HF}$, and only the part still free counts in $K_{sp}$. The buffer keeps $[\\ce{H3O+}]$ at 0.010 M throughout.',
      worked: {
        find: 'the solubility of $\\ce{AgCH3COO}$ at pH 4.00, where $K_{sp} = 1.9 \\times 10^{-3}$',
        steps: [
          { tex: '\\frac{[\\ce{CH3COO-}]}{s} = \\frac{K_a}{K_a + [\\ce{H3O+}]} = \\frac{\\hl{1.8 \\times 10^{-5}}}{\\hl{1.8 \\times 10^{-5}} + \\hl{1.0 \\times 10^{-4}}} = 0.153', say: 'Find the share of the dissolved anion that is still free.' },
          { tex: 'K_{sp} = (s)(\\hl{0.153\\,s})', say: 'Silver is $s$, and the free anion is that share of $s$.' },
          { tex: 's = \\sqrt{\\frac{\\hl{1.9 \\times 10^{-3}}}{0.153}} = \\hl{0.11\\text{ M}}', say: 'Solve for $s$.' }
        ]
      }
    },
    get prompt() {
      const g = recall(QUEST_KEY); const ask = 'What is the solubility of $\\ce{CaF2}$ at pH 2.00?';
      return g && GUESS[g] ? `You predicted ${GUESS[g]}. ${ask}` : ask;
    },
    entry: { id: 's', label: 'Solubility (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(psfluorFixture('fluor', TYPED_AT)),
    hints: [
      'Work out what share of the dissolved fluoride is still free at this pH.',
      'Compare how much fluoride each $\\ce{CaF2}$ gives with how much of it $K_{sp}$ can see.',
      'Calcium is $s$ and all of the fluoride is $2s$, but only the free share goes into $K_{sp}$, squared.'
    ],
    check: typedCheck('s', S_ACID, {
      ask: 'Type the solubility.', tol: 0.04,
      misses: [
        [S_WATER, 'That is the solubility in water. Here most of the fluoride is tied up as $\\ce{HF}$.'],
        [(FLUORITE.ksp / FREE_F ** 2) ** (1 / 3), 'Each $\\ce{CaF2}$ gives two fluoride ions, so the free fluoride is its share of $2s$.'],
        [(FLUORITE.ksp / (4 * FREE_F)) ** (1 / 3), 'Fluoride is squared in $K_{sp}$, and its free share is squared with it.']
      ],
      other: 'The free share is $\\frac{K_a}{K_a + [\\ce{H3O+}]}$. Put $s$ and that share of $2s$ into $K_{sp}$.'
    }),
    reward: {
      log: '$\\ce{CaF2}$: $2.1 \\times 10^{-4}$ M in water, $1.3 \\times 10^{-3}$ M at pH 2.00.',
      title: 'Six Times More Dissolves',
      get body() { return `${recall(QUEST_KEY) === 'CaF2' ? 'Your prediction held. ' : ''}Only 6% of the fluoride is still free, so far more solid dissolves before $K_{sp}$ is met. Bromide and iodide have strong parent acids, so they stay free and acid does nothing to their solids.`; },
      math: {
        find: 'the solubility of $\\ce{CaF2}$ at pH 2.00',
        steps: [
          { tex: '\\frac{[\\ce{F-}]}{2s} = \\frac{\\hl{6.8 \\times 10^{-4}}}{\\hl{6.8 \\times 10^{-4}} + \\hl{0.010}} = 0.0637', say: 'This share of the dissolved fluoride is still free.' },
          { tex: 'K_{sp} = (s)(\\hl{0.0637} \\times 2s)^2 = 0.0162\\,s^3', say: 'Calcium is $s$, and the free fluoride is squared.' },
          { tex: 's = \\sqrt[3]{\\frac{\\hl{3.9 \\times 10^{-11}}}{0.0162}} = \\hl{1.3 \\times 10^{-3}\\text{ M}}', say: 'Divide, then take the cube root.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-sulfide',
    title: 'Sulfide on a Leash',
    briefing: {
      speaker: SPEAKER,
      body: 'Hydrogen sulfide is a weak acid, so $\\ce{H3O+}$ decides how much sulfide it can offer a metal. The constant here is for the whole change, with the sulfide leaving as $\\ce{H2S}$.'
    },
    prompt: 'What is the most $\\ce{Zn^2+}$ that can stay dissolved at pH 1.00?',
    entry: { id: 'zn', label: '$[\\ce{Zn^2+}]$ (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(pssulfFixture('sulf', TYPED_AT, 'zinc')),
    hints: [
      'Write the expression for this $K$, leaving out the solid and the water.',
      'Compare what is given on the bench with what the expression needs.',
      'Two $\\ce{H3O+}$ are used for each zinc ion, so see what power that puts on its concentration.'
    ],
    check: typedCheck('zn', ZN_LEFT, {
      ask: 'Type $[\\ce{Zn^2+}]$.', tol: 0.04,
      misses: [
        [(SULFIDE.zn * 0.1) / SULFIDE.h2s, 'Two $\\ce{H3O+}$ react for each zinc ion, so their concentration is squared.'],
        [(SULFIDE.zn * SULFIDE.h2s) / 0.01, 'That is upside down. $\\ce{Zn^2+}$ and $\\ce{H2S}$ are products, and $\\ce{H3O+}$ is a reactant.'],
        [SULFIDE.zn, 'That is $K$ itself. Put in the concentrations of $\\ce{H3O+}$ and $\\ce{H2S}$.']
      ],
      other: 'Solve $K = \\frac{[\\ce{Zn^2+}][\\ce{H2S}]}{[\\ce{H3O+}]^2}$ for $[\\ce{Zn^2+}]$.'
    }),
    reward: {
      log: 'At pH 1.00, at most $2.0 \\times 10^{-5}$ M $\\ce{Zn^2+}$ stays dissolved.',
      title: 'The pH Sets the Sulfide',
      body: 'Even in strong acid nearly all of the zinc leaves as sulfide. Raise the pH by one unit and the limit drops a hundred times, because $[\\ce{H3O+}]$ is squared.',
      math: {
        find: 'the zinc left at pH 1.00',
        steps: [
          { tex: 'K = \\frac{[\\ce{Zn^2+}][\\ce{H2S}]}{[\\ce{H3O+}]^2}', say: 'The solid and the water are left out.' },
          { tex: '[\\ce{Zn^2+}] = \\frac{K[\\ce{H3O+}]^2}{[\\ce{H2S}]} = \\frac{\\hl{2.0 \\times 10^{-4}} \\times \\hl{0.10}^2}{\\hl{0.10}}', say: 'Solve for zinc, and put in the pH as a concentration.' },
          { tex: '[\\ce{Zn^2+}] = \\hl{2.0 \\times 10^{-5}\\text{ M}}', say: 'Any more than this leaves as solid zinc sulfide.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-window',
    title: 'A Window Between Two Metals',
    briefing: {
      speaker: SPEAKER,
      body: 'This flask held 0.010 M of each metal ion. Zinc leaves as sulfide at every one of these pH values, but iron joins it if the pH goes too high.'
    },
    prompt: 'What is the highest pH that keeps all of the $\\ce{Fe^2+}$ dissolved?',
    entry: { id: 'ph', label: 'pH', unit: '' },
    widget,
    table: typedTable(pssulfFixture('sulf', TYPED_AT, 'window')),
    hints: [
      'Use the constant that belongs to iron.',
      'Compare the iron that is dissolved with the most that can be, at the moment solid starts to form.',
      'At that moment $Q = K$ with all of the iron still in solution, and $[\\ce{H3O+}]$ is the only unknown.'
    ],
    check: typedCheck('ph', PH_FE, {
      ask: 'Type the pH.', abs: 0.04,
      misses: [
        [PH_FE * 2, 'Take the square root of $[\\ce{H3O+}]^2$ before turning it into a pH.'],
        [-Math.log10(Math.sqrt((SULFIDE.c * SULFIDE.h2s) / SULFIDE.zn)), 'That used the constant for zinc. The question is when iron starts to leave.'],
        [2.5, 'Iron is still all dissolved there, but the limit is a little higher. Work it out from $K$.']
      ],
      other: 'Put 0.010 M $\\ce{Fe^2+}$ and 0.10 M $\\ce{H2S}$ into $K$ for iron, and solve for $[\\ce{H3O+}]$.'
    }),
    reward: {
      log: 'Below pH 2.9 iron stays; above pH 1.7, 99.99% of zinc leaves.',
      title: 'Separated by pH Alone',
      body: 'Between pH 1.7 and 2.9, zinc sulfide forms almost completely and iron stays behind. One reagent and one dial separate two metals whose sulfides differ in $K$ by three million times.',
      math: {
        find: 'the pH at which iron(II) sulfide starts to form',
        steps: [
          { tex: '[\\ce{H3O+}]^2 = \\frac{[\\ce{Fe^2+}][\\ce{H2S}]}{K} = \\frac{\\hl{0.010} \\times \\hl{0.10}}{\\hl{600}} = 1.7 \\times 10^{-6}', say: 'Use the iron that is there at the start.' },
          { tex: '[\\ce{H3O+}] = \\hl{1.3 \\times 10^{-3}}\\text{ M}', say: 'Take the square root.' },
          { tex: '\\text{pH} = \\hl{2.89}', say: 'Any higher, and iron starts to leave with the zinc.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-back',
    title: 'Acid Takes the Ligand Away',
    choice: seen.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Ammonia holds the silver here so tightly that chloride can do nothing with it. Now nitric acid goes in, a little more than all of the ammonia.'
    },
    prompt: 'What is seen in the beaker once the acid is in?',
    widget,
    table: phTable({ pieces: seen.pieces, zones: seen.zones, fixtures: [psbackFixture('back', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Find the substance on the bench that $\\ce{H3O+}$ reacts with.',
      'Compare the free silver while ammonia is there with the free silver once it is gone.',
      'With no ammonia left, silver and chloride meet as they would in plain water.'
    ],
    check: choiceCheck('solid', {
      gas: 'Acid turns ammonia into ammonium ions, which stay dissolved. What does that leave the silver with?',
      none: 'It was clear because ammonia held the silver. What happens to that ammonia in acid?'
    }, 'Choose what is seen.'),
    reward: {
      log: 'Acid turns $\\ce{NH3}$ into $\\ce{NH4+}$, and $\\ce{AgCl}$ comes back.',
      title: 'The Lone Pair Is Taken',
      body: 'A proton sits on the lone pair that ammonia was holding silver with. The silver is let go, meets the chloride and falls as white solid, and any ligand that is a weak base can be removed this way.',
      math: {
        find: '$K$ for $\\ce{Ag(NH3)2+ + Cl- + 2 H3O+ <=> AgCl(s) + 2 NH4+ + 2 H2O}$',
        steps: [
          { tex: '\\ce{Ag(NH3)2+ + Cl- <=> AgCl(s) + 2 NH3} \\qquad \\frac{1}{K_f K_{sp}} = 330', say: 'Turn over both the holding and the dissolving.' },
          { tex: '\\ce{2 NH3 + 2 H3O+ <=> 2 NH4+ + 2 H2O} \\qquad \\frac{1}{K_a^2} = \\left(\\hl{1.8 \\times 10^{9}}\\right)^2', say: 'Each ammonia takes a proton, and there are two.' },
          { tex: 'K = 330 \\times 3.2 \\times 10^{18} = \\hl{1.1 \\times 10^{21}}', say: 'Multiply. The change runs essentially to the end.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-zinc',
    title: 'Clear, White, Clear Again',
    briefing: {
      speaker: SPEAKER,
      body: 'Hydroxide does two jobs here. It forms a solid with zinc ions, and as a ligand it can hold them in solution as $\\ce{Zn(OH)4^2-}$.'
    },
    prompt: 'Where is most of the zinc at each of these pH values?',
    widget,
    table: phTable({
      pieces: ZN_CARDS.map((v, i) => stmt(`z${v}`, `pH ${v}`, { x: 24 + i * 48, y: 69 })),
      fixtures: [pszincFixture('zinc', { x: 74, y: 32 }, 'look')],
      zones: {
        slots: [
          { id: 'ion', label: '$\\ce{Zn^2+}$ in solution', at: { x: 26, y: 80 }, size: { w: 40, h: 9 } },
          { id: 'solid', label: '$\\ce{Zn(OH)2}$, solid', at: { x: 74, y: 80 }, size: { w: 40, h: 9 } },
          { id: 'held', label: '$\\ce{Zn(OH)4^2-}$ in solution', at: { x: 122, y: 80 }, size: { w: 40, h: 9 } }
        ]
      }
    }, { w: 148, h: 88.4, recorder: { at: { x: 144, y: 69.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Step through the pH values, and note where the beaker is clear and where it is white.',
      'Compare the amount of hydroxide at the two ends where the beaker is clear.',
      'Holding a zinc ion takes four hydroxide ions, so ask at which end there are enough of them.'
    ],
    check(state) {
      const got = Object.fromEntries(ZN_CARDS.map(v => [v, slotOf(state, `z${v}`)]));
      if (Object.values(got).some(g => !g)) return { ok: false, notYet: true, msg: 'Place all three pH cards.' };
      if (got[5] === 'ion' && got[10] === 'solid' && got[14] === 'held') return { ok: true };
      if (got[10] !== 'solid') return { ok: false, msg: 'Look into the beaker at pH 10. What is lying in it?' };
      return { ok: false, msg: 'Both ends are clear, but for different reasons. At which pH are there hydroxide ions to spare?' };
    },
    reward: {
      log: 'Zinc: $\\ce{Zn^2+}$ at pH 5, solid at pH 10, $\\ce{Zn(OH)4^2-}$ at pH 14.',
      title: 'It Dissolves at Both Ends',
      body: 'A few hydroxide ions bring zinc down as a solid, and a great many lift it back up. A hydroxide that dissolves in acid and in base alike is called amphoteric.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-ends',
    title: 'Both Ends of the Graph',
    briefing: {
      speaker: SPEAKER,
      body: 'The left side of this curve is $\\ce{Zn^2+}$ and the right side is $\\ce{Zn(OH)4^2-}$. Each marked point gives the constant for the reaction written for its side.'
    },
    prompt: 'What is $K_f$ for $\\ce{Zn(OH)4^2-}$?',
    entry: { id: 'kf', label: '$K_f$ (e.g. 2.0e3)', unit: '' },
    widget,
    table: typedTable(pszincFixture('zinc', TYPED_AT, 'graph')),
    hints: [
      'Turn each marked pH into a hydroxide concentration.',
      'Compare the reactions on the two sides with the one that $K_f$ stands for.',
      'Taking the left reaction away from the right one leaves zinc ions and four hydroxide ions coming together.'
    ],
    check: typedCheck('kf', ZINC.kf, {
      ask: 'Type $K_f$.', tol: 0.06,
      misses: [
        [znMost(14), 'That is $K$ for the right side, solid included. $K_f$ starts from $\\ce{Zn^2+}$, so the left side is needed too.'],
        [ZINC.ksp, 'That is $K_{sp}$, from the left side. Now combine it with the right side.'],
        [znMost(14) * ZINC.ksp, 'The solid is on the left of both reactions, so one of the two is turned round and its $K$ is divided.'],
        [znMost(14) / znMost(8), 'Those are concentrations. At pH 8, $K_{sp} = [\\ce{Zn^2+}][\\ce{OH-}]^2$, with $[\\ce{OH-}] = 10^{-6}$ M.']
      ],
      other: 'Get $K_{sp}$ from the point at pH 8 and the other $K$ from the point at pH 14, then divide.'
    }),
    reward: {
      log: '$K_{sp} = 3.0 \\times 10^{-17}$ and $K_f = 2.8 \\times 10^{15}$, from two points.',
      title: 'Two Points, Two Constants',
      body: 'Each branch of the curve is one equilibrium with the same solid. Reading one point on each gave $K_{sp}$ and then $K_f$, with no measurement of the held form at all.',
      math: {
        find: '$K_f$ from the two marked points',
        steps: [
          { tex: '\\text{pH } 8\\text{: } K_{sp} = \\hl{3.0 \\times 10^{-5}} \\times (10^{-6})^2 = 3.0 \\times 10^{-17}', say: 'On the left, dissolved zinc is $\\ce{Zn^2+}$.' },
          { tex: '\\text{pH } 14\\text{: } K = \\frac{[\\ce{Zn(OH)4^2-}]}{[\\ce{OH-}]^2} = \\frac{\\hl{0.084}}{1.0^2} = 0.084', say: 'On the right, it is held by hydroxide.' },
          { tex: 'K = K_{sp}K_f \\;\\Rightarrow\\; K_f = \\frac{\\hl{0.084}}{\\hl{3.0 \\times 10^{-17}}} = \\hl{2.8 \\times 10^{15}}', say: 'The right reaction is the left one followed by the ion forming.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-copper',
    title: 'The Copper Leach',
    briefing: {
      speaker: SPEAKER,
      body: 'Copper(II) hydroxide lies in a buffer of ammonia and ammonium ions. The buffer sets the hydroxide, the hydroxide limits free copper, and ammonia holds copper in solution.'
    },
    prompt: 'What is the concentration of $\\ce{Cu(NH3)4^2+}$ over the solid?',
    entry: { id: 'cu', label: '$[\\ce{Cu(NH3)4^2+}]$', unit: 'M' },
    widget,
    table: typedTable(pscopperFixture('cu', TYPED_AT)),
    hints: [
      'Start with the constant in which only one concentration is unknown.',
      'Compare what each answer gives you with what the next constant needs.',
      'The order is hydroxide, then free copper, then copper held by ammonia.'
    ],
    check: typedCheck('cu', CU_HELD, {
      ask: 'Type the concentration.', tol: 0.05,
      misses: [
        [CU_FREE, 'That is the free $\\ce{Cu^2+}$. Use it in $K_f$ to find what ammonia is holding.'],
        [COPPER.kf * CU_FREE * COPPER.nh3, 'Four ammonia molecules hold each copper ion, so $[\\ce{NH3}]$ goes to the fourth power.'],
        [COPPER.kf * (COPPER.ksp / 1.8e-5) * 1e-4, 'Hydroxide is squared in this $K_{sp}$.'],
        [COPPER.kf * CU_FREE, 'The ammonia concentration has to go into $K_f$, to the fourth power.']
      ],
      other: 'Find $[\\ce{OH-}]$ from $K_b$, then $[\\ce{Cu^2+}]$ from $K_{sp}$, then put it into $K_f$.'
    }),
    reward: {
      log: 'Three constants in a row: 0.075 M copper in solution.',
      title: 'One Beaker, Three Equilibria',
      body: 'Free copper is under $10^{-10}$ M, and yet 0.075 M is dissolved, deep blue. Every equilibrium in the beaker shares its concentrations with the others, so each answer goes into the next.',
      math: {
        find: 'the copper held by ammonia',
        steps: [
          { tex: '[\\ce{OH-}] = K_b\\frac{[\\ce{NH3}]}{[\\ce{NH4+}]} = \\hl{1.8 \\times 10^{-5}}\\text{ M}', say: 'The two halves of the buffer are equal, so they cancel.' },
          { tex: '[\\ce{Cu^2+}] = \\frac{K_{sp}}{[\\ce{OH-}]^2} = \\frac{\\hl{2.2 \\times 10^{-20}}}{(\\hl{1.8 \\times 10^{-5}})^2} = 6.8 \\times 10^{-11}\\text{ M}', say: 'The hydroxide limits the free copper.' },
          { tex: '[\\ce{Cu(NH3)4^2+}] = K_f[\\ce{Cu^2+}][\\ce{NH3}]^4 = \\hl{1.1 \\times 10^{13}} \\times 6.8 \\times 10^{-11} \\times \\hl{0.10}^4 = \\hl{0.075\\text{ M}}', say: 'Ammonia holds far more than is free.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Solids That Answer to pH Settled',
  body: 'Acid dissolves a solid when it can take the solid\'s ion away, and it brings one back when it takes a ligand away. Where several equilibria share an ion, one chain of constants gives every concentration.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [put('CaF2')],
  [typed('s', '1.3e-3')],
  [typed('zn', '2.0e-5')],
  [dial('sulf', 'pH', 4), typed('ph', '2.89')],
  [put('solid')],
  [dial('zinc', 'pH', 3), put('z5', 'slot:ion'), put('z10', 'slot:solid'), put('z14', 'slot:held')],
  [typed('kf', '2.8e15')],
  [typed('cu', '0.075')]
];

export const MISSES = [
  [],
  [typed('s', '2.1e-4')],
  [typed('zn', '2.0e-4')],
  [typed('ph', '2.5')],
  [put('none')],
  [put('z5', 'slot:held'), put('z10', 'slot:solid'), put('z14', 'slot:ion')],
  [typed('kf', '0.084')],
  [typed('cu', '6.8e-11')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { S_ACID, S_WATER, ZN_LEFT, PH_FE, KF: ZINC.kf, CU_HELD, K_ACID_AGCL };
