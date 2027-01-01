/**
 * unit10-electrochemistry.js — Learn world 10: Electrochemistry.
 *
 * CHART ONLY. Planned in `docs/plans/learn-quests.md`. Verdigris ends on one
 * substance handing a proton to another; Brinewire is the same idea with an
 * electron, and a wire to make it do work.
 *
 * See unit01-atoms.js for how a quest is built and flipped live.
 */

export const UNIT_10 = {
  id: 'unit10',
  order: 10,
  code: '10',
  unit: 'Unit 10',
  world: 'Brinewire',
  place: 'Copper marsh',
  title: 'Electrochemistry',
  line: 'Why metals corrode and how a galvanic cell produces electric current.',
  brief: 'Explore oxidation-reduction reactions, galvanic cells, standard reduction potentials, and electrolysis across eight benches.',

  quests: [
    { id: 'q1-halves', title: 'Oxidation & Redox', line: 'The pylons are corroding; track electrons, oxidation numbers, and redox agents.', arena: 'bench', stageCount: 8, status: 'live', module: () => import('../quests/unit10/q1-halves.js') },
    { id: 'q2-activity', title: 'Balancing Redox', line: 'Balance half-reactions step by step in acidic and basic solution.', arena: 'bench', stageCount: 9, status: 'live', module: () => import('../quests/unit10/q2-activity.js') },
    { id: 'q3-galvanic', title: 'Activity & Galvanic Cells', line: 'Rank metals by reactivity and wire them into working galvanic cells.', arena: 'bench', stageCount: 9, status: 'live', module: () => import('../quests/unit10/q3-galvanic.js') },
    { id: 'q4-potential', title: 'Cell Potential', line: 'Each marsh cell reads a different voltage; find what sets the voltage.', arena: 'bench', stageCount: 7, status: 'live', module: () => import('../quests/unit10/q4-potential.js') },
    { id: 'q5-load', title: 'Nernst Equation', line: 'The marsh cells fade over a day; find what a cell does as it runs.', arena: 'bench', stageCount: 9, status: 'live', module: () => import('../quests/unit10/q5-load.js') },
    { id: 'q6-electrolysis', title: 'Electrolysis', line: 'Someone is driving current through the pools; find what it does.', arena: 'bench', stageCount: 7, status: 'live', module: () => import('../quests/unit10/q6-electrolysis.js') },
    { id: 'q7-agents', title: 'Redox in Depth', line: 'A pool treated with purple permanganate was brown mud by morning. Find out where the purple went.', arena: 'bench', stageCount: 9, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit10/q7-agents.js') },
    { id: 'q8-compete', title: 'Which Ion Goes First', line: 'Two crates of flashlights went out with the night shift. One crate faded by midnight, and both held the same zinc.', arena: 'bench', stageCount: 9, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit10/q8-compete.js') },
    { id: 'q9-ladder', title: 'Reduction Ladders', line: 'Two iron piles stand in one sea and only one crumbles; find what holds iron together.', arena: 'bench', stageCount: 8, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit10/q9-ladder.js') },
    { id: 'q10-meter', title: 'Cells as Instruments', line: 'Only a voltmeter still works in the test lab; find how much a voltage can tell.', arena: 'bench', stageCount: 8, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit10/q10-meter.js') },
    { id: 'boss-clamp', title: 'The Clamp', line: 'The drain clamp holds five cells; test each of them using what you have learned.', arena: 'boss', stageCount: 5, status: 'live', module: () => import('../quests/unit10/boss-clamp.js') }
  ]
};
