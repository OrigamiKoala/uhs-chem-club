/**
 * unit05-thermodynamics.js — Learn world 5: Thermodynamics.
 *
 * Ember Reach. Nine benches on the calorimeter and thermodynamic bench
 * (`engine/calorimeter.js`), and The Crucible, a boss encounter at the caldera rim:
 *   1. q1-flow        — Heat and Temperature (CED 6.1–6.3)
 *   2. q2-calorimetry — Calorimetry (CED 6.4)
 *   3. q3-enthalpy    — Enthalpy of Reaction (CED 6.6)
 *   4. q4-bonds       — Bond Enthalpies (CED 6.7)
 *   5. q5-hess        — Hess's Law and Formation (CED 6.8, 6.9)
 *   6. q6-entropy     — Entropy (CED 9.1, 9.2)
 *   7. q7-gibbs       — Free Energy (CED 9.3, 9.4, 9.6)
 *   8. boss-crucible  — The Crucible (CED 6.4, 6.7, 6.8, 9.2, 9.3)
 */

export const UNIT_05 = {
  id: 'unit05',
  order: 5,
  code: '05',
  unit: 'Unit 5',
  world: 'Ember Reach',
  place: 'Volcanic vent field',
  title: 'Thermodynamics',
  line: 'Heat flow, calorimetry, reaction enthalpy, bond energies, entropy, and free energy.',
  brief:
    'Where heat flows, how much energy reactions release or absorb, and why some changes happen on their own.',

  quests: [
    {
      id: 'q1-flow',
      title: 'Heat and Temperature',
      line: 'Touch a hot block to a cold one, watch their temperatures meet, and see which way heat flows.',
      arena: 'bench',
      stageCount: 4,
      status: 'live',
      module: () => import('../quests/unit05/q1-flow.js')
    },
    {
      id: 'q2-calorimetry',
      title: 'Calorimetry',
      line: 'Measure heat with a water bath: specific heat capacity, reaction heat, melting, and boiling.',
      arena: 'bench',
      stageCount: 10,
      status: 'live',
      module: () => import('../quests/unit05/q2-calorimetry.js')
    },
    {
      id: 'q3-enthalpy',
      title: 'Enthalpy of Reaction',
      line: 'Find reaction heat per mole, scale it to any amount, and compare fuels per gram.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit05/q3-enthalpy.js')
    },
    {
      id: 'q4-bonds',
      title: 'Bond Enthalpies',
      line: 'Estimate reaction heat by comparing the bonds broken with the bonds formed.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit05/q4-bonds.js')
    },
    {
      id: 'q5-hess',
      title: "Hess's Law and Formation",
      line: 'Combine measured steps to find the heat of a multi-step heating process using Hess\'s law and formation enthalpies.',
      arena: 'bench',
      stageCount: 7,
      status: 'live',
      module: () => import('../quests/unit05/q5-hess.js')
    },
    {
      id: 'q6-entropy',
      title: 'Entropy',
      line: 'See why particles spread out, how energy levels and the Third Law work, and how entropy changes.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      module: () => import('../quests/unit05/q6-entropy.js')
    },
    {
      id: 'q7-gibbs',
      title: 'Free Energy',
      line: 'Combine heat and entropy as free energy to predict when a change happens on its own.',
      arena: 'bench',
      stageCount: 8,
      status: 'live',
      module: () => import('../quests/unit05/q7-gibbs.js')
    },
    {
      id: 'q8-work',
      title: 'Heat and Work',
      line: 'The pump cylinder grew frost in a hot room, and nothing cold had touched it. The only thing that moved was the piston.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit05/q8-work.js')
    },
    {
      id: 'q9-lattice',
      title: 'Building a Crystal',
      line: 'A cask of white salt split on the wet floor and the puddle started to steam. Table salt does nothing of the kind.',
      arena: 'bench',
      stageCount: 9,
      status: 'live',
      optional: true,
      beyondAp: true,
      module: () => import('../quests/unit05/q9-lattice.js')
    },
    {
      id: 'boss-crucible',
      title: 'The Crucible',
      line: 'Solve five thermodynamics challenges covering calorimetry, bond energies, Hess\'s law, entropy, and free energy.',
      arena: 'boss',
      stageCount: 5,
      status: 'live',
      module: () => import('../quests/unit05/boss-crucible.js')
    }
  ]
};

export const UNIT05 = UNIT_05;
export default UNIT_05;
