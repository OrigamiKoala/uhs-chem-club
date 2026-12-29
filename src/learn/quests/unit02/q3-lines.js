/**
 * q3-lines.js — Lanternfall, bench three: LINE SPECTRA.
 *
 * The prism, with gas tubes, and the energy ladder. The aurora over this ice field is the reason the bench exists: a glowing gas
 * does not give out a smear of colour but a handful of exact ones, and that is the first thing anybody ever saw that said an
 * atom's electrons are not free to be anywhere.
 *
 * The third of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4a), on the optics kit, reworked on 2026-10-23 around ONE
 * CLICK. The bench is the spectrograph sled's own table, tailgate down: sources are plugged into the socket, a reference strip is
 * slid alongside the band, and the energy ladder is worked by dragging its one electron from rung to rung, each drop giving out the
 * line it makes.
 *
 * THE CLICK. A player who has just seen a hot filament give every colour expects a hot gas to do the same: a glowing tube is a
 * glowing thing, so its light should be a smooth rainbow. The guess is asked first, with no prism on the table, and then the prism
 * shows a few exact colours and nothing between them.
 *
 * THE ORDER IS THE WHOLE DESIGN:
 *
 *   1  PREDICT: what a glowing hydrogen tube's band looks like (no prism)          -> a guess before the evidence
 *   2  TEST: four sources, each under the band it makes                            -> continuous and line spectra
 *   3  name the gas in a sealed tube against reference strips                      -> emission spectrum
 *   4  drag the electron down a rung until it gives out red                        -> energy levels, ground and excited states
 *   5  filament light through a cell of cool gas                                   -> absorption spectrum
 *
 * Cut on 2026-10-23 (problems doc T6, T7): the energy of a line (a plug-in sum with Planck's constant), the predicted line from the
 * Bohr formula (AP depth), the electron past the top of the ladder (ionization, met again in q7) and the helium lines that do
 * not fit the ladder (the limit of a model the quest no longer builds).
 *
 * Every line is a real one (`lightdata.js` `LINES`), every rung the real Bohr value -2.18 x 10^-18 J / n^2, and every drop is
 * asked of `planJump`, so the strip shows exactly the line the electron's fall gives out.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { planJump, jumpsForLine, photonJoules, LINES, bohrJoules } from '../../engine/lightdata.js';
import {
  opticsTable, spectrograph, energyLadder, linesStrip, filament, gasTube, coolCell, refStrip, insideView,
  bandRead, ladderRead, rungOf, seated, TOP
} from '../../table/kits/optics.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bcontinuous spectrum\b/i, introducedAt: 2 },
  { term: /\bline spectrum\b/i, introducedAt: 2 },
  { term: /\bemission spectrum\b/i, introducedAt: 3 },
  { term: /\benergy levels?\b/i, introducedAt: 4 },
  { term: /\bground state\b/i, introducedAt: 4 },
  { term: /\bexcited states?\b/i, introducedAt: 4 },
  { term: /\babsorption spectrum\b/i, introducedAt: 6 }
];

export const BUILDS_ON = ['unit02/q1-wave', 'unit02/q2-photon'];

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q3-lines';
const GUESS_LABEL = { rainbow: 'Every color', exact: 'A few colors', one: 'One color' };

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };

/** The close-up under a band, 22 units tall, its top 1.5 below the band's bottom; and a taller table to hold it. */
const sourceView = sp => insideView('atoms', { x: sp.fixture.at.x, y: sp.fixture.at.y + sp.fixture.size.h / 2 + 12.5 }, { of: 'sp', w: sp.fixture.size.w, h: 22 });
const tall = (w, h) => ({ bounds: { w, h }, layout: 'as-drawn' });

const tray = (id, label, x, y = 55, w = 44, cell = 22, h = 18) => ({ id, label, at: { x, y }, size: { w, h }, cell });
const where = (t, id) => (t.pieces[id].zone || '').replace(/^tray:/, '');
const trayed = (t, ids) => ids.every(id => where(t, id) && !where(t, id).startsWith('slot:'));

/** The ladder, with the strip it writes on, at the table's left. */
const LADDER_AT = { x: 30, y: 36 };
const LINES_AT = { x: 92, y: 36 };

/** The red line: the one visible line of hydrogen that is longer than orange. */
const isRed = nm => nm >= 620 && nm <= 750;
/** Stage 5's violet line (5 -> 2): 434 nm. Distinct from boss phase 1's 486 nm (4 -> 2). */
const VIOLET_LINE = 434;

/** The sources of stage 2, and the band each makes (a hot solid fills the band; a glowing gas lights a few places). */
const SOURCES = { fil: 'band', h: 'lines', he: 'lines', na: 'lines' };

/** Reference strips: hydrogen, helium, sodium and mercury. */
const STRIP_GAS = [['h', 'Hydrogen', 'H'], ['he', 'Helium', 'He'], ['na', 'Sodium', 'Na'], ['hg', 'Mercury', 'Hg']];

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const sp = spectrograph('psp', 'Band', { x: 48, y: 21 }, { size: { w: 92, h: 38 } });
    return {
      title: 'An Excited Gas Tube',
      // A PREDICT STAGE: the prism is not on the table yet. The guess is made first, here, and comes back with the test.
      predict: true,
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'From Photons to Glowing Gas', body: 'Bench 2 showed that light carries energy in photons whose energy depends on frequency. Inside a glowing tube, excited atoms (energized by electricity) release photons as light.' },
          { title: 'Spreading Light With a Prism', body: 'A prism spreads light out into a band, placing each wavelength at its own position. White light from a hot solid filament (the glowing wire inside a bulb) fills that band with every color.' }
        ],
        body: 'A prism spreads light into a band by wavelength. White light from a hot filament fills the band with every color, so what happens with glowing hydrogen gas?'
      },
      prompt: 'Predict: When light from excited hydrogen gas passes through a prism, which colors appear in its band?',
      widget,
      table: opticsTable({
        ...tall(128, 70),
        pieces: [
          filament('p_fil', 'Filament', { x: 112, y: 18 }, { fixed: true }),
          gasTube('p_h', 'Hydrogen tube', { x: 112, y: 40 }, 'H', { fixed: true })
        ],
        fixtures: [sp.fixture, insideView('p_atoms', { x: 48, y: 53.5 }, { of: 'psp', w: 92, h: 22 })],
        zones: { slots: sp.slots },
        prediction: {
          slot: { id: 'predict', label: 'My prediction', at: { x: 56, y: 18 }, size: { w: 30, h: 14 } },
          tokens: [
            { id: 'rainbow', label: 'Every color', at: { x: 34, y: 54 }, r: 7 },
            { id: 'exact', label: 'A few colors', at: { x: 58, y: 54 }, r: 7 },
            { id: 'one', label: 'One color', at: { x: 82, y: 54 }, r: 7 }
          ]
        }
      }),
      hints: [
        'Read all three predictions before you pick one.',
        'Think about whether excited atoms inside a gas glow the same way as a packed, hot solid filament.',
        'If an atom only gives out photons of certain allowed energies, ask how many colors would appear through the prism.'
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
        body: 'Next, a prism spreads out the light of a hot filament and of three excited gases.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const sp = spectrograph('sp', 'Band', { x: 48, y: 21 }, { size: { w: 90, h: 38 } });
    return {
      title: 'Filament and Tubes',
      briefing: {
        speaker: SPEAKER,
        body: 'The band of light a source makes is called its spectrum. A continuous spectrum shows every color unbroken, while a line spectrum shows only separate bright lines.'
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so which sources give a continuous spectrum and which give a line spectrum?`
          : 'Which sources give a continuous spectrum and which give a line spectrum?';
      },
      widget,
      table: opticsTable({
        pieces: [
          filament('fil', 'Filament', { x: 107, y: 16 }),
          gasTube('h', 'Hydrogen tube', { x: 134, y: 16 }, 'H'),
          gasTube('he', 'Helium tube', { x: 107, y: 38 }, 'He'),
          gasTube('na', 'Sodium tube', { x: 134, y: 38 }, 'Na')
        ],
        fixtures: [sp.fixture, sourceView(sp)],
        zones: { slots: sp.slots, trays: [tray('band', 'Continuous spectrum', 24, 74, 42, 25, 14), tray('lines', 'Line spectrum', 88, 74, 76, 25, 14)] },
        ...tall(148, 84)
      }),
      hints: [
        'Drag each source into the socket and look at the band the prism makes.',
        'Compare whether each band is lit from one end to the other or only in a few places.',
        'Go by the band each source makes in the socket, since a tube and a filament can look alike on the table.'
      ],
      check(state) {
        const t = state.table;
        const ids = Object.keys(SOURCES);
        if (!trayed(t, ids)) return { ok: false, notYet: true, msg: 'Put every source in a tray.' };
        const wrong = ids.find(id => where(t, id) !== SOURCES[id]);
        if (!wrong) return { ok: true };
        return { ok: false, msg: `In the socket, the ${t.pieces[wrong].label.toLowerCase()} does not make the kind of spectrum its tray names.` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'exact'
          ? 'Your prediction held. '
          : 'The prism did not agree with your prediction. ';
        return {
          log: 'A hot filament: every color. An excited gas: a few lines.',
          title: 'Continuous Spectrum and Line Spectrum',
          body: `${verdict}The hot filament gives a continuous spectrum. Each excited gas gives a line spectrum: a few bright lines with darkness between them.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const sp = spectrograph('sp', 'Band', { x: 44, y: 27 }, { ref: true, size: { w: 84, h: 52 } });
    return {
      title: 'Name the Gas',
      briefing: {
        speaker: SPEAKER,
        body: 'You just saw that glowing gases produce line spectra instead of full rainbows. Because each element has its own unique set of bright lines, comparing against reference strips identifies the gas.'
      },
      prompt: 'Which element is in the sealed tube?',
      widget,
      table: opticsTable({
        pieces: [
          ...STRIP_GAS.map(([id, label, gas], i) => refStrip(id, label, { x: i < 3 ? 100 : 124, y: i < 3 ? 14 + i * 22 : 14 }, gas)),
          gasTube('x', 'Sealed tube', { x: 124, y: 36 }, 'He')
        ],
        fixtures: [sp.fixture, sourceView(sp)],
        zones: { slots: sp.slots },
        ...tall(138, 78)
      }),
      hints: [
        'Put the sealed tube in the socket and slide an element\'s strip into the alongside slot.',
        'Compare the strip\'s lines with the lines in the band, position by position.',
        'One line without a partner, on the strip or in the band, is enough to rule an element out.'
      ],
      check(state) {
        const r = bandRead(state.table, 'sp');
        if (!r.src || r.src.id !== 'x') return { ok: false, notYet: true, msg: 'Put the sealed tube in the socket to see its lines.' };
        if (!r.ref) return { ok: false, notYet: true, msg: 'Slide an element\'s strip alongside the band.' };
        if (r.whole && r.refLines.length === r.seen.length) return { ok: true };
        return { ok: false, msg: `The ${r.ref.label} strip has lines where the sealed tube's band is dark, or the tube has lines the strip lacks.` };
      },
      reward: {
        log: 'The sealed tube\'s lines matched one reference exactly.',
        title: 'Emission Spectrum',
        body: 'Every line matched helium\'s strip and no other. The lines an excited gas emits are its emission spectrum, and each element has its own.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const lad = energyLadder('lad', 'Hydrogen', LADDER_AT, { size: { w: 56, h: 66 } });
    return {
      title: 'Hydrogen\'s Red Line',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Why Only Fixed Energies?', body: 'Why do atoms emit only a few sharp lines? Electrons inside an atom can hold only fixed energy levels, numbered $n = 1, 2, 3, \\dots$ Zero at the top is a free electron; negative values mean it is bound to the nucleus (the atom\'s tiny positive center).' },
          { title: 'Drops Emit Photons', body: 'When an electron drops from a higher level to a lower one, the atom emits one photon carrying the energy difference. A smaller drop gives a lower-frequency, longer-wavelength photon.' }
        ],
        body: 'Electrons in an atom can have only fixed energy levels (negative values are bound; zero is free). Dropping to a lower level emits one photon carrying the energy difference.'
      },
      prompt: 'Which drop between energy levels gives hydrogen\'s red line?',
      widget,
      table: opticsTable({
        ...tall(128, 72),
        pieces: [lad.electron],
        fixtures: [lad.fixture, linesStrip('made', 'Lines made', LINES_AT, 'lad', { size: { w: 64, h: 46 } })],
        zones: { slots: lad.slots }
      }),
      hints: [
        'Drag the electron up to a higher energy level, then down to a lower one.',
        'Compare the wavelength of the line each drop writes on the strip with the size of the drop.',
        'A photon of red light carries less energy than one of any other visible color, so compare the sizes of the drops that give visible lines.'
      ],
      check(state) {
        const read = ladderRead(state.table, 'lad');
        const l = read.last;
        if (!l) return { ok: false, notYet: true, msg: 'Move the electron to another energy level.' };
        if (l.up || l.nm == null) return { ok: false, msg: 'The electron climbed, and a climb gives out no light.' };
        if (isRed(l.nm)) return { ok: true };
        return { ok: false, msg: l.nm < 380 || l.nm > 750 ? `That drop gave out light of ${Math.round(l.nm)} nm, which the eye cannot see.` : `That drop gave out a line at ${Math.round(l.nm)} nm, and the strip does not draw it red.` };
      },
      reward: {
        log: 'The red line: down from level 3 to level 2.',
        title: 'Energy Levels',
        body: 'The drop from $n = 3$ to $n = 2$ gives the red line, so each spectral line is one drop. Level 1 is the ground state, and any higher level is an excited state.',
        model: { type: 'ladder', hi: 3, lo: 2, caption: 'An electron dropping from the third energy level to the second emits the difference in energy as a photon of red light.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const lad = energyLadder('lad', 'Hydrogen', LADDER_AT, { size: { w: 56, h: 66 } });
    return {
      title: 'Bigger Drop, Shorter Wave',
      briefing: {
        speaker: SPEAKER,
        body: 'Dropping from $n = 3$ to $n = 2$ released red light at $656\\text{ nm}$. A larger energy drop emits a higher-energy photon, which has a higher frequency and a shorter wavelength.'
      },
      prompt: 'Which drop between energy levels gives hydrogen\'s violet 434 nm line?',
      widget,
      table: opticsTable({
        ...tall(128, 72),
        pieces: [lad.electron],
        fixtures: [lad.fixture, linesStrip('made', 'Lines made', LINES_AT, 'lad', { size: { w: 64, h: 46 } })],
        zones: { slots: lad.slots }
      }),
      hints: [
        'Drag the electron up to a higher level, then drop it to a lower level to record a line on the strip.',
        'Compare each recorded wavelength with $434\\text{ nm}$ and notice how the energy gap on the ladder changes.',
        'Violet light has shorter wavelength and more energy than red ($3 \\to 2$), so compare larger drops ending on $n = 2$.'
      ],
      check(state) {
        const read = ladderRead(state.table, 'lad');
        const l = read.last;
        if (!l) return { ok: false, notYet: true, msg: 'Move the electron to another energy level.' };
        if (l.up || l.nm == null) return { ok: false, msg: 'The electron climbed, and a climb gives out no light.' };
        if (Math.abs(l.nm - VIOLET_LINE) < 1) return { ok: true };
        return { ok: false, msg: l.nm < 380 || l.nm > 750 ? `That drop gave out light of ${Math.round(l.nm)} nm, which is outside the visible range.` : `That drop gave out a line at ${Math.round(l.nm)} nm, not ${VIOLET_LINE} nm.` };
      },
      reward: {
        log: 'The violet 434 nm line: down from level 5 to level 2.',
        title: 'Bigger Drop, Shorter Wave',
        body: 'The drop from $n = 5$ to $n = 2$ releases more energy than $n = 3$ to $n = 2$, emitting a shorter-wavelength violet photon at $434\\text{ nm}$.',
        model: { type: 'ladder', hi: 5, lo: 2, caption: 'A bigger drop ($n = 5$ to $n = 2$) emits a photon of higher energy and shorter wavelength ($434\\text{ nm}$, violet).' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const sp = spectrograph('sp', 'Band', { x: 44, y: 27 }, { cell: true, ref: true, size: { w: 84, h: 52 } });
    return {
      title: 'Light Through Cool Gas',
      briefing: {
        speaker: SPEAKER,
        body: 'Electrons can also climb to higher energy levels by absorbing a photon whose energy matches the exact climb. Photons of any other energy pass straight through the cool gas.'
      },
      prompt: 'Which element is in the cool cell?',
      widget,
      table: opticsTable({
        pieces: [
          refStrip('h', 'Hydrogen', { x: 100, y: 14 }, 'H'),
          refStrip('he', 'Helium', { x: 100, y: 36 }, 'He'),
          refStrip('na', 'Sodium', { x: 100, y: 58 }, 'Na'),
          refStrip('hg', 'Mercury', { x: 124, y: 14 }, 'Hg'),
          filament('fil', 'Filament', { x: 124, y: 36 }),
          coolCell('cell', 'Cool cell', { x: 124, y: 58 }, 'H')
        ],
        fixtures: [sp.fixture, sourceView(sp)],
        zones: { slots: sp.slots },
        ...tall(138, 78)
      }),
      hints: [
        'Put the filament in the socket, the cool cell in the sample mount and a strip in the reference slot.',
        'Compare the dark lines in the band with the lines on each strip, position by position.',
        'A climb between two levels needs the same energy as the drop between them gives out, so think which wavelengths a cool gas can take in.'
      ],
      check(state) {
        const r = bandRead(state.table, 'sp');
        if (!r.src || r.src.kind !== 'filament' || !r.cell) return { ok: false, notYet: true, msg: 'Put the filament in the socket and the cool cell in front of it.' };
        if (!r.ref) return { ok: false, notYet: true, msg: 'Slide an element\'s strip into the reference slot.' };
        if (r.whole && r.refLines.length === r.seen.length) return { ok: true };
        return { ok: false, msg: `The ${r.ref.label} strip has lines where the band behind the cell is bright.` };
      },
      reward: {
        log: 'Cool hydrogen takes out exactly what hot hydrogen gives.',
        title: 'Absorption Spectrum',
        body: 'The dark lines match hydrogen\'s bright lines, so cool hydrogen absorbs the same wavelengths excited hydrogen emits. Those dark lines form its absorption spectrum.',
        model: { type: 'absorption-ladder', caption: 'A photon whose energy matches a step lifts the electron up the ladder; photons of other colors pass right through.' },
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
      body: 'An electron in an atom can have only certain energy levels. The atom gives out a photon when the electron drops between two levels and takes one in when it climbs, so each element has its own lines.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Bright lines show which atoms are emitting light, and dark lines show which cool gas lies in front of a light. Chemists and astronomers identify elements this way.'
    },
    {
      heading: 'Next',
      body: 'The energy levels say how much energy the electron has. Next: where around the nucleus it is found.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by
   direct actions, by drag and by two taps. Sources are plugged in, strips slid alongside, an electron dragged from rung to
   rung, a prediction is a token. Nothing here says what a band or a ladder reads.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const rung = n => put('lad.e', `slot:lad.r${n === TOP ? 'top' : n}`);

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [{ predict: 'exact' }],
  [put('fil', 'slot:sp.src'), put('h', 'slot:sp.src'), put('he', 'slot:sp.src'), put('na', 'slot:sp.src'), put('fil', 'tray:band'), put('h', 'tray:lines'), put('he', 'tray:lines'), put('na', 'tray:lines')],
  [put('x', 'slot:sp.src'), put('h', 'slot:sp.ref'), put('he', 'slot:sp.ref')],
  [rung(3), rung(2)],
  [rung(5), rung(2)],
  [put('fil', 'slot:sp.src'), put('cell', 'slot:sp.cell'), put('he', 'slot:sp.ref'), put('h', 'slot:sp.ref')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('fil', 'tray:lines'), put('h', 'tray:band'), put('he', 'tray:lines'), put('na', 'tray:lines')],
  [put('x', 'slot:sp.src'), put('h', 'slot:sp.ref')],
  [rung(4), rung(2)],
  [rung(3), rung(2)],
  [put('fil', 'slot:sp.src'), put('cell', 'slot:sp.cell'), put('he', 'slot:sp.ref')]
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
export { planJump, jumpsForLine, photonJoules, bohrJoules, LINES, seated, rungOf, SOURCES, STRIP_GAS, QUEST_KEY, VIOLET_LINE };
