/**
 * q2-photon.js — Lanternfall, bench two: PHOTONS.
 *
 * The photocell: a metal plate in a vacuum tube, a cup that counts the electrons that leave it each second, and a meter for
 * the speed of the fastest. `q1-wave` ended on light as a wave, and this is the place the wave picture fails, reached the way it
 * was reached in 1905: by turning two dials and watching two meters disagree about what "more" means.
 *
 * The second of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4a), on the optics kit, reworked on 2026-10-23 around ONE
 * CLICK. The bench is the desk at the foot of an aurora mast, where the photocell is kept out of the wind: metal plates are dragged
 * into the holder, the colour and the brightness are set, and the electrons that leave the plate run to a collector and into a counting cup.
 *
 * THE CLICK. A player who has just met light as a wave believes a brighter lamp is a bigger wave and so does more: a bright enough
 * red lamp should free electrons that a faint violet one frees. So the guess is asked first, with no photocell on the table, and then
 * the photocell shows the opposite: dim violet frees electrons and the brightest red frees none.
 *
 * THE ORDER (teaching pass, 2026-11-12; the bench before it is `archive/2026-11-11/lanternfall/q2-photon.before.js`):
 *
 *   1  PREDICT from the wave picture the briefing gives: how many electrons a very bright red lamp removes
 *   2  TEST: the dimmest light that removes any (graded on Brightness at its lowest)   -> the photoelectric effect
 *   3  briefing names the photons the photocell has been drawing; the lowest frequency  -> threshold frequency
 *   4  record two brightness settings, then say what a brighter lamp changes            -> more photons, not more energy in each
 *   5  briefing defines work function; three plates ordered by it
 *   6  worked case in the briefing (cesium), then the kinetic energy of the electron the photocell beside the plate is drawing
 *   7  a mole of sodium against one photon: which lamp ionizes one atom                 -> energy for one atom
 *   8  the kinetic energy of the electron is worked from the photon's energy
 *
 * The photocell's picture moves (`optics-draw.js` `paintCellFixture`): photons cross to the plate, as many each second as the
 * brightness, and an electron leaves for each one that carries enough energy, at a drawn speed that follows the speed meter.
 *
 * EVERY READING IS `planPhotocell`: the counter, the speed meter and the cup are its answer for the plate in the holder, the colour on
 * the dial and the brightness, and no `check()` authors any of it.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { planPhotocell, photonJoules, thresholdNm } from '../../engine/lightdata.js';
import {
  opticsTable, plaque, photocell, metalPlate, lamp, cellRead, firstFreeing, seated, surfaceView
} from '../../table/kits/optics.js';
import { matterTable, tag, plaqueFixture } from '../../table/kits/matter.js';
import { traceFixture, traceRead } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 8 };

/** The stage whose card confirms each term. "Photon" is defined in stage 4's briefing and "work function" in stage 5's. */
export const VOCABULARY = [
  { term: /\bphotoelectric\b/i, introducedAt: 1 },
  { term: /\bthreshold frequency\b/i, introducedAt: 3 },
  { term: /\bphotons?\b/i, introducedAt: 4 },
  { term: /\bwork functions?\b/i, introducedAt: 5 }
];

/** Wavelength, frequency and the speed of light are plain words from q1-wave. */
export const BUILDS_ON = ['unit02/q1-wave'];

const SPEAKER = 'Vess';

/** The key the player's guess is kept under (`engine/predict.js`), and what each guess is called in the prompt. */
const QUEST_KEY = 'unit02/q2-photon';
const GUESS_LABEL = { many: 'Many', few: 'A few', none: 'None' };

/** The dial, red end first. */
const SWEEP = [650, 600, 550, 500, 450, 400, 350];
/** Finer near sodium's threshold, so "the lowest that removes any" has exactly one answer. */
const NEAR_SODIUM = [650, 600, 575, 550, 525, 500, 450];
/** A wide sweep for the three plates, with each metal's own threshold between two steps. */
const THREE_PLATES = [650, 600, 575, 550, 525, 450, 350, 300, 275];

/** Stage 4's three answers, as cards. */
const BRIGHTER = [
  ['more', 'More electrons, same speed'],
  ['faster', 'Same number, faster'],
  ['both', 'More electrons, faster']
];

/** Stages 6 and 7: Planck's constant as the plate prints it, the lamps, and worked cases (frequencies in $10^{14}$ Hz). */
const H = 6.6e-34;
const ASKED_PHOTON = { hz14: 6.0, nm: 500, metal: 'Na' };
const WORKED_PHOTON = { hz14: 4.5, color: 'red' };
const ASKED = { hz14: 7.5, metal: 'Na', nm: 400, work: 3.7 };
const WORKED = { hz14: 7.0, metal: 'cesium', work: 3.4 };

/**
 * Energy of one photon from its frequency, one move per line (`ui/math-explainer.js`).
 */
function singlePhotonMath(find, { hz14 }) {
  const prod = 6.6 * hz14;
  const e = Number((prod / 10).toFixed(1));
  return {
    find,
    key: [['h', 'Planck\'s constant, $6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$'], ['f', 'frequency in hertz ($\\text{Hz}$, equal to $\\text{s}^{-1}$)']],
    steps: [
      { tex: 'E_{\\text{photon}} = h \\times f', say: 'Each photon carries an energy in joules ($\\text{J}$, the standard energy unit) that rises in step with its frequency.' },
      { tex: `E_{\\text{photon}} = (\\hl{6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}}) \\times (\\hl{${hz14.toFixed(1)} \\times 10^{14}\\text{ s}^{-1}})`, say: 'Put in Planck\'s constant and the light\'s frequency. Seconds cancel, leaving joules.' },
      { tex: `E_{\\text{photon}} = (\\hl{6.6 \\times ${hz14.toFixed(1)}}) \\times 10^{\\hl{-34 + 14}} = \\hl{${prod.toFixed(1)}} \\times 10^{\\hl{-20}}\\text{ J}`, say: 'Multiply the front numbers, and add the powers of ten because multiplying powers means adding them.' },
      { tex: `E_{\\text{photon}} = ${prod.toFixed(1)} \\times 10^{-20} = \\hl{${(prod / 10).toFixed(2)} \\times 10^{-19}} \\approx \\hl{${e.toFixed(1)} \\times 10^{-19}\\text{ J}}`, say: `Writing ${prod.toFixed(1)} as ${(prod / 10).toFixed(2)} moves the decimal one place left, so the exponent rises by 1. Then round to two digits.` }
    ]
  };
}

/**
 * A freed electron's kinetic energy, one move per line (`ui/math-explainer.js`): the worked case on cesium, the reward card on sodium.
 * Holds while $6.6 \times$ the frequency's front number is between 10 and 100, so the product is written $\times 10^{-19}$.
 */
function photonMath(find, { hz14, work }) {
  const prod = 6.6 * hz14;
  const e = Number((prod / 10).toFixed(1));
  return {
    find,
    key: [['h', 'Planck\'s constant, $6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$'], ['W', 'work function: the minimum energy to free an electron']],
    steps: [
      { tex: 'E_{\\text{photon}} = h \\times f', say: 'Each photon carries an amount of energy set by its frequency.' },
      { tex: `E_{\\text{photon}} = (\\hl{6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}}) \\times (\\hl{${hz14.toFixed(1)} \\times 10^{14}\\text{ s}^{-1}})`, say: 'Put in Planck\'s constant and the light\'s frequency. Seconds cancel, leaving joules.' },
      { tex: `E_{\\text{photon}} = (\\hl{6.6 \\times ${hz14.toFixed(1)}}) \\times 10^{\\hl{-34 + 14}} = \\hl{${prod.toFixed(1)}} \\times 10^{\\hl{-20}}`, say: 'Multiply the front numbers, and add the powers of ten because multiplying powers means adding them.' },
      { tex: `E_{\\text{photon}} = ${prod.toFixed(1)} \\times 10^{-20} = \\hl{${(prod / 10).toFixed(2)} \\times 10^{-19}} \\approx \\hl{${e.toFixed(1)} \\times 10^{-19}\\text{ J}}`, say: `Writing ${prod.toFixed(1)} as ${(prod / 10).toFixed(2)} moves the decimal one place left, so the power rises by 1. Then round to two digits.` },
      { tex: `KE_{\\text{electron}} = E_{\\text{photon}} - W = (\\hl{${e.toFixed(1)}} - \\hl{${work.toFixed(1)}}) \\times 10^{-19}\\text{ J}`, say: 'Freeing the electron uses up the work function, and the electron keeps the rest as kinetic energy. Both are in $10^{-19}\\text{ J}$, so subtract.' },
      { tex: `KE_{\\text{electron}} = \\hl{${(e - work).toFixed(1)} \\times 10^{-19}\\text{ J}}`, say: 'Subtract the front numbers to get the leftover energy.' }
    ]
  };
}

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };

/** A plate standing in the holder, fixed there: the stage is about the light, not the plate. */
const seatedPlate = (id, label, cell, metal) => metalPlate(id, label, cell.slots[0].at, metal, { fixed: true, zone: `slot:${cell.slots[0].id}` });

const SHEET = { at: { x: 120, y: 66 }, size: { w: 34, h: 26 }, xLabel: 'Frequency', xUnit: '× 10¹⁴ /s', yLabel: 'Speed', yUnit: '× 10⁵ m/s' };

/** The close-up of the plate's surface under a photocell, 24 units tall, its top 1.5 below the photocell's bottom. */
const plateView = (cell, opts = {}) => surfaceView('inside', { x: cell.fixture.at.x, y: cell.fixture.at.y + cell.fixture.size.h / 2 + 13.5 }, { of: 'cell', w: cell.fixture.size.w, h: 24, ...opts });
/** Tables that carry the close-up stand taller than the kit's 64. */
const tall = (w, h) => ({ bounds: { w, h }, layout: 'as-drawn' });

const card = (id, label, at) => ({ id, kind: 'card', label, at, r: 7.4, props: {} });
const inSlot = (t, slot) => Object.values(t.pieces).find(p => p.zone === `slot:${slot}`) || null;

/** Stage 7: three lamps and one photon of each, in units of 10^-19 J; sodium's 496 kJ/mol is 8.24 of them for one atom. */
export const SODIUM_ATOM = 496e3 / 6.022e23 / 1e-19;
export const IONIZE = [400, 254, 200].map((nm, i) => ({ id: `l${i + 1}`, name: 'ABC'[i], nm, e19: 6.626e-34 * 2.998e8 / (nm * 1e-9) / 1e-19 }));

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 52, y: 26 }, { lamp: true, brightness: 3, size: { w: 100, h: 46 } });
    return {
      title: 'Light on Metal',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'From Waves to Metal', body: 'On the last bench, light acted as a wave whose frequency rises from red to violet. Atoms in a metal contain tiny negative particles called electrons held loosely near the surface.' },
          { title: 'The Photocell', body: 'A photocell puts a metal plate inside an empty glass tube facing a collector. Seat the sodium plate and violet lamp to see what light does to the metal.' }
        ],
        body: 'Light acts as a wave whose frequency rises from red to violet. Shining light on a metal plate inside a photocell can eject electrons from its surface.'
      },
      prompt: 'Get electrons flowing from the sodium plate into the photocell\'s collector.',
      widget,
      table: opticsTable({
        pieces: [
          metalPlate('na', 'Sodium', { x: 118, y: 22 }, 'Na'),
          lamp('v', 'Violet lamp', { x: 118, y: 44 }, 400)
        ],
        fixtures: [cell.fixture, plateView(cell)],
        zones: { slots: cell.slots },
        ...tall(134, 78)
      }),
      hints: [
        'Drag the sodium plate into the plate mount and the violet lamp into the lamp slot.',
        'Watch the tube and the collector once both are seated.',
        'Wait for electrons to start leaving the sodium plate, then press Submit.'
      ],
      check(state) {
        const r = cellRead(state.table, 'cell');
        if (!r.plate) return { ok: false, notYet: true, msg: 'Put the sodium plate in the plate mount.' };
        if (r.nm == null) return { ok: false, notYet: true, msg: 'Put the violet lamp in the lamp slot.' };
        if (r.freed) return { ok: true };
        return { ok: false, msg: 'No electrons are leaving the plate yet.' };
      },
      reward: {
        log: 'Violet light ejected electrons from sodium.',
        title: 'The Photoelectric Effect',
        body: 'Light ejected electrons straight out of the sodium plate and into the collector. This release of electrons by light is the photoelectric effect.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const cell = photocell('pcell', 'Photocell', { x: 52, y: 26 }, { lamp: true, brightness: 5, size: { w: 100, h: 44 } });
    return {
      title: 'Bright Red on Sodium',
      // A PREDICT STAGE: now that the student has seen light knock electrons off sodium, predict what bright red light will do.
      predict: true,
      briefing: {
        speaker: SPEAKER,
        body: 'If light were only a wave, a brighter lamp would deliver more energy each second. Under that wave picture, a bright enough lamp of any color should eject electrons from sodium.'
      },
      prompt: 'Predict: How many electrons does a very bright red lamp remove from a sodium plate?',
      widget,
      table: opticsTable({
        ...tall(134, 76),
        pieces: [
          metalPlate('p_na', 'Sodium', { x: 118, y: 22 }, 'Na', { fixed: true }),
          lamp('p_red', 'Red lamp', { x: 118, y: 44 }, 650, { fixed: true })
        ],
        fixtures: [cell.fixture, surfaceView('p_inside', { x: 52, y: 61.5 }, { of: 'pcell', w: 100, h: 24 })],
        zones: { slots: cell.slots },
        prediction: {
          slot: { id: 'predict', label: 'My prediction', at: { x: 67, y: 22 }, size: { w: 30, h: 14 } },
          tokens: [
            { id: 'many', label: 'Many', at: { x: 35, y: 48 }, r: 7 },
            { id: 'few', label: 'A few', at: { x: 67, y: 48 }, r: 7 },
            { id: 'none', label: 'None', at: { x: 99, y: 48 }, r: 7 }
          ]
        }
      }),
      hints: [
        'Read all three predictions before you pick one.',
        'Think about what a brighter wave delivers compared with a dimmer wave of higher frequency.',
        'Ask whether total brightness matters most, or whether the color (frequency) of the light could stop electrons from leaving.'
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
        body: 'Next, test both color and brightness on sodium in the photocell.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 55, y: 29 }, { settings: SWEEP, start: 1, brightness: { start: 5 }, showHz: true, size: { w: 104, h: 52 } });
    return {
      title: 'Removing Electrons',
      briefing: {
        speaker: SPEAKER,
        body: 'Now test your prediction with both dials. Change the light\'s color (frequency) and its brightness to find out when electrons leave sodium.'
      },
      // The guess comes back here.
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so which light removes electrons from sodium even at the lowest brightness?`
          : 'Which light removes electrons from sodium even at the lowest brightness?';
      },
      widget,
      table: opticsTable({
        pieces: [metalPlate('na', 'Sodium', { x: 122, y: 29 }, 'Na')],
        fixtures: [cell.fixture, plateView(cell)],
        zones: { slots: cell.slots },
        ...tall(136, 84)
      }),
      hints: [
        'Put the sodium plate in the plate mount, then use the Color dial and the Brightness dial.',
        'Compare what red light does at full brightness with what violet light does at the lowest brightness.',
        'Find a color that frees electrons even when Brightness is set to 1.'
      ],
      check(state) {
        const r = cellRead(state.table, 'cell');
        if (!r.plate) return { ok: false, notYet: true, msg: 'Put the sodium plate in the plate mount.' };
        if (r.freed && r.brightness === 1) return { ok: true };
        if (r.freed) return { ok: false, msg: `Electrons leave the plate at this color with Brightness at ${r.brightness} of 5. A dimmer light may still remove some.` };
        if (r.fixture.dials.colour.value === 1 && r.brightness === 5) return { ok: false, notYet: true, msg: 'Red light at full brightness reaches the plate and no electron leaves.' };
        return { ok: false, msg: `Light of ${r.nm} nm reaches the plate at brightness ${r.brightness} and no electron leaves.` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'none' ? 'Your prediction held. ' : 'The plate did not agree with your prediction. ';
        return {
          log: 'Red at full brightness: none. Violet at lowest brightness: electrons.',
          title: 'Threshold Frequency',
          body: `${verdict}Red light freed no electrons at any brightness, while violet freed them even at the dimmest setting. Below a threshold frequency, no brightness frees electrons.`,
          model: { type: 'photons', metal: 'Na', nm: 400, brightness: 1, caption: 'Below the threshold frequency (red), no electrons leave at any brightness. Above it (violet), electrons leave even at the dimmest setting.' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 50, y: 24 }, { lamp: true, brightness: { start: 2 }, record: true, plot: 'brightness', size: { w: 96, h: 44 } });
    return {
      title: 'More Light',
      choice: { slot: 'answer', options: ['more', 'faster', 'both'] },
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Light Comes in Packets', see: 'photon-packets', body: 'Bright red failed because light arrives in separate energy packets called photons, whose energy depends on frequency.' },
          { title: 'Testing Brightness', body: 'Keep the color fixed at violet and turn Brightness up. Watch both the count and the speed of the electrons leaving the plate.' }
        ],
        body: 'Light arrives in energy packets called photons, whose energy depends on frequency. Keep the violet color fixed and test what turning Brightness up changes on the detector.'
      },
      prompt: 'What does a brighter violet lamp change about the electrons that leave?',
      widget,
      table: opticsTable({
        pieces: [
          seatedPlate('na', 'Sodium', cell, 'Na'),
          lamp('v', 'Violet lamp', cell.slots[1].at, 400, { fixed: true, zone: `slot:${cell.slots[1].id}` }),
          ...BRIGHTER.map(([id, label], k) => card(id, label, { x: 62 + k * 34, y: 78.5 }))
        ],
        fixtures: [cell.fixture, plateView(cell)],
        bounds: { w: 146, h: 90 },
        layout: 'as-drawn',
        zones: { slots: [...cell.slots, { id: 'answer', label: 'Answer', at: { x: 22, y: 78.5 }, size: { w: 38, h: 11 } }] },
        recorder: { at: { x: 122, y: 37 }, size: { w: 42, h: 66 }, xLabel: 'Brightness', xUnit: '', yLabel: 'Electrons per second', yUnit: '' }
      }),
      hints: [
        'Turn the Brightness dial and press "Record" at two or more settings.',
        'Compare the count and the speed of the fastest electron at a low brightness and at a high one.',
        'Think what a brighter lamp of the same color sends more of, and whether any one photon carries more energy than before.'
      ],
      check(state) {
        const t = state.table;
        const rows = t.recorder?.rows || [];
        const tried = [...new Set(rows.map(r => r.x))];
        const pick = inSlot(t, 'answer');
        if (tried.length < 2) return { ok: false, notYet: true, msg: 'Record the photocell at two different brightness settings first.' };
        if (!pick) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (pick.id === 'more') return { ok: true };
        const lo = rows.reduce((m, r) => (r.x < m.x ? r : m));
        const hi = rows.reduce((m, r) => (r.x > m.x ? r : m));
        return { ok: false, msg: `At brightness ${lo.x} the count was ${lo.y} with the fastest electron at ${lo.label}; at brightness ${hi.x} it was ${hi.y} at ${hi.label}.` };
      },
      reward: {
        log: 'Brighter: more electrons, same speed.',
        title: 'Brightness and Photons',
        body: 'A brighter lamp sends more photons each second, so more electrons leave. Each photon carries the same energy as before, so they leave no faster.',
        model: { type: 'photons', metal: 'Na', nm: 400, brightness: 4, caption: 'Four violet photons remove four electrons at the same speed: more photons each second, not more energy in each.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 45, y: 24 }, { settings: THREE_PLATES, start: 1, brightness: 3, record: true, compact: true, showHz: true, size: { w: 86, h: 44 } });
    const rail = { id: 'rail', at: { x: 50, y: 66 }, size: { w: 96, h: 16 }, first: 'Lowest work function', last: 'Highest work function', items: ['cs', 'na', 'zn'], start: ['zn', 'cs', 'na'] };
    return {
      title: 'Three Plates',
      briefing: {
        speaker: SPEAKER,
        body: 'Each metal holds its electrons with a different minimum energy, called its work function ($W$). A photon carrying less energy than the work function removes no electron, no matter how many arrive.'
      },
      prompt: 'What is the order of the three metals from the lowest work function to the highest?',
      widget,
      table: opticsTable({
        pieces: [
          metalPlate('cs', 'Cesium', { x: 20, y: 66 }, 'Cs'),
          metalPlate('na', 'Sodium', { x: 50, y: 66 }, 'Na'),
          metalPlate('zn', 'Zinc', { x: 80, y: 66 }, 'Zn')
        ],
        // The climb out of each metal is left off the gauge: its three heights would print the order.
        fixtures: [cell.fixture, surfaceView('inside', { x: 114, y: 24 }, { of: 'cell', w: 48, h: 44, depth: false })],
        bounds: { w: 140, h: 82 },
        layout: 'as-drawn',
        zones: { slots: cell.slots, rail },
        recorder: SHEET
      }),
      hints: [
        'Put each plate in the plate mount in turn and step the Color dial; "Record" keeps a reading.',
        'Compare the frequency at which each metal first gives up electrons.',
        'A photon\'s energy rises with its frequency, so think what it means that one metal needs photons of higher frequency than another.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Put all three plates back on the rail.' };
        const want = ['cs', 'na', 'zn'];
        if (order.join() === want.join()) return { ok: true };
        const nm = id => thresholdNm(t.pieces[id].props.metal);
        for (let k = 0; k < order.length - 1; k++) {
          if (nm(order[k]) < nm(order[k + 1])) return { ok: false, msg: `${t.pieces[order[k]].label} stands left of ${t.pieces[order[k + 1]].label}, and ${t.pieces[order[k]].label} gives up no electrons until the frequency is higher.` };
        }
        return { ok: false, msg: 'The rail does not agree with the frequency at which each plate first gives up electrons.' };
      },
      reward: {
        log: 'Cesium lowest, then sodium, then zinc.',
        title: 'Work Function',
        body: 'Cesium gives up electrons to light of the lowest frequency, so its work function is the lowest. Zinc needs ultraviolet light, of higher frequency than violet, so its work function is the highest.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 44, y: 24 }, { lamp: true, brightness: 3, size: { w: 84, h: 44 } });
    const photon = H * ASKED_PHOTON.hz14 * 1e14 / 1e-19;
    const data = plaque('data', 'Green light on sodium', { x: 114, y: 38 }, [
      `Frequency: $${ASKED_PHOTON.hz14.toFixed(1)} \\times 10^{14}\\text{ Hz}$`,
      'Planck\'s constant: $h = 6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$',
      'Energy unit: joules ($\\text{J}$)'
    ], { w: 50, h: 48 });
    return {
      title: 'Energy of One Photon',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Why Frequency Sets Energy', body: 'On the last stage, higher-frequency light freed electrons from tougher metals because each photon carried more energy. Doubling the frequency doubles the energy of one photon.' },
          { title: 'Planck\'s Equation', body: 'Photon energy in joules ($\\text{J}$, the standard unit of energy) is $E_{\\text{photon}} = h \\times f$, where $f$ is frequency in hertz ($\\text{s}^{-1}$) and $h = 6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$ (joules times seconds) is Planck\'s constant.' }
        ],
        body: 'A photon\'s energy in joules ($\\text{J}$) is $E_{\\text{photon}} = h \\times f$, where $h = 6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$ is Planck\'s constant and $f$ is frequency in hertz.',
        worked: singlePhotonMath(`the energy of one photon of ${WORKED_PHOTON.color} light ($${WORKED_PHOTON.hz14.toFixed(1)} \\times 10^{14}\\text{ Hz}$)`, WORKED_PHOTON)
      },
      prompt: 'How much energy does one photon of the green lamp\'s light carry?',
      entry: { id: 'ans', label: 'Photon energy', unit: '$\\times 10^{-19}\\text{ J}$' },
      widget,
      table: opticsTable({
        pieces: [
          seatedPlate('na', 'Sodium', cell, ASKED_PHOTON.metal),
          lamp('g', 'Green lamp', cell.slots[1].at, ASKED_PHOTON.nm, { fixed: true, zone: `slot:${cell.slots[1].id}` })
        ],
        fixtures: [cell.fixture, data, plateView(cell)],
        ...tall(141, 76),
        zones: { slots: cell.slots }
      }),
      hints: [
        'The plate gives the green lamp\'s frequency and Planck\'s constant.',
        'Compare this green frequency with the red frequency in the briefing\'s worked case.',
        'Follow the worked case under the briefing, using the green lamp\'s frequency in place of the red lamp\'s.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the photon energy in units of $10^{-19}\\text{ J}$.' };
        if (Math.abs(v - photon) <= 0.15) return { ok: true };
        if (Math.abs(v - (6.6 * WORKED_PHOTON.hz14) / 10) <= 0.15) return { ok: false, msg: 'That matches the worked red photon, and green light has a higher frequency than red.' };
        return { ok: false, msg: `Multiplying $h$ by $${ASKED_PHOTON.hz14.toFixed(1)} \\times 10^{14}\\text{ Hz}$ does not give that energy.` };
      },
      reward: {
        log: 'Photon energy equals Planck\'s constant times frequency.',
        title: 'Energy of One Photon',
        body: `One green photon carries $${photon.toFixed(1)} \\times 10^{-19}\\text{ J}$. Because $E_{\\text{photon}} = h f$, higher frequency always means more energy per photon.`,
        math: singlePhotonMath('the energy of one photon of the green lamp\'s light', ASKED_PHOTON)
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    title: 'One Photon, One Atom',
    choice: { slot: 'lamp', options: ['l1', 'l2', 'l3', 'none'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'Ionizing a Single Atom', body: 'Ionization energy is the energy that removes the outermost electron from an atom in a gas. For sodium it is $496\\text{ kJ}$ for one mole of atoms.' },
        { title: 'Compare One With One', body: 'A photon meets one atom, not a mole of them. Divide by $6.02 \\times 10^{23}$ atoms per mole to find the energy one atom needs, in joules.' }
      ],
      body: 'Ionization energy removes the outermost electron from an atom in a gas: $496\\text{ kJ}$ for one mole of sodium atoms. A photon meets only one atom, so find the energy for one.'
    },
    prompt: 'Which lamp\'s photons can each ionize one sodium atom?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 130, h: 104 }, recorder: { at: { x: 127, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: [...IONIZE.map((q, i) => tag(q.id, `${q.name}`, { x: 20 + i * 30, y: 97 })), tag('none', 'None of them', { x: 110, y: 97 })],
      fixtures: [
        traceFixture('hit', { x: 62, y: 32 }, {
          title: 'One photon meets one sodium atom', dialLabel: 'Lamp', runLabel: 'Send a Photon', view: 34, w: 120, h: 60,
          x: { min: 0, max: 4, step: 1, label: 'Lamp A, B, C', bare: true }, y: { min: 0, max: 12, step: 2, label: 'Energy of one photon (10⁻¹⁹ J)' },
          runs: IONIZE.map((q, i) => ({ name: q.name, words: `Lamp ${q.name}: ${q.nm} nm light`, tag: q.name, at: [i + 1, q.e19], dots: true, pts: [[i + 1, 0], [i + 1, q.e19]], before: [['Na', 1, 'g']], after: q.e19 > SODIUM_ATOM ? [['Na+', 1, 'g'], ['e-', 1, 'g']] : [['Na', 1, 'g']] })),
          gate: { slots: ['lamp'] }, gateMsg: 'Choose a lamp first, then send its photon.'
        }),
        plaqueFixture('data', 'Energies', { x: 92, y: 76 }, ['Sodium: 496 kJ/mol to ionize', `Photon A: $${IONIZE[0].e19.toFixed(1)} \\times 10^{-19}$ J`, `Photon B: $${IONIZE[1].e19.toFixed(1)} \\times 10^{-19}$ J`, `Photon C: $${IONIZE[2].e19.toFixed(1)} \\times 10^{-19}$ J`], { w: 56, h: 23 })
      ],
      zones: { slots: [{ id: 'lamp', label: 'The lamp', at: { x: 34, y: 73 }, size: { w: 28, h: 12 } }] }
    }),
    hints: [
      'The two kinds of numbers are in different units: one is for a mole of atoms, the others for one photon.',
      'Turn 496 kJ into joules, then divide by the number of atoms in a mole.',
      'A photon ionizes the atom only if it carries at least that much energy on its own.'
    ],
    check(state) {
      const t = state.table; const p = inSlot(t, 'lamp');
      if (!p) return { ok: false, notYet: true, msg: 'Choose a lamp.' };
      const r = traceRead(t, 'hit'); const i = IONIZE.findIndex(q => q.id === p.id);
      if (i < 0) { return r.all ? { ok: false, msg: 'One of the lamps did remove an electron from the atom.' } : { ok: false, notYet: true, msg: 'Send a photon from each lamp to test your answer.' }; }
      if (!r.did(i)) return { ok: false, notYet: true, msg: `Send a photon from lamp ${IONIZE[i].name} to test your answer.` };
      return IONIZE[i].e19 > SODIUM_ATOM ? { ok: true } : { ok: false, msg: `The photon from lamp ${IONIZE[i].name} carries $${IONIZE[i].e19.toFixed(1)} \\times 10^{-19}$ J, and the atom kept its electron.` };
    },
    reward: {
      log: 'One sodium atom needs $8.2 \\times 10^{-19}$ J, and only lamp C\'s photon carries that.',
      title: 'Energy for One Atom',
      body: 'Dividing $496\\text{ kJ}$ by a mole of atoms leaves $8.2 \\times 10^{-19}\\text{ J}$ for each one. Only the $200\\text{ nm}$ photon carries more than that by itself.',
      math: {
        find: 'the energy that ionizes one sodium atom',
        steps: [
          { tex: '496\\text{ kJ} = \\hl{4.96 \\times 10^{5}\\text{ J}}', say: 'Photon energies are in joules, so change kilojoules to joules.' },
          { tex: '\\frac{\\hl{4.96 \\times 10^{5}\\text{ J}}}{\\hl{6.02 \\times 10^{23}}} = \\hl{8.24 \\times 10^{-19}\\text{ J}}', say: 'Divide by the number of atoms in a mole to get the energy for one atom.' },
          { tex: '\\hl{9.9 \\times 10^{-19}} > \\hl{8.24 \\times 10^{-19}} > 7.8 \\times 10^{-19}', say: 'Only a photon with more energy than that can ionize the atom.' }
        ]
      }
    }
  }))(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 44, y: 24 }, { lamp: true, brightness: 3, size: { w: 84, h: 44 } });
    const photon = H * ASKED.hz14 * 1e14 / 1e-19;
    const want = photon - ASKED.work;
    const data = plaque('data', 'Violet light on sodium', { x: 114, y: 38 }, [
      `Frequency: $${ASKED.hz14.toFixed(1)} \\times 10^{14}\\text{ Hz}$`,
      'Planck\'s constant: $h = 6.6 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$',
      `Sodium's work function: $${ASKED.work.toFixed(1)} \\times 10^{-19}\\text{ J}$`
    ], { w: 50, h: 48 });
    return {
      title: 'Energy of the Electron',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'From Photon to Electron', body: 'On the last stage you calculated one photon\'s energy with $E_{\\text{photon}} = h f$. When that photon hits a metal, freeing the electron uses up the work function ($W$).' },
          { title: 'Leftover Energy', body: 'The freed electron keeps whatever energy is left as kinetic energy (energy of motion): $KE_{\\text{electron}} = E_{\\text{photon}} - W$.' }
        ],
        body: 'Freeing an electron uses up the work function ($W$), and the electron keeps the rest as kinetic energy (energy of motion): $KE_{\\text{electron}} = E_{\\text{photon}} - W$.',
        worked: photonMath(`an electron's kinetic energy when ${WORKED.metal} ($W = ${WORKED.work.toFixed(1)} \\times 10^{-19}\\text{ J}$) meets $${WORKED.hz14.toFixed(1)} \\times 10^{14}\\text{ Hz}$ light`, WORKED)
      },
      prompt: 'How much kinetic energy does the fastest electron leave the sodium plate with?',
      entry: { id: 'ans', label: 'Kinetic energy', unit: '$\\times 10^{-19}\\text{ J}$' },
      widget,
      table: opticsTable({
        pieces: [
          seatedPlate('na', 'Sodium', cell, ASKED.metal),
          lamp('v', 'Violet lamp', cell.slots[1].at, ASKED.nm, { fixed: true, zone: `slot:${cell.slots[1].id}` })
        ],
        fixtures: [cell.fixture, data, plateView(cell, { split: true })],
        ...tall(141, 76),
        zones: { slots: cell.slots }
      }),
      hints: [
        'The plate gives the lamp\'s frequency, Planck\'s constant, and sodium\'s work function.',
        'Compare the energy of one violet photon with sodium\'s work function.',
        'Follow the worked case under the briefing, using this lamp\'s frequency and sodium\'s work function.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the kinetic energy in units of $10^{-19}\\text{ J}$.' };
        if (Math.abs(v - want) <= 0.15) return { ok: true };
        if (v >= photon - 0.15) return { ok: false, msg: 'That is at least the whole energy of one violet photon, with nothing taken off for the work function.' };
        return { ok: false, msg: `One violet photon's energy minus $${ASKED.work.toFixed(1)} \\times 10^{-19}\\text{ J}$ does not come to that.` };
      },
      reward: {
        log: 'Photon energy minus work function is the electron\'s kinetic energy.',
        title: 'Photon Energy and Kinetic Energy',
        body: `One violet photon carries $${photon.toFixed(1)} \\times 10^{-19}\\text{ J}$. Freeing the electron uses $${ASKED.work.toFixed(1)} \\times 10^{-19}\\text{ J}$, leaving $${want.toFixed(1)} \\times 10^{-19}\\text{ J}$ as kinetic energy.`,
        math: photonMath('the kinetic energy of the fastest electron leaving the sodium plate', ASKED),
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
      body: 'Light delivers its energy in photons, and the frequency sets the energy of each one. An electron leaves a metal only when one photon carries more than the metal\'s work function; more photons of too little energy remove nothing.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Energy arrives in fixed amounts. The next bench finds that electrons inside an atom can hold only certain amounts too.'
    },
    {
      heading: 'Next',
      body: 'An excited gas emits light at only a few wavelengths. Next: what its electrons do to make those lines.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by
   direct actions, by drag and by two taps. Plates are put in the holder and back on the rail, dials are set, a reading is
   recorded, a prediction is a token. Nothing here says what the cup counts.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const colour = value => ({ setDial: { fixture: 'cell', dial: 'colour', value } });
const bright = value => ({ setDial: { fixture: 'cell', dial: 'brightness', value } });
/** The setting of the three-plates dial at which `metal` first frees electrons. */
const wakes = metal => firstFreeing(THREE_PLATES, metal, 3);

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [put('na', 'slot:cell.holder'), put('v', 'slot:cell.lamp')],
  [{ predict: 'none' }],
  [put('na', 'slot:cell.holder'), colour(6), bright(1)],
  [{ run: 'cell' }, bright(4), { run: 'cell' }, put('more', 'slot:answer')],
  [
    put('cs', 'slot:cell.holder'), colour(wakes('Cs')), { run: 'cell' }, put('cs', 'rail:0'),
    put('na', 'slot:cell.holder'), colour(wakes('Na')), { run: 'cell' }, put('na', 'rail:1'),
    put('zn', 'slot:cell.holder'), colour(wakes('Zn')), { run: 'cell' }, put('zn', 'rail:2')
  ],
  [{ type: { entry: 'ans', value: '4.0' } }],
  [put('l3', 'slot:lamp'), { setDial: { fixture: 'hit', dial: 'pick', value: 3 } }, { run: 'hit' }],
  [{ type: { entry: 'ans', value: '1.3' } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [put('na', 'slot:cell.holder')],
  [],
  [put('na', 'slot:cell.holder'), colour(6), bright(5)],
  [{ run: 'cell' }, bright(4), { run: 'cell' }, put('both', 'slot:answer')],
  [put('cs', 'rail:2')],
  [{ type: { entry: 'ans', value: '3.0' } }],
  [put('l2', 'slot:lamp'), { setDial: { fixture: 'hit', dial: 'pick', value: 2 } }, { run: 'hit' }],
  [{ type: { entry: 'ans', value: '5' } }]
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
export { planPhotocell, photonJoules, thresholdNm, seated, THREE_PLATES, NEAR_SODIUM, SWEEP, QUEST_KEY, BRIGHTER, H, ASKED_PHOTON, WORKED_PHOTON, ASKED, WORKED };
