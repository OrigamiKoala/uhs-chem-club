/** Tallow's opening scenes. A salt works after a raid: what was taken, tipped in and scraped off, told by the people being blamed for it. Fields: `scene-plan.js`. */

export const STYLE = 'A salt works after a raid: what was taken, tipped in and scraped off, told by the people being blamed for it.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'heap', opts: { color: 0xe9e4da, specks: 0x3a3a40, r: 1.1, h: 0.8 }, effects: [{ kind: 'plume', color: 0xe0dbd0, opacity: 0.12, rise: 0.3, spread: 0.5 }], near: 'salt-heap' }
  ]
};

export const INTROS = {
  'q1-grain': {
    who: 'tallow-clerk', when: 'Last night', deed: 'carry',
    event: { kind: 'bin', grain: 0xf1ece2 },
    tell: [
      'They pulled the doors off a bin I’d already tested and tipped that in on top of clean salt. My tag was still on it.',
      'The office has my stamp now. No stamp, no pension, and I haven’t told my wife how bad it is.'
    ]
  },
  'q2-core': {
    who: 'tallow-yard-a', when: 'Before dawn',
    event: { kind: 'stack', what: 'sacks', color: 0xd2b12e },
    tell: [
      'I stacked those sacks myself. This morning they were all over the yard with yellow grit running out of them.',
      'By lunch people were saying the Fifth Guild makes gold out of salt. Our coast buyer got spooked and canceled.',
      'My brother says sell the house. I only just finished the porch.'
    ]
  },
  'q3-catalogue': {
    who: 'tallow-belt', when: 'Last night', deed: 'stand',
    event: { kind: 'scrape', what: 'drums', n: 4 },
    tell: [
      'Every drum in here had a label when I locked up. I came back to bare metal and paper all over the floor.',
      'The inspectors won’t let us run until they’re sorted. My sister Mina’s school fees are due, and I’m not earning.',
      'All I’ve got is the list of what came in. It’s dozens of elements.'
    ]
  },
  'q4-ledger': {
    who: 'tallow-fitter', when: 'Two nights ago', deed: 'stand',
    event: { kind: 'scrape', what: 'tank' },
    tell: [
      'They cut the lock on my gate and left this thing up against my steam pipe. Then they scraped the label off.',
      'I can’t light the boiler until it’s drained. If I guess wrong about what’s in there, somebody gets scalded.'
    ]
  },
  'q5-assay': {
    who: 'tallow-watch', when: 'The night of the raid',
    event: { kind: 'raid', what: 'sacks' },
    tell: [
      'I saw them. I was over by the west fence with my lamp, and I told myself it was just shadows.',
      'I got written up for it. One more and I lose the job, and my room goes with it.',
      'Now people won’t touch the salt that’s left. They think something in it got swapped.'
    ]
  },
  'q6-weigh': {
    who: 'tallow-foreman',
    event: { kind: 'scale', from: 0, to: 0.45 },
    tell: [
      'That drum was full when we sealed it. Look where the needle stops.',
      'The office figures my night shift helped themselves, so nobody’s getting paid. That’s twenty families, and I know every one of them.'
    ]
  }
};
