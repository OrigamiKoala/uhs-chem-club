/**
 * unit07-stoichiometry.js — Learn world 7: Stoichiometry and Reactions.
 *
 * See unit01-atoms.js for how a quest is built and flipped live.
 *
 * THE FIRST BENCH CAME FROM LIGAR. `q1-recipe` (fixed composition, percent
 * composition, empirical formula) was built as Ligar's bench three and moved here
 * when the road was reordered. Ligar's bench four, the mole, went on to Tallow
 * (`unit01/q6-weigh`), because the worlds between Ligar and Kettle need it.
 */

export const UNIT_07 = {
  id: 'unit07',
  order: 7,
  code: '07',
  unit: 'Unit 7',
  world: 'Kettle',
  place: 'Foundry works',
  title: 'Stoichiometry and Reactions',
  line: 'Chemical equations, reaction types, and stoichiometry.',
  brief: 'Practice balancing chemical equations, identifying reaction types, determining limiting reactants, and calculating reaction stoichiometry across ten benches and a furnace boss, with four optional benches on the reactions of ions, metals and nonmetals.',

  quests: [
    {
      id: 'q2-names',
      title: 'Names and Formulas',
      line: "Read the chemical labels on the foundry's samples.",
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit07/q2-names.js')
    },
    {
      id: 'q3-change',
      title: 'Physical or Chemical',
      line: "Does the ore turn into something new?",
      arena: 'bench',
      stageCount: 6,
      status: 'live',
      module: () => import('../quests/unit07/q3-change.js')
    },
    {
      id: 'q4-balance',
      title: 'Balancing Equations',
      line: "Count the atoms on both sides of the furnace equation.",
      arena: 'bench',
      stageCount: 11,
      status: 'live',
      module: () => import('../quests/unit07/q4-balance.js')
    },
    {
      id: 'q5-ionic',
      title: 'Net Ionic Equations',
      line: "Find which ions in the cloudy pond reacted.",
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit07/q5-ionic.js')
    },
    {
      id: 'q6-stoich',
      title: 'Stoichiometry',
      line: 'Forty tons of ore: how much iron can it give?',
      arena: 'bench',
      stageCount: 13,
      status: 'live',
      module: () => import('../quests/unit07/q6-stoich.js')
    },
    {
      id: 'q8-kinds',
      title: 'Reaction Types',
      line: "Identify what each reaction on the furnace log is doing.",
      arena: 'bench',
      stageCount: 10,
      status: 'live',
      module: () => import('../quests/unit07/q8-kinds.js')
    },
    {
      id: 'q12-predict',
      title: 'Predicting Products',
      line: 'Work out what forms before two substances are mixed.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      module: () => import('../quests/unit07/q12-predict.js')
    },
    {
      id: 'q11-leftover',
      title: 'After the Reaction',
      line: 'Work out what is left in the vessel, and what was there to begin with.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      module: () => import('../quests/unit07/q11-leftover.js')
    },
    {
      id: 'q10-formula',
      title: 'Finding a Formula',
      line: 'Work out what an unknown solid is made of from masses alone.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit07/q10-formula.js')
    },
    {
      id: 'q9-hsab',
      title: 'Hard–Soft Ions',
      line: 'Predict precipitation and reactions by hard and soft ions.',
      arena: 'bench',
      stageCount: 6,
      status: 'live',
      optional: true,
      module: () => import('../quests/unit07/q9-hsab.js')
    },
    {
      id: 'q13-colors',
      title: 'Colors of Ions',
      line: 'Name an ion from its flame, its color and the solids it forms.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit07/q13-colors.js')
    },
    {
      id: 'q14-tests',
      title: 'Naming an Unknown',
      line: 'Find out which ions are in a solution, one solid at a time.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit07/q14-tests.js')
    },
    {
      id: 'q15-metals',
      title: 'Reactions of Metals',
      line: 'Work out what a metal does with water, air, ammonia, acid and base.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit07/q15-metals.js')
    },
    {
      id: 'q16-nonmetals',
      title: 'Reactions of Nonmetals',
      line: 'Work out what nonmetals and their compounds do from oxidation numbers.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit07/q16-nonmetals.js')
    },
    {
      id: 'boss-golem',
      title: 'Recipe Golem',
      line: "Starve the foundry golem and calculate its stoichiometry.",
      arena: 'boss',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit07/boss-golem.js')
    }
  ]
};
