/**
 * q5-assay.js — Tallow, site five: ATOMIC MASS.
 *
 * Five stages:
 *   1  Sorted by Mass (was 2)       -> Abundance
 *   2  Where the Atoms Balance (was 3) -> Average Atomic Mass
 *   3  Work Out the Average (was 4) -> Weighted average with worked case
 *   4  Reading a Spectrum (was 11)  -> Mass spectrum of magnesium (24, 25, 26)
 *   5  Name the Element (new)       -> Match silicon's mass spectrum to Al/Si/P/S cards
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { massTable, assayRead } from '../../table/kits/mass.js';
import { elementCard } from '../../table/kits/cards.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\babundances?\b/i, introducedAt: 1 },
  { term: /\baverage atomic mass\b/i, introducedAt: 2 },
  { term: /\bweighted averages?\b/i, introducedAt: 3 },
  { term: /\bmass spectrum\b/i, introducedAt: 4 }
];

const SPEAKER = 'Vess';

export const CARD_MASS = {
  'boron': 10.8,
  'fluorine': 19.0,
  'neon': 20.2,
  'chlorine': 35.5
};

export function toolNoteFor() { return null; }

export function averageOf(bins) {
  const count = (bins || []).reduce((n, b) => n + b.n, 0);
  if (!count) return 0;
  return Math.round(((bins || []).reduce((m, b) => m + b.mass * b.n, 0) / count) * 100) / 100;
}

const fit = (w, h) => ({ bounds: { w, h }, recorder: { at: { x: w - 0.5, y: h - 0.5 }, size: { w: 1, h: 1 } } });

const SAMPLE_X = 13;
const CHUTE = { id: 'chute', label: 'Inlet', at: { x: SAMPLE_X, y: 12 }, size: { w: 20, h: 17 } };

const sample = (id, label, bins, at, props = {}) => ({
  id, kind: 'sample', label, at, props: { bins, note: `${bins.reduce((n, b) => n + b.n, 0)} atoms`, ...props }
});

const assayFixture = (box, extra = {}) => ({
  id: 'assay', kind: 'assay', label: 'Mass spectrometer', runLabel: 'Run sample', at: box.at, size: box.size, props: { slot: 'chute' }, ...extra
});

const fulcrum = (min, max, value, step = max - min > 6 ? 0.5 : 0.1) => ({
  pivot: { min, max, step, value, label: 'Pivot' }
});

const trayAt = (id, label, x, y, w, cell = 19, h = 22) => ({ id, label, at: { x, y }, size: { w, h }, cell });

const CL = [{ mass: 35, n: 30 }, { mass: 37, n: 10 }];
const B = [{ mass: 10, n: 8 }, { mass: 11, n: 32 }];
const MG_SPEC = [{ mass: 24, pct: 79 }, { mass: 25, pct: 10 }, { mass: 26, pct: 11 }];
const SI_SPEC = [{ mass: 28, pct: 92 }, { mass: 29, pct: 5 }, { mass: 30, pct: 3 }];

const trayOf = (t, id) => (t.pieces[id].zone || '').replace('tray:', '');
const chuteSample = t => assayRead(t, 'assay');

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'Sorted by Mass',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Why Chlorine Is Listed at 35.5',
          body: 'You saw that every single atom has a whole-number mass number, like chlorine-35 or chlorine-37. Yet the periodic table lists chlorine at mass 35.5 because natural samples mix isotopes.'
        },
        {
          title: 'How the Mass Spectrometer Works',
          body: 'The mass spectrometer charges each atom and sends it past a magnet that pushes every ion with the same force. Lighter atoms curve more sharply than heavier ones, sorting them into separate mass bins.'
        },
        {
          title: 'Percent Abundance',
          body: 'The percent of an element\'s atoms that belong to one isotope is its abundance. Divide an isotope\'s count by the total number of atoms, then multiply by $100\\%$ to get its percent.'
        }
      ],
      body: 'A mass spectrometer charges each atom and bends lighter atoms more than heavier ones to count each isotope. The percent of an element\'s atoms that are one isotope is that isotope\'s abundance.'
    },
    prompt: 'Run each sample and sort it by its abundance of chlorine-35.',
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(134, 74),
      pieces: [
        sample('a', 'Chlorine sample A', CL, { x: SAMPLE_X, y: 35 }),
        sample('b', 'Chlorine sample B', [{ mass: 35, n: 60 }, { mass: 37, n: 20 }], { x: SAMPLE_X, y: 54 })
      ],
      zones: {
        slots: [CHUTE],
        trays: [
          trayAt('s25', '25%', 44, 58, 34, 17, 24),
          trayAt('s50', '50%', 80, 58, 34, 17, 24),
          trayAt('s75', '75%', 116, 58, 34, 17, 24)
        ]
      },
      fixtures: [assayFixture({ at: { x: 80, y: 20 }, size: { w: 104, h: 36 } })]
    }),
    hints: [
      'Use "Run sample" on each sample.',
      'Read the atom counts at each mass and the total atoms on each sample.',
      'Turn the chlorine-35 count into a percent of the sample and place both samples in matching trays.'
    ],
    check(state) {
      const t = state.table;
      const mine = { a: trayOf(t, 'a'), b: trayOf(t, 'b') };
      const names = { a: 'Chlorine sample A', b: 'Chlorine sample B' };
      for (const id of ['a', 'b']) if (!['s25', 's50', 's75'].includes(mine[id])) return { ok: false, notYet: true, msg: `${names[id]} has no tray yet.` };
      for (const id of ['a', 'b']) {
        if (mine[id] === 's25') return { ok: false, msg: `More than 25% of ${names[id]} is at mass 35.` };
        if (mine[id] === 's50') return { ok: false, msg: `The two atom counts of ${names[id]} are not equal.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'Both samples split 75% to 25%.',
      title: 'Abundance',
      body: 'Both samples are 75% chlorine-35 and 25% chlorine-37. The abundances are the same whatever the size of the sample.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Where the Atoms Balance',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Why Not Halfway?',
          see: 'seesaw-average',
          body: 'Natural chlorine is $75\\%$ chlorine-35 and $25\\%$ chlorine-37. Because three atoms in four have mass 35, the average mass cannot sit halfway at 36.'
        },
        {
          title: 'The Seesaw Beam',
          body: 'Each atom sits on the beam at its own mass, dipping the side with more atoms or atoms farther from the pivot. Slide the pivot until the beam lies level to find the average mass.'
        }
      ],
      body: 'The beam is a seesaw where each atom sits at its own mass. Where it lies level is the average mass of one atom in the sample.'
    },
    prompt: 'Run Chlorine sample A and slide the pivot until the beam lies level at the average mass.',
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(120, 66),
      pieces: [sample('a', 'Chlorine sample A', CL, { x: SAMPLE_X, y: 42 })],
      zones: { slots: [{ ...CHUTE, at: { x: SAMPLE_X, y: 16 } }] },
      fixtures: [assayFixture({ at: { x: 72, y: 33 }, size: { w: 92, h: 58 } }, { dials: fulcrum(34.5, 37.5, 36) })]
    }),
    hints: [
      'Use "Run sample" and the "Pivot" dial.',
      'Watch which end of the beam dips as the pivot moves, and stop where it is level.',
      'More atoms sit at 35 than at 37, so the balance point sits closer to 35.'
    ],
    check(state) {
      const r = chuteSample(state.table);
      if (!r.sample || !r.poured) return { ok: false, notYet: true, msg: 'Drop Chlorine sample A in the inlet, press "Run sample", and slide the pivot.' };
      if (!r.level) {
        return { ok: false, msg: r.net > 0
          ? 'The beam dips on the heavy side.'
          : 'The beam dips on the light side.' };
      }
      return { ok: true };
    },
    reward: {
      log: '35.5 sits a quarter of the way from 35 to 37.',
      title: 'Average Atomic Mass',
      body: 'The beam is level at 35.5, nearer 35 because three atoms in four are chlorine-35. This average atomic mass is the number printed on the periodic table.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'Work Out the Average',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From 100 Atoms to a Formula',
          body: 'In 100 chlorine atoms, 75 have mass 35 and 25 have mass 37. Adding all 100 masses and dividing by 100 is the same as multiplying each mass by its decimal share and adding.'
        },
        {
          title: 'Weighted Average',
          body: 'This calculation gives the weighted average atomic mass. Follow the worked chlorine example below to calculate the average atomic mass of boron.'
        }
      ],
      body: 'The average is each mass times its fraction of the atoms, added together.',
      worked: {
        find: 'the average mass of chlorine from 40 counted atoms (30 mass 35, 10 mass 37)',
        steps: [
          { tex: '\\text{share} = \\frac{\\text{atoms at that mass}}{\\text{total atoms}}', say: 'Turn each atom count into a decimal share first.' },
          { tex: '\\frac{\\hl{30}}{\\hl{40}} = \\hl{0.75} \\qquad \\frac{\\hl{10}}{\\hl{40}} = \\hl{0.25}', say: '30 of 40 atoms have mass 35 (75%), and 10 of 40 have mass 37 (25%).' },
          { tex: '\\text{average} = (\\hl{35} \\times \\hl{0.75}) + (\\hl{37} \\times \\hl{0.25})', say: 'Multiply each isotope\'s mass by its decimal share.' },
          { tex: '\\text{average} = \\hl{26.25} + \\hl{9.25} = \\hl{35.5\\text{ u}}', say: 'Multiply first, then add. It sits nearer 35 because most atoms have mass 35.' }
        ]
      }
    },
    prompt: 'What is the average atomic mass of this boron sample?',
    entry: { id: 'ans', label: 'Average atomic mass', unit: 'u' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(120, 66),
      pieces: [sample('a', 'Boron sample', B, { x: SAMPLE_X, y: 42 }, { note: '40 atoms' })],
      zones: { slots: [{ ...CHUTE, at: { x: SAMPLE_X, y: 16 } }] },
      fixtures: [assayFixture({ at: { x: 72, y: 33 }, size: { w: 92, h: 58 } }, { dials: fulcrum(9.5, 11.5, 10.5, 0.5) })]
    }),
    hints: [
      'Use "Run sample" to count the atoms at each mass, and the "Pivot" dial to check which side your value tips toward.',
      'Find the fraction of the 40 atoms at each mass first.',
      'Follow the worked example in the briefing: multiply each mass by its fraction and add them.'
    ],
    check(state) {
      const r = chuteSample(state.table);
      if (!r.sample || !r.poured) return { ok: false, notYet: true, msg: 'Drop the boron sample in the inlet and press "Run sample" first.' };
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type the average atomic mass.' };
      const want = averageOf(B);
      if (Math.abs(v - want) <= 0.051) return { ok: true };
      const middle = (B[0].mass + B[1].mass) / 2;
      if (Math.abs(v - middle) < 0.051) return { ok: false, msg: 'The two atom counts are not equal, so the beam does not balance halfway between 10 and 11.' };
      if (v < B[0].mass || v > B[1].mass) return { ok: false, msg: 'An average cannot lie outside the lightest and heaviest isotope masses.' };
      return { ok: false, msg: v < want ? 'At that mass, the beam tips toward the heavy side.' : 'At that mass, the beam tips toward the light side.' };
    },
    reward: {
      log: 'Boron averages 10.8 u.',
      title: 'Weighted Average',
      body: 'Boron is 20% mass 10 and 80% mass 11, so its average is 10.8. Listed atomic masses are weighted averages, which is why few are whole numbers.',
      math: {
        find: 'the average mass of boron from the 40 atoms counted',
        steps: [
          { tex: '\\text{share} = \\frac{\\text{atoms at that mass}}{\\text{all atoms}}', say: 'First find what share of the atoms has each mass.' },
          { tex: '\\frac{\\hl{8}}{\\hl{40}} = \\hl{0.20} \\qquad \\frac{\\hl{32}}{\\hl{40}} = \\hl{0.80}', say: '8 of the 40 atoms have mass 10, and 32 have mass 11.' },
          { tex: '\\text{average} = (10 \\times \\hl{0.20}) + (11 \\times \\hl{0.80})', say: 'Multiply each mass by its share, as in the chlorine example.' },
          { tex: '\\text{average} = \\hl{2.0} + \\hl{8.8} = \\hl{10.8\\text{ u}}', say: 'Multiply, then add. It lands near 11 because most of the atoms have mass 11.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'Reading a Spectrum',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Counts to a Bar Graph',
          body: 'Instead of sorting 40 atoms one by one, a mass spectrum draws the spectrometer\'s result as bars. Mass runs along the bottom axis, and percent abundance runs up the side.'
        },
        {
          title: 'Three Isotopes Work the Same Way',
          body: 'With three or more isotopes, still multiply each mass by its decimal share and add them all. Follow the worked neon example below, then solve the spectrum on the table.'
        }
      ],
      body: 'A mass spectrum draws mass along the bottom and percent abundance up the side. Multiply each bar\'s mass by its decimal share and add them all.',
      worked: {
        find: 'the average mass of neon from three isotope bars',
        steps: [
          { tex: '\\text{average} = (\\text{mass}_1 \\times \\text{share}_1) + (\\text{mass}_2 \\times \\text{share}_2) + (\\text{mass}_3 \\times \\text{share}_3)', say: 'With three isotopes, include one term for each bar and add them all.' },
          { tex: '\\text{average} = (20 \\times \\hl{0.90}) + (21 \\times \\hl{0.01}) + (22 \\times \\hl{0.09})', say: 'Neon is 90% mass 20, 1% mass 21, and 9% mass 22. Convert each percent to a decimal.' },
          { tex: '\\text{average} = \\hl{18.00} + \\hl{0.21} + \\hl{1.98}', say: 'Multiply each mass by its decimal share first.' },
          { tex: '\\text{average} = \\hl{20.19} \\approx \\hl{20.2\\text{ u}}', say: 'Add the three terms. The result sits just above 20 because most neon atoms have mass 20.' }
        ]
      }
    },
    prompt: 'From this mass spectrum, what is the average atomic mass (to one decimal place)?',
    entry: { id: 'ans', label: 'Average atomic mass', unit: 'u' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(116, 66),
      pieces: [],
      fixtures: [
        { id: 'spec', kind: 'spectrum', label: 'Percent of atoms (%)', at: { x: 58, y: 33 }, size: { w: 108, h: 58 }, noRun: true, props: { peaks: MG_SPEC, axis: { min: 23, max: 27 } } }
      ]
    }),
    hints: [
      'Read the mass under each bar and the percent up the side.',
      'Most of the atoms are at 24, so the average sits just above 24.',
      'Follow the neon worked example: multiply each mass by its percent as a decimal and add the three terms.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type the average atomic mass.' };
      const want = MG_SPEC.reduce((m, p) => m + p.mass * p.pct / 100, 0);
      if (Math.abs(v - want) <= 0.051) return { ok: true };
      if (Math.abs(v - 25) < 0.051) return { ok: false, msg: 'The three bars are not equal in height, so the average is not at the middle bar.' };
      return { ok: false, msg: 'That average does not match the heights of the three bars.' };
    },
    reward: {
      log: 'The magnesium spectrum averages 24.3 u.',
      title: 'Mass Spectrum',
      body: 'A mass spectrum with three isotopes is averaged the same way as two. Most of the atoms are at 24, so the average, 24.3, is just above it.',
      math: {
        find: 'the average mass of magnesium from the three bars',
        steps: [
          { tex: '\\text{average} = (24 \\times 0.79) + (25 \\times 0.10) + (26 \\times 0.11)', say: 'Convert each bar\'s percent to a decimal and multiply by its mass.' },
          { tex: '\\text{average} = \\hl{18.96} + \\hl{2.50} + \\hl{2.86}', say: 'Do each multiplication first.' },
          { tex: '\\text{average} = \\hl{24.32} \\approx \\hl{24.3\\text{ u}}', say: 'Add the three terms. It sits just above 24 because 79% of atoms have mass 24.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'Name the Element',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Using the Periodic Table',
          body: 'Because every element has its own natural mix of isotopes, its average atomic mass is listed right on its periodic table card. Use this spectrum to identify the unknown element.'
        }
      ],
      body: 'Every element has its own average atomic mass listed on its periodic table card. Estimate the spectrum\'s average to identify the element.'
    },
    prompt: 'Which element gave this mass spectrum?',
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(122, 68),
      pieces: [
        elementCard('al', 'Al', { x: 16, y: 58 }, { mass: 26.98 }),
        elementCard('si', 'Si', { x: 40, y: 58 }, { mass: 28.09 }),
        elementCard('p', 'P', { x: 64, y: 58 }, { mass: 30.97 }),
        elementCard('s', 'S', { x: 88, y: 58 }, { mass: 32.06 })
      ],
      zones: {
        slots: [{ id: 'match', label: 'Element', at: { x: 110, y: 34 }, size: { w: 18, h: 18 } }]
      },
      fixtures: [
        { id: 'spec', kind: 'spectrum', label: 'Percent of atoms (%)', at: { x: 51, y: 24 }, size: { w: 94, h: 42 }, noRun: true, props: { peaks: SI_SPEC, axis: { min: 27, max: 31 } } }
      ]
    }),
    hints: [
      'Use the element cards and the "Element" slot.',
      'Most of the atoms are at 28, with small bars at 29 and 30.',
      'Estimate where the average sits from the bars, and match it to the listed mass on the cards.'
    ],
    check(state) {
      const held = Object.values(state.table.pieces).find(p => p.zone === 'slot:match');
      if (!held) return { ok: false, notYet: true, msg: 'Place an element card in the Element slot.' };
      if (held.id !== 'si') {
        return { ok: false, msg: held.id === 'al'
          ? 'Aluminum\'s listed mass is below 28, the lightest bar on the spectrum.'
          : 'That element\'s listed mass is too high for a spectrum whose tallest bar is at 28.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'The spectrum matches silicon (28.09).',
      title: 'Identifying an Element',
      body: 'The average sits just above 28, and silicon\'s listed mass is 28.09. A mass spectrum is enough to name an element.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'Read Backwards From the Average',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'What the Average Reveals',
          body: 'You saw that an average atomic mass always leans toward the more abundant isotope. If two isotopes were equally abundant ($50\\%$ each), the average would sit halfway between their masses.'
        },
        {
          title: 'Working Backwards',
          body: 'Each card below lists an element\'s two natural isotopes and its average atomic mass. Compare each average with the midpoint between its two isotopes.'
        }
      ],
      body: 'An average atomic mass leans toward the more abundant isotope and sits halfway when both are equal. Compare each listed average with the midpoint of its two isotopes.'
    },
    prompt: 'Sort each element by which of its two isotopes is more abundant.',
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(124, 68),
      pieces: [
        { id: 'cu', kind: 'crate', label: 'Copper', at: { x: 24, y: 31 }, props: { goods: true, grams: 63.5, note: '63 & 65 · 63.5 u' } },
        { id: 'br', kind: 'crate', label: 'Bromine', at: { x: 62, y: 31 }, props: { goods: true, grams: 79.9, note: '79 & 81 · 79.9 u' } },
        { id: 'li', kind: 'crate', label: 'Lithium', at: { x: 100, y: 31 }, props: { goods: true, grams: 6.9, note: '6 & 7 · 6.9 u' } }
      ],
      zones: {
        trays: [
          trayAt('light', 'Mostly lighter', 22, 54, 36, 18, 22),
          trayAt('equal', 'About equal', 62, 54, 36, 18, 22),
          trayAt('heavy', 'Mostly heavier', 102, 54, 36, 18, 22)
        ]
      },
      fixtures: [
        { id: 'info', kind: 'plate', label: 'Two-isotope elements', at: { x: 62, y: 12 }, size: { w: 112, h: 18 }, noRun: true, props: { lines: ['Copper (Cu) has isotopes 63 and 65, average 63.5 u', 'Bromine (Br) has isotopes 79 and 81, average 79.9 u', 'Lithium (Li) has isotopes 6 and 7, average 6.9 u'] } }
      ]
    }),
    hints: [
      'Place each element card in one of the three abundance trays.',
      'Find the midpoint halfway between each element\'s two isotope masses and compare it with the listed average.',
      'An average well below the midpoint means more lighter atoms, well above means more heavier atoms, and near the midpoint means about equal.'
    ],
    check(state) {
      const t = state.table;
      const want = { cu: 'light', br: 'equal', li: 'heavy' };
      const labels = { cu: 'Copper', br: 'Bromine', li: 'Lithium' };
      const mids = { cu: '64.0', br: '80.0', li: '6.5' };
      const info = { cu: '63.5 u, midpoint between 63 and 65', br: '79.9 u, midpoint between 79 and 81', li: '6.9 u, midpoint between 6 and 7' };
      const trays = ['light', 'equal', 'heavy'];
      for (const id of Object.keys(want)) {
        if (!trays.includes(trayOf(t, id))) return { ok: false, notYet: true, msg: `${labels[id]} has no tray yet.` };
      }
      for (const id of Object.keys(want)) {
        if (trayOf(t, id) !== want[id]) {
          return { ok: false, msg: `Compare ${labels[id]}'s average (${info[id]} is ${mids[id]} u).` };
        }
      }
      return { ok: true };
    },
    reward: {
      log: 'Copper is mostly Cu-63, bromine is nearly 50-50, and lithium is mostly Li-7.',
      title: 'Reading Abundance From Mass',
      body: 'An average atomic mass leans toward the more abundant isotope. Copper is mostly Cu-63, lithium is mostly Li-7, and bromine is nearly 50–50.',
      last: true
    }
  }
];

export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'A real sample of an element is a mixture of isotopes, and the proportions are fixed for that element. The mass listed for it is the average mass of one atom across that mixture.'
    },
    {
      heading: 'Why It Has a Decimal',
      body: 'A single atom always has a whole-number mass, but an average over a mixture usually does not. The average leans toward the most common isotope, so the decimal tells you the ratio of isotopes in the mixture.'
    }
  ]
};

const to = (piece, target) => ({ place: { piece, to: target } });
const tip = piece => [to(piece, 'slot:chute'), { run: 'assay' }];
const typed = (id, value) => ({ type: { entry: id, value: String(value) } });
const slide = value => ({ setDial: { fixture: 'assay', dial: 'pivot', value } });

export const SOLUTIONS = [
  [...tip('a'), ...tip('b'), to('a', 'tray:s75'), to('b', 'tray:s75')],
  [...tip('a'), slide(35.5)],
  [...tip('a'), typed('ans', '10.8')],
  [typed('ans', '24.3')],
  [to('si', 'slot:match')],
  [to('cu', 'tray:light'), to('br', 'tray:equal'), to('li', 'tray:heavy')]
];

export const MISSES = [
  [...tip('a'), ...tip('b'), to('a', 'tray:s75'), to('b', 'tray:s25')],
  [...tip('a'), slide(36)],
  [...tip('a'), typed('ans', '10.5')],
  [typed('ans', '25')],
  [to('p', 'slot:match')],
  [to('cu', 'tray:heavy'), to('br', 'tray:equal'), to('li', 'tray:light')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}
