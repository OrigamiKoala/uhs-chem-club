/**
 * manifest.js — Single registry of all pixel-art loops and cinematics.
 *
 * Every entry maps to a code-based pixel animation in `src/pixel/scenes.js`.
 */

export const MEDIA_MANIFEST = {
  // --- Loops (pixel banner & CRT loops) ---
  cockpit_loop: {
    id: 'cockpit_loop',
    kind: 'loop',
    scene: 'cockpit_loop',
    poster: '/art/landing-bg.jpg'
  },
  crucible_loop: {
    id: 'crucible_loop',
    kind: 'loop',
    scene: 'crucible_loop',
    poster: '/art/crucible.jpg'
  },
  starmap_loop: {
    id: 'starmap_loop',
    kind: 'loop',
    scene: 'starmap_loop',
    poster: '/art/starmap.jpg'
  },
  practice_loop: {
    id: 'practice_loop',
    kind: 'loop',
    scene: 'practice_loop',
    poster: '/loops/practice.jpg'
  },
  comms_loop: {
    id: 'comms_loop',
    kind: 'loop',
    scene: 'comms_loop',
    poster: '/art/comms.jpg'
  },
  cargo_loop: {
    id: 'cargo_loop',
    kind: 'loop',
    scene: 'cargo_loop',
    poster: '/art/cargo.jpg'
  },
  quarters_loop: {
    id: 'quarters_loop',
    kind: 'loop',
    scene: 'quarters_loop',
    poster: '/art/quarters.jpg'
  },
  airlock_loop: {
    id: 'airlock_loop',
    kind: 'loop',
    scene: 'airlock_loop',
    poster: '/art/airlock.jpg'
  },
  vess_transmission: {
    id: 'vess_transmission',
    kind: 'loop',
    scene: 'vess_transmission',
    poster: '/art/comms.jpg'
  },
  guild_mining: {
    id: 'guild_mining',
    kind: 'loop',
    scene: 'guild_mining',
    poster: '/art/factions.jpg'
  },
  guild_air: {
    id: 'guild_air',
    kind: 'loop',
    scene: 'guild_air',
    poster: '/art/factions.jpg'
  },
  guild_fire: {
    id: 'guild_fire',
    kind: 'loop',
    scene: 'guild_fire',
    poster: '/art/factions.jpg'
  },
  guild_water: {
    id: 'guild_water',
    kind: 'loop',
    scene: 'guild_water',
    poster: '/art/hero_desert_outpost.jpg'
  },

  // --- Cinematics (played once, pixel-art 16:9 canvas, click-to-skip) ---
  cold_open: {
    id: 'cold_open',
    kind: 'cinematic',
    scene: 'cold_open',
    duration: 8,
    poster: '/art/landing-bg.jpg',
    captions: [
      { start: 0, end: 4, text: '[Instrument relays click in sequence... Cockpit wakes]' },
      { start: 4, end: 8, text: 'Vess: "Signal\'s weak out here. The Avalon\'s still hiring."' }
    ]
  },
  launch: {
    id: 'launch',
    kind: 'cinematic',
    scene: 'launch',
    duration: 8,
    poster: '/art/bridge.jpg',
    captions: [
      { start: 0, end: 4, text: '[Throttle levers thrust forward. Engines whine to life]' },
      { start: 4, end: 8, text: 'Vess: "Hang on to something solid. We\'re dropping into orbit."' }
    ]
  },
  erebus_descent: {
    id: 'erebus_descent',
    kind: 'cinematic',
    scene: 'erebus_descent',
    duration: 19,
    poster: '/art/hero_desert_outpost.jpg',
    captions: [
      { start: 0, end: 5, text: '[Hull groans under atmospheric friction]' },
      { start: 5, end: 9, text: 'Vess: "Erebus below. The Charge Gardens went dark forty years ago."' },
      { start: 10, end: 14, text: '[Breaking through haze... desert wind howling over pylons]' },
      { start: 14, end: 19, text: 'Vess: "Charge Gardens dead ahead across the dune line."' }
    ]
  },
  gardens_reveal: {
    id: 'gardens_reveal',
    kind: 'cinematic',
    scene: 'gardens_reveal',
    duration: 8,
    poster: '/art/hero_desert_outpost.jpg',
    captions: [
      { start: 0, end: 4, text: '[Desert wind scours the abandoned pylon field]' },
      { start: 4, end: 8, text: 'Vess: "Twenty relay pylons buried in the dust. Light the first one."' }
    ]
  },
  pylon_wake: {
    id: 'pylon_wake',
    kind: 'cinematic',
    scene: 'pylon_wake',
    duration: 8,
    poster: '/art/crucible.jpg',
    captions: [
      { start: 0, end: 4, text: '[Heavy mechanical clank... filament warms from dull red to amber]' },
      { start: 4, end: 8, text: 'Vess: "Relay online. Sand is vibrating across the dune."' }
    ]
  },
  gardens_restored: {
    id: 'gardens_restored',
    kind: 'cinematic',
    scene: 'gardens_restored',
    duration: 18,
    poster: '/art/hero_desert_outpost.jpg',
    captions: [
      { start: 0, end: 5, text: '[Pylon lamps ignite ring by ring across the desert field]' },
      { start: 5, end: 11, text: 'Vess: "The entire field is singing in key. Full grid restored."' },
      { start: 11, end: 18, text: 'Vess: "Check the cargo hold. The quartermaster left a crate for you."' }
    ]
  },
  item_award: {
    id: 'item_award',
    kind: 'cinematic',
    scene: 'item_award',
    duration: 8,
    poster: '/art/cargo.jpg',
    captions: [
      { start: 0, end: 4, text: '[Cargo clamp snaps open... pneumatic hiss vents amber light]' },
      { start: 4, end: 8, text: 'Vess: "Quartermaster crate unsealed. You earned this."' }
    ]
  }
};
