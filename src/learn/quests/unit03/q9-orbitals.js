/**
 * q9-orbitals.js — Ligar, bench nine: MOLECULAR ORBITALS.
 *
 * Rebuilt by the teaching pass of 2026-11-12 (the pre-pass file, with its three card sorts, is
 * `archive/2026-11-11/ligar/q9-orbitals.before.js`). The owner asked to see "how the atomic orbitals add up or subtract", with
 * "atoms transitioning between free and bonded": stages 3 to 5 are that, on the overlap track (`kits/mo.js` `overlapTrack`).
 *
 *   1  PREDICT: is oxygen gas attracted to a magnet?
 *   2  test four gases with the magnet                                   -> paramagnetic; Lewis structures cannot explain it
 *   3  bring two 1s orbitals of the same sign together                   -> density between the nuclei, lower energy: bonding
 *   4  turn one orbital's sign over and bring them together              -> a node between the nuclei, higher energy: antibonding
 *   5  bring two p orbitals together side by side                        -> density above and below the line: pi (and sigma named)
 *   6  fill He₂'s two levels and give its bond order                     -> bond order from orbitals (worked for H₂ first)
 *   7  place oxygen's last two electrons                                 -> two unpaired electrons, so O₂ is paramagnetic
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { DIATOMICS, fillMO, boxKeyMO } from '../../engine/mo.js';
import {
  moTable, moRack, moSupply, magnet, moCard, marker, overlapTrack, chooser, overlapRead, fillSteps, readOf, matchesGround
} from '../../table/kits/mo.js';
import { predictStage, testPrompt, verdictLine } from './_ligar.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bparamagnetic\b/i, introducedAt: 2 },
  { term: /\bantibonding\b/i, introducedAt: 4 },
  { term: /\bbonding orbitals?\b/i, introducedAt: 3 },
  { term: /\bmolecular orbitals?\b/i, introducedAt: 3 }
];

export const BUILDS_ON = ['unit03/q8-hybrid', 'unit02/q6-filling', 'unit03/q3-distance'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit03/q9-orbitals';

const GUESSES = [
  ['pulled', 'the magnet attracts the oxygen', ['The magnet attracts', 'the oxygen']],
  ['nothing', 'the magnet does nothing to the oxygen', ['The magnet does', 'nothing to', 'the oxygen']],
  ['pushed', 'the magnet repels the oxygen', ['The magnet repels', 'the oxygen']]
];

export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const RACK_AT = { x: 74, y: 37 };
const SEATED = 10;
const SEATED_B2 = 4;
const JAR_AT = { x: 13, y: 37 };
const JAR_SIZE = { w: 22, h: 22 };
const GASES = [['n2', 'N₂', 'N2'], ['o2', 'O₂', 'O2'], ['f2', 'F₂', 'F2'], ['b2', 'B₂', 'B2']];
const TRACK_AT = { x: 58, y: 27 };
const ANSWER_AT = { x: 58, y: 61 };
const TRACK_SIZE = { w: 110, h: 48 };
const ANSWER_SIZE = { w: 68, h: 16 };
const answerOf = t => t.fixtures.ans.dials.n.value;

/** The three stages on the overlap track share one check: the atoms are brought together first, then the answer dial is read. */
function trackCheck(state, { right, needOpposite = false, wrong }) {
  const t = state.table;
  const r = overlapRead(t, 'ov');
  if (needOpposite && !r.opposite) return { ok: false, notYet: true, msg: 'Set the "Signs" dial to Opposite first.' };
  if (!r.close) return { ok: false, notYet: true, msg: 'Bring the two atoms together with the "Distance" dial first.' };
  const v = answerOf(t);
  if (!v) return { ok: false, notYet: true, msg: 'Set the answer dial.' };
  if (v === right) return { ok: true };
  return { ok: false, msg: wrong };
}

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   ------------------------------------------------------------------ */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  predictStage({
    key: QUEST_KEY,
    title: 'A Magnet and a Gas',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'A Deeper Model of Bonding',
          body: 'On Bench 4 you drew the Lewis structure of oxygen ($\\ce{O2}$): a double bond and two lone pairs on each atom, so every electron appears paired.'
        },
        {
          title: 'Paired vs Unpaired Electrons',
          body: 'A substance is strongly attracted to a magnet only if it has unpaired electrons (electrons alone in an orbital); when every electron is paired, a magnet has almost no visible effect. Predict how $\\ce{O2}$ behaves near a magnet.'
        }
      ],
      body: 'A substance is attracted to a magnet only if it has unpaired electrons. The Lewis structure of $\\ce{O2}$ shows every electron paired.'
    },
    prompt: 'Predict: Is oxygen gas attracted to a magnet?',
    cards: GUESSES,
    preview: 'o2-magnet',
    hints: [
      'A magnet attracts a substance only when one or more electrons sit alone without a partner.',
      'Count the electrons in $\\ce{O2}$\'s Lewis structure: every bond and lone pair holds two electrons.',
      'Ask whether the Lewis model predicts any unpaired electrons in $\\ce{O2}$.'
    ],
    reward: {
      title: 'Prediction Recorded',
      body: 'The next stage tests four gases, including oxygen, next to a magnet.'
    }
  }),

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Four Gases',
    briefing: {
      speaker: SPEAKER,
      body: 'Test four gases beside the magnet. A substance attracted to a magnet because it has unpaired electrons is paramagnetic.'
    },
    get prompt() {
      return testPrompt(QUEST_KEY, GUESSES, 'which of these four gases are attracted to the magnet?');
    },
    widget: { type: 'table', label: 'The bench' },
    table: moTable({
      bounds: { w: 118, h: 70 },
      layout: 'as-drawn',
      recorder: { at: { x: 115, y: 67.5 }, size: { w: 5, h: 3.4 } },
      pieces: GASES.map(([id, label, mol], i) => moCard(id, label, { x: 19 + i * 26, y: 60 }, { mol })),
      zones: {
        slots: [{ id: 'test', label: 'Gas to test', at: { x: 16, y: 26 }, size: { w: 26, h: 20 } }],
        trays: [
          { id: 'pulled', label: 'Attracted', at: { x: 94, y: 15 }, size: { w: 44, h: 18 }, cell: 20 },
          { id: 'ignored', label: 'Not attracted', at: { x: 94, y: 39 }, size: { w: 44, h: 18 }, cell: 20 }
        ]
      },
      fixtures: [magnet('magnet', { x: 50, y: 26 }, { slot: 'test', size: { w: 36, h: 40 }, label: 'Magnet' })]
    }),
    hints: [
      'Drag a gas card into the "Gas to test" slot and press "Test Sample"; the card records how the magnet reacted.',
      'Compare the gases attracted to the magnet with what the briefing says about unpaired electrons.',
      'Picture the Lewis structure of $\\ce{O2}$ and ask whether it shows any unpaired electrons.'
    ],
    check(state) {
      const t = state.table;
      const ids = GASES.map(g => g[0]);
      const where = Object.fromEntries(ids.map(id => [id, ['pulled', 'ignored'].find(z => t.pieces[id].zone === `tray:${z}`) || null]));
      if (Object.values(where).some(z => !z)) return { ok: false, notYet: true, msg: 'Sort all four gases into trays.' };
      const wrong = ids.find(id => where[id] !== (DIATOMICS[t.pieces[id].props.mol].unpaired > 0 ? 'pulled' : 'ignored'));
      if (wrong) return { ok: false, msg: `${t.pieces[wrong].label} is in the wrong tray: test it next to the magnet again.` };
      return { ok: true };
    },
    get reward() {
      return {
        log: 'Oxygen and diboron were attracted. Nitrogen and fluorine were not.',
        title: 'Paramagnetic Gases',
        body: `${verdictLine(QUEST_KEY, 'pulled')}$\\ce{O2}$ and $\\ce{B2}$ are attracted, so they are paramagnetic and must have unpaired electrons. Their Lewis structures show every electron paired, so we need a deeper model of bonding.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'Two Orbitals Add',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Molecular Orbitals',
          body: 'Because $\\ce{O2}$ and diboron ($\\ce{B2}$) are paramagnetic, we need a model beyond Lewis structures. When two atoms approach, their atomic orbitals combine into molecular orbitals that span the whole molecule.'
        },
        {
          title: 'Orbitals as Waves',
          body: 'An orbital (the electron cloud where an electron is likely to be found) acts like a wave with a $+$ or $-$ sign (like crests and troughs, not electric charge). Bring two same-sign $1s$ orbitals (shell 1) together and watch the cloud and energy level.'
        }
      ],
      body: 'An orbital acts like a wave with a $+$ or $-$ sign (not electric charge). When two atoms approach, their orbitals combine into molecular orbitals spanning the whole molecule.'
    },
    prompt: 'When two $1s$ orbitals of the same sign overlap, where is the electron most likely to be found?',
    widget: { type: 'table', label: 'The bench' },
    table: moTable({
      bounds: { w: 116, h: 72 },
      layout: 'as-drawn',
      fixtures: [overlapTrack('ov', TRACK_AT, { type: 's', size: TRACK_SIZE }), chooser('ans', 'Most likely', ANSWER_AT, ['Between nuclei', 'Beyond nuclei', 'At one nucleus'], ANSWER_SIZE)]
    }),
    hints: [
      'Drag the "Distance" dial to bring the two hydrogen atoms together; a denser cloud means the electron is more likely to be there.',
      'Compare the cloud between the two nuclei when far apart versus close, and watch the amber energy level labeled BOTH.',
      'Two waves with the same sign add together where they overlap, concentrating electron density where both orbitals meet.'
    ],
    check(state) {
      return trackCheck(state, { right: 1, wrong: 'The cloud is thinner there than elsewhere: look for the densest part of the combined orbital.' });
    },
    reward: {
      log: 'Like signs add between the nuclei.',
      title: 'Bonding Orbital',
      body: 'Between the two nuclei: the two waves add there, where extra electron density attracts both nuclei and lowers energy. This molecular orbital is a bonding orbital.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'Two Orbitals Cancel',
    briefing: {
      speaker: SPEAKER,
      body: 'Same-sign waves formed a lower-energy bonding orbital between the nuclei. Flip "Signs" to Opposite to see a higher-energy antibonding orbital, marked with a star ($*$).'
    },
    prompt: 'When two $1s$ orbitals of opposite sign overlap, where is the electron never found?',
    widget: { type: 'table', label: 'The bench' },
    table: moTable({
      bounds: { w: 116, h: 72 },
      layout: 'as-drawn',
      fixtures: [overlapTrack('ov', TRACK_AT, { type: 's', flip: true, size: TRACK_SIZE }), chooser('ans', 'Never found', ANSWER_AT, ['Midway between', 'At each nucleus', 'Beyond nuclei'], ANSWER_SIZE)]
    }),
    hints: [
      'Set "Signs" to Opposite to flip one orbital\'s sign, then bring the atoms together with the "Distance" dial.',
      'Compare the space between the nuclei with the previous stage, and watch which way the energy level labeled BOTH moves.',
      'A + wave and a − wave of equal size cancel to zero right where both orbitals have the same strength.'
    ],
    check(state) {
      return trackCheck(state, { right: 1, needOpposite: true, wrong: 'The cloud is not empty there: look for where the combined orbital fades to nothing.' });
    },
    reward: {
      log: 'Unlike signs cancel between the nuclei.',
      title: 'Antibonding Orbital',
      body: 'Midway between the nuclei, at a surface called a node. With almost no electron density between them, the nuclei repel and energy rises: an antibonding orbital, marked with a star (*).'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'Side by Side',
    briefing: {
      speaker: SPEAKER,
      body: 'Each $p$ orbital has two lobes that always carry opposite wave signs. Here two $p$ orbitals sit side by side with matching signs aligned, just as in pi bonds on Bench 8.'
    },
    prompt: 'Where is the electron most likely to be found when two $p$ orbitals overlap side by side?',
    widget: { type: 'table', label: 'The bench' },
    table: moTable({
      bounds: { w: 116, h: 72 },
      layout: 'as-drawn',
      fixtures: [overlapTrack('ov', TRACK_AT, { type: 'p', size: TRACK_SIZE }), chooser('ans', 'Most likely', ANSWER_AT, ['On the line', 'Above and below', 'Beyond nuclei'], ANSWER_SIZE)]
    }),
    hints: [
      'Drag the "Distance" dial to bring the two atoms together; the dashed line runs through both nuclei.',
      'Compare the cloud on the line with the cloud above and below it.',
      'Each p orbital is zero along the line through the nuclei, so the lobes overlap above and below that line.'
    ],
    check(state) {
      return trackCheck(state, { right: 2, wrong: 'The cloud is thinner there than elsewhere: look for the densest parts of the combined orbital.' });
    },
    reward: {
      log: 'Side by side: above and below the line.',
      title: 'Sigma and Pi Orbitals',
      body: 'Above and below the line between the nuclei, with none on the line itself: a pi orbital ($\\pi$). Opposite signs give an antibonding $\\pi^*$ orbital; head-on overlap forms sigma orbitals ($\\sigma$, $\\sigma^*$).'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const rack = moRack('a', 'He2', RACK_AT, { counts: true, size: { w: 94, h: 66 } });
    return {
      title: 'Filling the Levels',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Filling From the Bottom',
            body: 'Electrons fill molecular orbitals from lowest energy to highest, up to two per orbital. Here $\\sigma$ names a head-on molecular orbital (matching sigma bonds from Bench 8).'
          },
          {
            title: 'Bond Order From Orbitals',
            body: 'Bonding electrons hold atoms together and antibonding electrons cancel that hold, so bond order is $\\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}$. Here is $\\ce{H2}$:',
            worked: {
              find: 'the bond order of $\\ce{H2}$',
              steps: [
                { tex: '\\text{bond order} = \\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}', say: 'Bonding electrons hold the atoms together and antibonding ones undo that, so subtract, then halve to count pairs.' },
                { tex: '\\text{bond order} = \\frac{\\hl{2} - \\hl{0}}{2}', say: '$\\ce{H2}$ has 2 electrons, and both fit in the lower, bonding orbital $\\sigma$.' },
                { tex: '\\text{bond order} = \\hl{1}', say: 'One shared pair: a single bond.' }
              ]
            }
          }
        ],
        body: 'Electrons fill molecular orbitals from lowest energy to highest, two per orbital. Bond order equals $\\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}$:',
        worked: {
          find: 'the bond order of $\\ce{H2}$',
          steps: [
            { tex: '\\text{bond order} = \\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}', say: 'Bonding electrons hold the atoms together and antibonding ones undo that, so subtract, then halve to count pairs.' },
            { tex: '\\text{bond order} = \\frac{\\hl{2} - \\hl{0}}{2}', say: '$\\ce{H2}$ has 2 electrons, and both fit in the lower, bonding orbital $\\sigma$.' },
            { tex: '\\text{bond order} = \\hl{1}', say: 'One shared pair: a single bond.' }
          ]
        }
      },
      prompt: 'What is the bond order of $\\ce{He2}$, which has four electrons?',
      widget: { type: 'table', label: 'The bench' },
      table: moTable({
        bounds: { w: 150, h: 74 },
        layout: 'as-drawn',
        zones: { containers: [moSupply('supply', 'Electrons', JAR_AT, DIATOMICS.He2.e, JAR_SIZE), ...rack.containers] },
        fixtures: [rack.fixture, marker('bo', 'Bond order', { x: 136, y: 37 }, { max: 3, value: 1, size: { w: 24, h: 18 } })]
      }),
      hints: [
        'Drag the four electrons from the electron supply into the two molecular orbitals in the middle, then set the "Bond order" dial.',
        'Compare the number of electrons in the bonding orbital ($\\sigma$) with the number in the antibonding orbital ($\\sigma^*$).',
        'Use the same formula as the $\\ce{H2}$ example: $\\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}$.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'a');
        if (r.total < DIATOMICS.He2.e) return { ok: false, notYet: true, msg: 'Place all four electrons in the molecular orbitals first.' };
        if (!matchesGround(t, 'a', DIATOMICS.He2.e)) return { ok: false, msg: 'An electron is in a higher orbital while a lower orbital still has space.' };
        const v = t.fixtures.bo.dials.n.value;
        if (v === r.bondOrder) return { ok: true };
        return { ok: false, msg: `A bond order of ${v} requires ${2 * v} more bonding electrons than antibonding electrons, but the diagram has ${r.bonding} and ${r.anti}.` };
      },
      reward: {
        log: 'Two bonding, two antibonding.',
        title: 'Bond Order From Orbitals',
        body: '0: two electrons fill $\\sigma$ and two fill $\\sigma^*$, so the antibonding pair cancels the bonding pair. With a bond order of 0, $\\ce{He2}$ does not form.',
        math: {
          find: 'the bond order of $\\ce{He2}$, which has four electrons',
          steps: [
            { tex: '\\text{bond order} = \\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}', say: 'Same rule as for $\\ce{H2}$: bonding electrons hold, antibonding electrons undo that hold.' },
            { tex: '\\text{bond order} = \\frac{\\hl{2} - \\hl{2}}{2}', say: 'Two of the four electrons fill $\\sigma$; the other two have nowhere left but $\\sigma^*$.' },
            { tex: '\\text{bond order} = \\hl{0}', say: 'Nothing is left holding the atoms together.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const rack = moRack('a', 'O2', RACK_AT, { size: { w: 94, h: 66 } });
    const seated = fillMO(DIATOMICS.O2.order, SEATED);
    for (const c of rack.containers) c.contents = { electron: (seated[boxKeyMO(c.props.mo.row, c.props.mo.idx)] || '').length };
    return {
      title: 'Oxygen\'s Last Two',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'Solving the Oxygen Mystery',
            body: 'Now return to $\\ce{O2}$ (6 valence electrons per O, 12 total). Its $2s$ and $2p$ orbitals combine into $\\sigma_{2s}$, $\\sigma^*_{2s}$, $\\sigma_{2p}$, two $\\pi_{2p}$, two $\\pi^*_{2p}$, and $\\sigma^*_{2p}$, with 10 electrons already placed.'
          },
          {
            title: 'Equal-Energy Orbitals',
            body: 'Because negative electrons repel each other, putting two into one orbital costs extra energy. Place the last two electrons and test $\\ce{O2}$ with the magnet.'
          }
        ],
        body: 'Two oxygen atoms combine their $2s$ and $2p$ orbitals into $\\sigma$ and $\\pi$ molecular orbitals, with 10 of 12 valence electrons placed. Because electrons repel, place the last two to match the magnet.'
      },
      prompt: 'Where do oxygen\'s last two electrons go?',
      widget: { type: 'table', label: 'The bench' },
      table: moTable({
        bounds: { w: 150, h: 74 },
        layout: 'as-drawn',
        zones: { containers: [moSupply('supply', 'Electrons', JAR_AT, DIATOMICS.O2.e - SEATED, JAR_SIZE), ...rack.containers] },
        fixtures: [rack.fixture, magnet('magnet', { x: 136, y: 37 }, { mol: 'O2', size: { w: 24, h: 36 } })]
      }),
      hints: [
        'Drag the two electrons from the electron supply into molecular orbitals; "Test Sample" shows how a magnet reacts to real oxygen.',
        'Compare placing both electrons in one orbital versus placing one in each equal-energy orbital, then check the magnet.',
        'Because electrons repel each other, two orbitals of equal energy each take one electron before either takes a second.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'a');
        if (r.total !== DIATOMICS.O2.e) return { ok: false, notYet: true, msg: 'Place both electrons from the electron supply.' };
        if (matchesGround(t, 'a', DIATOMICS.O2.e)) return { ok: true };
        if (r.unpaired !== DIATOMICS.O2.unpaired) return { ok: false, msg: `This diagram has ${r.unpaired} unpaired electrons, so a gas like this would not be attracted to a magnet the way oxygen is.` };
        return { ok: false, msg: 'An electron is in a higher orbital while a lower orbital still has space.' };
      },
      reward: {
        log: 'Two electrons stand unpaired.',
        title: 'Why Oxygen Is Paramagnetic',
        body: 'One in each of the two equal-energy $\\pi^*$ orbitals. Those two unpaired electrons explain why oxygen is attracted to a magnet, which its Lewis structure could not show.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const rack = moRack('a', 'B2', RACK_AT, { size: { w: 94, h: 66 } });
    const seated = fillMO(DIATOMICS.B2.order, SEATED_B2);
    for (const c of rack.containers) c.contents = { electron: (seated[boxKeyMO(c.props.mo.row, c.props.mo.idx)] || '').length };
    return {
      title: 'Boron\'s Six Electrons',
      briefing: {
        speaker: SPEAKER,
        parts: [
          {
            title: 'The Other Magnetic Gas',
            body: 'In Stage 2, diboron ($\\ce{B2}$, 6 valence electrons total) was also attracted to the magnet.'
          },
          {
            title: 'Orbital Order in Lighter Molecules',
            body: 'The $2p$ subscript marks orbitals made from shell 2 $p$ orbitals. Due to interactions between $2s$ and $2p$ in $\\ce{B2}$, $\\ce{C2}$, and $\\ce{N2}$, the two equal-energy $\\pi_{2p}$ orbitals sit below $\\sigma_{2p}$; four electrons are already placed.'
          }
        ],
        body: 'For lighter molecules ($\\ce{B2}$, $\\ce{C2}$, $\\ce{N2}$), the two $\\pi_{2p}$ orbitals sit below $\\sigma_{2p}$. Place $\\ce{B2}$\'s last two valence electrons to match the magnet.'
      },
      prompt: 'Where do diboron\'s ($\\ce{B2}$) last two valence electrons go?',
      widget: { type: 'table', label: 'The bench' },
      table: moTable({
        bounds: { w: 150, h: 74 },
        layout: 'as-drawn',
        zones: { containers: [moSupply('supply', 'Electrons', JAR_AT, DIATOMICS.B2.e - SEATED_B2, JAR_SIZE), ...rack.containers] },
        fixtures: [rack.fixture, magnet('magnet', { x: 136, y: 37 }, { mol: 'B2', size: { w: 24, h: 36 } })]
      }),
      hints: [
        'Drag the two electrons from the electron supply into the lowest open molecular orbitals; "Test Sample" checks real $\\ce{B2}$.',
        'Notice that the two $\\pi_{2p}$ orbitals sit lower than $\\sigma_{2p}$ on this diagram.',
        'Two equal-energy orbitals each take one electron before either takes a second.'
      ],
      check(state) {
        const t = state.table;
        const r = readOf(t, 'a');
        if (r.total !== DIATOMICS.B2.e) return { ok: false, notYet: true, msg: 'Place both electrons from the electron supply.' };
        if (matchesGround(t, 'a', DIATOMICS.B2.e)) return { ok: true };
        if (r.unpaired !== DIATOMICS.B2.unpaired) return { ok: false, msg: `This diagram has ${r.unpaired} unpaired electrons, so a gas like this would not be attracted to a magnet the way diboron is.` };
        return { ok: false, msg: 'An electron is in a higher orbital while a lower orbital still has space.' };
      },
      reward: {
        log: 'Two unpaired electrons in the pi orbitals.',
        title: 'Why Diboron Is Paramagnetic',
        body: 'One in each of the two equal-energy $\\pi_{2p}$ orbitals. That gives $\\ce{B2}$ two unpaired electrons (paramagnetic) and a bond order of $\\frac{4 - 2}{2} = 1$.',
        last: true
      }
    };
  })()
];

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */

export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'When two atoms meet, their orbitals combine. Matching signs add between the nuclei to lower energy (a bonding orbital); opposite signs cancel there and raise energy (an antibonding orbital).'
    },
    {
      heading: 'Filling Them',
      body: 'Electrons fill molecular orbitals from lowest energy up. Bond order is $\\frac{\\text{bonding} - \\text{antibonding}}{2}$, and unpaired electrons make a molecule paramagnetic, like $\\ce{O2}$.'
    },
    {
      heading: 'Next',
      body: 'The Basalt Warden tests what the benches of Ligar have taught.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES
   ------------------------------------------------------------------ */

const pour = (to, n = 1, from = 'supply') => ({ pour: { from, to: `a.${to}`, what: 'electron', amount: n } });
const guess = id => ({ place: { piece: id, to: 'slot:guess' } });
const test = id => [{ place: { piece: id, to: 'slot:test' } }, { run: 'magnet' }];
const file = (id, zone) => ({ place: { piece: id, to: `tray:${zone}` } });
const together = { setDial: { fixture: 'ov', dial: 'gap', value: 100 } };
const flip = { setDial: { fixture: 'ov', dial: 'sign', value: 1 } };
const answer = value => ({ setDial: { fixture: 'ans', dial: 'n', value } });
const order = value => ({ setDial: { fixture: 'bo', dial: 'n', value } });

function lastSteps() {
  const full = fillMO(DIATOMICS.O2.order, DIATOMICS.O2.e);
  const seated = fillMO(DIATOMICS.O2.order, SEATED);
  return Object.entries(full).map(([k, v]) => [k, v.length - (seated[k] || '').length]).filter(([, n]) => n > 0)
    .map(([k, n]) => ({ pour: { from: 'supply', to: `a.${k}`, what: 'electron', amount: n } }));
}

export const SOLUTIONS = [
  [guess('pulled')],
  [...test('n2'), file('n2', 'ignored'), ...test('o2'), file('o2', 'pulled'), ...test('f2'), file('f2', 'ignored'), ...test('b2'), file('b2', 'pulled')],
  [together, answer(1)],
  [flip, together, answer(1)],
  [together, answer(2)],
  [...fillSteps('a', DIATOMICS.He2.order, DIATOMICS.He2.e), order(0)],
  [...lastSteps(), { run: 'magnet' }],
  [pour('p2p:0', 1), pour('p2p:1', 1), { run: 'magnet' }]
];

export const MISSES = [
  [],
  [file('n2', 'pulled'), file('o2', 'ignored'), file('f2', 'ignored'), file('b2', 'pulled')],
  [together, answer(2)],
  [flip, together, answer(2)],
  [together, answer(1)],
  [...fillSteps('a', DIATOMICS.He2.order, DIATOMICS.He2.e), order(2)],
  [pour('q2p:0', 2), { run: 'magnet' }],
  [pour('p2p:0', 2), { run: 'magnet' }]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() {}
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export { DIATOMICS };
