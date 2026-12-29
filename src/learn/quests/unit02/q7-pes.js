/**
 * q7-pes.js — Lanternfall, bench seven: PHOTOELECTRON SPECTROSCOPY.
 *
 * The detector arc. Fire light of enough energy at a specimen and every electron it carries enough energy for is knocked loose; each lands
 * in a strip graded in energy, and they pile up. The result is the configuration drawn out, and it is the strongest evidence this world
 * offers that the rows you filled on the last bench are real: one peak per row, as tall as the row is full.
 *
 * The seventh of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4c), on the spectrum kit (`table/kits/pes.js`), reworked on
 * 2026-10-23 around ONE CLICK and pitched for a first reader: knocking electrons off with light, and asking how much it takes. A
 * specimen card is put in the chamber and "Fire Light" drops its electrons into the bins of a strip (instanced beads at `3D On`); the
 * card keeps a printout of what it showed, so several can be ranked on a rail; the light's energy is a dial, because the least energy
 * that frees an electron is how tightly it was held; an atom is built to match a sealed spectrum; a configuration is written row by row.
 * This is optional depth beyond a first course, and the stage-two card says so.
 *
 * THE CLICK. Every electron of an atom looks alike, so a player expects a light either to take them all or none. The guess (all three of
 * lithium's, one, or two) is asked with no chamber on the table, and then the weakest light that frees anything frees just one: the
 * outer electron is held loosely and the two nearest the middle are held far harder.
 *
 * THE ORDER IS THE WHOLE DESIGN:
 *
 *   1  PREDICT: how many of lithium's electrons the weakest freeing light takes (no chamber) -> a guess before the evidence
 *   2  TEST: set the light to the weakest energy that frees any                               -> binding energy
 *   3  build the atom whose peaks match a sealed specimen's                                    -> the photoelectron spectrum
 *   4  oxygen, fluorine and neon ranked by how hard they hold their innermost electrons       -> more charge, tighter hold
 *   5  write down the configuration a sealed spectrum shows                                    -> the spectrum is the configuration
 *
 * THE ROWS' NAMES ARE NEVER ON THE BENCH until stage five, whose answer they are. A peak is a position and a height and nothing
 * else; the strip's scale says "energy to remove" until the word for it is earned (stage 2).
 *
 * Cut on 2026-10-23 (problems doc T6, T7): the first two spectra and the tally (stage 3 teaches that heights are counts), boron's two
 * subshells (a subshell is a second idea on top of the first), and the three third-row neighbours (stage 5 again at a larger count).
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  pesTable, plaqueFixture, ieBarsFixture, peelFixture, specimen, chamber, buildFixture, writerFixture, ionizeView,
  chamberRead, buildRead, writtenRead, writerTarget, freedBy, holdOf, electronsIn, spectrumOf, shellsOf,
  ENERGY_STEPS, TOP_STEP, WRITER_ROWS, BINS, binOf, pilesOf, energyAt, LADDER, groundConfig, zOf
} from '../../table/kits/pes.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bphotoelectron spectr(?:um|a)\b/i, introducedAt: 3 },
  { term: /\bbinding energy\b/i, introducedAt: 2 }
];

export const BUILDS_ON = ['unit02/q6-filling', 'unit02/q2-photon'];

/** Sodium for comparison (stage 6): its shells and its three first ionization energies, kJ/mol, removed one at a time with a dial. */
const NA_PEEL = peelFixture('na', { x: 37, y: 54 }, { sym: 'Na', name: 'Sodium', shells: [2, 8, 1], ie: [496, 4562, 6910], label: 'Sodium, for comparison', size: { w: 66, h: 40 } });

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q7-pes';
const GUESS_LABEL = { all: 'All three', one: 'Just one', two: 'Two' };

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };
const CH = { x: 57, y: 41 };
const CHAMBER = 'ch';
const SLOT = `slot:${CHAMBER}.spec`;

const railOf = t => t.zones.rail.order.slice();

/** The weakest light step that frees any electron of `sym`. */
export function weakestStep(sym) {
  for (let i = 1; i <= TOP_STEP; i++) if (freedBy(sym, energyAt(i)).length > 0) return i;
  return null;
}

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'Lithium\'s Three',
    // A PREDICT STAGE: the chamber is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'Testing the Subshell Model', body: 'Bench 6 predicted that electrons fill distinct shells and subshells. Turning up the light energy in Bench 2\'s photocell removes outer electrons first and then deeper ones, testing that picture directly.' },
        { title: 'Lithium\'s Layout', body: 'Lithium has 3 protons and 3 electrons: two in its inner first shell and one in its outer second shell.' }
      ],
      body: 'High-energy light removes electrons from any atom, not just metals. Lithium has 3 electrons: two in its inner shell and one in its outer shell.'
    },
    prompt: 'Predict: When light just strong enough to remove an electron shines on lithium, how many of its three electrons leave?',
    widget,
    table: pesTable({
      bounds: { w: 108, h: 72 },
      recorder: { at: { x: 101, y: 46 }, size: { w: 5, h: 3.4 } },
      layout: 'as-drawn',
      pieces: [{ ...specimen('p_li', 'LITHIUM', 'Li', { x: 54, y: 38 }, { note: '3 protons' }), fixed: true }],
      fixtures: [plaqueFixture('p_info', 'Lithium', { x: 54, y: 14 }, [
        'Protons: 3',
        'Inner shell: 2 electrons',
        'Outer shell: 1 electron'
      ], { w: 96 })],
      zones: {},
      prediction: {
        slot: { id: 'predict', label: 'My prediction', at: { x: 20, y: 58 }, size: { w: 28, h: 12 } },
        tokens: [
          { id: 'all', label: 'All three', at: { x: 50, y: 60 }, r: 6 },
          { id: 'two', label: 'Two', at: { x: 70, y: 60 }, r: 6 },
          { id: 'one', label: 'Just one', at: { x: 90, y: 60 }, r: 6 }
        ]
      }
    }),
    hints: [
      'Read all three predictions before you pick one.',
      'Think whether the nucleus attracts all three electrons equally strongly, given their different distances from the center.',
      'Compare how tightly the positive nucleus holds an inner-shell electron versus an outer-shell electron.'
    ],
    check(state) {
      if (!state.table.prediction?.token) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const token = state.table.prediction?.token;
      if (token) remember(QUEST_KEY, token);
    },
    reward: {
      log: 'Prediction made.',
      title: 'Prediction',
      body: 'Next, a chamber shines light of a chosen energy on lithium and collects the electrons that leave.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const ch = chamber(CHAMBER, CH, ['a'], { energyDial: true, rings: true, h: 66 });
    return {
      title: 'The Weakest Light',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Binding Energy', body: 'The minimum energy needed to remove an electron from an atom is its binding energy. Light removes an electron only when its energy is at least that much.' },
          { title: 'Units: MJ/mol', body: 'This chamber measures binding energy in megajoules per mole ($\\text{MJ/mol}$): millions of joules per mole (a standard counting batch of $6.02 \\times 10^{23}$ atoms).' }
        ],
        body: 'The minimum energy needed to remove an electron is its binding energy, measured here in megajoules per mole ($\\text{MJ/mol}$).'
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so what is the least energy of light that removes an electron from lithium?`
          : 'What is the least energy of light that removes an electron from lithium?';
      },
      widget,
      table: pesTable({
        bounds: { w: 148, h: 82 },
        layout: 'as-drawn',
        pieces: [specimen('a', 'LITHIUM', 'Li', { x: 0, y: 0 }, { zone: SLOT })],
        fixtures: [ch.fixture, ionizeView('atom', { x: 130, y: 41 }, { of: CHAMBER, h: 66 })],
        zones: { slots: ch.slots }
      }),
      hints: [
        'Turn the Light energy dial and press "Fire Light"; each electron removed lands on the strip at its binding energy.',
        'Compare how many electrons leave at each setting with where they sit in the picture of the atom.',
        'Below some energy the light removes nothing, so find the lowest setting at which the strip is not empty.'
      ],
      check(state) {
        const t = state.table;
        const r = chamberRead(t, CHAMBER);
        const want = weakestStep('Li');
        const v = Math.round(t.fixtures[CHAMBER].dials.energy.value);
        if (v === want) return { ok: true };
        if (r.electronsNow === 0) return { ok: false, msg: 'Light of that energy removes no electron.' };
        return { ok: false, msg: 'Light of a lower energy than this already removes an electron.' };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'one'
          ? 'Your prediction held. '
          : 'The strip did not agree with your prediction. ';
        return {
          log: 'The outer electron has the lowest binding energy.',
          title: 'Binding Energy',
          body: `${verdict}The outer electron leaves at a far lower energy than the two in the first shell. The closer an electron is to the nucleus, the higher its binding energy.`,
          model: { type: 'atom', p: 3, n: 4, eject: true, caption: 'Lithium: two electrons in the first shell, tightly held, and one in the second shell, held far less tightly. Not to scale.' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const ch = chamber(CHAMBER, CH, ['x'], { axisLabel: 'BINDING ENERGY, MJ/mol', h: 66 });
    return {
      title: 'Name the Specimen',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Photoelectron Spectrum', body: 'A photoelectron spectrum counts the electrons removed at each binding energy. Each peak\'s position shows how tightly those electrons are held, and its height counts how many sit there.' },
          { title: 'Counting Every Electron', body: 'Because the high-energy light removes every electron from the atom, the peak heights add up to the atom\'s total electrons (and protons, when neutral).' }
        ],
        body: 'A photoelectron spectrum counts electrons removed at each binding energy. Peak position shows how tightly they are held; peak height counts how many there are.'
      },
      prompt: 'Which atom gives the sealed specimen\'s spectrum?',
      widget,
      table: pesTable({
        bounds: { w: 150, h: 82 },
        layout: 'as-drawn',
        pieces: [specimen('x', 'SEALED SPECIMEN', 'O', { x: 0, y: 0 }, { zone: SLOT })],
        fixtures: [ch.fixture, buildFixture('build', { x: 131, y: 41 }, { max: 13, label: 'Build an atom', size: { w: 36, h: 66 } })],
        zones: { slots: ch.slots }
      }),
      hints: [
        'Press "Fire Light" to record the spectrum, then set the Protons and Electrons dials.',
        'Count the electrons in each peak on the strip.',
        'Every electron of the atom is in one of the peaks, and a neutral atom has as many protons as electrons.'
      ],
      check(state) {
        const t = state.table;
        const b = buildRead(t, 'build');
        const r = chamberRead(t, CHAMBER);
        if (!r.fired) return { ok: false, notYet: true, msg: 'Press Fire Light to record the specimen\'s spectrum first.' };
        if (!b.protons && !b.electrons) return { ok: false, notYet: true, msg: 'Build an atom with the dials.' };
        if (b.whole && b.sym === 'O') return { ok: true };
        if (!b.whole) return { ok: false, msg: `The built atom has ${b.protons} protons and ${b.electrons} electrons, so it is an ion and not a neutral atom.` };
        return { ok: false, msg: `The built atom has ${b.electrons} electrons, and the peaks on the strip hold ${r.electrons}.` };
      },
      reward: {
        log: 'The peak heights add up to the number of electrons.',
        title: 'The Photoelectron Spectrum',
        body: 'Peaks of 2, 2 and 4 electrons add up to 8. An atom with 8 electrons has 8 protons, so the specimen is oxygen.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const ch = chamber(CHAMBER, { x: 57, y: 26 }, ['o', 'f', 'n'], { axisLabel: 'BINDING ENERGY, MJ/mol', h: 46 });
    return {
      title: 'Oxygen, Fluorine, Neon',
      briefing: {
        speaker: SPEAKER,
        body: 'Peak height counted electrons; now ask what shifts peak position. Oxygen, fluorine, and neon all have two innermost $1s$ electrons, yet their nuclei hold 8, 9, and 10 protons.'
      },
      prompt: 'What is the order of the three atoms from the lowest binding energy of their innermost electrons to the highest?',
      widget,
      table: pesTable({
        bounds: { w: 150, h: 82 },
        layout: 'as-drawn',
        pieces: [specimen('o', 'OXYGEN', 'O', { x: 0, y: 0 }, { note: '8 protons' }), specimen('f', 'FLUORINE', 'F', { x: 0, y: 0 }, { note: '9 protons' }), specimen('n', 'NEON', 'Ne', { x: 0, y: 0 }, { note: '10 protons' })],
        fixtures: [ch.fixture, ionizeView('atom', { x: 131, y: 38 }, { of: CHAMBER, pull: true, h: 68 })],
        zones: { slots: ch.slots, rail: { id: 'rail', at: { x: 57, y: 66 }, size: { w: 108, h: 16 }, first: 'Lowest binding energy', last: 'Highest binding energy', items: ['o', 'f', 'n'], start: ['n', 'o', 'f'] } }
      }),
      hints: [
        'Put each specimen in the sample mount in turn and press "Fire Light".',
        'Compare where the peak of highest binding energy stands for each atom with the number of protons on its card.',
        'The innermost electrons are the same two in all three atoms, so think what differs in the nucleus that attracts them.'
      ],
      check(state) {
        const t = state.table;
        const order = railOf(t);
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Put all three specimens on the rail.' };
        if (!['o', 'f', 'n'].every(id => t.pieces[id].props.printed)) return { ok: false, notYet: true, msg: 'Record the spectrum of all three specimens first.' };
        const want = ['o', 'f', 'n'].slice().sort((p, q) => holdOf(t.pieces[p].props.sym) - holdOf(t.pieces[q].props.sym));
        if (order.join() === want.join()) return { ok: true };
        for (let k = 0; k < order.length - 1; k++) {
          if (holdOf(t.pieces[order[k]].props.sym) > holdOf(t.pieces[order[k + 1]].props.sym)) {
            return { ok: false, msg: `${t.pieces[order[k]].label} stands left of ${t.pieces[order[k + 1]].label}, and its innermost peak stands at the higher binding energy of the two.` };
          }
        }
        return { ok: false, msg: 'The rail does not agree with where the innermost peaks stand.' };
      },
      reward: {
        log: 'More protons: higher binding energy for the same shell.',
        title: 'More Protons, Higher Binding Energy',
        body: 'Neon\'s ten protons hold its two first-shell electrons more tightly than fluorine\'s nine or oxygen\'s eight. For the same shell, more protons mean a higher binding energy.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const ch = chamber(CHAMBER, CH, ['c'], { axisLabel: 'BINDING ENERGY, MJ/mol', h: 66 });
    return {
      title: 'The Sealed Specimen\'s Subshells',
      briefing: {
        speaker: SPEAKER,
        body: 'The scale reads from high binding energy on the left (innermost, tightly held electrons) to low on the right (outer electrons). Reading left to right follows the subshell order $1s, 2s, 2p, 3s, 3p$.'
      },
      prompt: 'What electron configuration does this sealed specimen\'s spectrum show?',
      widget,
      table: pesTable({
        bounds: { w: 150, h: 82 },
        layout: 'as-drawn',
        pieces: [specimen('c', 'SEALED SPECIMEN', 'N', { x: 0, y: 0 }, { zone: SLOT })],
        fixtures: [ch.fixture, writerFixture('write', { x: 131, y: 41 }, { label: 'Electrons in each subshell' })],
        zones: { slots: ch.slots }
      }),
      hints: [
        'Press "Fire Light", then set the dial for each subshell on the page.',
        'Compare the peaks in order of binding energy with the order in which the subshells fill.',
        'The subshell that fills first lies nearest the nucleus, so think which peak its electrons make.'
      ],
      check(state) {
        const t = state.table;
        const w = writtenRead(t, 'write');
        if (w.total === 0) return { ok: false, notYet: true, msg: 'Set the number of electrons in each subshell.' };
        const want = writerTarget('N');
        if (WRITER_ROWS.every(r => w.counts[r] === want[r])) return { ok: true };
        return { ok: false, msg: 'A dial on the page does not match the height of the peak for that subshell.' };
      },
      reward: {
        log: 'Peak by peak, the spectrum is the configuration.',
        title: 'The Spectrum Is the Configuration',
        body: 'Read from the highest binding energy to the lowest, the peak heights give the configuration subshell by subshell: $1s^2\\,2s^2\\,2p^3$, which is nitrogen.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const plate = plaqueFixture('plate', 'Energy to remove each electron in turn', { x: 37, y: 17 }, [
      'First: 738 kJ/mol',
      'Second: 1451 kJ/mol',
      'Third: 7733 kJ/mol',
      'Fourth: 10543 kJ/mol'
    ], { w: 66 });
    const chart = ieBarsFixture('bars', 'Energy per Electron', { x: 106, y: 39 }, [
      { label: '1st', value: 738 },
      { label: '2nd', value: 1451 },
      { label: '3rd', value: 7733 },
      { label: '4th', value: 10543 }
    ], { w: 62, h: 68 });
    return {
      title: 'Counting Outer Electrons',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Successive Ionization Energies', see: 'successive-ie', body: 'Removing lithium\'s outermost electron earlier took energy in $\\text{MJ/mol}$. Here we measure removing one electron after another in $\\text{kJ/mol}$ ($1\\text{ MJ} = 1{,}000\\text{ kJ}$): each next removal takes more energy.' },
          { title: 'Core Jump in Sodium', body: 'The comparison atom below is sodium (shells 2, 8, 1). Removing its single outer electron takes $496\\text{ kJ/mol}$, while the second comes from an inner shell and jumps to $4562\\text{ kJ/mol}$.' }
        ],
        body: 'Ionization energy (in $\\text{kJ/mol}$) is the energy to remove an atom\'s outermost electron. Each next electron costs more, with a huge jump when removing from an inner shell.'
      },
      prompt: 'How many electrons are in this atom\'s outer shell?',
      entry: { id: 'ans', label: 'Outer-shell electrons', unit: '' },
      widget,
      table: pesTable({ bounds: { w: 140, h: 78 }, layout: 'as-drawn', pieces: [], fixtures: [plate, chart, NA_PEEL], zones: {} }),
      hints: [
        'The plate lists the energy needed to remove the first four electrons, one after another; sodium below shows where each electron comes from.',
        'Compare each energy with the one before it.',
        'An electron in a shell nearer the nucleus has a far higher binding energy, so look for where the list shows that.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a whole number.' };
        if (v === 2) return { ok: true };
        return { ok: false, msg: 'After that many electrons, the next energy on the plate is not much bigger than the one before it.' };
      },
      reward: {
        log: 'The jump marks the first electron from an inner shell.',
        title: 'Successive Ionization Energies',
        body: 'The energy jumps more than five times after the second electron, so the third came from a shell nearer the nucleus. The atom has two outer electrons: it is magnesium.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const plate = plaqueFixture('plate', 'Element X: successive ionization energies', { x: 35, y: 36 }, [
      '$\\text{IE}_1$: 578 kJ/mol',
      '$\\text{IE}_2$: 1817 kJ/mol',
      '$\\text{IE}_3$: 2745 kJ/mol',
      '$\\text{IE}_4$: 11,577 kJ/mol'
    ], { w: 62 });
    const chart = ieBarsFixture('bars', 'Energy per Electron', { x: 99, y: 36 }, [
      { label: '1st', value: 578 },
      { label: '2nd', value: 1817 },
      { label: '3rd', value: 2745 },
      { label: '4th', value: 11577 }
    ], { w: 60, h: 62 });
    return {
      id: 's7-ie-group',
      title: 'Group From Ionization Energies',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Valence Electrons', body: 'Outer-shell electrons are called valence electrons. The giant jump in successive ionization energies (first $\\text{IE}_1$, second $\\text{IE}_2$, and so on) appears right after every valence electron has been removed.' },
          { title: 'Groups on the Periodic Table', body: 'Groups 1 and 2 have 1 and 2 valence electrons. Past the ten middle columns (Groups 3–12), Group 13 has 3 and Group 14 has 4 (for example, carbon sits in Group 14).' }
        ],
        body: 'The big jump in successive ionization energies counts an atom\'s outer (valence) electrons. Groups 1, 2, 13, and 14 have 1, 2, 3, and 4 valence electrons.'
      },
      prompt: 'Which periodic table group (1, 2, 13, or 14) does element X belong to?',
      entry: { id: 'grp', label: 'Group', unit: '' },
      widget,
      table: pesTable({ bounds: { w: 132, h: 72 }, layout: 'as-drawn', pieces: [], fixtures: [plate, chart], zones: {} }),
      hints: [
        'Find where the largest jump in ionization energy occurs on the plate and bar chart.',
        'Count how many outer-shell electrons are removed before that inner-shell jump.',
        'Match that count to the periodic table: Groups 1 and 2 have 1 and 2, while Groups 13 and 14 have 3 and 4.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'grp');
        if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a group number (1, 2, 13, or 14).' };
        if (v === 13) return { ok: true };
        const expected = v > 10 ? v - 10 : v;
        if (v === 1 || v === 2 || v === 14) {
          return { ok: false, msg: `Group ${v} has ${expected} outer electron${expected === 1 ? '' : 's'}, yet the large jump on the chart does not occur right after removal ${expected}.` };
        }
        return { ok: false, msg: `Group ${v} is not one of the four groups listed in the prompt (1, 2, 13, or 14).` };
      },
      reward: {
        log: 'Jump after $\\text{IE}_3$: 3 valence electrons, Group 13.',
        title: 'Valence Count and Group',
        body: 'The huge jump from $\\text{IE}_3$ to $\\text{IE}_4$ shows 3 valence electrons before the inner shell, placing element X in Group 13 (like aluminum).',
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
      body: 'A photoelectron spectrum has one peak for each subshell that holds electrons. The peak\'s position is the binding energy of those electrons and its height is how many there are, so the spectrum is the configuration, measured.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'The spectrum is the evidence for shells and subshells: electrons in an atom are held at a few separate energies, and more protons hold the same shell more tightly.'
    },
    {
      heading: 'Next',
      body: 'Next: how the size of an atom and the energy to remove its outer electron change across the periodic table.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by direct
   actions, by drag and by two taps. Specimens are put in the chamber and fired, dials are turned, atoms are built and written.
   Nothing here says what a strip shows.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const writeRows = counts => WRITER_ROWS.map(r => dial('write', r, counts[r] || 0));

export const SOLUTIONS = [
  [{ predict: 'one' }],
  [dial(CHAMBER, 'energy', weakestStep('Li')), { run: CHAMBER }],
  [{ run: CHAMBER }, dial('build', 'protons', 8), dial('build', 'electrons', 8)],
  [put('o', `slot:${CHAMBER}.spec`), { run: CHAMBER }, put('f', `slot:${CHAMBER}.spec`), { run: CHAMBER }, put('n', `slot:${CHAMBER}.spec`), { run: CHAMBER }, put('o', 'rail:0'), put('f', 'rail:1'), put('n', 'rail:2')],
  [{ run: CHAMBER }, ...writeRows({ '1s': 2, '2s': 2, '2p': 3 })],
  [{ type: { entry: 'ans', value: '2' } }],
  [{ type: { entry: 'grp', value: '13' } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial(CHAMBER, 'energy', 9)],
  [{ run: CHAMBER }, dial('build', 'protons', 9), dial('build', 'electrons', 9)],
  [put('n', 'rail:0')],
  [{ run: CHAMBER }, ...writeRows({ '1s': 2, '2s': 3, '2p': 2 })],
  [{ type: { entry: 'ans', value: '3' } }],
  [{ type: { entry: 'grp', value: '14' } }]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the planners. */
export { holdOf, electronsIn, spectrumOf, shellsOf, ENERGY_STEPS, TOP_STEP, WRITER_ROWS, BINS, binOf, pilesOf, energyAt, LADDER, groundConfig, zOf, freedBy, QUEST_KEY };
