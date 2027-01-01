/**
 * unit12-transition-metals.js — Learn world 12: Lodestone (the transition metals). Spec and build record: `docs/plans/lodestone-world.md`.
 */

export const UNIT_12 = {
  id: 'unit12',
  order: 12,
  code: '12',
  unit: 'Unit 12',
  world: 'Lodestone',
  place: 'Iron canyons',
  title: 'Transition Metals',
  beyondAp: true,
  line: 'd electrons, multiple charges, complex ions, shapes, color, and magnetism.',
  brief: 'Explore how fourth-row metals arrange their d electrons, form multiple charges and complex ions, and produce color and magnetism.',

  quests: [
    { id: 'q1-dblock', title: 'The d-Block', line: 'Every sample is labeled iron, yet one holds a different +3 metal.', arena: 'bench', stageCount: 6, status: 'live', module: () => import('../quests/unit12/q1-dblock.js') },
    { id: 'q2-charges', title: 'Oxidation States', line: 'Two samples of the same metal carry different oxidation states.', arena: 'bench', stageCount: 6, status: 'live', module: () => import('../quests/unit12/q2-charges.js') },
    { id: 'q3-complex', title: 'Complex Ions', line: 'Solutions turned deep blue where ammonia entered.', arena: 'bench', stageCount: 8, status: 'live', module: () => import('../quests/unit12/q3-complex.js') },
    { id: 'q4-shapes', title: 'Shapes and Isomers', line: 'Two compounds share one formula but behave differently.', arena: 'bench', stageCount: 6, status: 'live', module: () => import('../quests/unit12/q4-shapes.js') },
    { id: 'q5-colour', title: 'Color From Split Orbitals', line: 'Color is the only label left on the samples.', arena: 'bench', stageCount: 8, status: 'live', module: () => import('../quests/unit12/q5-colour.js') },
    { id: 'q6-spin', title: 'Magnetism', line: 'The Coil attracts some samples and ignores others.', arena: 'bench', stageCount: 7, status: 'live', module: () => import('../quests/unit12/q6-spin.js') },
    { id: 'q7-isomers', title: 'Isomers of Complexes', line: 'Two drums came in with the same formula on the label, and one is violet and the other red. Find out how that can be.', arena: 'bench', stageCount: 9, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit12/q7-isomers.js') },
    { id: 'q8-field', title: 'Reading the Field', line: 'A load of zirconium tested pure and weighed far too much. Find out what was hiding in it.', arena: 'bench', stageCount: 9, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit12/q8-field.js') },
    { id: 'q9-bands', title: 'Bands and Semiconductors', line: 'A solar panel gives nothing under the heat lamps; find which light it can use.', arena: 'bench', stageCount: 7, status: 'live', optional: true, beyondAp: true, module: () => import('../quests/unit12/q9-bands.js') },
    { id: 'boss-coil', title: 'The Coil', line: 'Shut down the Fifth\'s sorting magnet.', arena: 'boss', stageCount: 5, status: 'live', module: () => import('../quests/unit12/boss-coil.js') }
  ]
};
