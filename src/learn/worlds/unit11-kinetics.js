/**
 * unit11-kinetics.js — Learn world 11: Quicklight (Kinetics).
 */

export const UNIT_11 = {
  id: 'unit11',
  order: 11,
  code: '11',
  unit: 'Unit 11',
  world: 'Quicklight',
  place: 'Storm belt',
  title: 'Kinetics',
  line: 'Reaction rates, rate laws, mechanisms, activation energy, and catalysis.',
  brief: 'Measure reaction rates, find rate laws, test collisions, trace reaction steps, and see how catalysts work across nine refinery benches.',

  quests: [
    {
      id: 'q1-watch',
      title: 'Reaction Rates',
      line: 'Two feed lines make the same fuel, yet one tower is already overheating.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit11/q1-watch.js')
    },
    {
      id: 'q2-law',
      title: 'The Rate Law',
      line: 'Three feeds enter the manifold, yet only two change how fast the tank heats.',
      arena: 'bench',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit11/q2-law.js')
    },
    {
      id: 'q3-time',
      title: 'Integrated Rate Laws',
      line: 'Half the fuel broke down in twenty seconds. How long until half of what is left is gone?',
      arena: 'bench',
      stageCount: 10,
      status: 'live',
      module: () => import('../quests/unit11/q3-time.js')
    },
    {
      id: 'q4-collide',
      title: 'Activation Energy',
      line: 'Fuel vapor sits in the cold tank without burning, even though burning releases energy.',
      arena: 'bench',
      stageCount: 11,
      status: 'live',
      module: () => import('../quests/unit11/q4-collide.js')
    },
    {
      id: 'q5-steps',
      title: 'Reaction Mechanisms',
      line: 'The additive runs in two steps, and only one of them controls how fast the tank burns.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit11/q5-steps.js')
    },
    {
      id: 'q6-shortcut',
      title: 'Catalysts',
      line: 'A trace of powder in the vent speeds the burn tenfold and never runs out.',
      arena: 'bench',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit11/q6-shortcut.js')
    },
    {
      id: 'q7-orders',
      title: 'Rate Laws in the Lab',
      line: 'A dye fades, a clear flask turns blue, and the rate falls tenfold with every step in pH.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit11/q7-orders.js')
    },
    {
      id: 'q8-steady',
      title: 'A Steady Middle',
      line: 'The ozone alarm climbs for a moment, then sits at one reading all night. Something is using the gas up.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit11/q8-steady.js')
    },
    {
      id: 'q9-paths',
      title: 'Competing Reactions',
      line: 'The hot bed makes two products from one feed. Which one wins, and can it be changed?',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit11/q9-paths.js')
    },
    {
      id: 'boss-flare',
      title: 'The Flare',
      line: 'Stabilize the runaway cracking tower.',
      arena: 'boss',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit11/boss-flare.js')
    }
  ]
};
