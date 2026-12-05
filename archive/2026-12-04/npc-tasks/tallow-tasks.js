// Tallow's TASKS as they stood in src/npc/tallow-crew.js before side leads (2026-12-04).
/**
 * Side tasks. No XP and nothing gated (the Learn track pays none): the reward is the thank-you and a note
 * filed on the Case Board (`story/lore.js`, id `crew:<task id>`).
 */
export const TASKS = Object.freeze({
  'tallow-tarp': {
    id: 'tallow-tarp',
    worldId: 'unit01',
    giver: 'tallow-watch',
    item: { label: 'Scorched Tarp Scrap', pos: [-40, 0] },
    ask: [
      'The night of the raid I saw two hooded figures cross the pan by the hauler, carrying a dark crate.',
      'One snagged a tarp on the hauler\'s track. Bring me what is left of it.'
    ],
    remind: ['The scrap should still be by the hauler\'s tracks, at the west edge of the yard.'],
    thanks: [
      'That is it. Scorched along one edge, as if it touched something very hot.',
      'I will log it. Whatever they carried, it was not salt.'
    ],
    note: {
      title: 'Tallow · Night Watch Report',
      speaker: 'Orrin Sabe',
      text: 'A tarp scrap from the raiders\' crate, found by the hauler. One edge is scorched, as if it touched something very hot.'
    }
  }
});

