/**
 * leads/tallow.js — Tallow's side leads (unit01). The pattern every world copies: docs/plans/side-leads-patterns.md.
 *
 * `tallow-story` grows out of the night watch's old side task (the scorched tarp, `fromTask: 'tallow-tarp'`): its
 * ask, find and return are steps 1-3, and the tarp now carries a station stencil the Guild register explains.
 * `tallow-check` is a field check on `q6-weigh`: count the ration packs the raiders took by weighing the crate.
 * Both file pieces of the Deepcut Seven thread (`src/story/threads.js`).
 *
 * Prop and item spots come from `node tools/npc/pick-lead-spots.mjs tallow`; `verify:leads` re-checks them.
 */

export const LEADS = Object.freeze({
  'tallow-story': {
    id: 'tallow-story',
    worldId: 'unit01',
    kind: 'story',
    giver: 'tallow-watch',
    fromTask: 'tallow-tarp',
    requires: {},
    props: {
      register: { look: 'ledger', label: 'Guild Register', near: 'bag-inside', pos: [-24.25, 9.25], yaw: -0.32 }
    },
    steps: [
      {
        do: 'talk', who: 'tallow-watch',
        say: [
          'The night of the raid I saw two hooded figures cross the pan by the hauler, carrying a dark crate.',
          'One snagged a tarp on the hauler\'s track. Bring me what is left of it.'
        ]
      },
      {
        do: 'find',
        item: { id: 'tarp', kind: 'tarp', label: 'Scorched Tarp Scrap', pos: [-40, 0] },
        remind: ['The scrap should still be by the hauler\'s tracks, at the west edge of the yard.']
      },
      {
        do: 'deliver', to: 'tallow-watch',
        say: [
          'Scorched along one edge, and under the soot there is a stencil: DC-7.',
          'That is no Guild code I know. Tomas keeps the old Guild register in the bagging shed.'
        ]
      },
      {
        do: 'inspect', prop: 'register',
        remind: ['The old Guild register is in the bagging shed. See if DC-7 is in it.'],
        say: [
          'DC-7: Deepcut Seven, a Mineral Mining borehole.',
          'Struck off thirty years ago on Manifest 30-A, "abandoned due to environmental attrition."',
          'In the margin, in pencil: "Crew still aboard."'
        ]
      }
    ],
    pieces: ['tallow-stencil'],
    taskNote: {
      title: 'Tallow · Night Watch Report',
      speaker: 'Orrin Sabe',
      text: 'A tarp scrap from the raiders\' crate, found by the hauler. One edge is scorched, as if it touched something very hot.'
    },
    note: {
      title: 'Tallow · Deepcut Seven',
      speaker: 'Orrin Sabe',
      text: 'The raiders\' tarp is stenciled DC-7. The Guild register lists Deepcut Seven, struck off thirty years ago with crew still aboard.'
    }
  },

  'tallow-check': {
    id: 'tallow-check',
    worldId: 'unit01',
    kind: 'check',
    giver: 'tallow-foreman',
    requires: { benches: ['unit01/q6-weigh'] },
    props: {
      'ration-crate': { look: 'ration-scale', label: 'Ration Crate', near: 'loadout', pos: [-22.75, 20.25], yaw: -1.62 }
    },
    steps: [
      {
        do: 'talk', who: 'tallow-foreman',
        say: [
          'The raiders broke open our ration crate as well as the salt drums.',
          'Nobody counted the packs before the raid. Can you work out how many they took?'
        ]
      },
      {
        do: 'check', prop: 'ration-crate', check: 'tallow-rations',
        remind: ['The ration crate is on the stores scale by the bagging dock.']
      },
      {
        do: 'talk', who: 'tallow-foreman',
        say: [
          'Thirty-six packs is weeks of food for a small crew. Nobody steals that to sell.',
          'Whoever raided us was feeding people.'
        ]
      }
    ],
    pieces: ['tallow-rations'],
    note: {
      title: 'Tallow · The Ration Crate',
      speaker: 'Dario Venn',
      text: 'The raiders took thirty-six ration packs as well as salt. That is food for a crew, not cargo to sell.'
    }
  }
});
