/** Cinder Halo's opening scenes. An old reactor somebody kept alive to stay warm: heat with no fire, and the traces of the people who needed it. Fields: `scene-plan.js`. */

export const STYLE = 'An old reactor somebody kept alive to stay warm: heat with no fire, and the traces of the people who needed it.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'drums', opts: { n: 5, color: 0x4d5b4a, band: 0xc9a23a, warm: true }, effects: [{ kind: 'glow', part: 'skins', max: 0.35 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.08, rise: 0.5, spread: 0.6 }] },
    { kind: 'monitor', effects: [{ kind: 'needle', from: 0.8, to: -0.6 }, { kind: 'flicker', part: 'lamp' }] }
  ]
};

export const INTROS = {
  'q1-still-warm': {
    who: 'cinderhalo-ranger', when: 'Before dawn',
    event: { kind: 'glow', n: 3, melt: true, steam: 0.35 },
    tell: [
      'There were boot prints in the melted part. Little ones, about as long as my hand.',
      'There’s no fire there. Some kid slept up against those because they were warm.',
      'I have to move those families back, and they’ll ask me why.'
    ]
  },
  'q2-what-comes-off': {
    who: 'cinderhalo-monitor',
    event: { kind: 'gauge', counter: 0xe59b24, from: 0.1, to: 0.85 },
    tell: [
      'Nothing’s open. That’s coming straight through the side of a sealed drum.',
      'Two badges came off coats from the old camp, and they both read bad. My uncle got sick that way, and nobody told him why.'
    ]
  },
  'q3-equations': {
    who: 'cinderhalo-veteran', when: 'This morning',
    event: { kind: 'dust', from: 'cask', color: 0x8d9088 },
    tell: [
      'I ran this place for years, and I know what went into those casks. There’s metal in that dust we never put in.',
      'Somebody’s been working it out on paper next to it. I trained a lot of kids in here, and I think I know the handwriting.'
    ]
  },
  'q4-stability': {
    who: 'cinderhalo-fire',
    event: { kind: 'glow', n: 3, mixed: true, steam: 0.5 },
    tell: [
      'Same shelf, same winter. One’s stone cold, and that one’s boiling the water off my hose.',
      'I’ve been at this two days. My girls wrote to say don’t stand too close, and I haven’t had a hand free to answer.'
    ]
  },
  'q5-half-gone': {
    who: 'cinderhalo-envoy', when: 'Some winters ago',
    event: { kind: 'camp' },
    tell: [
      'They left in the middle of a meal. I found a cup with a name scratched in it.',
      'The Guilds told me nobody was ever out here. If I report this it could end my job, so I need proof.',
      'There isn’t a date on anything.'
    ]
  },
  'q6-shortfall': {
    who: 'cinderhalo-engineer',
    event: { kind: 'glow', core: true, steam: 0.6, color: 0x7fb4ff },
    tell: [
      'No pipe going in, no coal, nothing. It’s been heating that lake for years.',
      'If I get one rod wrong, this ridge goes under poison fog. My mom ran places like this, and she’d tell me to quit guessing.'
    ]
  }
};
