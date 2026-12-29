/**
 * Unit 12 · Bench 5 — Colour (q5-colour)
 *
 * The colour-check booth, on the lode kit. White light through a sample and a prism; the five d orbitals with six ligands closing in; the
 * split ladder with a ruler of photon energies. Eight stages and ONE click: the belief that a copper solution is blue because copper is blue,
 * as paint is. Swap the water round the same Cu²⁺ for ammonia and the dark band moves: the gap the ligands make decides the colour.
 *
 *   1  what the blue copper solution takes out of white light                  -> complementary colour
 *   2  which d orbitals rise as six ligands close in                           -> crystal field splitting
 *   3  which colour's photons match titanium's gap                            -> a photon is absorbed when its energy equals the gap
 *   4  PREDICT: same Cu²⁺, ammonia for water: does the colour change?
 *   5  TEST: add ammonia and read the strip                                    -> a wider gap takes out light of more energy
 *   6  the gap in kJ for each mole, from the band's 600 nm (typed)             -> E = hc ÷ λ, × Avogadro
 *   7  which ions give colourless solutions                                    -> d⁰ and d¹⁰
 *   8  SEALED: which of two cobalt(III) drums has the wider gap
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { lodeTable, specFixture, specRead, wheelFixture, cfieldFixture, cfieldRead, dsplitFixture, dsplitRead, vial, note, plaqueFixture, lodeLeadFixture } from '../../table/kits/lode.js';
import { COMPLEXES, BANDS, photonKJ, ceOf } from '../../engine/lodedata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bcomplementary\b/i, introducedAt: 1 },
  { term: /\bcrystal field splitting\b/i, introducedAt: 2 }
];

/** Photon energy is Lanternfall's; complexes and ligands this world's third bench. */
export const BUILDS_ON = ['unit12/q4-shapes', 'unit02/q2-photon'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit12/q5-colour';
const GUESS = { 'g-same': 'the same gap', 'g-change': 'a changed gap' };
const widget = { type: 'table', label: 'The bench' };
const name = id => BANDS.find(b => b.id === id)?.name.toLowerCase();

export function toolNoteFor() { return null; }

/** Stage 6: the gap of the copper-ammonia complex from its band at 600 nm. Worked case in the briefing: titanium at 500 nm. */
const GAP_NM = COMPLEXES['cu-nh3'].nm;
const GAP_KJ = photonKJ(GAP_NM);
const WORKED_NM = 500;

/**
 * One photon's energy and a mole's, worked with the constants the bench prints (6.63, 3.00, 6.02), rounding the photon to three figures as a
 * student does: 600 nm gives $3.32 \times 10^{-19}$ J and 199,864 J/mol, so 200 kJ/mol. The grader takes anything within 3 kJ/mol.
 */
const shownJ19 = nm => Math.round((6.63 * 3.00 * 100) / nm * 100 + 1e-6) / 100;
const shownJmol = nm => Math.round(shownJ19(nm) * 6.02 * 1e4);
const shownKJ = nm => Math.round(shownJmol(nm) / 1000);

/** A d-orbital gap from the wavelength it absorbs, one move per line (`ui/math-explainer.js`): titanium's 500 nm in the worked case,
 *  copper-ammonia's band on the reward card. */
function gapMath(find, nm) {
  const j = shownJ19(nm) * 1e-19; const kj = shownJmol(nm) / 1000;
  return {
    find,
    key: [['h', 'Planck\'s constant, $6.63 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$'], ['c', 'speed of light, $3.00 \\times 10^8\\text{ m/s}$'], ['\\lambda', 'wavelength, in m']],
    steps: [
      { tex: 'E = \\frac{hc}{\\lambda}', say: 'This gives the energy of one photon. A shorter wave carries more energy.' },
      { tex: `\\lambda = ${nm}\\text{ nm} = \\hl{${nm} \\times 10^{-9}\\text{ m}}`, say: '$c$ is in metres, so the wavelength must be too: 1 nm is $10^{-9}$ m.' },
      { tex: `E = \\frac{(\\hl{6.63 \\times 10^{-34}})(\\hl{3.00 \\times 10^{8}})}{\\hl{${nm} \\times 10^{-9}}}`, say: 'Put in $h$, $c$ and the wavelength.' },
      { tex: `E \\approx \\hl{${(j * 1e19).toFixed(2)} \\times 10^{-19}\\text{ J}}`, say: 'Multiply the top, then divide by the bottom, typing each power of ten into the calculator as written.' },
      { tex: `E_{\\text{mole}} = (\\hl{${(j * 1e19).toFixed(2)} \\times 10^{-19}\\text{ J}})(\\hl{6.02 \\times 10^{23}})`, say: 'A mole of photons is $6.02 \\times 10^{23}$ of them, so multiply one photon\'s energy by that.' },
      { tex: `E_{\\text{mole}} \\approx \\hl{${Math.round(kj * 1000).toLocaleString('en-US').replace(/,/g, '{,}')}\\text{ J/mol}} \\approx \\hl{${shownKJ(nm)}\\text{ kJ/mol}}`, say: 'Divide by 1000 to turn joules into kilojoules.' }
    ]
  };
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const S = specFixture('spec', { x: 62, y: 37 }, { w: 84, h: 62, taps: true });
    return {
      id: 's1-blue',
      title: 'What Blue Absorbs',
      briefing: { speaker: SPEAKER, body: 'White light contains every color of the rainbow. Place the blue copper(II) vial in the sample slot to see which colors pass through and which are absorbed.' },
      prompt: 'Which color of light does the blue copper(II) solution absorb?',
      widget,
      table: lodeTable({
        pieces: [vial('v-cu', 'cu-aq', { x: 12, y: 58 })],
        fixtures: [S.fixture, wheelFixture('wheel', { x: 120, y: 37 }, { size: 26 })],
        zones: { slots: [S.slot] }
      }, { w: 136, h: 76 }),
      hints: [
        'Look for the dark region on the light strip once the vial is in the sample slot.',
        'Compare the dark region on the strip with the six colors of white light.',
        'The color you see is what passes through, which sits directly opposite the absorbed color on the color wheel.'
      ],
      check(state) {
        const r = specRead(state.table, 'spec');
        if (!r.chosen) return { ok: false, notYet: true, msg: 'Tap a color on the strip.' };
        if (!r.complex) return { ok: false, msg: 'Place the vial in the sample slot first.' };
        if (r.chosen === 'orange' || r.chosen === 'red') return { ok: true };
        return { ok: false, msg: `The strip shows ${name(r.chosen)} light still passing through the sample.` };
      },
      reward: {
        log: 'Copper(II) absorbs orange and red.',
        title: 'Complementary Color',
        body: 'The solution absorbs orange and red light, so the remaining light looks blue. Orange sits opposite blue on the wheel, making them complementary colors.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-split',
    title: 'Ligands Split the d Orbitals',
    briefing: { speaker: SPEAKER, see: 'crystal-field', body: 'Color comes from an energy gap that opens when six ligands approach along the axes and split the five d orbitals. Drag "Ligands" toward Bonded to see which two orbitals rise.' },
    prompt: 'Which two d orbitals rise in energy as six ligands approach along the axes?',
    widget,
    table: lodeTable({ pieces: [], fixtures: [cfieldFixture('cf', { x: 70, y: 40 }, { w: 132, h: 72 })] }, { w: 140, h: 80 }),
    hints: [
      'Watch which orbitals have lobes pointing straight at the incoming ligands along the axes.',
      'Compare where each orbital\'s lobes point relative to the pale ligand lone pairs.',
      'Orbitals whose lobes point straight at the incoming lone pairs feel the most repulsion and rise in energy.'
    ],
    check(state) {
      const r = cfieldRead(state.table, 'cf');
      if (r.marked.length < 2) return { ok: false, notYet: true, msg: `You marked ${r.marked.length} orbital${r.marked.length === 1 ? '' : 's'}; mark two.` };
      if (r.marked.length === 2 && r.marked.includes('x2y2') && r.marked.includes('z2')) return { ok: true };
      const wrong = r.marked.find(id => id !== 'x2y2' && id !== 'z2');
      const nm = { xy: '$d_{xy}$', xz: '$d_{xz}$', yz: '$d_{yz}$' }[wrong];
      return { ok: false, msg: wrong ? `The lobes of ${nm} point between the ligands rather than directly at them.` : 'Mark only two orbitals.' };
    },
    reward: {
      log: '$d_{z^2}$ and $d_{x^2-y^2}$ rise.',
      title: 'Crystal Field Splitting',
      body: '$d_{z^2}$ and $d_{x^2-y^2}$ point straight at the ligands and rise in energy, while the other three drop. This energy gap between the two sets is called crystal field splitting.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const D = dsplitFixture('ds', { x: 62, y: 37 }, { mode: 'ruler', cx: 'ti-aq', w: 116, h: 66, title: '$\\ce{Ti^{3+}}$ in water' });
    return {
      id: 's3-photon',
      title: 'Gap Meets Light',
      briefing: { speaker: SPEAKER, body: 'Light travels in energy packets called photons, with violet carrying the most energy and red the least. A complex absorbs a photon only when its energy matches the d-orbital gap.' },
      prompt: 'Which color of light has photons that match titanium\'s d-orbital gap?',
      widget,
      table: lodeTable({ pieces: [], fixtures: [D.fixture] }, { w: 124, h: 74 }),
      hints: [
        'Follow the dashed gap line across to the color bars.',
        'Compare the height of the dashed gap line with the height of each color bar.',
        'Only photons whose energy equals the gap height can lift the d electron.'
      ],
      check(state) {
        const r = dsplitRead(state.table, 'ds');
        if (!r.band) return { ok: false, notYet: true, msg: 'Tap a color bar.' };
        if (r.band === 'green') return { ok: true };
        const b = BANDS.find(x => x.id === r.band);
        return { ok: false, msg: `${b.name} photons do not match the gap height. Follow the dashed line across to the bar it hits.` };
      },
      reward: {
        log: 'Green light matches titanium\'s gap.',
        title: 'Light That Fits the Gap',
        body: 'Green photons match the gap energy, so green light is absorbed. The red and violet light left behind makes the solution look purple.',
        model: { type: 'lodestone-scene', scene: 'photon-lift' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'Same Copper, New Ligand',
    choice: { slot: 'guess', options: ['g-same', 'g-change'] },
    predict: true,
    prompt: 'Predict: When ammonia replaces water around $\\ce{Cu^{2+}}$, does the $d$-orbital gap stay the same or change?',
    widget,
    table: lodeTable({
      layout: 'as-drawn',
      pieces: [
        note('g-same', 'Stays the same (copper sets the gap)', { x: 34, y: 52 }),
        note('g-change', 'Changes (ammonia splits the d orbitals differently)', { x: 102, y: 52 })
      ],
      fixtures: [lodeLeadFixture('lead', { x: 68, y: 23 }, { scene: 'metal-colours', title: 'Two metal ions in water', w: 126, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 68, y: 66 }, size: { w: 44, h: 10 } }] }
    }, { w: 136, h: 78 }),
    hints: [
      'Watch the clip showing two different metal ions in water.',
      'A complex\'s color depends on the energy gap a d electron jumps across.',
      'Think about what causes the d orbitals to split in the first place.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Your prediction is saved. Now test it with the lamp.' }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const S = specFixture('spec', { x: 74, y: 37 }, { w: 100, h: 64, taps: true, ammonia: true, gap: true });
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's5-band',
      title: 'The Band Moves',
      briefing: { speaker: SPEAKER, body: 'The dark band on the strip marks the color a solution absorbs, and its place matches the d-orbital gap. Light toward violet carries more energy per photon; light toward red carries less.' },
      get prompt() { const g = guess(); return `After adding ammonia, which color does the solution stop absorbing${g ? ` (you predicted ${g})` : ''}?`; },
      widget,
      table: lodeTable({ pieces: [vial('v-cu', 'cu-aq', { x: 16, y: 59 })], fixtures: [S.fixture], zones: { slots: [S.slot] } }, { w: 128, h: 74 }),
      hints: [
        'Compare the light strip before and after pressing "Add Ammonia".',
        'Look at red and orange before and after.',
        'A wider gap absorbs higher-energy light nearer violet, letting lower-energy red light pass through.'
      ],
      check(state) {
        const r = specRead(state.table, 'spec');
        if (!r.chosen) return { ok: false, notYet: true, msg: 'Tap a color on the strip.' };
        if (!r.complex) return { ok: false, msg: 'Place the vial in the sample slot first.' };
        if (!r.added) return { ok: false, msg: 'Press "Add Ammonia" first.' };
        if (r.chosen === 'red') return { ok: true };
        if (r.chosen === 'orange') return { ok: false, msg: 'Orange is still dark after adding ammonia. Compare each dark color before and after.' };
        return { ok: false, msg: `${name(r.chosen)} light was already passing through before you added ammonia.` };
      },
      get reward() {
        const g = guess();
        const right = recall(QUEST_KEY) === 'g-change';
        return {
          log: 'Ammonia widened the gap; red now passes through.',
          title: 'Ligands Set the Color',
          body: `Red now passes while orange stays dark, so the gap changed${g ? (right ? ', as you predicted' : ` (you predicted ${g})`) : ''}. Ammonia widens the d-orbital gap compared with water, so the complex absorbs higher-energy orange light instead of red.`,
          model: { type: 'lodestone-scene', scene: 'gap-widen' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const S = specFixture('spec', { x: 61, y: 28 }, { w: 112, h: 48, fixed: 'cu-nh3', gap: true, cursor: true, title: 'Copper(II) with ammonia' });
    const wKJ = photonKJ(WORKED_NM);
    return {
      id: 's6-kj',
      title: 'The Gap in Kilojoules',
      briefing: {
        speaker: SPEAKER,
        body: 'One photon\'s energy is $E = \\frac{hc}{\\lambda}$, where $h$ is Planck\'s constant ($6.63 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$), $c$ is the speed of light ($3.00 \\times 10^8\\text{ m/s}$) and $\\lambda$ is the wavelength in meters. A mole of photons is Avogadro\'s number of them ($6.02 \\times 10^{23}$), so for titanium absorbing $500\\text{ nm}$ light:',
        worked: gapMath(`the energy of a mole of ${WORKED_NM} nm photons, in kJ/mol`, WORKED_NM)
      },
      prompt: 'What is the $d$-orbital gap of the copper-ammonia complex in $\\text{kJ/mol}$ (to the nearest integer)?',
      entry: { id: 'kj', label: 'Gap', unit: 'kJ/mol' },
      widget,
      table: lodeTable({
        pieces: [],
        fixtures: [
          S.fixture,
          plaqueFixture('k', 'Constants', { x: 61, y: 65 }, ['$h = 6.63 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$ · $c = 3.00 \\times 10^8\\text{ m/s}$', '$N_A = 6.02 \\times 10^{23}\\text{ mol}^{-1}$ · $1\\text{ nm} = 10^{-9}\\text{ m}$'], { w: 112 })
        ]
      }, { w: 122, h: 76 }),
      hints: [
        'The dark band\'s middle wavelength is printed under the strip.',
        'Follow the same steps as the worked $500\\text{ nm}$ titanium example in the briefing (TOUR).',
        'Compute $E = \\frac{hc}{\\lambda}$ with $\\lambda$ in meters, multiply by Avogadro\'s number, and divide by $1000$ to convert $\\text{J}$ to $\\text{kJ}$.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'kj');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the gap in $\\text{kJ/mol}$.' };
        if (Math.abs(v - GAP_KJ) <= 3 || Math.abs(v - shownKJ(GAP_NM)) <= 3) return { ok: true };
        if (Math.abs(v - GAP_KJ * 1000) <= 3000) return { ok: false, msg: `${v} is in $\\text{J/mol}$, not $\\text{kJ/mol}$. Divide by $1000$.` };
        if (v < 1e-10) return { ok: false, msg: `${v} is the energy of a single photon. Multiply by Avogadro's number to get a mole.` };
        if (Math.abs(v - wKJ) <= 3) return { ok: false, msg: `$${v}\\text{ kJ/mol}$ is titanium's $500\\text{ nm}$ gap. Read the copper-ammonia band at $${GAP_NM}\\text{ nm}$.` };
        return { ok: false, msg: `A gap of $${v}\\text{ kJ/mol}$ corresponds to $${Math.round(119627 / v)}\\text{ nm}$, but this dark band is at $${GAP_NM}\\text{ nm}$.` };
      },
      reward: {
        log: `Copper-ammonia gap: $${shownKJ(GAP_NM)}\\text{ kJ/mol}$.`,
        title: 'Gap From Wavelength',
        body: `One $${GAP_NM}\\text{ nm}$ photon carries $${shownJ19(GAP_NM).toFixed(2)} \\times 10^{-19}\\text{ J}$, or $${shownKJ(GAP_NM)}\\text{ kJ/mol}$. That is wider than copper in water, though narrower than titanium's $500\\text{ nm}$ gap.`,
        math: gapMath(`the copper-ammonia gap from its ${GAP_NM} nm band, in kJ/mol`, GAP_NM)
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const D = dsplitFixture('ds', { x: 77, y: 26 }, { mode: 'vial', w: 104, h: 44, title: 'd electrons and the light' });
    const ids = ['sc-aq', 'ti-aq', 'cu-aq', 'zn-aq'];
    const COLOURLESS = new Set(['sc-aq', 'zn-aq']);
    return {
      id: 's7-colourless',
      title: 'No Color',
      briefing: { speaker: SPEAKER, body: 'A solution is colored when a d electron absorbs visible light by jumping from a lower d orbital to an empty space in an upper one. Each sealed vial holds a different metal ion.' },
      prompt: 'Sort these four metal ions into colored and colorless solutions.',
      widget,
      table: lodeTable({
        pieces: ids.map((id, i) => vial(`v-${id}`, id, { x: 9 + i * 14, y: 62 }, { sealedTint: true, name: ceOf(COMPLEXES[id].formula.replace(/\[(\w+)\(H₂O\)₆\]/, '$1')) })),
        fixtures: [D.fixture],
        zones: {
          slots: [D.slot],
          trays: [
            { id: 'coloured', label: 'Colored', at: { x: 80, y: 62 }, size: { w: 30, h: 18 }, cell: 10, cellH: 18 },
            { id: 'clear', label: 'Colorless', at: { x: 114, y: 62 }, size: { w: 30, h: 18 }, cell: 10, cellH: 18 }
          ]
        }
      }, { w: 134, h: 78 }),
      hints: [
        'Inspect each vial on the ladder to see whether a d electron can jump across the gap.',
        'Check whether the ion has both an electron in the lower level and an empty spot in the upper level.',
        'A solution absorbs visible light only if an electron can jump across the gap.'
      ],
      check(state) {
        const t = state.table;
        const off = ids.filter(id => !['tray:coloured', 'tray:clear'].includes(t.pieces[`v-${id}`].zone));
        if (off.length) return { ok: false, notYet: true, msg: `${off.length} vial${off.length > 1 ? 's still need' : ' still needs'} to be placed in a tray.` };
        const wrong = ids.find(id => (t.pieces[`v-${id}`].zone === 'tray:clear') !== COLOURLESS.has(id));
        if (!wrong) return { ok: true };
        const c = COMPLEXES[wrong];
        return { ok: false, msg: `Put ${ceOf(c.formula)} in the sample slot and press "Shine Light": can any of its electrons move up into an empty upper orbital?` };
      },
      reward: {
        log: '$\\ce{Sc^{3+}}$ and $\\ce{Zn^{2+}}$ are colorless.',
        title: 'Nothing to Lift',
        body: '$\\ce{Sc^{3+}}$ has no $d$ electrons to lift and $\\ce{Zn^{2+}}$ has no empty upper spots to lift into, so neither absorbs visible light. $\\ce{Ti^{3+}}$ and $\\ce{Cu^{2+}}$ are colored.',
        model: { type: 'lodestone-scene', scene: 'no-lift' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-drums',
    title: 'Two Cobalt(III) Complexes',
    prompt: 'Which of these two cobalt(III) complex solutions has the wider d-orbital gap?',
    widget,
    table: lodeTable({
      pieces: [vial('v-y', 'co-nh3', { x: 58, y: 44 }, { name: 'Vial 1' }), vial('v-g', 'co-f', { x: 74, y: 44 }, { name: 'Vial 2' })],
      fixtures: [
        wheelFixture('wheel', { x: 26, y: 31 }, { size: 46 }),
        plaqueFixture('e', 'Photon energy', { x: 78, y: 16 }, ['violet: the most', 'blue, green, yellow', 'orange, red: the least'], { w: 52 })
      ],
      zones: { slots: [{ id: 'answer', label: 'Wider gap', at: { x: 94, y: 44 }, size: { w: 22, h: 18 } }] }
    }, { w: 108, h: 62 }),
    hints: [
      'Note each vial\'s color, then check the color wheel and photon energy plate.',
      'Use the opposite side of the wheel to find which color each vial absorbs.',
      'The wider gap absorbs the higher-energy photons.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Place a vial in the slot.' };
      if (card.id === 'v-y') return { ok: true };
      return { ok: false, msg: 'Find the color Vial 2 absorbs on the wheel and compare its photon energy with Vial 1.' };
    },
    reward: {
      log: 'The yellow-orange complex has the wider gap.',
      title: 'Color Reads the Gap',
      body: 'Vial 1 looks yellow-orange because it absorbs higher-energy blue light, while Vial 2 looks green because it absorbs lower-energy red light. Vial 1 has the wider gap.',
      model: { type: 'lodestone-scene', scene: 'two-gaps' }
    }
  }
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Ligands split the five d orbitals into two energy levels. A complex absorbs photons matching that gap and shows the complementary color, so changing the ligands changes both the gap and the color.' }]
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const band = id => BANDS.findIndex(b => b.id === id) + 1;

export const SOLUTIONS = [
  [put('v-cu', 'slot:spec.holder'), dial('spec', 'band', band('orange'))],
  [dial('cf', 'near', 4), dial('cf', 'o1', 1), dial('cf', 'o2', 1)],
  [dial('ds', 'band', band('green'))],
  [put('g-same', 'slot:guess')],
  [put('v-cu', 'slot:spec.holder'), { run: 'spec' }, dial('spec', 'band', band('red'))],
  [{ type: { entry: 'kj', value: '200' } }],
  [put('v-sc-aq', 'tray:clear'), put('v-ti-aq', 'tray:coloured'), put('v-cu-aq', 'tray:coloured'), put('v-zn-aq', 'tray:clear')],
  [put('v-y', 'slot:answer')]
];

export const MISSES = [
  [put('v-cu', 'slot:spec.holder'), dial('spec', 'band', band('blue'))],
  [dial('cf', 'near', 4), dial('cf', 'o0', 1), dial('cf', 'o1', 1)],
  [dial('ds', 'band', band('red'))],
  [],
  [put('v-cu', 'slot:spec.holder'), { run: 'spec' }, dial('spec', 'band', band('orange'))],
  [{ type: { entry: 'kj', value: '199864' } }],
  [put('v-sc-aq', 'tray:clear'), put('v-ti-aq', 'tray:coloured'), put('v-cu-aq', 'tray:coloured'), put('v-zn-aq', 'tray:coloured')],
  [put('v-g', 'slot:answer')]
];

function blankState() { return {}; }
export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { GAP_KJ, GAP_NM, WORKED_NM };
