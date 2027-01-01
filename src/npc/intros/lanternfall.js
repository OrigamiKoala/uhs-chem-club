/** Lanternfall's opening scenes. A glacier with its lights out: what each person was doing when it went dark, and what the dark has cost them. Fields: `scene-plan.js`. */

export const STYLE = 'A glacier with its lights out: what each person was doing when it went dark, and what the dark has cost them.';

export const SYMPTOM = { lamps: 'sputter', props: [] };

export const INTROS = {
  'q1-wave': {
    who: 'lanternfall-fitter', when: 'Last night',
    event: { kind: 'blackout', what: 'lamps', then: [0xd8352a,0x7a4cf0] },
    tell: [
      'All the tower lamps went out together. Then two warning lamps started up on their own, one red and one violet.',
      'I’m the one who climbs up there to fix it. I can’t feel two of my fingers from the last time.',
      'I’d like to know what those lights are doing before I go up again.'
    ]
  },
  'q2-photon': {
    who: 'lanternfall-keeper', when: 'Three nights ago',
    event: { kind: 'blackout', what: 'panel', left: 0xff2a1c },
    tell: [
      'Everything on my board went dark except those red lamps. Three nights I’ve sat here wondering what I broke.',
      'The supply plane couldn’t see the tower, so it turned around. It had my daughter’s inhalers on it.',
      'There’s a solar plate right under that red light, and the light’s plenty bright.'
    ]
  },
  'q3-lines': {
    who: 'lanternfall-lenses', when: 'Last night', deed: 'stand',
    event: { kind: 'smash', what: 'lens', glow: 0xc8b6ff },
    tell: [
      'That lens took me three months. They smashed it and left this little glass tube in the snow.',
      'I’ve got enough good glass for one more. If I seal it around the wrong tube, that one’s ruined too.'
    ]
  },
  'q4-cloud': {
    who: 'lanternfall-pilot', when: 'Two nights ago',
    event: { kind: 'screen', show: 'dots' },
    tell: [
      'I was coming in blind when the landing screen did this. I needed one mark to aim for and got dots all over.',
      'I dropped twenty feet into the snow. My brother’s camp has no road, so if I stop flying, they stop eating.',
      'Selwyn says that’s one electron making all those dots.'
    ]
  },
  'q5-numbers': {
    who: 'lanternfall-watch', when: 'During the blackout', deed: 'stand',
    event: { kind: 'pages' },
    tell: [
      'Somebody went through my room, pulled out every drawer and tore up the watch sheets.',
      'The office suspended me until they’re sorted. My family lives on that job.',
      'They’re filed by electron, dozens to an atom, and I can’t tell one from the next.'
    ]
  },
  'q6-filling': {
    who: 'lanternfall-hand', when: 'Last night',
    event: { kind: 'blackout', what: 'rack' },
    tell: [
      'The heaters quit when that battery rack went flat. It got so cold the soup froze.',
      'Two of the younger ones nearly left before dawn. I’ve been hauling coal up that hill ever since, and my back’s about done.',
      'Bram can build new cells. First we have to know where the extra electrons go.'
    ]
  },
  'q7-pes': {
    who: 'lanternfall-watch', when: 'Last night',
    event: { kind: 'dust', from: 'door', color: 0x8f9296 },
    tell: [
      'I was outside watching the northern lights. When I came back, this was all over the floor and my watch book was wiped.',
      'The office thinks I made it up. I can’t prove anybody was here unless I know what that stuff is.'
    ]
  },
  'q8-trends': {
    who: 'lanternfall-fitter', when: 'This morning',
    event: { kind: 'smash', what: 'solar' },
    tell: [
      'I was on the ladder when it cracked. I’ve still got bits of it in my coat.',
      'The inspector thinks I was careless. One more slip and I’m off this glacier for good.',
      'The new metal has to let its electrons go easily, or the plate’s no use up here.'
    ]
  },
  'q9-absorb': {
    who: 'lanternfall-lenses',
    event: { kind: 'spill', from: 'pipe', color: 0x2f7fd0, r: 2.6 },
    tell: [
      'That’s running straight into my polishing tank. My grandfather’s tools are sitting in there.',
      'Bram says it’s copper that makes it blue. If there’s enough of it in there, it’ll spoil the last good glass I have.'
    ]
  },
  'q10-wavefunctions': {
    who: 'lanternfall-pilot',
    event: { kind: 'screen', show: 'bands', colors: [0x5a78d8,0x5a78d8,0x5a78d8,0x5a78d8] },
    tell: [
      'I hear the tower fine, then nothing, then fine again. It does that all the way around the bend.',
      'That’s the run to my brother. If I lose the radio out there in the snow, nobody knows where to look.',
      'Selwyn says there are blank spots like that inside an atom too.'
    ]
  },
  'q11-hydrogen': {
    who: 'lanternfall-fitter', when: 'Yesterday',
    event: { kind: 'screen', show: 'bands', colors: [0x6a5acd,0x6a5acd,0x6a5acd] },
    tell: [
      'That lamp came in a box with no name on it. Three lines, and not one of them is in Selwyn’s book of gases.',
      'Last winter one I didn’t understand blew out over the landing strip. I want to know what’s in this one first.'
    ]
  },
  'q12-exceptions': {
    who: 'lanternfall-hand', when: 'Last night',
    event: { kind: 'vat', from: 0xc98f3a, to: 0xd9ddb0, bubbles: 0.8, solid: 0xf2f0ea },
    tell: [
      'There was a yellow liquid in there when I went to bed. I only moved it in by the stove so it wouldn’t freeze.',
      'The smell got me out of my blankets, and I carried two people outside. If I did that, I need to know how.'
    ]
  }
};
