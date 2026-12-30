/**
 * Unit 12 · Boss — The Coil (boss-coil)
 *
 * The Fifth's sorting magnet at the end of Lodestone's iron canyon, on the lode kit. Five phases re-testing each bench's core idea on a
 * fresh case: ion configurations, ionization jumps, complex-ion charges, complementary colour, and magnetic pull. Clearing the last phase
 * files `clue_lodestone_coil`. Pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  lodeTable, dshellFixture, dshellRead, iestripFixture, iestripRead,
  specFixture, wheelFixture, wheelRead, dsplitFixture, dsplitRead, cplxFixture, vial, numCard, plaqueFixture
} from '../../table/kits/lode.js';
import { BANDS, GAPS } from '../../engine/lodedata.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit12/q1-dblock',
  'unit12/q2-charges',
  'unit12/q3-complex',
  'unit12/q4-shapes',
  'unit12/q5-colour',
  'unit12/q6-spin'
];

export const CLUE_ID = 'clue_lodestone_coil';
const SPEAKER = 'Vess';
const COIL_FOE = [{ id: 'coil', label: 'The Coil' }];
const widget = { type: 'table', label: 'The bench' };

export function toolNoteFor() { return null; }

export const STAGES = [
  /* ---------------------------------------------------------------- 1: The Ion */
  (() => {
    const L = dshellFixture('ladder', { x: 51, y: 36 }, { mode: 'remove', el: 'Mn', test: true, w: 94, h: 64, title: 'Manganese' });
    return {
      id: 'p1-ion',
      title: 'Phase 1 · The Ion',
      prompt: 'Which two electrons leave manganese when it becomes $\\ce{Mn^{2+}}$?',
      widget,
      table: lodeTable({ pieces: [], fixtures: [L.fixture] }, { w: 124, h: 72 }),
      foes: COIL_FOE,
      encounter: { species: 'the coil', act: 'Weaken', intent: 'The Coil pulls on unpaired electrons, so strip $\\ce{Mn}$ down to $\\ce{Mn^{2+}}$ to match its field.' },
      hints: [
        'Watch which level sits highest once manganese takes a positive charge.',
        'At $+1$ and above, the $4s$ orbital sits higher in energy than $3d$.',
        'Remove electrons from the highest level first until the charge is $+2$.'
      ],
      check(state) {
        const r = dshellRead(state.table, 'ladder');
        if (r.charge !== 2) return { ok: false, notYet: true, msg: `The charge is ${r.charge > 0 ? `+${r.charge}` : r.charge}. Remove electrons until it reaches $+2$.` };
        if (r.occ[0] === 0 && r.occ.slice(1).every(x => x === 1)) return { ok: true };
        return { ok: false, msg: 'An electron is still in $4s$ while a $3d$ orbital is empty.' };
      },
      reward: {
        log: 'Phase 1: $\\ce{Mn^{2+}}$ is $3d^5$.',
        title: 'Phase 1 Cleared: $\\ce{Mn^{2+}}$',
        body: 'Both $4s$ electrons leave first, leaving $\\ce{Mn^{2+}}$ with five unpaired $3d$ electrons.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2: The Charges */
  (() => {
    const S = iestripFixture('ie', { x: 51, y: 29 }, { el: 'V', sealed: true, n: 7, mark: false, w: 94, h: 48, title: 'Sealed sample: energy to remove each electron' });
    return {
      id: 'p2-charges',
      title: 'Phase 2 · The Charges',
      choice: { slot: 'answer', options: ['n-3', 'n-4', 'n-5', 'n-6'] },
      prompt: 'What is the highest oxidation state this sealed metal reaches before ionization energy jumps?',
      widget,
      table: lodeTable({
        pieces: ['+3', '+4', '+5', '+6'].map((lbl, i) => numCard(`n-${lbl.slice(1)}`, lbl, { x: 14 + i * 20, y: 63 }, Number(lbl))),
        fixtures: [S],
        zones: { slots: [{ id: 'answer', label: 'Highest state', at: { x: 104, y: 61 }, size: { w: 26, h: 14 } }] }
      }, { w: 124, h: 76 }),
      foes: COIL_FOE,
      encounter: { species: 'the coil', act: 'Pulse', intent: 'The Coil measures how many outer electrons leave before the inner shell.' },
      hints: [
        'Remove electrons until one bar is far taller than the one before.',
        'Count how many electrons left before the jump into the inner shell.',
        'The highest oxidation state equals the number of outer electrons removed before the jump.'
      ],
      check(state) {
        const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose a number.' };
        if (card.id === 'n-5') return { ok: true };
        return { ok: false, msg: 'Find the sharp jump between bars on the strip and count how many electrons left before it.' };
      },
      reward: {
        log: 'Phase 2: vanadium reaches $+5$.',
        title: 'Core Jump Read',
        body: 'Five outer electrons leave before the jump to the inner $3p$ electrons, so vanadium reaches $+5$.',
        math: {
          find: 'which removal is the jump',
          key: [['\\text{IE}_n', 'the energy to remove the $n$th electron, in $\\text{kJ/mol}$']],
          steps: [
            { tex: '\\frac{\\text{IE}_5}{\\text{IE}_4} = \\frac{6{,}299}{4{,}507} \\approx 1.4', say: 'Each outer electron costs more than the one before, because the ion left behind is more positive.' },
            { tex: '\\frac{\\text{IE}_6}{\\text{IE}_5} = \\frac{12{,}363}{6{,}299} \\approx \\hl{2.0}', say: 'The sixth costs twice the fifth: a far bigger step than any before it.' },
            { tex: '\\text{5 outer electrons} \\to \\hl{+5}', say: 'The sixth comes from the inner $3p$ electrons, close to the nucleus, so only five leave easily.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3: The Whole */
  {
    id: 'p3-whole',
    title: 'Phase 3 · The Whole',
    prompt: 'What is the overall charge of a complex made of $\\ce{Co^{3+}}$, five $\\ce{NH3}$, and one $\\ce{Cl-}$?',
    entry: { id: 'charge', label: 'Complex charge', unit: '' },
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        cplxFixture('cx', { x: 46, y: 36 }, { metal: 'Co', q: 3, geom: 'oct', mode: 'show', start: ['nh3', 'nh3', 'nh3', 'nh3', 'nh3', 'cl'], title: '$\\ce{Co^{3+}}$, five $\\ce{NH3}$, one $\\ce{Cl-}$', w: 84, h: 62, tilt: 30 }),
        plaqueFixture('q', 'Charges', { x: 106, y: 46 }, ['$\\ce{Co^{3+}}$: $+3$', '$\\ce{NH3}$: $0$', '$\\ce{Cl-}$: $-1$'], { w: 30 })
      ]
    }, { w: 124, h: 72 }),
    foes: COIL_FOE,
    encounter: { species: 'the coil', act: 'Bind', intent: 'The Coil binds six ligands around cobalt(III).' },
    hints: [
      'Add the metal ion\'s charge and the charges of all six ligands.',
      '$\\ce{NH3}$ is neutral ($0$); $\\ce{Cl-}$ carries a charge of $-1$.',
      'Overall charge = the metal\'s charge + the sum of the ligands\' charges.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'charge');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Enter the overall charge of the complex ion.' };
      if (Math.abs(val - 2) < 0.05) return { ok: true };
      return { ok: false, msg: 'Count every ligand\'s charge, including the neutral ones, and add them to cobalt\'s.' };
    },
    reward: {
      log: 'Phase 3: $\\ce{[Co(NH3)5Cl]^{2+}}$ has charge $+2$.',
      title: 'Charge Balanced',
      body: 'Five neutral $\\ce{NH3}$ molecules and one $\\ce{Cl-}$ ion around $\\ce{Co^{3+}}$ give $\\ce{[Co(NH3)5Cl]^{2+}}$, with an overall charge of $+2$.',
      math: {
        find: 'the overall charge of $\\ce{[Co(NH3)5Cl]}$',
        steps: [
          { tex: '\\text{charge} = (\\text{metal}) + (\\text{each ligand})', say: 'Add the charges of every part of the complex.' },
          { tex: '\\text{charge} = \\hl{(+3) + 5(0) + 1(-1)}', say: 'Cobalt brings $+3$, the five ammonias nothing, the chloride $-1$.' },
          { tex: '\\text{charge} = \\hl{+2}', say: 'One negative charge cancels one of cobalt\'s three.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4: The Colour */
  (() => {
    const S = specFixture('spec', { x: 46, y: 37 }, { w: 84, h: 62, fixed: 'co-nh3', hideTint: true });
    const W = wheelFixture('wheel', { x: 107, y: 47 }, { size: 32, taps: true });
    return {
      id: 'p4-colour',
      title: 'Phase 4 · The Color',
      prompt: 'Which color does $\\ce{[Co(NH3)6]^{3+}}$ look when it absorbs the dark color on the strip?',
      widget,
      table: lodeTable({ pieces: [], fixtures: [S.fixture, W] }, { w: 126, h: 74 }),
      foes: COIL_FOE,
      encounter: { species: 'the coil', act: 'Filter', intent: 'The Coil shines white light through the cobalt(III) complex solution.' },
      hints: [
        'Find which color is dark on the strip, then locate it on the color wheel.',
        'Find blue on the wheel.',
        'Look directly across the wheel from the dark color on the strip.'
      ],
      check(state) {
        const picked = wheelRead(state.table, 'wheel');
        if (!picked) return { ok: false, notYet: true, msg: 'Tap a color on the wheel.' };
        if (picked === 'orange') return { ok: true };
        return { ok: false, msg: `The strip shows blue light is absorbed, and ${picked} is not opposite blue on the wheel.` };
      },
      reward: {
        log: 'Phase 4: blue absorbed, orange seen.',
        title: 'Complementary Match',
        body: 'Absorbing blue light leaves its complementary color, orange (yellow-orange), on the color wheel.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5: The Pull */
  (() => {
    const A = dsplitFixture('dsA', { x: 28, y: 29 }, { mode: 'fill', count: 5, gap: GAPS.narrow, w: 52, h: 48, title: '$\\ce{Fe^{3+}}$ in water (narrow gap)' });
    const B = dsplitFixture('dsB', { x: 82, y: 29 }, { mode: 'fill', count: 5, gap: GAPS.wide, w: 52, h: 48, title: '$\\ce{Fe^{3+}}$ with cyanide (wide gap)' });
    return {
      id: 'p5-pull',
      title: 'Phase 5 · The Pull',
      prompt: 'Judging from the gap each ligand makes, which iron(III) complex will the Coil\'s magnet pull harder?',
      choice: { slot: 'answer', options: ['v-fe3-aq', 'v-fe3-cn'] },
      widget,
      table: lodeTable({
        pieces: [
          vial('v-fe3-aq', 'fe3-aq', { x: 24, y: 63 }, { name: '$\\ce{[Fe(H2O)6]^{3+}}$' }),
          vial('v-fe3-cn', 'fe3-cn', { x: 52, y: 63 }, { name: '$\\ce{[Fe(CN)6]^{3-}}$' })
        ],
        fixtures: [A.fixture, B.fixture],
        zones: { slots: [{ id: 'answer', label: 'Pulled harder', at: { x: 96, y: 63 }, size: { w: 26, h: 14 } }] }
      }, { w: 132, h: 76 }),
      foes: COIL_FOE,
      encounter: { species: 'the coil', act: 'Shut Down', intent: 'The Coil swings toward whichever complex has more unpaired electrons.' },
      hints: [
        'Press "Fill Lowest" on both ladders.',
        'Count the single arrows on each ladder.',
        'More unpaired electrons give a stronger pull.'
      ],
      check(state) {
        const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose the complex the magnet pulls harder.' };
        if (!dsplitRead(state.table, 'dsA').n || !dsplitRead(state.table, 'dsB').n) return { ok: false, notYet: true, msg: 'Fill both ladders first, then compare them.' };
        if (card.id === 'v-fe3-aq') return { ok: true };
        return { ok: false, msg: 'Fill both ladders and count the unpaired electrons in each: which leaves more?' };
      },
      reward: {
        log: 'Phase 5: $\\ce{[Fe(H2O)6]^{3+}}$ pulls harder; the Coil is shut down.',
        title: 'The Coil Silenced',
        body: 'Water\'s narrow gap leaves all five $d$ electrons of $\\ce{Fe^{3+}}$ unpaired. Across cyanide\'s wide gap four pair up, leaving one, so the water complex pulls far harder. The Coil powers down.',
        model: { type: 'lodestone-scene', scene: 'd5-gaps' }
      }
    };
  })()
];


export const DEBRIEF = {
  speaker: SPEAKER,
  clue: CLUE_ID,
  sections: [{
    heading: 'The Coil Shut Down',
    body: 'Every sample in the canyon is accounted for: $4s$ electrons leave before $3d$, ionization jumps reveal oxidation states, and ligands control coordination number, color, and magnetic pull. With the Coil shut down, the canyon line is safe.'
  }]
};

const put = (piece, to) => ({ place: { piece, to } });
const box = (i, v) => ({ setDial: { fixture: 'ladder', dial: `b${i}`, value: v } });
const band = id => BANDS.findIndex(b => b.id === id) + 1;

export const SOLUTIONS = [
  [box(0, 0), { run: 'ladder' }],
  [{ run: 'ie' }, { run: 'ie' }, { run: 'ie' }, { run: 'ie' }, { run: 'ie' }, { run: 'ie' }, put('n-5', 'slot:answer')],
  [{ type: { entry: 'charge', value: '+2' } }],
  [{ setDial: { fixture: 'wheel', dial: 'colour', value: band('orange') } }],
  [{ run: 'dsA' }, { run: 'dsB' }, put('v-fe3-aq', 'slot:answer')]
];

export const MISSES = [
  [box(1, 0), box(2, 0)],
  [put('n-4', 'slot:answer')],
  [{ type: { entry: 'charge', value: '+3' } }],
  [{ setDial: { fixture: 'wheel', dial: 'colour', value: band('blue') } }],
  [put('v-fe3-cn', 'slot:answer')]
];

function blankState() { return {}; }
export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

markFights(STAGES);
