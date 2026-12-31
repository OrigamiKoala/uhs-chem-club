/**
 * unit09-acids-and-bases.js — Learn world 9: Acids and Bases.
 *
 * Verdigris. Eight benches on the ph kit (`table/kits/ph.js`) and the Leach, a boss at the pump house of the acid marsh:
 *   1. q1-handover   — The Handover (CED 8.1)
 *   2. q2-scale      — Reading the Scale (CED 8.1, 8.2)
 *   3. q3-weak       — Weak Acids and Bases (CED 8.3)               built (the vertical slice)
 *   4. q4-structure  — Acid Strength and Structure (CED 8.6)
 *   5. q5-salts      — Neutralization and Salts (CED 8.4)
 *   6. q6-titrate    — Titration Curves (CED 8.5, 8.7)
 *   7. q7-buffer     — Buffers (CED 8.4, 8.8, 8.9)
 *   8. q8-capacity   — pKa, Protonation and Capacity (CED 8.7, 8.10, 8.11)
 *   9. boss-leach    — The Leach
 * Spec and build record: docs/plans/verdigris-world.md. A quest is `draft` with `module: null` until its bench is built.
 */

export const UNIT_09 = {
  id: 'unit09',
  order: 9,
  code: '09',
  unit: 'Unit 9',
  world: 'Verdigris',
  place: 'Acid marsh',
  title: 'Acids and Bases',
  line: 'Proton transfer, the pH scale, weak acids and bases, titrations and buffers.',
  brief: 'Acids donate protons to bases, and pH measures the hydronium they form. In Verdigris, test marsh water, see what makes an acid strong, follow a titration, and learn what keeps pH steady.',

  quests: [
    {
      id: 'q1-handover',
      title: 'Proton Transfer',
      line: 'Green runoff is corroding the fort pipes; find what an acid does to water.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit09/q1-handover.js')
    },
    {
      id: 'q2-scale',
      title: 'pH and pOH',
      line: 'Find what the pH number actually measures in the marsh water.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit09/q2-scale.js')
    },
    {
      id: 'q3-weak',
      title: 'Weak Acids and Bases',
      line: 'Two tanks hold the same concentration of acid; find why their pH readings differ.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit09/q3-weak.js')
    },
    {
      id: 'q4-structure',
      title: 'Acid Strength and Structure',
      line: 'Find what makes one acid far stronger than another.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit09/q4-structure.js')
    },
    {
      id: 'q5-salts',
      title: 'Neutralization and Salts',
      line: 'A neutralized tank was called safe; measure what was left in the water.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit09/q5-salts.js')
    },
    {
      id: 'q9-titrate',
      title: 'Titration',
      line: 'Measure an unknown acid with a burette and see how indicators switch color.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit09/q9-titrate.js')
    },
    {
      id: 'q6-titrate',
      title: 'Titration Curves',
      line: 'Track pH as base is added to see what a titration curve shows.',
      arena: 'bench',
      stageCount: 10,
      status: 'live',
      module: () => import('../quests/unit09/q6-titrate.js')
    },
    {
      id: 'q7-buffer',
      title: 'Buffers',
      line: 'One sluice resists acid and another does not; find what keeps the pH steady.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit09/q7-buffer.js')
    },
    {
      id: 'q8-capacity',
      title: 'Buffer Capacity',
      line: 'The sluice held, then failed; find how much it could take.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit09/q8-capacity.js')
    },
    {
      id: 'q10-polyprotic',
      title: 'Polyprotic Acids',
      line: 'Three drums of phosphate lost their labels; find which form is in each solution.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit09/q10-polyprotic.js')
    },
    {
      id: 'q11-solids',
      title: 'Solubility and pH',
      line: 'Acid cleared the crust from one pipe and not the next; find which solids dissolve.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit09/q11-solids.js')
    },
    {
      id: 'boss-leach',
      title: 'The Leach',
      line: 'The sump pump at the pump house calls every vessel safe; test five vessels against it.',
      arena: 'boss',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit09/boss-leach.js')
    }
  ]
};
