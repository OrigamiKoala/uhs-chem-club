/**
 * names.js — The body each world's boss is built as (a folder of `public/foes/`), and how it comes on: `hovers` metres off the ground, and `light`,
 * how much of the day there is where it stands. Thornmere's bosses are in `chamber/foe.js`.
 */
export const BODIES = {
  'the hopper':        { id: 'hopper', enter: 'drop' },
  'the lantern-eater': { id: 'eater', enter: 'glide', hovers: 0.9, light: 0.35 },
  'basalt warden':     { id: 'warden', enter: 'stride' },
  'the compressor':    { id: 'compressor', enter: 'stride' },
  'the crucible':      { id: 'crucible', enter: 'stride', light: 0.45 },
  'the undertow':      { id: 'undertow', enter: 'stride' },
  'recipe golem':      { id: 'golem', enter: 'stride', light: 0.4 },
  'the tipper':        { id: 'tipper', enter: 'stride' },
  'the leach':         { id: 'leach', enter: 'stride' },
  'the clamp':         { id: 'clamp', enter: 'stride' },
  'the flare':         { id: 'flare', enter: 'stride', light: 0.45 },
  'the coil':          { id: 'coil', enter: 'stride' },
  'the core':          { id: 'core', enter: 'stride' }
};
