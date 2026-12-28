/**
 * bosses.js — What each boss does in an assault. PURE data for `sim.js`.
 *
 * An attack is a list of beats. A beat `{ t, kind, tell, at, r, limb, look }` is shown `t` seconds in and lands `tell` seconds after that.
 *   at    where it is aimed, fixed when it is shown: 'you' (default), 'lead' (where you are running to), 'side' (just beside you),
 *         'any', 'mid', or a number from -1 to 1 across the ground. `off` adds metres.
 *   r     half its width in metres (for a wall: half the width of the way out)
 *   limb  what the body does it with: armL, armR, both, head, body, legs
 *   look  what it is drawn as
 * On the attack: `open` seconds its weak point stands uncovered afterwards, `weak` which one, `crack` how much hurt to that weak point
 * during the wind-up stops the attack dead, `from` how far into the fight (0 first phase, 1 last) it is learned, `w` how often it comes.
 */

const zone = (t, limb, o = {}) => ({ t, kind: 'zone', limb, tell: 0.9, r: 1.25, look: 'slam', ...o });
const rain = (t, n, gap, o = {}) => Array.from({ length: n }, (_, i) => ({ t: t + i * gap, kind: 'zone', limb: 'body', tell: 1.0, r: 0.95, look: 'drop', at: i % 2 ? 'any' : 'you', ...o }));
const bolt = (t, limb, o = {}) => ({ t, kind: 'bolt', limb, tell: 0.85, r: 0.75, look: 'slag', ...o });
const fan = (t, limb, offs, o = {}) => offs.map(off => bolt(t, limb, { off, ...o }));
const seek = (t, off, o = {}) => ({ t, kind: 'seeker', limb: 'body', tell: 2.9, off, hp: 3, look: 'ember', ...o });
const wave = (t, limb, o = {}) => ({ t, kind: 'wave', limb, tell: 1.0, look: 'dust', ...o });
const sweep = (t, limb, dir, o = {}) => ({ t, kind: 'sweep', limb, dir, tell: 0.95, span: 0.42, look: 'limb', ...o });
const beam = (t, limb, stay, o = {}) => ({ t, kind: 'beam', limb, tell: 0.95, stay, v: 3.4, r: 0.6, look: 'fire', ...o });
const charge = (t, o = {}) => ({ t, kind: 'charge', limb: 'body', tell: 1.35, r: 1.9, look: 'body', ...o });
const wall = (t, limb, o = {}) => ({ t, kind: 'wall', limb, tell: 1.25, r: 1.35, look: 'slam', ...o });
const pull = (t, v, dur, to = 'mid') => ({ t, kind: 'pull', v, dur, to });
const at = (id, beats, o = {}) => ({ id, beats, open: 1.0, weak: 'weak1', w: 1, from: 0, ...o });

export const BOSSES = {
  /* ------------------------------------------------ the worlds ------------------------------------------------ */
  'the hopper': {
    name: 'The Hopper', shot: 0xe59b24, ember: 0xff7a1f, air: 0xb7aa92, tempo: 1.12, mode: 'pound', bpm: 126, key: 0,
    attacks: [
      at('stomp', [zone(0, 'legs'), zone(0.85, 'legs')], { w: 1.4 }),
      at('spit', [bolt(0, 'head'), bolt(0.75, 'head')], { open: 0.8, w: 1.2 }),
      at('leap', [charge(0, { tell: 1.45 })], { open: 2.0, weak: 'weak1' }),
      at('quake', [wave(0, 'legs', { tell: 1.1 })], { from: 0.2, open: 1.0 }),
      at('spill', rain(0, 5, 0.42, { look: 'slag' }), { from: 0.45, open: 1.7, weak: 'weak2', crack: 22 }),
      at('stampede', [zone(0, 'legs', { tell: 0.8 }), zone(0.55, 'legs', { tell: 0.8 }), zone(1.1, 'legs', { tell: 0.8 }), wave(1.75, 'legs', { tell: 0.85 })], { from: 0.7, open: 1.8 })
    ]
  },
  'the lantern-eater': {
    name: 'The Lantern-Eater', shot: 0x9fd36a, ember: 0xb6ff5a, air: 0x9aa7a0, tempo: 1.08, mode: 'fly', bpm: 132, key: 3,
    attacks: [
      at('embers', [seek(0, -3), seek(0.35, 3)], { open: 0.7, w: 1.2 }),
      at('dive', [charge(0, { tell: 1.3, r: 1.7 })], { open: 1.9 }),
      at('wings', [...fan(0, 'both', [-1.9, 0, 1.9], { tell: 1.0, r: 0.7, look: 'flame' })], { open: 0.9, w: 1.2 }),
      at('lash', [sweep(0, 'body', 'rand', { tell: 0.9 })], { from: 0.2, open: 0.9 }),
      at('gale', [pull(0, 3.4, 2.2, 'away'), bolt(0.6, 'head', { at: 'lead', look: 'flame' }), bolt(1.3, 'head', { at: 'lead', look: 'flame' })], { from: 0.4, open: 1.2 }),
      at('breath', [beam(0, 'head', 2.0)], { from: 0.5, open: 1.8, weak: 'weak1', crack: 24 }),
      at('swarm', [seek(0, -4), seek(0.25, 0), seek(0.5, 4), charge(2.1, { tell: 1.2, r: 1.7 })], { from: 0.75, open: 1.9 })
    ]
  },
  'basalt warden': {
    name: 'The Basalt Warden', shot: 0xff4818, ember: 0xff5a1a, air: 0x8d8780, tempo: 1.12, hp: 1.05, mode: 'pound', bpm: 118, key: -4,
    attacks: [
      at('fists', [zone(0, 'armL', { tell: 1.0, r: 1.5 }), zone(1.0, 'armR', { tell: 0.95, r: 1.5 })], { w: 1.4 }),
      at('hurl', [bolt(0, 'armR', { tell: 1.1, r: 1.0, look: 'boulder' })], { open: 0.9 }),
      at('cleave', [sweep(0, 'armL', 'rand', { tell: 1.05 })], { from: 0.2, open: 1.3 }),
      at('columns', rain(0, 5, 0.36, { look: 'erupt', limb: 'both', tell: 0.95 }), { from: 0.3, open: 1.4 }),
      at('split', [zone(0, 'both', { tell: 1.1, r: 2.0 }), wave(0.45, 'both', { tell: 1.0 })], { from: 0.5, open: 2.1, weak: 'weak1' }),
      at('ram', [charge(0, { tell: 1.4, r: 2.1 })], { from: 0.6, open: 2.0 }),
      at('gorge', [wall(0, 'both', { look: 'erupt' }), wall(1.5, 'both', { look: 'erupt' })], { from: 0.8, open: 2.0, crack: 26 })
    ]
  },
  'the compressor': {
    name: 'The Compressor', shot: 0xdfe6e6, ember: 0xffa53a, air: 0xd8dcda, tempo: 1.06, mode: 'press', bpm: 136, key: -2,
    attacks: [
      at('rivets', [bolt(0, 'armL', { look: 'rivet', tell: 0.8 }), bolt(0.42, 'armR', { look: 'rivet', tell: 0.8 }), bolt(0.84, 'armL', { look: 'rivet', tell: 0.8 })], { open: 0.7, w: 1.2 }),
      at('stroke', [zone(0, 'armL', { r: 1.35 }), zone(0.7, 'armR', { r: 1.35 })], { w: 1.3 }),
      at('vent', [wave(0, 'body', { look: 'steam' }), wave(0.95, 'body', { look: 'steam' })], { from: 0.2, open: 1.3 }),
      at('jet', [beam(0, 'head', 1.8, { look: 'steam', v: 3.6 })], { from: 0.35, open: 1.6, weak: 'weak2', crack: 22 }),
      at('jaws', [wall(0, 'both', { tell: 1.2 })], { from: 0.45, open: 1.5 }),
      at('overrun', [zone(0, 'armL', { tell: 0.78 }), zone(0.48, 'armR', { tell: 0.78 }), zone(0.96, 'armL', { tell: 0.78 }), wave(1.55, 'body', { look: 'steam', tell: 0.85 })], { from: 0.7, open: 2.1, weak: 'weak2' })
    ]
  },
  'the crucible': {
    name: 'The Crucible', shot: 0xff6b2b, ember: 0xff9d3b, air: 0x6e6258, tempo: 1.06, mode: 'pour', bpm: 124, key: -5,
    attacks: [
      at('pour', [zone(0, 'head', { tell: 1.0, r: 1.35, look: 'pool', stay: 2.6 }), zone(0.9, 'head', { tell: 1.0, r: 1.35, look: 'pool', stay: 2.2 })], { open: 1.3, w: 1.2 }),
      at('spatter', fan(0, 'head', [-2, 0, 2], { tell: 0.95 }), { open: 0.9, w: 1.2 }),
      at('ladle', [sweep(0, 'armR', 'rand')], { from: 0.2, open: 1.1 }),
      at('stomp', [zone(0, 'legs', { tell: 0.9 }), wave(0.6, 'legs', { tell: 0.95, look: 'fire' })], { from: 0.3, open: 1.2 }),
      at('flare', [beam(0, 'head', 2.0)], { from: 0.5, open: 1.9, crack: 24 }),
      at('boil', [...rain(0, 6, 0.34, { look: 'slag', limb: 'head' })], { from: 0.6, open: 1.6, weak: 'weak2' }),
      at('tap', [zone(0, 'head', { tell: 0.95, r: 1.3, look: 'pool', stay: 3.0, at: 'mid' }), wave(0.8, 'legs', { look: 'fire' }), wave(1.7, 'legs', { look: 'fire' })], { from: 0.8, open: 2.1 })
    ]
  },
  'the undertow': {
    name: 'The Undertow', shot: 0xc8d8dc, ember: 0xa9c4cc, air: 0xc9d6da, tempo: 1.04, mode: 'surge', bpm: 128, key: -1,
    attacks: [
      at('surge', [wave(0, 'body', { look: 'water' })], { open: 0.8, w: 1.1 }),
      at('gush', [bolt(0, 'head', { look: 'water' }), bolt(0.6, 'head', { look: 'water', at: 'lead' })], { open: 0.9, w: 1.2 }),
      at('hooks', [zone(0, 'armL'), zone(0.7, 'armR')], { w: 1.2 }),
      at('drag', [pull(0, 4.2, 2.2, 'mid'), zone(0.9, 'both', { at: 'mid', r: 2.1, tell: 1.3 })], { from: 0.25, open: 1.7 }),
      at('mines', [seek(0, -4, { look: 'mine', tell: 3.2 }), seek(0.3, 4, { look: 'mine', tell: 3.2 })], { from: 0.35, open: 0.9 }),
      at('main', [beam(0, 'head', 2.2, { look: 'water', v: 3.7 })], { from: 0.5, open: 1.8, crack: 24 }),
      at('tide', [wave(0, 'body', { look: 'water' }), wave(0.85, 'body', { look: 'water' }), wave(1.7, 'body', { look: 'water' })], { from: 0.7, open: 1.9, weak: 'weak2' })
    ]
  },
  'recipe golem': {
    name: 'The Recipe Golem', shot: 0xe8e1d0, ember: 0xff8a2a, air: 0x7d736a, tempo: 1.04, hp: 1.08, mode: 'pound', bpm: 122, key: -3,
    attacks: [
      at('hammer', [zone(0, 'armR', { r: 1.45 }), zone(0.85, 'armL', { r: 1.45 })], { w: 1.3 }),
      at('ingots', [bolt(0, 'armL', { look: 'boulder', r: 0.9 }), bolt(0.75, 'armR', { look: 'boulder', r: 0.9 })], { open: 0.9, w: 1.1 }),
      at('clap', [wall(0, 'both', { r: 1.4 })], { from: 0.2, open: 1.5 }),
      at('haymaker', [sweep(0, 'armR', -1), zone(1.2, 'armL', { r: 1.4 })], { from: 0.35, open: 1.3 }),
      at('tread', [charge(0, { tell: 1.35, r: 2.1 })], { from: 0.45, open: 2.0 }),
      at('stoke', [...rain(0, 5, 0.36, { look: 'slag' })], { from: 0.55, open: 1.8, weak: 'weak1', crack: 26 }),
      at('measure', [zone(0, 'armL', { tell: 0.85 }), wave(0.55, 'both', { tell: 0.9 }), sweep(1.5, 'armR', 1, { tell: 0.85 })], { from: 0.8, open: 2.2 })
    ]
  },
  'the tipper': {
    name: 'The Tipper', shot: 0xe9eee8, ember: 0xc9d4d0, air: 0xe6e4da, tempo: 1.02, mode: 'tip', bpm: 126, key: 2,
    attacks: [
      at('tip', [zone(0, 'armL', { at: -0.55, r: 2.3, tell: 1.1 }), zone(1.05, 'armR', { at: 0.55, r: 2.3, tell: 1.1 })], { open: 1.1, w: 1.3 }),
      at('salt', rain(0, 5, 0.36, { look: 'salt', limb: 'both' }), { open: 1.0, w: 1.1 }),
      at('swing', [sweep(0, 'both', 'rand'), sweep(1.05, 'both', 'rand')], { from: 0.2, open: 1.2 }),
      at('weights', [bolt(0, 'armL', { look: 'boulder' }), bolt(0.4, 'armR', { look: 'boulder' }), bolt(1.0, 'head', { look: 'boulder', at: 'lead' })], { from: 0.3, open: 1.0 }),
      at('drop', [zone(0, 'both', { r: 2.0, tell: 1.15 }), wave(0.6, 'both', { tell: 1.0 })], { from: 0.5, open: 2.0, crack: 24 }),
      at('balance', [zone(0, 'armL', { at: -0.6, r: 2.2, tell: 1.0 }), zone(0.75, 'armR', { at: 0.6, r: 2.2, tell: 1.0 }), zone(1.5, 'both', { at: 'mid', r: 2.0, tell: 0.95 })], { from: 0.7, open: 2.0, weak: 'weak2' })
    ]
  },
  'the leach': {
    name: 'The Leach', shot: 0xb7d8a4, ember: 0xa2c884, air: 0x8a9484, tempo: 1.0, mode: 'surge', bpm: 130, key: -6,
    attacks: [
      at('drip', [zone(0, 'armL', { look: 'pool', stay: 2.6, r: 1.2 }), zone(0.7, 'armR', { look: 'pool', stay: 2.2, r: 1.2 })], { open: 1.0, w: 1.2 }),
      at('spray', fan(0, 'head', [-2.4, -0.1, 2.2], { look: 'acid', tell: 0.95 }), { open: 0.9, w: 1.2 }),
      at('roots', rain(0, 5, 0.34, { look: 'erupt', limb: 'body', tell: 0.95 }), { from: 0.2, open: 1.2 }),
      at('whip', [sweep(0, 'armL', 'rand'), bolt(0.7, 'armR', { look: 'acid' })], { from: 0.3, open: 1.1 }),
      at('spores', [seek(0, -4), seek(0.3, 0), seek(0.6, 4)], { from: 0.45, open: 1.0 }),
      at('douse', [beam(0, 'head', 2.2, { look: 'acid', v: 3.7 })], { from: 0.55, open: 1.9, crack: 24 }),
      at('flood', [zone(0, 'both', { look: 'pool', stay: 3.2, at: 'mid', r: 1.6 }), wave(0.8, 'body', { look: 'acid' }), wave(1.7, 'body', { look: 'acid' })], { from: 0.8, open: 2.1, weak: 'weak2' })
    ]
  },
  'the clamp': {
    name: 'The Clamp', shot: 0xe0b98a, ember: 0xf0c890, air: 0xa9a398, tempo: 0.99, mode: 'grab', bpm: 134, key: -2,
    attacks: [
      at('bite', [wall(0, 'both', { r: 1.35 })], { open: 1.2, w: 1.1 }),
      at('snap', [zone(0, 'armL', { r: 1.35 }), zone(0.65, 'armR', { r: 1.35 })], { w: 1.3 }),
      at('arcs', rain(0, 4, 0.4, { look: 'arc', limb: 'body', tell: 0.85, r: 0.9 }), { from: 0.15, open: 1.1, weak: 'weak2' }),
      at('discharge', [wave(0, 'body', { look: 'arc' }), wave(0.85, 'body', { look: 'arc' })], { from: 0.3, open: 1.3 }),
      at('seize', [charge(0, { tell: 1.3, r: 1.9 })], { from: 0.4, open: 2.0 }),
      at('sparks', [seek(0, -4, { look: 'spark' }), seek(0.3, 4, { look: 'spark' }), bolt(1.2, 'head', { look: 'spark' })], { from: 0.5, open: 1.1 }),
      at('short', [...rain(0, 5, 0.3, { look: 'arc', tell: 0.85, r: 0.9 }), wave(1.9, 'body', { look: 'arc', tell: 0.9 })], { from: 0.75, open: 2.2, weak: 'weak2', crack: 26 })
    ]
  },
  'the flare': {
    name: 'The Flare', shot: 0xff8a2a, ember: 0xffa04a, air: 0x5e564e, tempo: 0.97, mode: 'pour', bpm: 138, key: 0,
    attacks: [
      at('burn', [beam(0, 'armL', 1.5, { v: 3.5 })], { open: 1.1, w: 1.1 }),
      at('fireballs', fan(0, 'both', [-2.2, 0, 2.2], { look: 'flame', tell: 0.95 }), { open: 0.9, w: 1.2 }),
      at('stamp', [zone(0, 'legs'), zone(0.6, 'legs')], {}),
      at('flash', [wave(0, 'body', { look: 'fire' }), bolt(0.55, 'head', { look: 'flame' })], { from: 0.25, open: 1.2 }),
      at('curtain', [wall(0, 'both', { look: 'fire', r: 1.3 }), wall(1.45, 'both', { look: 'fire', r: 1.3 })], { from: 0.4, open: 1.6 }),
      at('cinders', [seek(0, -4), seek(0.25, 0), seek(0.5, 4)], { from: 0.5, open: 1.1 }),
      at('blowdown', [beam(0, 'both', 2.4, { v: 3.9 }), wave(1.9, 'legs', { look: 'fire' })], { from: 0.7, open: 2.2, weak: 'weak2', crack: 28 })
    ]
  },
  'the coil': {
    name: 'The Coil', shot: 0xd8c0a0, ember: 0xffb060, air: 0xb08a6a, tempo: 0.96, mode: 'press', bpm: 132, key: -4,
    attacks: [
      at('discs', [zone(0, 'armL', { r: 1.45 }), zone(0.75, 'armR', { r: 1.45 })], { w: 1.2 }),
      at('scrap', [pull(0, 2.6, 1.8, 'mid'), bolt(0.1, 'both', { look: 'scrap', off: -1.6 }), bolt(0.45, 'both', { look: 'scrap' }), bolt(0.8, 'both', { look: 'scrap', off: 1.6 })], { open: 0.9, w: 1.2 }),
      at('field', [pull(0, 4.6, 2.6, 'mid'), zone(1.2, 'both', { at: 'mid', r: 2.2, tell: 1.3 })], { from: 0.2, open: 1.7 }),
      at('spikes', [sweep(0, 'armR', -1), sweep(0.95, 'armL', 1)], { from: 0.3, open: 1.3 }),
      at('pulse', [wave(0, 'head', { look: 'arc' }), wave(0.75, 'head', { look: 'arc' })], { from: 0.4, open: 1.4, weak: 'weak2' }),
      at('grip', [charge(0, { tell: 1.25, r: 2.0 })], { from: 0.55, open: 2.0 }),
      at('reverse', [pull(0, 4.4, 3.0, 'away'), ...rain(0.2, 5, 0.42, { look: 'scrap', limb: 'both' })], { from: 0.75, open: 2.1, crack: 28 })
    ]
  },
  'the core': {
    name: 'The Transmutation Core', shot: 0xffa04a, ember: 0xff8a3a, air: 0x8a7f78, tempo: 0.92, hp: 1.15, mode: 'pour', bpm: 142, key: -7,
    attacks: [
      at('grapple', [zone(0, 'armL', { r: 1.4 }), zone(0.6, 'armR', { r: 1.4 }), zone(1.2, 'armL', { r: 1.4 })], { w: 1.2 }),
      at('fission', [...fan(0, 'head', [0], { look: 'flame' }), ...fan(0.65, 'head', [-1.8, 1.8], { look: 'flame' }), ...fan(1.3, 'head', [-3, 0, 3], { look: 'flame' })], { open: 1.0, w: 1.2 }),
      at('decay', [seek(0, -4), seek(0.3, 4), seek(1.0, 0)], { from: 0.15, open: 1.0 }),
      at('shock', [wave(0, 'body', { look: 'fire' }), wave(0.7, 'body', { look: 'fire' }), wave(1.4, 'body', { look: 'fire' })], { from: 0.3, open: 1.5 }),
      at('shield', [wall(0, 'both', { look: 'fire', r: 1.3 }), wave(1.0, 'body', { look: 'fire' })], { from: 0.4, open: 1.5 }),
      at('critical', [beam(0, 'head', 2.6, { v: 4.0 })], { from: 0.5, open: 2.1, crack: 30 }),
      at('ram', [charge(0, { tell: 1.25, r: 2.1 }), charge(1.7, { tell: 1.1, r: 2.1 })], { from: 0.6, open: 2.0 }),
      at('meltdown', [...rain(0, 6, 0.3, { look: 'slag', limb: 'body', tell: 0.95 }), wave(1.95, 'body', { look: 'fire' }), charge(2.6, { tell: 1.2 })], { from: 0.85, open: 2.6, weak: 'weak2' })
    ]
  },

  /* ------------------------------------------------ Thornmere ------------------------------------------------ */
  bogwalker: {
    name: 'The Bogwalker', shot: 0xe0a050, ember: 0xff9a4a, air: 0x5a5a50, tempo: 1.06, mode: 'wade', bpm: 118, key: -5,
    attacks: [
      at('hook', [zone(0, 'armL')], { w: 1.3, open: 1.1 }), at('tar', [bolt(0, 'head', { look: 'tar' }), bolt(0.7, 'head', { look: 'tar' })], { w: 1.2, open: 0.9 }),
      at('wade', [wave(0, 'legs', { look: 'water' })], { open: 0.9 }), at('casks', rain(0, 5, 0.38, { look: 'slag' }), { from: 0.3, open: 1.5, crack: 22 }),
      at('lurch', [charge(0)], { from: 0.5, open: 2.0 }), at('mire', [zone(0, 'body', { look: 'pool', stay: 2.6 }), wave(0.8, 'legs', { look: 'water' })], { from: 0.7, open: 1.8 })
    ]
  },
  flanker: {
    name: 'The Flanker', shot: 0xdad2c0, ember: 0xffb060, air: 0x5a5a50, tempo: 1.03, mode: 'wade', bpm: 130, key: -3,
    attacks: [
      at('blades', [zone(0, 'armL'), zone(0.65, 'armR')], { w: 1.3 }), at('scythe', [sweep(0, 'armL', 'rand')], { open: 1.0, w: 1.1 }), at('chips', [bolt(0, 'body', { look: 'scrap', at: 'side' }), bolt(0.4, 'body', { look: 'scrap' }), bolt(0.8, 'body', { look: 'scrap', at: 'lead' })], { open: 0.9 }),
      at('flank', [wall(0, 'both')], { from: 0.3, open: 1.5 }), at('run', [charge(0, { tell: 1.25 })], { from: 0.45, open: 2.0, crack: 22 }), at('mill', [sweep(0, 'armL', 1), sweep(0.85, 'armR', -1), zone(1.8, 'both', { r: 1.7 })], { from: 0.7, open: 2.0 })
    ]
  },
  sorter: {
    name: 'The Sorter', shot: 0xc8d0a0, ember: 0xffa860, air: 0x5a5a50, tempo: 1.02, mode: 'wade', bpm: 124, key: 1,
    attacks: [
      at('pails', rain(0, 4, 0.42, { look: 'slag', limb: 'both' }), { w: 1.2 }), at('pick', [zone(0, 'armL'), zone(0.6, 'armR')], { w: 1.2 }), at('toss', fan(0, 'both', [-2.2, 0, 2.2], { look: 'scrap', tell: 1.0 }), { open: 0.9 }),
      at('seeds', [seek(0, -4), seek(0.3, 4)], { from: 0.3, open: 1.0 }), at('shake', [wave(0, 'legs', { look: 'water' }), wave(0.85, 'legs', { look: 'water' })], { from: 0.45, open: 1.6, crack: 22 }), at('sort', [wall(0, 'both'), wall(1.4, 'both')], { from: 0.7, open: 1.9 })
    ]
  },
  twin: {
    name: 'The Twin', shot: 0xe8d8b0, ember: 0xffa860, air: 0x5a5a50, tempo: 1.0, mode: 'wade', bpm: 128, key: -2,
    attacks: [
      at('mirror', [zone(0, 'armL', { at: 'side', r: 1.3 }), zone(0.55, 'armR')], { w: 1.3 }), at('pair', [bolt(0, 'armL', { look: 'tar', off: -1.1 }), bolt(0, 'armR', { look: 'tar', off: 1.1 }), bolt(0.8, 'both', { look: 'tar' })], { open: 1.0, w: 1.2 }), at('nod', [wave(0, 'legs', { look: 'water' })], { open: 0.9 }),
      at('hands', [wall(0, 'both')], { from: 0.3, open: 1.4 }), at('cross', [sweep(0, 'armL', 1), sweep(0.9, 'armR', -1)], { from: 0.45, open: 1.5 }), at('both', [charge(0, { tell: 1.25 }), charge(1.7, { tell: 1.15 })], { from: 0.7, open: 2.0, crack: 24 })
    ]
  },
  knot: {
    name: 'The Knot', shot: 0xe0b070, ember: 0xff9a4a, air: 0x5a5a50, tempo: 0.99, mode: 'wade', bpm: 122, key: -4,
    attacks: [
      at('coil', [sweep(0, 'body', 'rand')], { open: 1.0, w: 1.1 }), at('legs', [zone(0, 'legs', { tell: 0.85 }), zone(0.5, 'legs', { tell: 0.85 }), zone(1.0, 'legs', { tell: 0.85 })], { w: 1.3 }), at('sling', [bolt(0, 'head', { look: 'tar' }), bolt(0.55, 'head', { look: 'tar', at: 'lead' })], { open: 0.9 }),
      at('tighten', [wall(0, 'both', { r: 1.3 })], { from: 0.3, open: 1.4 }), at('roll', [charge(0, { tell: 1.25, r: 2.0 })], { from: 0.45, open: 2.0, crack: 24 }), at('unwind', [sweep(0, 'body', 1), sweep(0.8, 'body', -1), wave(1.7, 'legs', { look: 'water' })], { from: 0.7, open: 2.0 })
    ]
  },
  static: {
    name: 'The Static', shot: 0xf0dcb0, ember: 0xf0c890, air: 0x5a5a50, tempo: 0.98, mode: 'wade', bpm: 136, key: 0,
    attacks: [
      at('strike', rain(0, 4, 0.36, { look: 'arc', tell: 0.85, r: 0.9 }), { w: 1.2, open: 1.0 }), at('hum', [wave(0, 'body', { look: 'arc' })], { open: 0.9, w: 1.1 }), at('horns', [bolt(0, 'armL', { look: 'spark' }), bolt(0.4, 'armR', { look: 'spark' }), bolt(0.8, 'head', { look: 'spark' })], { open: 0.9 }),
      at('motes', [seek(0, -4, { look: 'spark' }), seek(0.3, 4, { look: 'spark' })], { from: 0.3, open: 1.0 }), at('carrier', [beam(0, 'head', 2.0, { look: 'arc', v: 3.6 })], { from: 0.45, open: 1.8, crack: 24 }), at('storm', [...rain(0, 6, 0.28, { look: 'arc', tell: 0.85, r: 0.9 }), wave(2.0, 'body', { look: 'arc' })], { from: 0.7, open: 2.0 })
    ]
  },
  weaver: {
    name: 'The Weaver', shot: 0xe8e0d0, ember: 0xffa860, air: 0x5a5a50, tempo: 0.97, mode: 'wade', bpm: 134, key: -1,
    attacks: [
      at('needles', [bolt(0, 'both', { look: 'rivet' }), bolt(0.35, 'both', { look: 'rivet', at: 'lead' }), bolt(0.7, 'both', { look: 'rivet' })], { w: 1.2, open: 0.9 }), at('shuttle', [sweep(0, 'armL', 'rand')], { open: 1.0, w: 1.1 }), at('step', [zone(0, 'legs', { tell: 0.85 }), zone(0.45, 'legs', { tell: 0.85 }), zone(0.9, 'legs', { tell: 0.85 })], {}),
      at('snare', [pull(0, 3.8, 2.0, 'mid'), zone(0.8, 'both', { at: 'mid', r: 2.0, tell: 1.25 })], { from: 0.3, open: 1.6 }), at('spin', [seek(0, -4), seek(0.25, 0), seek(0.5, 4)], { from: 0.45, open: 1.1, crack: 24 }), at('loom', [wall(0, 'both'), sweep(1.2, 'both', 'rand'), wall(2.0, 'both')], { from: 0.7, open: 2.0 })
    ]
  },
  carapace: {
    name: 'The Carapace', shot: 0xffa860, ember: 0xff8a3a, air: 0x5a5a50, tempo: 0.92, hp: 1.15, mode: 'wade', bpm: 140, key: -5,
    attacks: [
      at('pincer', [wall(0, 'both', { r: 1.35 })], { w: 1.2, open: 1.2 }), at('spit', fan(0, 'head', [-2, 0, 2], { look: 'tar', tell: 0.95 }), { w: 1.1, open: 1.0 }), at('claws', [zone(0, 'armL', { r: 1.4 }), zone(0.6, 'armR', { r: 1.4 }), zone(1.2, 'armL', { r: 1.4 })], { w: 1.2 }),
      at('surge', [wave(0, 'legs', { look: 'water' }), wave(0.75, 'legs', { look: 'water' })], { from: 0.2, open: 1.3 }), at('rush', [charge(0, { tell: 1.25, r: 2.1 })], { from: 0.35, open: 2.0 }), at('scour', [beam(0, 'head', 2.3, { v: 3.9 })], { from: 0.5, open: 2.0, crack: 28 }),
      at('molt', [...rain(0, 6, 0.3, { look: 'scrap', tell: 0.9 }), sweep(2.1, 'armL', 'rand')], { from: 0.65, open: 1.9 }), at('crush', [wall(0, 'both', { r: 1.3 }), wave(1.0, 'legs', { look: 'water' }), charge(1.9, { tell: 1.15, r: 2.0 })], { from: 0.85, open: 2.5 })
    ]
  }
};

export const bossOf = key => BOSSES[key] || null;
