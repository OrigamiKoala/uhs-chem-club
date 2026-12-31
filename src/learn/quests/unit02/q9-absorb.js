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
 *   5  widen the cell and read again                                                         -> the Beer-Lambert law
 *   6  fill standards, lay the straightedge, read the sealed sample's strength               -> the calibration curve
 *   7  two colored substances in one cuvette: a wavelength only copper absorbs               -> which wavelength to measure at
 *   8  PREDICT AND TEST: one standard reads low, which mistake did it?                       -> which way a mistake moves a point
 *   9  what microwave, infrared and ultraviolet light do to a molecule, and 10 their wavelengths
 *
 * Cut on 2026-10-23 (problems doc T6, T7, U3): what microwave, infrared and ultraviolet light do to a molecule and the three readings
 * (a lecture, in two stages, that the bench does not use again), doubling the path (stage 4 again with a different dial), the rule
 * A = epsilon b c as a prediction (AP depth), and the lake-water blank, a field fetch that carried a copy of an empty cuvette.
 *
 * Every number on the bench is A = epsilon x b x c, asked of `planAbsorb` in `lightdata.js`: copper(II) sulfate absorbs near 630 nm and
 * permanganate near 525 nm, as measured. Stage 6's line is drawn from the standards the player fills and the sealed sample's reading is one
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
import { matterTable, stmt } from '../../table/kits/matter.js';
import { traceFixture, traceRead, sample } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\bcomplementary colou?rs?\b/i, introducedAt: 2 },
  { term: /\babsorbance\b/i, introducedAt: 3 },
  { term: /\bbeer.lambert\b/i, introducedAt: 5 },
  { term: /\bcalibration (?:curves?|lines?)\b/i, introducedAt: 6 },
  { term: /\bmolecular spectroscopy\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit02/q1-wave', 'unit02/q3-lines'];

const SPEAKER = 'Vess';

// Stage 7: 8.0 mmol/L copper and 16 mmol/L permanganate in one cuvette, read at five wavelengths.
const PAIR = { cu: 0.008, mn: 0.016, nm: [450, 525, 580, 630, 700] };
// Stage 8: the line is 0.025 per mmol/L. A 6.0 mmol/L standard made up to 125 mL and not 100 mL holds 4.8 mmol/L and reads 0.120.
const STANDARD_FAULTS = [
  { id: 'smudge', name: 'A', words: 'The cuvette had a smudge on it', A: 0.19 },
  { id: 'water', name: 'B', words: 'Its flask was filled past the mark', A: planAbsorb('cuso4', 630, 1, 0.006 * 100 / 125) },
  { id: 'wide', name: 'C', words: 'It was read in a wider cuvette', A: planAbsorb('cuso4', 630, 1.5, 0.006) }
];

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
const card = (id, label, at) => ({ id, kind: 'card', label, at, r: 7.4, props: {} });

/**
 * Calibration line calculation: divide an unknown's absorbance by the standards' slope (`A = slope * c`), one step per line.
 * Used as a worked neighboring example (`c = 3.0 mmol/L`, `A = 0.075`) on stage 6's briefing and on the sealed sample (`5.0 mmol/L`, `A = 0.125`) in the reward.
 */
function calMath(find, slope, A) {
  const c = A / slope;
  const stdA = (slope * 2).toFixed(3);
  return {
    find,
    key: [['A', 'absorbance measured by the spectrometer'], ['c', 'concentration in $\\text{mmol/L}$']],
    steps: [
      { tex: '\\text{slope} = \\frac{A_{\\text{standard}}}{c_{\\text{standard}}} = \\frac{\\hl{' + stdA + '}}{\\hl{2.0\\text{ mmol/L}}} = \\hl{' + slope.toFixed(3) + '}\\text{ per mmol/L}', say: 'Using a known standard on the line, divide absorbance by concentration to find how much absorbance rises per $1.0\\text{ mmol/L}$.' },
      { tex: 'A = \\hl{\\text{slope}} \\times c', say: 'Because the calibration line passes through zero, absorbance equals the slope times concentration.' },
      { tex: `c = \\frac{A}{\\text{slope}} = \\frac{\\hl{${A.toFixed(3)}}}{\\hl{${slope.toFixed(3)}}}`, say: 'Divide both sides by the slope to solve for the unknown concentration.' },
      { tex: `c = \\hl{${c.toFixed(1)}\\text{ mmol/L}}`, say: 'Dividing gives the concentration in $\\text{mmol/L}$.' }
    ]
  };
}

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
      briefing: {
        speaker: SPEAKER,
        body: 'Benches 1–8 showed how light interacts with atoms. White light mixes every visible color; when it passes through a colored liquid, some colors are absorbed and the rest reach your eyes.'
      },
      prompt: 'Predict: When white light passes through a blue copper solution, which color does the solution absorb?',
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
        'Think about what is left of white light once one color has been taken out of it, and what color reaches your eyes.',
        'If blue light reaches your eyes from white light, ask whether blue was absorbed or let straight through.'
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
      title: 'Complementary Color',
      briefing: {
        speaker: SPEAKER,
        body: 'Now test your prediction with the spectrometer. Look at the strip of white light passing through the cuvette (the small clear cell holding the liquid) and watch which photons the copper ions take out.'
      },
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so which color does the copper solution absorb from white light?`
          : 'Which color does the copper solution absorb from white light?';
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
        'Compare the colors missing from that strip with the color the solution looks.',
        'Find where the strip is darkest, and see which color of the spectrum sits there.'
      ],
      check(state) {
        const t = state.table;
        const c = chipIn(t, 'taken');
        if (!c) return { ok: false, notYet: true, msg: 'Put a wavelength filter in the slot.' };
        if (c.id === missingColour('cuso4').id) return { ok: true };
        return { ok: false, msg: 'That color still gets through the cuvette.' };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'orange'
          ? 'You predicted orange, and the strip agreed. '
          : 'The strip did not agree with your prediction. ';
        return {
          log: 'Orange missing, so the rest looks blue.',
          title: 'Complementary Color',
          body: `${verdict}It absorbs orange and lets blue through. The color seen is the complementary color of the one absorbed.`,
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
        parts: [
          { title: 'Measuring Absorbance', body: 'You saw copper ions absorb orange light. Now we measure how strongly they absorb each single wavelength using a number called absorbance ($A$).' },
          { title: 'Reading the Spectrometer', body: 'The screen prints absorbance ($A$), the percentage of light transmitted through the cell ($T$), the wavelength in $\\text{nm}$, and the cell width ($1\\text{ cm}$).' }
        ],
        body: 'Absorbance ($A$) measures how much light at one wavelength a solution absorbs. Transmittance ($T$) is the percentage of light passing straight through.'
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
    const sp = spectro(SP, SPEC_AT, { xAxis: 'conc', word: 'ABSORBANCE', label: 'Spectrometer' });
    return {
      title: 'Concentration and Absorbance',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Concentration at Peak Wavelength', body: 'With the spectrometer locked at copper\'s peak ($630\\text{ nm}$), we test how concentration (how much solute, the dissolved substance, sits in each liter) changes absorbance.' },
          { title: 'Millimoles per Liter', body: 'Concentration is in millimoles per liter ($\\text{mmol/L}$): thousandths of a mole ($6.02 \\times 10^{23}$ particles) per liter ($1\\text{ mol/L}$, written $1\\text{ M} = 1{,}000\\text{ mmol/L}$). Each drop adds $2.0\\text{ mmol/L}$ of dissolved copper ions ($\\ce{Cu^{2+}}$).' }
        ],
        body: 'Concentration measures dissolved solute per liter in $\\text{mmol/L}$ (thousandths of $1\\text{ mol/L}$, written $1\\text{ M}$). Each drop of stock adds $2.0\\text{ mmol/L}$ of copper ions ($\\ce{Cu^{2+}}$).'
      },
      prompt: 'Fill Cuvette B so its absorbance is twice Cuvette A\'s.',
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
        body: 'Twice the concentration puts twice as many absorbing $\\ce{Cu^{2+}}$ ions in the beam, doubling the absorbance.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const sp = spectro(SP, SPEC_AT, { pathDial: true, xAxis: 'path', word: 'ABSORBANCE', label: 'Spectrometer' });
    return {
      title: 'Path Length and Absorbance',
      choice: { slot: 'answer', options: ['double', 'same', 'half'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Path Length', body: 'Keep concentration fixed and test widening the cell with the Path dial to see how path length ($b$, the distance light travels through the liquid) affects absorbance.' },
          { title: 'Record Two Widths', body: 'Use the Path dial ($1\\text{ cm}$, $2\\text{ cm}$, $4\\text{ cm}$) and press "Record" at two or more widths to compare absorbance.' }
        ],
        body: 'Keeping concentration fixed, widen the cell with the Path dial to see how path length ($b$) changes absorbance.'
      },
      prompt: 'How does doubling the path length through the solution change its absorbance?',
      widget,
      table: cuvetteTable({
        bounds: { w: 146, h: 86 },
        layout: 'as-drawn',
        pieces: [
          cuvette('cu', 'COPPER', { x: 0, y: 0 }, { conc: 0.004, zone: BEAM }),
          card('double', 'It doubles', { x: 20, y: 74 }),
          card('same', 'Stays the same', { x: 50, y: 74 }),
          card('half', 'It halves', { x: 80, y: 74 })
        ],
        fixtures: [sp.fixture, beamView('inside', { x: 111, y: 21 }, { of: SP, w: 58, h: 34 })],
        zones: { slots: [...sp.slots, { id: 'answer', label: 'Answer', at: { x: 30, y: 52 }, size: { w: 34, h: 11 } }] }
      }, { recorder: { ...recorder('Path length', 'cm'), at: { x: 111, y: 60 }, size: { w: 58, h: 28 } } }),
      hints: [
        'Press "Record" at $1\\text{ cm}$, turn the Path dial to $2\\text{ cm}$, and press "Record" again.',
        'Compare the two absorbance readings on the spectrometer sheet.',
        'Think how many absorbing $\\ce{Cu^{2+}}$ ions the beam encounters when it travels twice as far through the same solution.'
      ],
      check(state) {
        const t = state.table;
        const rows = t.recorder?.rows || [];
        const tried = [...new Set(rows.map(r => r.x))];
        if (tried.length < 2) return { ok: false, notYet: true, msg: 'Record absorbance at two different path lengths first.' };
        const pick = Object.values(t.pieces).find(p => p.zone === 'slot:answer');
        if (!pick) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (pick.id === 'double') return { ok: true };
        const lo = rows.reduce((m, r) => (r.x < m.x ? r : m));
        const hi = rows.reduce((m, r) => (r.x > m.x ? r : m));
        return { ok: false, msg: `At ${lo.x} cm the absorbance was ${lo.y.toFixed(3)}, and at ${hi.x} cm it was ${hi.y.toFixed(3)}.` };
      },
      reward: {
        log: 'Doubling path length doubles absorbance: Beer-Lambert law.',
        title: 'The Beer-Lambert Law',
        body: 'Doubling path length doubles the ions in the beam, doubling absorbance. Together, $A = \\varepsilon b c$ is the Beer-Lambert law: absorbance grows linearly with path length ($b$) and concentration ($c$).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const sp = spectro(SP, SPEC_AT, { xAxis: 'conc', word: 'ABSORBANCE', label: 'Spectrometer' });
    const slope = planAbsorb('cuso4', 630, 1, 0.002) / 2;
    const sealedA = planAbsorb('cuso4', 630, 1, SEALED_CONC);
    const workedA = slope * 3.0;
    return {
      title: 'Calibration Line',
      briefing: {
        speaker: SPEAKER,
        body: 'Measure three known standards, lay the Straightedge to draw the calibration line, and read the sealed sample\'s concentration from its absorbance.',
        parts: [
          {
            title: 'What Calibration Means',
            body: 'With path length ($b = 1.0\\text{ cm}$) and wavelength fixed (setting how strongly copper absorbs, $\\varepsilon$), the Beer-Lambert law ($A = \\varepsilon b c$) simplifies to $A = \\text{slope} \\times c$. Zero dissolved ions absorb zero light, so the line passes through zero.'
          },
          {
            title: 'Drawing the Line',
            body: 'Fill the three standards to different concentrations in $\\text{mmol/L}$ and press Record on each one. Then press Straightedge to draw the line through zero.'
          },
          {
            title: 'Finding the Unknown',
            body: 'Measure the sealed sample to get its absorbance ($A$). Trace across to the line and down to the axis, or divide $A$ by the slope, to read its concentration.'
          }
        ],
        worked: calMath('the concentration of a test copper sample reading $A = 0.075$', slope, workedA)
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
        'Fill the three standards with stock, record each in the spectrometer, and place the straightedge across them.',
        'Record the sealed sample, then see where its absorbance meets the line.',
        'Match the sealed sample\'s absorbance on the line to the concentration scale below, or divide $A$ by the line\'s slope.'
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
        body: 'The standards form a straight line of absorbance against concentration. The sealed sample\'s absorbance sits on that line at $5.0\\text{ mmol/L}$.',
        math: calMath('the concentration of the sealed sample', slope, sealedA)
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    title: 'Two Substances at Once',
    briefing: {
      speaker: SPEAKER,
      body: 'The spectrometer adds up everything that absorbs. To measure one substance in a mixture, pick a wavelength that the other one lets straight through.',
      parts: [
        { title: 'The Reading Is a Total', body: 'So far each cuvette held one colored substance. This one holds copper and permanganate, and the spectrometer cannot tell which of them took the light.' },
        { title: 'Two Curves', body: 'The graph shows how much each substance absorbs at every wavelength. Try each wavelength and compare the two readings.' }
      ]
    },
    prompt: 'Which wavelength measures the copper alone?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 130, h: 72 }, recorder: { at: { x: 127, y: 2.4 }, size: { w: 5, h: 3.4 } },
      fixtures: [traceFixture('both', { x: 62, y: 36 }, {
        title: 'Copper and permanganate in one cuvette', dialLabel: 'Wavelength', runLabel: 'Read', reads: 30, w: 120, h: 68,
        x: { min: 400, max: 800, step: 100, label: 'Wavelength (nm)' }, y: { min: 0, max: 0.5, step: 0.1, label: 'Absorbance' },
        always: [
          { pts: sample(nm => planAbsorb('cuso4', nm, 1, PAIR.cu), 400, 800, 80), tag: 'Copper', at: [645, 0.2] },
          { pts: sample(nm => planAbsorb('kmno4', nm, 1, PAIR.mn), 400, 800, 80), tag: 'Permanganate', at: [540, 0.4], dash: true }
        ],
        runs: PAIR.nm.map(nm => ({ name: `${nm} nm`, tag: '', pts: [[nm, 0], [nm, 0.5]], reads: [['Copper', planAbsorb('cuso4', nm, 1, PAIR.cu).toFixed(3)], ['Permanganate', planAbsorb('kmno4', nm, 1, PAIR.mn).toFixed(3)]] }))
      })],
      zones: {}
    }),
    hints: [
      'Set each wavelength with the dial and press "Read".',
      'Look at both readings each time, not only the copper one.',
      'The best wavelength here is one where the other substance absorbs nothing, even if copper absorbs a little less there.'
    ],
    check(state) {
      const r = traceRead(state.table, 'both'); const nm = PAIR.nm[r.i];
      if (!r.ran) return { ok: false, notYet: true, msg: `Press "Read" at ${nm} nm first.` };
      const cu = planAbsorb('cuso4', nm, 1, PAIR.cu); const mn = planAbsorb('kmno4', nm, 1, PAIR.mn);
      if (mn < 0.001 && cu > 0.05) return { ok: true };
      return { ok: false, msg: `At ${nm} nm the permanganate absorbs too: ${mn.toFixed(3)} of the total ${(cu + mn).toFixed(3)}.` };
    },
    reward: {
      log: 'At 700 nm copper reads 0.148 and permanganate reads 0.000.',
      title: 'One Substance at a Time',
      body: 'Copper absorbs most at $630\\text{ nm}$, but permanganate absorbs a little there too. At $700\\text{ nm}$ only copper absorbs, so the whole absorbance belongs to it.'
    }
  }))(),

  /* ---------------------------------------------------------------- 8 */
  (() => ({
    title: 'A Standard That Reads Low',
    choice: { slot: 'cause', options: STANDARD_FAULTS.map(q => q.id) },
    briefing: {
      speaker: SPEAKER,
      body: 'Every standard should fall on the calibration line. When one does not, ask what could have changed its concentration or the light passing through it.',
      parts: [
        { title: 'One Point Is Off', body: 'You drew a calibration line through standards that all agreed. Here the $6.0\\text{ mmol/L}$ standard reads lower than the line says it should.' },
        { title: 'Predict, Then Test', body: 'Choose the mistake you think caused it. Then make the standard again with each mistake and see where its point lands.' }
      ]
    },
    prompt: 'Which mistake put the 6.0 mmol/L standard below the line?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 130, h: 101 }, recorder: { at: { x: 127, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: STANDARD_FAULTS.map((q, i) => stmt(q.id, q.words, { x: 24 + i * 40, y: 94 })),
      fixtures: [traceFixture('line', { x: 62, y: 36 }, {
        title: 'Standards', dialLabel: 'Mistake', runLabel: 'Make It Again', reads: 30, w: 120, h: 68,
        x: { min: 0, max: 10, step: 2, label: 'Concentration on the label (mmol/L)' }, y: { min: 0, max: 0.3, step: 0.1, label: 'Absorbance' },
        always: [
          { pts: [[0, 0], [10, 0.25]] }, { pts: [[2, 0.05], [4, 0.1], [8, 0.2]], dots: 'only' }, { pts: [[6, 0.12], [6, 0.12]], dots: 'only', tag: 'Reads low', at: [6.2, 0.105] }
        ],
        runs: STANDARD_FAULTS.map(q => ({ name: q.name, words: q.words, tag: '', dots: 'only', pts: [[6, q.A], [6, q.A]], reads: [['On the line', '0.150'], ['This standard', '0.120'], ['With the mistake', q.A.toFixed(3)]] })),
        gate: { slots: ['cause'] }, gateMsg: 'Choose a mistake first, then test it.'
      })],
      zones: { slots: [{ id: 'cause', label: 'The mistake', at: { x: 62, y: 76.6 }, size: { w: 36, h: 11.4 } }] }
    }),
    hints: [
      'Compare the point that reads low with where the line passes above it.',
      'A lower absorbance means fewer copper ions in the path of the light.',
      'Test each mistake and see which one lands on the point that is already there.'
    ],
    check(state) {
      const t = state.table; const p = Object.values(t.pieces).find(x => x.zone === 'slot:cause'); const r = traceRead(t, 'line');
      if (!p) return { ok: false, notYet: true, msg: 'Choose a mistake.' };
      const i = STANDARD_FAULTS.findIndex(q => q.id === p.id); const q = STANDARD_FAULTS[i];
      if (!r.did(i)) return { ok: false, notYet: true, msg: `Set the dial to ${q.name} and make the standard again.` };
      return Math.abs(q.A - 0.12) < 1e-6 ? { ok: true } : { ok: false, msg: `With mistake ${q.name} the standard reads ${q.A.toFixed(3)}, above the line. The point on the graph is below it.` };
    },
    reward: {
      log: 'Water past the mark made the standard weaker than its label, so it read 0.120, not 0.150.',
      title: 'Which Way a Point Moves',
      body: 'Extra water spreads the copper out, so less of it stands in the light. Water left in a cuvette does the same. A smudge or a wider cuvette would stop more light and put the point above the line.'
    }
  }))(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const sp = spectro(SP, { x: 40, y: 24 }, { region: true, label: 'Light and a molecule' });
    const slot = (id, label, y) => ({ id, label, at: { x: 104, y }, size: { w: 28, h: 11 } });
    return {
      title: 'What Each Light Does',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Beyond Visible Light', body: 'So far visible light interacted with copper ions. Here we test three bands from Bench 1\'s electromagnetic spectrum — microwaves, infrared, and ultraviolet (UV) or visible — on a single molecule.' },
          { title: 'Watching Each Band', body: 'Turn the Light dial through all three settings and watch how the hydrogen chloride gas molecule ($\\ce{HCl}$) responds to each band.' }
        ],
        body: 'Turn the Light dial to compare how microwaves, infrared, and ultraviolet (UV) or visible light each affect the $\\ce{HCl}$ molecule.'
      },
      prompt: 'What change does microwave, infrared, and ultraviolet-visible light each cause in a molecule?',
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
        'Turn the Light dial through its three settings and watch what the molecule does.',
        'Compare how the molecule moves under each setting, and note which movement belongs to each kind of light.',
        'Order the three light bands from lowest to highest energy and pair them with the smallest through largest motions.'
      ],
      check(state) {
        const t = state.table;
        const want = { microwave: 'spins', infrared: 'stretches', uv: 'jumps' };
        const seat = k => Object.values(t.pieces).find(p => p.zone === `slot:${k}`)?.id || null;
        if (Object.keys(want).some(k => !seat(k))) return { ok: false, notYet: true, msg: 'Match all three kinds of light.' };
        for (const k of Object.keys(want)) {
          if (seat(k) !== want[k]) return { ok: false, msg: 'Turn the Light dial to that kind of light and watch what the molecule does before you match it.' };
        }
        return { ok: true };
      },
      reward: {
        log: 'Three lights, three movements.',
        title: 'Molecular Spectroscopy',
        body: 'Microwaves spin molecules (rotation), infrared stretches and bends bonds (vibration), and UV or visible light lifts electrons to higher levels. Reading these changes is molecular spectroscopy.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const where = (t, id) => (t.pieces[id].zone || '').replace(/^(tray|slot):/, '');
    const tray = (id, label, x) => ({ id, label, at: { x, y: 36 }, size: { w: 36, h: 26 }, cell: 25 });
    return {
      title: 'Three Readings',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Around the Visible Band', body: 'Visible light spans $380$–$750\\text{ nm}$ and ultraviolet (UV) is shorter ($<380\\text{ nm}$). Infrared spans about $750\\text{ nm}$ to $1\\text{ mm}$ ($1{,}000\\text{ }\\mu\\text{m}$), and microwaves are longer than $1\\text{ mm}$.' },
          { title: 'Converting Units', body: 'Compare every card against the visible band using $1\\text{ }\\mu\\text{m}$ (micrometer) $= 1{,}000\\text{ nm}$ and $1\\text{ cm} = 10^7\\text{ nm}$ ($10{,}000{,}000\\text{ nm}$).' }
        ],
        body: 'Visible light spans $380\\text{ nm}$ to $750\\text{ nm}$: UV is shorter, IR is longer, and microwave is longer still ($1\\text{ }\\mu\\text{m} = 1{,}000\\text{ nm}$; $1\\text{ cm} = 10^7\\text{ nm}$).'
      },
      prompt: 'Which band of the electromagnetic spectrum does each recorded wavelength belong to?',
      widget,
      table: cuvetteTable({
        bounds: { w: 126, h: 74 },
        layout: 'as-drawn',
        pieces: [readingCard('r1', 'READING 1', 3e7, { x: 24, y: 62 }), readingCard('r2', 'READING 2', 3e4, { x: 63, y: 62 }), readingCard('r3', 'READING 3', 300, { x: 102, y: 62 })],
        fixtures: [plaqueFixture('visible', 'Visible light', { x: 63, y: 10 }, ['380 to 750 nm'], { w: 114 })],
        zones: { trays: [tray('microwave', 'Microwave', 24), tray('infrared', 'Infrared', 63), tray('ultraviolet', 'Ultraviolet', 102)] }
      }),
      hints: [
        'Read the wavelength and unit printed on each card.',
        'Convert each wavelength to nanometers and compare it with the $380\\text{ nm}$ to $750\\text{ nm}$ visible band.',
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
        body: 'Longer absorbed wavelengths cause smaller molecular changes. Rotation takes the least energy, vibration takes more, and lifting an electron takes the most.',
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
  [{ run: SP }, dial(SP, 'path', 2), { run: SP }, put('double', 'slot:answer')],
  [
    ...drops('s1', 1), ...drops('s2', 2), ...drops('s3', 3), ...read('s1'), ...read('s2'), ...read('s3'),
    { lay: { kind: 'straightedge', through: [0, 2] } }, ...read('sealed'), dial('conc', 'value', 5)
  ],
  [dial('both', 'pick', 4), { run: 'both' }, dial('both', 'pick', 5), { run: 'both' }],
  [put('water', 'slot:cause'), dial('line', 'pick', 1), { run: 'line' }, dial('line', 'pick', 2), { run: 'line' }],
  [dial(SP, 'region', 2), put('spins', 'slot:microwave'), put('stretches', 'slot:infrared'), put('jumps', 'slot:uv')],
  [put('r1', 'tray:microwave'), put('r2', 'tray:infrared'), put('r3', 'tray:ultraviolet')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('c-blue', 'slot:taken')],
  [dial(SP, 'nm', 3), { run: SP }, dial(SP, 'nm', 4), { run: SP }],
  [...read('a'), ...drops('b', 2), ...read('b')],
  [{ run: SP }, dial(SP, 'path', 2), { run: SP }, put('same', 'slot:answer')],
  [...drops('s1', 1), ...drops('s2', 2), ...drops('s3', 3), ...read('s1'), ...read('s2'), ...read('s3'), { lay: { kind: 'straightedge', through: [0, 2] } }, ...read('sealed'), dial('conc', 'value', 4)],
  [dial('both', 'pick', 4), { run: 'both' }],
  [put('smudge', 'slot:cause'), dial('line', 'pick', 1), { run: 'line' }],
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
export const CHECKS = { PAIR, STANDARD_FAULTS };
