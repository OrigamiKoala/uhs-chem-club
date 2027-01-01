/**
 * unit06-states-of-matter.js — Learn world 6: States of Matter.
 *
 * Mirrowen. Eleven benches on the matter kit (`table/kits/matter.js`, which extends the heat kit) and The Undertow, a boss encounter:
 *   1. q1-states    — Three States (CED 3.3)
 *   2. q2-grip      — The Grip Between (CED 3.1)
 *   3. q3-boil      — Liquids and Vapour (CED 3.1, 3.2)
 *   4. q4-solids    — Kinds of Solid (CED 3.2, 3.3)
 *   5. q5-crossing  — The Crossing (CED 6.5)
 *   6. q6-solution  — Taken Into Solution (CED 3.7, 3.8, 3.10, 6.1, 6.4)
 *   7. q11-measure  — Measuring and Making (CED 3.7, 3.13 and the laboratory practices)
 *   8. q7-separate  — Pulling Apart (CED 3.9)
 *   9. q10-closed   — Closed Containers (optional, past AP: `docs/plans/usnco-coverage-and-quest-plan.md`)
 *   9. boss-undertow — The Undertow (CED 3.1, 3.3, 3.10, 6.5)
 *
 * The spec and the build record are `docs/plans/mirrowen-world.md`.
 */

export const UNIT_06 = {
  id: 'unit06',
  order: 6,
  code: '06',
  unit: 'Unit 6',
  world: 'Mirrowen',
  place: 'Tidal shelf',
  title: 'States of Matter',
  line: 'Intermolecular forces, phase changes, and solutions.',
  brief: 'Investigate intermolecular forces, vapor pressure, phase transitions, heating curves, and solutions across eleven benches.',

  quests: [
    {
      id: 'q1-states',
      title: 'States of Matter',
      line: 'Solid, liquid or gas: what the molecules are doing, and what they are not.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit06/q1-states.js')
    },
    {
      id: 'q2-grip',
      title: 'Intermolecular Forces',
      line: 'What one molecule does to the molecule beside it.',
      arena: 'bench',
      stageCount: 11,
      status: 'live',
      module: () => import('../quests/unit06/q2-grip.js')
    },
    {
      id: 'q3-boil',
      title: 'Vapor Pressure',
      line: 'A sealed flask rises to a pressure and stops. Find out why, and when it boils.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit06/q3-boil.js')
    },
    {
      id: 'q4-solids',
      title: 'Types of Solids',
      line: 'Glass shatters and quartz does not. Same silicon, different order.',
      arena: 'bench',
      stageCount: 10,
      status: 'live',
      module: () => import('../quests/unit06/q4-solids.js')
    },
    {
      id: 'q5-crossing',
      title: 'Phase Changes',
      line: 'Add heat and the temperature stops rising. Find out where the energy went.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit06/q5-crossing.js')
    },
    {
      id: 'q6-solution',
      title: 'Solutions and Solubility',
      line: 'A solid dissolves and remains in the flask.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit06/q6-solution.js')
    },
    {
      id: 'q11-measure',
      title: 'Measuring and Making',
      line: 'Read the glass, make the solution, and find what one mistake does.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      module: () => import('../quests/unit06/q11-measure.js')
    },
    {
      id: 'q7-separate',
      title: 'Separating Mixtures',
      line: 'Get one thing out of another without changing either.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      module: () => import('../quests/unit06/q7-separate.js')
    },
    {
      id: 'q10-closed',
      title: 'Closed Containers',
      line: 'Liquid sealed in a flask, vapor under a piston, and a solid that sinks.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit06/q10-closed.js')
    },
    {
      id: 'q8-fraction',
      title: 'Mole Fraction and Vapor',
      line: 'A drum marked heavy fuel caught fire at the lid, the way light fuel does. The vapor over it was not what the label said.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit06/q8-fraction.js')
    },
    {
      id: 'q9-particles',
      title: 'Counting Particles',
      line: 'Two barrels stood outside all night with the same amount dissolved in each. One froze solid and one stayed liquid.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit06/q9-particles.js')
    },
    {
      id: 'boss-undertow',
      title: 'The Undertow',
      line: 'A brine crawler drags the harbour toward the freeze.',
      arena: 'boss',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit06/boss-undertow.js')
    }
  ]
};
