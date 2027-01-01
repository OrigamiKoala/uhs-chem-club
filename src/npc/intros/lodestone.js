/** Lodestone's opening scenes. A canyon loading yard with a magnet nobody ordered: drums taken, burned and pulled about, and a crew under suspicion. Fields: `scene-plan.js`. */

export const STYLE = 'A canyon loading yard with a magnet nobody ordered: drums taken, burned and pulled about, and a crew under suspicion.';

export const SYMPTOM = { lamps: null, props: [{ kind: 'magSorter', effects: [{ kind: 'glow', part: 'coil', max: 0.7 }, { kind: 'pull', at: 'pole', color: 0x4b4741 }] }] };

export const INTROS = {
  'q1-dblock': {
    who: 'lodestone-assay', when: 'Before dawn', deed: 'stand',
    event: { kind: 'scrape', what: 'drums', burn: true, n: 4 },
    tell: [
      'Three months of sorting, and they put a torch to the labels. The paperwork just says iron, all the way down.',
      'I know one of them isn’t. My assistant quit this week, so I’m doing this on my own, and Yara’s truck won’t wait.'
    ]
  },
  'q2-charges': {
    who: 'lodestone-tally', when: 'Last week',
    event: { kind: 'raid', what: 'drums' },
    tell: [
      'I counted those in and I signed for them. In thirty-one years I’d never been one short.',
      'The lawyers froze my pension. My wife and I had two winters to go.',
      'Now they’ve found one metal with two different charges on the labels, and they say that’s my sloppy counting too.'
    ]
  },
  'q3-complex': {
    who: 'lodestone-hauler',
    event: { kind: 'vat', from: 0x9fcbe6, to: 0x141f6b, pour: { color: 0xe6edf0 }, level: [0.6,0.8] },
    tell: [
      'That was pale blue a second ago. All that went in was ammonia.',
      'Half the drivers won’t haul the blue drums now. If they don’t roll, I don’t get paid.'
    ]
  },
  'q4-shapes': {
    who: 'lodestone-crane',
    event: { kind: 'lift' },
    tell: [
      'That chain came right past my shoulder. It’s five hundred pounds, and nobody touched the switch.',
      'We can’t clear the floor until the buyers take those two flasks. Same formula on both, and they swear one’s a fake.',
      'So my crew keeps working underneath that thing.'
    ]
  },
  'q5-colour': {
    who: 'lodestone-guard', when: 'Last night', deed: 'carry',
    event: { kind: 'spill', from: 'drum', n: 2, color: 0x3f8f5a, tint: 0x2f6fae, r: 3 },
    tell: [
      'They came in over the back rim. I was sitting at the front gate making tea.',
      'The office wants me to say it was Remy or Yara. I won’t do that, so I guess it’s me.',
      'All they left is the color on the ground.'
    ]
  },
  'q6-spin': {
    who: 'lodestone-foreman',
    event: { kind: 'lift', magnet: true, n: 4, colors: [0x4d5b4a,0x3d4a5a,0x6e3b22,0x5a5148] },
    tell: [
      'It does that by itself now. Some of them jump and some just sit there.',
      'The buyers won’t pay until I can tell them why. That’s fifty families in this canyon.'
    ]
  },
  'q7-isomers': {
    who: 'lodestone-tally', when: 'An hour ago',
    event: { kind: 'spill', from: 'drum', n: 2, color: 0x7d5f8f, tint: 0xa4463c, r: 2.4 },
    tell: [
      'Same formula on both drums, and I copied it myself. One’s violet, the other’s red, and that’s my signature on the pair.',
      'The buyer says one of them’s fake. I don’t know enough to tell them they’re wrong.'
    ]
  },
  'q8-field': {
    who: 'lodestone-assay', when: 'An hour ago',
    event: { kind: 'scale' },
    tell: [
      'That’s clean zirconium, and I’ve tested it nine times. So why does the scale say it’s heavy?',
      'They’re building a reactor tube out of this load. I won’t put my name on a number I can’t explain.'
    ]
  },
  'q9-bands': {
    who: 'lodestone-hauler', when: 'Last night',
    event: { kind: 'smash', what: 'solar' },
    tell: [
      'That was the panel that charged my truck. The spare’s under heat lamps in the last pocket, and it gives nothing.',
      'It’s hot under there and the needle doesn’t move. I’ve got water to take up to the rim, and half a battery.'
    ]
  }
};
