/**
 * leads/tallow.js — Tallow's side leads (unit01).
 *
 * `tallow-story` traces a torn tarp scrap left near the broken salt bin back to Deepcut Seven,
 * a mining station cut off by the Four Guilds years ago.
 * `tallow-check` is a field check on `q6-weigh`: count the missing food packs by weighing the crate.
 * Both file pieces of the Deepcut Seven thread (`src/story/threads.js`).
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
      register: { look: 'ledger', label: 'Old Crew Book', near: 'bag-inside', pos: [-24.25, 9.25], yaw: -0.32 }
    },
    steps: [
      {
        do: 'talk', who: 'tallow-watch',
        say: [
          'Last night two hooded workers crossed the flat carrying a heavy crate.',
          'One caught a tarp on the truck track. Bring me what tore off.'
        ]
      },
      {
        do: 'find',
        item: { id: 'tarp', kind: 'tarp', label: 'Scorched Tarp Scrap', pos: [-40, 0] },
        remind: ['The tarp scrap should still be by the truck tracks on the west edge.']
      },
      {
        do: 'deliver', to: 'tallow-watch',
        say: [
          'There’s a stamp under the soot: DC-7.',
          'Tomas keeps the old crew book in the bagging shed.'
        ]
      },
      {
        do: 'inspect', prop: 'register',
        remind: ['Check the old crew book in the bagging shed for DC-7.'],
        say: [
          'DC-7 is Deepcut Seven, a mining crew the Four Guilds cut off years ago.',
          'A pencil note in the margin says the workers were still there.'
        ]
      }
    ],
    pieces: ['tallow-stencil'],
    taskNote: {
      title: 'Tallow · Night Watch Report',
      speaker: 'Orrin Sabe',
      text: 'A torn tarp scrap found by the truck tracks, scorched along one edge.'
    },
    note: {
      title: 'Tallow · Deepcut Seven',
      speaker: 'Orrin Sabe',
      text: 'The tarp carries the stamp DC-7: Deepcut Seven, a crew the Four Guilds cut off years ago.'
    }
  },

  'tallow-check': {
    id: 'tallow-check',
    worldId: 'unit01',
    kind: 'check',
    giver: 'tallow-foreman',
    requires: { benches: ['unit01/q6-weigh'] },
    props: {
      'ration-crate': { look: 'ration-scale', label: 'Food Crate', near: 'loadout', pos: [-22.75, 20.25], yaw: -1.62 }
    },
    steps: [
      {
        do: 'talk', who: 'tallow-foreman',
        say: [
          'Whoever broke into the salt bin opened our food crate too.',
          'Nobody counted the packs before they left. Can you figure out how many are gone?'
        ]
      },
      {
        do: 'check', prop: 'ration-crate', check: 'tallow-rations',
        remind: ['The food crate sits on the scale by the loadout bay.']
      },
      {
        do: 'talk', who: 'tallow-foreman',
        say: [
          'Thirty-six food packs is enough to feed a whole crew.',
          'Whoever took them wasn’t pulling off a trick. They were feeding people.'
        ]
      }
    ],
    pieces: ['tallow-rations'],
    note: {
      title: 'Tallow · The Food Crate',
      speaker: 'Dario Venn',
      text: 'Thirty-six food packs went missing along with the salt. That is food for a whole crew.'
    }
  }
});
