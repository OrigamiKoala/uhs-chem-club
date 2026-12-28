/**
 * q9-absorb.js — Lanternfall, bench nine: SPECTROSCOPY.
 *
 * The cuvette sled, the last thing Lanternfall asks and the one a chemist actually uses. The first eight benches asked what light does to an
 * atom; this one asks what a solution does to a beam, and how much. It runs from why a copper solution is blue, to the colour a solution
 * takes in best, to how much it takes in as it gets stronger, and ends on a calibration line.
 *
 * The ninth of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4c), on the cuvette kit (`table/kits/cuvette.js`), reworked on
 * 2026-10-23 around ONE CLICK. Cuvettes are filled by hand with a dropper (a drop is a fixed strength, so drops are concentration), slid into
 * the spectrometer's beam and read live; "Record" drops a point on the sheet; the straightedge is laid across the points for the
 * calibration line. At `3D On` the cuvette is a glass cell with a liquid column in it, and a beam of light runs through the well
 * (`cuvette.js` `dress3d`), dimmer on the far side by exactly what the reading says.
 *
 * THE CLICK. A player looks at a blue solution and thinks it takes in blue, or gives blue out. So the guess (blue, orange or violet) is asked
 * with no spectrometer on the table, and then a strip of the light that gets through the cell shows that the colour missing is
 * the one opposite, orange, and the blue is what is left.
 *
 * THE ORDER IS THE WHOLE DESIGN:
 *
 *   1  PREDICT: which colour of white light the copper solution takes out (no spectrometer)  -> a guess before the evidence
 *   2  TEST: put the colour the strip shows missing in the slot                              -> complementary colour
 *   3  tune the wavelength to peak absorbance (where the solution absorbs light most strongly)-> absorbance
 *   4  fill Cuvette B so that it takes in twice as much light as Cuvette A                   -> a straight line through zero
 *   5  fill standards, lay the straightedge, read the sealed sample's strength               -> the calibration curve
 *
 * Cut on 2026-10-23 (problems doc T6, T7, U3): what microwave, infrared and ultraviolet light do to a molecule and the three readings
 * (a lecture, in two stages, that the bench does not use again), doubling the path (stage 4 again with a different dial), the rule
 * A = epsilon b c as a prediction (AP depth), and the lake-water blank, a field fetch that carried a copy of an empty cuvette.
 *
 * Every number on the bench is A = epsilon x b x c, asked of `planAbsorb` in `lightdata.js`: copper(II) sulfate absorbs near 630 nm and
 * permanganate near 525 nm, as measured. Stage 5's line is drawn from the standards the player fills and the sealed sample's reading is one
 * more point on the same relation, so nothing on the bench is authored twice.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  beamView, cuvetteTable, cuvette, dropper, rinser, chip, motionCard, readingCard, spectro, plaqueFixture, markerFixture,
  spectroRead, regionRead, absorbOf, concOf, missingColour, colourOfNm, chipIn, lightOf, fmtWave, markerRead, planAbsorb, planRegion, regionOf,
  COLOURS, COPPER_SWEEP, PATHS, REGIONS, DROP, MAX_DROPS, SOLUTES, gotThrough
} from '../../table/kits/cuvette.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bcomplementary colou?rs?\b/i, introducedAt: 2 },
  { term: /\babsorbance\b/i, introducedAt: 3 },
  { term: /\bcalibration (?:curves?|lines?)\b/i, introducedAt: 5 },
  { term: /\bmolecular spectroscopy\b/i, introducedAt: 6 }
];

export const BUILDS_ON = ['unit02/q1-wave', 'unit02/q3-lines'];

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q9-absorb';
const GUESS_LABEL = { blue: 'Blue', orange: 'Orange', violet: 'Violet' };

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };
const SP = 'sp';
const BEAM = `slot:${SP}.cuv`;
const SPEC_AT = { x: 40, y: 21 };

/** What the copper solutions of this quest are made of, and the strengths the stages ask for (mol/L). */
export const SEALED_CONC = 0.005;
export const COPPER = 0.01;

const REC = { at: { x: 105, y: 21 }, size: { w: 46, h: 34 } };
const recorder = (xLabel, xUnit) => ({ ...REC, xLabel, xUnit, yLabel: 'Absorbance', yUnit: '' });

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const sp = spectro('psp', { x: 42, y: 31 }, { strip: true, label: 'White light' });
    const displaySp = { ...sp.fixture, noRun: true, dials: {} };
    delete displaySp.runLabel;
    return {
      title: 'A Blue Solution',
      // A PREDICT STAGE: the spectrometer is not on the table yet. The guess is made first, here, and comes back with the test.
      predict: true,
      prompt: 'White light passes through a blue copper solution: which colour does the solution absorb?',
      widget,
      table: cuvetteTable({
        bounds: { w: 118, h: 68 },
        layout: 'as-drawn',
        pieces: [{ ...cuvette('p_cu', 'COPPER SOLUTION', { x: 98, y: 24 }, { conc: COPPER }), fixed: true }],
        fixtures: [displaySp],
        zones: { slots: sp.slots },
        prediction: {
          slot: { id: 'predict', label: 'My prediction', at: { x: 98, y: 54 }, size: { w: 30, h: 12 } },
          tokens: [
            { id: 'blue', label: 'Blue', at: { x: 20, y: 56 }, r: 6 },
            { id: 'orange', label: 'Orange', at: { x: 44, y: 56 }, r: 6 },
            { id: 'violet', label: 'Violet', at: { x: 68, y: 56 }, r: 6 }
          ]
        }
      }),
      hints: [
        'Read all three predictions before you pick one.',
        'Think about what is left of white light once one colour has been taken out of it, and what colour that leaves.',
        'There is no wrong guess yet; commit to the one you would bet on.'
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
        log: 'Prediction locked in.',
        title: 'Prediction',
        body: 'A blue solution looks blue, so taking blue out or putting blue in are both fair guesses. Next, a spectrometer will show what light gets through.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const sp = spectro(SP, { x: 40, y: 22 }, { strip: true, label: 'White light through the cuvette' });
    const chips = COLOURS.map((c, i) => chip(`c-${c.id}`, c.label, c.nm, { x: 18 + i * 22, y: 62 }));
    return {
      title: 'Complementary Colour',
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}": which colour does the copper solution absorb from white light?`
          : 'Which colour does the copper solution absorb from white light?';
      },
      widget,
      table: cuvetteTable({
        bounds: { w: 146, h: 78 },
        layout: 'as-drawn',
        pieces: [cuvette('cu', 'TANK WATER', { x: 0, y: 0 }, { conc: COPPER, zone: BEAM }), ...chips],
        fixtures: [sp.fixture, beamView('inside', { x: 103, y: 22 }, { of: SP, w: 46, h: 38 })],
        zones: { slots: [...sp.slots, { id: 'taken', label: 'Taken out', accepts: ['chip'], at: { x: 136, y: 22 }, size: { w: 14, h: 14 } }] }
      }),
      hints: [
        'Put the cuvette (the clear cell holding the solution) in the sample mount and read the strip of light that gets through.',
        'Compare the colours missing from that strip with the colour the solution looks.',
        'Find where the strip is darkest, and see which colour of the spectrum sits there.'
      ],
      check(state) {
        const t = state.table;
        const c = chipIn(t, 'taken');
        if (!c) return { ok: false, notYet: true, msg: 'Put a wavelength filter in the slot.' };
        if (c.id === missingColour('cuso4').id) return { ok: true };
        return { ok: false, msg: 'That colour still gets through the cuvette.' };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'orange'
          ? 'You predicted orange, and the strip agreed. '
          : 'The strip did not agree with your prediction. ';
        return {
          log: 'Orange missing, so the rest looks blue.',
          title: 'Complementary Colour',
          body: `${verdict}It absorbs orange and lets blue through. The colour seen is the complementary colour of the one absorbed.`,
          model: { type: 'cuvette', solute: 'cuso4', conc: 0.01, nm: 630, mode: 'white', caption: 'White light enters the copper solution: copper(II) ions absorb orange photons, allowing blue light to pass through.' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const sp = spectro(SP, SPEC_AT, { tune: true, xAxis: 'nm', label: 'Spectrometer' });
    return {
      title: 'Peak Absorbance',
      briefing: {
        speaker: SPEAKER,
        body: 'Absorbance measures how much of the light at one wavelength a solution absorbs.'
      },
      prompt: 'At which wavelength does the solution absorb the most light?',
      widget,
      table: cuvetteTable({
        bounds: { w: 132, h: 74 },
        layout: 'as-drawn',
        pieces: [cuvette('cu', 'TANK WATER', { x: 0, y: 0 }, { conc: COPPER, zone: BEAM })],
        fixtures: [sp.fixture, beamView('inside', { x: 66, y: 56 }, { of: SP, w: 124, h: 28 })],
        zones: { slots: sp.slots }
      }, { recorder: recorder('Wavelength', 'nm') }),
      hints: [
        'Use the Wavelength dial and "Record" at each setting.',
        'Compare the absorbance readings across the spectrum to find the peak.',
        'Find the wavelength whose reading on the sheet is highest.'
      ],
      check(state) {
        const t = state.table;
        const start = 2;
        const now = Math.round(t.fixtures[SP].dials.nm.value);
        const reads = COPPER_SWEEP.map(nm => planAbsorb('cuso4', nm, 1, COPPER));
        const best = reads.indexOf(Math.max(...reads)) + 1;
        if (now === start && t.recorder.rows.length === 0) return { ok: false, notYet: true, msg: 'The lamp is where it started.' };
        if (now === best) return { ok: true };
        return { ok: false, msg: 'This setting does not give the maximum absorbance.' };
      },
      reward: {
        log: 'Absorbance peaks near 630 nm.',
        title: 'Absorbance',
        body: 'Absorbance peaks in the orange. Each dissolved substance has a wavelength where its absorbance is largest.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const sp = spectro(SP, SPEC_AT, { xAxis: 'conc', word: 'ABSORBANCE', label: 'Spectrophotometer' });
    return {
      title: 'Concentration and Absorbance',
      briefing: {
        speaker: SPEAKER,
        body: 'Concentration is how much dissolved substance sits in a fixed volume of liquid. The stock dropper adds dissolved copper ions to raise the concentration.'
      },
      prompt: 'What concentration has twice the absorbance of Cuvette A?',
      widget,
      table: cuvetteTable({
        bounds: { w: 138, h: 76 },
        layout: 'as-drawn',
        pieces: [
          cuvette('a', 'CUVETTE A', { x: 13, y: 58 }, { drops: 2 }), cuvette('b', 'CUVETTE B', { x: 34, y: 58 }, { drops: 0 }),
          dropper('drop', { x: 56, y: 57 }), rinser('empty', { x: 76, y: 57 })
        ],
        fixtures: [sp.fixture, beamView('inside', { x: 108, y: 21 }, { of: SP, w: 54, h: 34 })],
        zones: { slots: sp.slots }
      }, { recorder: { ...recorder('Concentration', 'mmol/L'), at: { x: 112, y: 57 }, size: { w: 46, h: 28 } } }),
      hints: [
        'Use $\\ce{Cu^{2+}}$ Stock to increase concentration in Cuvette B, then slide it into the beam.',
        'Compare the absorbance of Cuvette A with Cuvette B as you add stock solute.',
        'See what each drop does to the absorbance, and what that says about doubling it.'
      ],
      check(state) {
        const t = state.table;
        const a = absorbOf(t.pieces.a);
        const b = absorbOf(t.pieces.b);
        if (!(concOf(t.pieces.b) > 0)) return { ok: false, notYet: true, msg: 'Cuvette B has no solute added.' };
        if (a > 0 && Math.abs(b - 2 * a) < 0.0005) return { ok: true };
        return { ok: false, msg: b > 2 * a ? 'Cuvette B absorbance is too high.' : 'Cuvette B absorbance is too low.' };
      },
      reward: {
        log: 'Twice the concentration, twice the absorbance.',
        title: 'Concentration and Absorbance',
        body: 'Twice the concentration gives twice the absorbance. Absorbance rises in step with concentration.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const sp = spectro(SP, SPEC_AT, { xAxis: 'conc', word: 'ABSORBANCE', label: 'Spectrophotometer' });
    return {
      title: 'Calibration Line',
      briefing: {
        speaker: SPEAKER,
        body: 'Calibration means measuring samples whose concentrations you already know (called standards) so you can turn any absorbance reading into a concentration. Plot the standards, draw a calibration line with the Straightedge, then use that line to find the sealed sample\'s concentration.',
        parts: [
          {
            title: 'What Calibration Means',
            body: 'The spectrophotometer only measures how much light is absorbed: it cannot read concentration directly. To find an unknown sample\'s concentration, we first calibrate the instrument by measuring a few samples whose concentrations we already know (called standards).'
          },
          {
            title: 'Drawing the Calibration Line',
            body: 'Fill the three standards to different concentrations (in mmol/L) and press Record on each one to plot them on the graph. Then press Straightedge to draw a line of best fit through your points: its slope tells you how much absorbance rises for each 1 mmol/L.'
          },
          {
            title: 'Finding the Unknown',
            body: 'Measure the sealed sample to get its absorbance ($A$). Because the line goes through zero ($A = \\text{slope} \\times \\text{concentration}$), you can find the unknown concentration by dividing its absorbance by the slope: or by tracing across from its absorbance to the line and straight down to the concentration axis.'
          }
        ]
      },
      prompt: 'What is the concentration of the sealed sample?',
      widget,
      table: cuvetteTable({
        bounds: { w: 134, h: 76 },
        layout: 'as-drawn',
        pieces: [
          cuvette('s1', 'STANDARD 1', { x: 14, y: 62 }, { drops: 0 }), cuvette('s2', 'STANDARD 2', { x: 35, y: 62 }, { drops: 0 }), cuvette('s3', 'STANDARD 3', { x: 56, y: 62 }, { drops: 0 }),
          cuvette('sealed', 'SEALED SAMPLE', { x: 77, y: 62 }, { conc: SEALED_CONC, sealed: true }),
          dropper('drop', { x: 99, y: 62 }), rinser('empty', { x: 120, y: 62 })
        ],
        fixtures: [sp.fixture, markerFixture('conc', 'Unknown sample (mmol/L)', { x: 105, y: 39 }, { max: 8, step: 0.5, w: 46 })],
        zones: { slots: sp.slots },
        tools: ['straightedge']
      }, { recorder: { ...recorder('Concentration', 'mmol/L'), at: { x: 105, y: 15 }, size: { w: 46, h: 24 } } }),
      hints: [
        'Fill the three standards with stock, record each in the spectrophotometer, and place the straightedge across them.',
        'Record the sealed sample, then see where its absorbance meets the line.',
        'Match the sealed sample\'s absorbance on the line to the concentration scale below.'
      ],
      check(state) {
        const t = state.table;
        const v = markerRead(t, 'conc');
        if (v === 0) return { ok: false, notYet: true, msg: 'Set the unknown sample\'s concentration.' };
        if (v === SEALED_CONC * 1000) return { ok: true };
        return { ok: false, msg: 'The concentration dial does not match the unknown sample\'s absorbance on the calibration line.' };
      },
      reward: {
        log: 'Calibration line gave the unknown concentration.',
        title: 'Calibration Line',
        body: 'The standards make a straight line of absorbance against concentration. The sealed sample\'s absorbance sits on that line at its concentration.',
        model: { type: 'cuvette', mode: 'beers', solute: 'cuso4', conc: SEALED_CONC, nm: 630 }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const sp = spectro(SP, { x: 40, y: 24 }, { region: true, label: 'Light and a molecule' });
    const slot = (id, label, y) => ({ id, label, at: { x: 104, y }, size: { w: 28, h: 11 } });
    return {
      title: 'What Each Light Does',
      briefing: {
        speaker: SPEAKER,
        body: 'This bench shines radiation through a cuvette to see how each band affects a molecule; turn the Light dial to choose the radiation and watch the molecule.'
      },
      prompt: 'Put each kind of light beside the motion it makes in the molecule.',
      widget,
      table: cuvetteTable({
        bounds: { w: 126, h: 74 },
        layout: 'as-drawn',
        pieces: [
          motionCard('stretches', 'Stretches and bends its bonds', { x: 24, y: 63 }),
          motionCard('jumps', 'Moves an electron up a level', { x: 63, y: 63 }),
          motionCard('spins', 'Spins the molecule', { x: 102, y: 63 })
        ],
        fixtures: [sp.fixture],
        zones: { slots: [slot('microwave', 'Microwave', 11), slot('infrared', 'Infrared', 28), slot('uv', 'UV and visible', 45)] }
      }),
      hints: [
        'Turn the light dial through its three settings and watch what the molecule does.',
        'Compare how the molecule moves under each setting, and note which movement belongs to which kind of light.',
        'Match the whole molecule turning to the longest waves, the bond changing length to the middle ones, and the electron to the shortest.'
      ],
      check(state) {
        const t = state.table;
        const want = { microwave: 'spins', infrared: 'stretches', uv: 'jumps' };
        const seat = k => Object.values(t.pieces).find(p => p.zone === `slot:${k}`)?.id || null;
        if (Object.keys(want).some(k => !seat(k))) return { ok: false, notYet: true, msg: 'Match all three kinds of light.' };
        for (const k of Object.keys(want)) {
          if (seat(k) !== want[k]) return { ok: false, msg: 'Turn the light dial to that kind of light and watch what the molecule does before you match it.' };
        }
        return { ok: true };
      },
      reward: {
        log: 'Three lights, three movements.',
        title: 'Molecular Spectroscopy',
        body: 'Microwaves make a molecule spin (rotational transitions), infrared makes its bonds stretch and bend (vibrational transitions), and ultraviolet or visible light lifts an electron to a higher energy level. Reading which light a substance takes in is molecular spectroscopy.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const where = (t, id) => (t.pieces[id].zone || '').replace(/^(tray|slot):/, '');
    const tray = (id, label, x) => ({ id, label, at: { x, y: 36 }, size: { w: 36, h: 26 }, cell: 25 });
    return {
      title: 'Three Readings',
      prompt: 'Put each recorded wavelength in the tray for the kind of light that caused it.',
      widget,
      table: cuvetteTable({
        bounds: { w: 126, h: 74 },
        layout: 'as-drawn',
        pieces: [readingCard('r1', 'READING 1', 3e7, { x: 24, y: 62 }), readingCard('r2', 'READING 2', 3e4, { x: 63, y: 62 }), readingCard('r3', 'READING 3', 300, { x: 102, y: 62 })],
        fixtures: [plaqueFixture('visible', 'Visible light', { x: 63, y: 10 }, ['380 to 750 nm'], { w: 114 })],
        zones: { trays: [tray('microwave', 'Microwave', 24), tray('infrared', 'Infrared', 63), tray('ultraviolet', 'Ultraviolet', 102)] }
      }),
      hints: [
        'Read the wavelength printed on each card.',
        'Compare each wavelength with the band of visible light on the plate, and with the order of the spectrum from the first bench.',
        'The longest wavelength belongs to the lowest-energy light and the shortest to the highest.'
      ],
      check(state) {
        const t = state.table;
        const ids = ['r1', 'r2', 'r3'];
        if (!ids.every(id => (t.pieces[id].zone || '').startsWith('tray:'))) return { ok: false, notYet: true, msg: 'Put every reading in a tray.' };
        for (const id of ids) {
          const want = lightOf(t.pieces[id].props.nm);
          if (where(t, id) !== (want === 'uv' ? 'ultraviolet' : want)) return { ok: false, msg: 'Read each wavelength against the band of visible light and the order of the electromagnetic spectrum.' };
        }
        return { ok: true };
      },
      reward: {
        log: 'Longer waves, smaller movements.',
        title: 'Bigger Change, Shorter Wave',
        body: 'The longer the wavelength a molecule takes in, the smaller the change it makes: rotation takes the least energy, vibration more, and lifting an electron the most.',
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
      body: 'Absorbance depends on solute concentration, not liquid volume. In a standard 1.0 cm cell, doubling concentration doubles the absorbing particles encountered by the light beam, doubling absorbance ($A = \\varepsilon b c$).'
    },
    {
      heading: 'Why It Matters',
      body: 'Spectrophotometry quantifies dissolved compounds directly from absorbance. Constructing a calibration curve from known standards allows rapid determination of unknown sample concentrations.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by direct actions, by drag
   and by two taps. Cuvettes are filled with drops, slid into the beam and recorded, the straightedge is laid, a marker is set.
   Nothing here says what a reading is.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const drops = (id, n) => Array.from({ length: n }, () => ({ join: ['drop', id] }));
const read = id => [put(id, BEAM), { run: SP }];

export const SOLUTIONS = [
  [{ predict: 'orange' }],
  [put('c-orange', 'slot:taken')],
  [dial(SP, 'nm', 3), { run: SP }, dial(SP, 'nm', 4), { run: SP }, dial(SP, 'nm', 5), { run: SP }, dial(SP, 'nm', 6), { run: SP }, dial(SP, 'nm', 5)],
  [...read('a'), ...drops('b', 4), ...read('b')],
  [
    ...drops('s1', 1), ...drops('s2', 2), ...drops('s3', 3), ...read('s1'), ...read('s2'), ...read('s3'),
    { lay: { kind: 'straightedge', through: [0, 2] } }, ...read('sealed'), dial('conc', 'value', 5)
  ],
  [dial(SP, 'region', 2), put('spins', 'slot:microwave'), put('stretches', 'slot:infrared'), put('jumps', 'slot:uv')],
  [put('r1', 'tray:microwave'), put('r2', 'tray:infrared'), put('r3', 'tray:ultraviolet')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('c-blue', 'slot:taken')],
  [dial(SP, 'nm', 3), { run: SP }, dial(SP, 'nm', 4), { run: SP }],
  [...read('a'), ...drops('b', 2), ...read('b')],
  [...drops('s1', 1), ...drops('s2', 2), ...drops('s3', 3), ...read('s1'), ...read('s2'), ...read('s3'), { lay: { kind: 'straightedge', through: [0, 2] } }, ...read('sealed'), dial('conc', 'value', 4)],
  [put('stretches', 'slot:microwave'), put('spins', 'slot:infrared'), put('jumps', 'slot:uv')],
  [put('r1', 'tray:ultraviolet'), put('r2', 'tray:infrared'), put('r3', 'tray:microwave')]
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
export { spectroRead, regionRead, absorbOf, concOf, missingColour, colourOfNm, chipIn, lightOf, fmtWave, markerRead, planAbsorb, planRegion, regionOf, COLOURS, COPPER_SWEEP, PATHS, REGIONS, DROP, MAX_DROPS, SOLUTES, gotThrough, QUEST_KEY };
