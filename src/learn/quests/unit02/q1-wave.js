/**
 * q1-wave.js — Lanternfall, bench one: LIGHT AS A WAVE.
 *
 * Tallow left the player with electrons on rings at fixed distances and no reason why. Lanternfall is the reason, and it
 * starts with the light itself: the sky over this ice field is the first emission spectrum the player ever sees.
 *
 * The first of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4a), on the optics kit, and reworked on 2026-10-23 around
 * ONE CLICK (`docs/plans/lanternfall-world.md`). The bench is the wave flume's observation shelf on the south shore of the lake, and
 * its table is an optical rail: a lamp put in a screen draws its wave and counts the crests that pass each second, a colour dial tunes
 * it, a pulse is timed between two detectors set a measured distance apart, sources are laid on a rail by frequency.
 *
 * THE CLICK. Most players arrive believing colour is a kind of strength: violet is "more energetic" and so must be faster, or red,
 * the longest wave, must be the one that gets there first. So the quest asks for the guess BEFORE the timer is on the table, and then
 * the timer says that red and violet cross the same gap in the same time. The trade between crest spacing and crests a second
 * (stage 1) is only ever a trade at one speed, and that speed is the thing the pulse measures.
 *
 * THE ORDER (teaching pass, 2026-11-12; the bench before it is `archive/2026-11-11/lanternfall/q1-wave.before.js`):
 *
 *   1  briefing defines wavelength and frequency; both screens' waves cross at one drawn speed -> shorter wavelength, higher frequency
 *   2  PREDICT: which of red and violet travels faster (no timer)
 *   3  TEST: time both lamps over one gap and say which took less time           -> the speed of light
 *   4  five sources read on the ruler by wavelength, ordered by frequency         -> the electromagnetic spectrum
 *   5  worked case in the briefing (one lamp), then the frequency of another lamp whose wave is on the screen
 *
 * The two pulse stages that each asked for a speed worked out in nanoseconds were merged into stage 3, which compares two times.
 *
 * EVERY READING IS `lightdata.js`: the crests that fit the ruler are `planTrace`, the time a pulse takes is `pulseNs`. The kit
 * (`table/kits/optics.js`) only asks what is standing in which slot.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { applyNotes } from '../../table/notes.js';
import { fmtLength } from '../../engine/lightbench.js';
import { planTrace } from '../../engine/lightdata.js';
import {
  opticsTable, plaque, waveScreen, logRuler, pulseRail, lamp, tunedLamp, radiator, detector,
  waveRead, rulerRead, bandRead, pulseRead, seated, pickedUpBy, detectorsOn
} from '../../table/kits/optics.js';

export const meta = { stageCount: 6 };

/** The stage whose card confirms each term. Wavelength, frequency and hertz are defined in stage 1's briefing. */
export const VOCABULARY = [
  { term: /\belectromagnetic spectrum\b/i, introducedAt: 4 },
  { term: /\bspeed of light\b/i, introducedAt: 3 },
  { term: /\bwavelengths?\b/i, introducedAt: 1 },
  { term: /\bfrequenc(?:y|ies)\b/i, introducedAt: 1 }
];

/** Builds on nothing outside Tallow. */
export const BUILDS_ON = [];

const SPEAKER = 'Vess';

/** The key the player's guess is kept under (`engine/predict.js`), and what each guess is called in the prompt. */
const QUEST_KEY = 'unit02/q1-wave';
const GUESS_LABEL = { red: 'Red', violet: 'Violet', same: 'Same speed' };

/** The dial, red end first: turning it up raises the frequency. */
const RED_TO_VIOLET = [700, 650, 600, 550, 500, 450, 400];

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const widget = { type: 'table', label: 'The bench' };

/** A lamp already standing in a screen's holder, fixed there: a reference the player reads and cannot move. */
const seatedLamp = (id, label, screen, nm) => lamp(id, label, screen.slots[0].at, nm, { fixed: true, zone: `slot:${screen.slots[0].id}` });

/** Rate of a wave screen, as a number the check compares. */
const rateOf = (t, id) => { const r = waveRead(t, id); return r && r.kind === 'light' ? r.plan.hz : null; };

/** The five sources of stage 4: the camp's radio mast and oven, two spare lamps, the medic's X-ray tube. Wavelengths in nm. */
const SOURCES = [
  ['radio', 'Radio', 3e9, 'radiator'],
  ['micro', 'Microwave', 1.2e8, 'radiator'],
  ['red', 'Red', 700, 'lamp'],
  ['violet', 'Violet', 400, 'lamp'],
  ['xray', 'X-ray', 0.1, 'radiator']
];
/** Lowest frequency first: the longest wavelength first. */
const BY_FREQUENCY = SOURCES.slice().sort((a, b) => b[2] - a[2]).map(s => s[0]);

/** Stage 3's answer dial: which lamp's light crossed the gap faster. It starts unset. */
const FIRST = ['Not set', 'Red is faster', 'Violet is faster', 'Neither is faster'];

/** Each lamp's last timing on the recorder, by lamp: `{ red: {gap, ns}, violet: {gap, ns} }`. */
function timings(t) {
  const out = {};
  for (const row of t.recorder?.rows || []) {
    const l = String(row.label || '').toLowerCase();
    const who = l.includes('violet') ? 'violet' : l.includes('red') ? 'red' : null;
    if (who) out[who] = { gap: row.x, ns: row.y };
  }
  return out;
}

/** Stage 5 and Stage 6: the lamps on the benches and their worked cases. None sits on stage 1's dial (400–700 in steps of 50). */
const ASKED_NM = 625;
const WORKED_NM = 470;
const ASKED_HZ14 = 6.25;
const WORKED_HZ14 = 4.0;

/**
 * Frequency from a wavelength in nm, one move per line (`ui/math-explainer.js`): the worked case uses the blue lamp, the reward card
 * the orange one. Assumes 300 nm < nm < 3000 nm, so the quotient of the front numbers is below 1 and the answer is $\times 10^{14}$.
 */
function waveMath(find, nm) {
  const front = (nm / 100).toFixed(2);
  const q = 3 / (nm / 100);
  return {
    find,
    key: [['c', 'speed of light, $3.00 \\times 10^8\\text{ m/s}$'], ['\\lambda', 'wavelength in meters'], ['f', 'frequency in hertz ($\\text{Hz}$, waves per second)']],
    steps: [
      { tex: 'f = \\frac{c}{\\lambda}', say: 'Light travels $3.00 \\times 10^8$ meters each second, so dividing by the length of one wave counts how many waves pass each second.' },
      { tex: `${nm}\\text{ nm} = ${nm} \\times 10^{-9}\\text{ m} = \\hl{${front} \\times 10^{-7}\\text{ m}}`, say: `The speed is in meters, so convert: $1\\text{ nm}$ is $10^{-9}\\text{ m}$, and writing ${nm} as ${front} raises the power by 2.` },
      { tex: `f = \\frac{\\hl{3.00 \\times 10^{8}}}{\\hl{${front} \\times 10^{-7}}}`, say: 'Put both numbers in. Meters on top and bottom cancel, leaving waves per second (Hz).' },
      { tex: `f = \\frac{\\hl{3.00}}{\\hl{${front}}} \\times 10^{\\hl{8 - (-7)}}`, say: 'Divide the front numbers, and subtract the powers of ten ($8 - (-7) = 8 + 7 = 15$) because dividing powers means subtracting them.' },
      { tex: `f = \\hl{${q.toFixed(3)}} \\times 10^{\\hl{15}} = \\hl{${(q * 10).toFixed(2)} \\times 10^{14}}\\text{ Hz}`, say: 'Moving the decimal one place right makes the front number 10 times bigger, so the power drops by 1 to keep the value the same.' }
    ]
  };
}

/**
 * Wavelength in nm from a frequency in $\times 10^{14}$ Hz, one move per line (`ui/math-explainer.js`).
 */
function wavelengthMath(find, hz14) {
  const fStr = hz14.toFixed(2);
  const q = 3 / hz14;
  const nm = Math.round(q * 1000);
  return {
    find,
    key: [['c', 'speed of light, $3.00 \\times 10^8\\text{ m/s}$'], ['f', 'frequency in hertz ($\\text{Hz}$)'], ['\\lambda', 'wavelength in meters']],
    steps: [
      { tex: '\\lambda = \\frac{c}{f}', say: 'Rearranging $c = \\lambda f$ puts wavelength alone: divide the speed of light by the frequency.' },
      { tex: `\\lambda = \\frac{\\hl{3.00 \\times 10^{8}\\text{ m/s}}}{\\hl{${fStr} \\times 10^{14}\\text{ s}^{-1}}}`, say: 'Put in both numbers. One hertz is $\\text{s}^{-1}$, so the seconds cancel and meters remain.' },
      { tex: `\\lambda = \\frac{\\hl{3.00}}{\\hl{${fStr}}} \\times 10^{\\hl{8 - 14}} = \\hl{${q.toFixed(3)}} \\times 10^{\\hl{-6}}\\text{ m}`, say: 'Divide the front numbers and subtract the exponents ($8 - 14 = -6$).' },
      { tex: `\\lambda = ${q.toFixed(3)} \\times 10^{-6}\\text{ m} \\times 10^{9}\\text{ nm/m} = \\hl{${q.toFixed(3)} \\times 10^{3}\\text{ nm}}`, say: 'Because $1\\text{ m} = 10^9\\text{ nm}$, multiply by $10^9$ by adding $9$ to the exponent ($-6 + 9 = 3$).' },
      { tex: `\\lambda = \\hl{${nm}\\text{ nm}}`, say: 'Move the decimal three places right to write the wavelength in nanometers.' }
    ]
  };
}

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const a = waveScreen('a', 'Beacon 1', { x: 54, y: 18 }, { size: { w: 100, h: 30 } });
    const l = waveScreen('l', 'Spare lamp', { x: 54, y: 55 }, { settings: RED_TO_VIOLET, start: 4, size: { w: 100, h: 38 } });
    return {
      title: 'Red to Violet',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Waves and Wavelength', body: 'Light travels as a wave. The distance from one crest (the top of a wave) to the next is its wavelength, measured in nanometers ($1\\text{ nm} = 10^{-9}\\text{ m}$, one billionth of a meter).' },
          { title: 'Frequency', see: 'wave-freq', body: 'The number of crests that pass a point each second is the wave\'s frequency, measured in hertz ($\\text{Hz}$, meaning waves per second, also written $\\text{s}^{-1}$). The screens show frequencies in units of $10^{14}\\text{ Hz}$ (hundreds of trillions of waves per second); Beacon 1 is the fixed reference lamp already on the top screen.' }
        ],
        body: 'Light travels as a wave whose crest-to-crest distance is its wavelength (in nanometers, $\\text{nm}$). The number of crests passing each second is its frequency (in hertz, $\\text{Hz}$).'
      },
      prompt: 'Find a color of light that has a higher frequency than Beacon 1\'s green light.',
      widget,
      table: opticsTable({
        bounds: { w: 132, h: 78 },
        layout: 'as-drawn',
        pieces: [
          seatedLamp('ref', 'Beacon 1', a, 500),
          tunedLamp('lamp', 'Spare lamp', { x: 118, y: 55 })
        ],
        fixtures: [a.fixture, l.fixture],
        zones: { slots: [...a.slots, ...l.slots] }
      }),
      hints: [
        'Turn the Color dial on the spare lamp\'s screen and watch its wave.',
        'Compare how far apart the crests are on the two screens, and the two frequencies printed above them.',
        'Watch the right-hand edge of each screen, and see whether crests that are closer together reach it more often or less often.'
      ],
      check(state) {
        const t = state.table;
        const mine = rateOf(t, 'l');
        const ref = rateOf(t, 'a');
        if (mine === null) return { ok: false, notYet: true, msg: 'Put the spare lamp in its mount to light its screen.' };
        if (mine > ref) return { ok: true };
        if (mine === ref) return { ok: false, msg: 'At this setting the spare lamp\'s crests are as far apart as Beacon 1\'s, and the two frequencies are equal.' };
        return { ok: false, msg: 'At this setting the spare lamp\'s crests are further apart than Beacon 1\'s, and fewer of them pass each second.' };
      },
      reward: {
        log: 'Toward violet: shorter wavelength, higher frequency.',
        title: 'Wavelength and Frequency',
        body: 'Toward violet the wavelength gets shorter and the frequency gets higher. The two change in opposite directions.',
        model: { type: 'wave', nm: [700, 400], caption: 'One wave tuned from red to violet and back: as the crests move closer together, more of them pass each second.' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const r = waveScreen('pr', 'Red lamp', { x: 60, y: 19 }, { size: { w: 112, h: 30 } });
    const v = waveScreen('pv', 'Violet lamp', { x: 60, y: 52 }, { size: { w: 112, h: 30 } });
    return {
      title: 'Race Red and Violet',
      // A PREDICT STAGE: the timer is not on the table yet. The guess is made first, here, and comes back with the test.
      predict: true,
      briefing: {
        speaker: SPEAKER,
        body: 'Red light has a longer wavelength, while violet light has a higher frequency. Now both lamps flash at the same instant toward a distant detector.'
      },
      prompt: 'Predict: Does red light travel faster, violet light travel faster, or do both travel at the same speed?',
      widget,
      table: opticsTable({
        bounds: { w: 120, h: 70 },
        layout: 'as-drawn',
        pieces: [
          seatedLamp('pred_red', 'Red lamp', r, 700),
          seatedLamp('pred_violet', 'Violet lamp', v, 400)
        ],
        fixtures: [r.fixture, v.fixture],
        zones: { slots: [...r.slots, ...v.slots] },
        prediction: {
          slot: { id: 'predict', label: 'My prediction', at: { x: 84, y: 18 }, size: { w: 30, h: 14 } },
          tokens: [
            { id: 'red', label: 'Red', at: { x: 52, y: 54 }, r: 7 },
            { id: 'violet', label: 'Violet', at: { x: 76, y: 54 }, r: 7 },
            { id: 'same', label: 'Same speed', at: { x: 100, y: 54 }, r: 7 }
          ]
        }
      }),
      hints: [
        'Read all three predictions before you pick one.',
        'Think about what changed on the screen between red and violet: the wavelength, the frequency, or how fast the wave crossed.',
        'Ask yourself whether packing crests closer together forces a wave to move faster across a room, or whether both waves can share one speed.'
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
        body: 'Next, a pulse timer measures how long light of each color takes to cross the same gap.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const rail = pulseRail('rail', 'Pulse timer', { x: 68, y: 22 }, {
      lamp: true,
      size: { w: 128, h: 40 },
      marks: [{ metres: 0, label: '0 m' }, { metres: 1.5, label: '1.5 m' }, { metres: 3, label: '3.0 m' }, { metres: 4.5, label: '4.5 m' }]
    });
    return {
      title: 'Time a Pulse',
      briefing: {
        speaker: SPEAKER,
        body: 'The pulse timer measures light\'s travel time in nanoseconds ($1\\text{ ns} = 10^{-9}\\text{ s}$, one billionth of a second). Time both lamps over the exact same gap to test your prediction.'
      },
      // The guess comes back here: it is the first thing the player reads about the test.
      get prompt() {
        const guess = recall(QUEST_KEY);
        return guess && GUESS_LABEL[guess]
          ? `You predicted "${GUESS_LABEL[guess]}", so which lamp crosses the gap in less time?`
          : 'Does red or violet light cross the gap in less time, or do they take the same time?';
      },
      widget,
      table: opticsTable({
        bounds: { w: 136, h: 80 },
        layout: 'as-drawn',
        pieces: [
          detector('d1', 'Detector 1', { x: 16, y: 51 }),
          detector('d2', 'Detector 2', { x: 39, y: 51 }),
          lamp('red', 'Red lamp', { x: 16, y: 69 }, 700),
          lamp('violet', 'Violet lamp', { x: 39, y: 69 }, 400)
        ],
        fixtures: [rail.fixture, {
          id: 'first', kind: 'marker', label: 'Result', at: { x: 77, y: 61 }, size: { w: 42, h: 22 }, noRun: true,
          dials: { n: { min: 1, max: FIRST.length, step: 1, value: 1, label: 'Result', labels: FIRST } }, props: {}
        }],
        zones: { slots: rail.slots },
        recorder: { at: { x: 117, y: 61 }, size: { w: 26, h: 22 }, xLabel: 'Gap', xUnit: 'm', yLabel: 'Time', yUnit: 'ns' }
      }),
      hints: [
        'Stand a lamp in the lamp mount and a detector on each of two marks, then press "Fire Pulse" to send one short flash of light.',
        'Compare the pulse times of the two lamps over the same gap, on the timer or on the paper strip.',
        'A lamp whose light traveled faster would show a shorter pulse time over the same gap.'
      ],
      check(state) {
        const t = state.table;
        const got = timings(t);
        if (!got.red || !got.violet) return { ok: false, notYet: true, msg: 'Time a pulse from each of the two lamps first.' };
        if (got.red.gap !== got.violet.gap) return { ok: false, notYet: true, msg: `The red lamp was timed over ${got.red.gap.toFixed(1)} m, while the violet lamp was timed over ${got.violet.gap.toFixed(1)} m. Time both over the same gap.` };
        const pick = FIRST[t.fixtures.first.dials.n.value - 1];
        if (pick === 'Not set') return { ok: false, notYet: true, msg: 'Set the dial to your answer.' };
        if (pick === 'Neither is faster') return { ok: true };
        return { ok: false, msg: `Over ${got.red.gap.toFixed(1)} m the timer read ${got.red.ns.toFixed(1)} ns for the red lamp and ${got.violet.ns.toFixed(1)} ns for the violet lamp.` };
      },
      get reward() {
        const guess = recall(QUEST_KEY);
        const verdict = !guess || !GUESS_LABEL[guess] ? '' : guess === 'same' ? 'Your prediction held. ' : 'The timer did not agree with your prediction. ';
        return {
          log: 'Red and violet crossed the same gap in the same time.',
          title: 'The Speed of Light',
          body: `${verdict}Red and violet cross the gap in the same time. In empty space (and to three digits in air), all light travels at $3.00 \\times 10^8\\text{ m/s}$, the speed of light.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const ruler = logRuler('ruler', 'Ruler', { x: 67, y: 24 }, { size: { w: 126, h: 40 } });
    const source = ([id, label, nm, kind]) => (kind === 'lamp' ? lamp(id, label, { x: 20, y: 60 }, nm) : radiator(id, label, { x: 20, y: 60 }, nm));
    const rail = { id: 'rail', at: { x: 67, y: 61 }, size: { w: 126, h: 16 }, first: 'Lowest frequency', last: 'Highest frequency', items: ['xray', 'red', 'radio', 'violet', 'micro'], start: ['xray', 'red', 'radio', 'violet', 'micro'] };
    return {
      title: 'One Scale',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'One Spectrum', body: 'Every wave from radio waves to microwaves to X-rays travels at the speed of light, just like visible light. Together, the whole range of wavelengths is called the electromagnetic spectrum.' },
          { title: 'Reading the Ruler', body: 'At one fixed speed, a longer wavelength always means a lower frequency. The ruler jumps by factors of 1,000: $1\\text{ }\\mu\\text{m}$ (micrometer) $= 1{,}000\\text{ nm}$, $1\\text{ mm}$ (millimeter) $= 1{,}000\\text{ }\\mu\\text{m}$, and $1\\text{ m} = 1{,}000\\text{ mm}$.' }
        ],
        body: 'Radio waves, microwaves, and X-rays are the same kind of wave as visible light, and all travel at the speed of light. The whole range of wavelengths is called the electromagnetic spectrum.'
      },
      prompt: 'What is the order of the five sources from the lowest frequency to the highest?',
      widget,
      table: opticsTable({
        bounds: { w: 134, h: 76 },
        pieces: SOURCES.map(source),
        fixtures: [ruler.fixture],
        zones: { slots: ruler.slots, rail }
      }),
      hints: [
        'Drag each source into the ruler\'s mount to read its wavelength, then put it back on the rail.',
        'Compare the five wavelengths: the ruler reads wavelength, and the rail asks for frequency.',
        'The waves from all five travel at the speed of light, so think what a long wavelength means for how many crests pass each second.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < SOURCES.length) return { ok: false, notYet: true, msg: 'Put all five sources back on the rail.' };
        if (order.join() === BY_FREQUENCY.join()) return { ok: true };
        const nm = id => t.pieces[id].props.nm;
        for (let k = 0; k < order.length - 1; k++) {
          if (nm(order[k]) < nm(order[k + 1])) {
            return { ok: false, msg: `${t.pieces[order[k]].label} stands left of ${t.pieces[order[k + 1]].label}, and the ruler gives it the shorter wavelength of the two.` };
          }
        }
        return { ok: false, msg: 'The rail does not agree with the wavelengths on the ruler.' };
      },
      reward: {
        log: 'Radio, oven, red, violet, X-ray: one scale.',
        title: 'The Electromagnetic Spectrum',
        body: 'The longest wavelength has the lowest frequency. The eye sees only one small part of the electromagnetic spectrum, from about 700 nm to 400 nm.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const screen = waveScreen('s', 'Orange lamp', { x: 56, y: 20 }, { rate: false, size: { w: 104, h: 36 } });
    const plate = plaque('plate', 'For this lamp', { x: 56, y: 53 }, [
      `Wavelength: ${ASKED_NM} nm`,
      `$= ${(ASKED_NM / 100).toFixed(2)} \\times 10^{-7}\\text{ m}$`,
      'Speed of light: $3.00 \\times 10^8\\text{ m/s}$'
    ], { w: 104, h: 26 });
    const want = 3e8 / (ASKED_NM * 1e-9) / 1e14;
    const worked = 3e8 / (WORKED_NM * 1e-9) / 1e14;
    return {
      title: 'Wavelength to Frequency',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Powers of Ten', see: 'sci-notation', body: 'The speed of light is $c = 3.00 \\times 10^8\\text{ m/s}$ ($300{,}000{,}000\\text{ m/s}$). A negative power moves the decimal left, so $1\\text{ nm} = 10^{-9}\\text{ m}$ and $470\\text{ nm} = 4.70 \\times 10^{-7}\\text{ m}$.' },
          { title: 'Frequency From Wavelength', body: 'Because speed stays fixed (stages 3 and 4), wavelength ($\\lambda$, lambda) times frequency ($f$) always equals $c$: $c = \\lambda f$. Dividing $c$ by wavelength in meters gives $f = \\frac{c}{\\lambda}$.' }
        ],
        body: 'Speed, wavelength, and frequency link through $c = \\lambda f$. Dividing the speed of light ($3.00 \\times 10^8\\text{ m/s}$) by wavelength in meters gives frequency in hertz: $f = \\frac{c}{\\lambda}$.',
        worked: waveMath(`how many waves of a blue lamp's ${WORKED_NM} nm light pass each second`, WORKED_NM)
      },
      prompt: 'What is the frequency of the orange lamp\'s light?',
      entry: { id: 'ans', label: 'Frequency', unit: '$\\times 10^{14}\\text{ Hz}$' },
      widget,
      table: opticsTable({
        bounds: { w: 112, h: 72 },
        layout: 'as-drawn',
        pieces: [seatedLamp('orange', 'Orange lamp', screen, ASKED_NM)],
        fixtures: [screen.fixture, plate],
        zones: { slots: screen.slots }
      }),
      hints: [
        'The screen draws the orange lamp\'s wave, and the plate gives its wavelength in meters.',
        'Compare this wavelength with the blue lamp\'s in the briefing to judge whether the frequency is higher or lower.',
        'Follow the worked case under the briefing, using the orange lamp\'s wavelength in place of the blue lamp\'s.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the frequency in units of $10^{14}\\text{ Hz}$.' };
        if (Math.abs(v - want) / want < 0.03) return { ok: true };
        if (v >= worked) return { ok: false, msg: `The orange lamp's wavelength is longer than the blue lamp's, and the blue lamp's frequency is $${worked.toFixed(2)} \\times 10^{14}\\text{ Hz}$.` };
        return { ok: false, msg: `That frequency times $${(ASKED_NM / 100).toFixed(2)} \\times 10^{-7}\\text{ m}$ does not give $3.00 \\times 10^8\\text{ m/s}$.` };
      },
      reward: {
        log: 'Speed of light divided by wavelength gives frequency.',
        title: 'Speed, Wavelength and Frequency',
        body: `The orange lamp's frequency is $${want.toFixed(2)} \\times 10^{14}\\text{ Hz}$, lower than the blue lamp's. For every color, $\\lambda \\times f = c$.`,
        math: waveMath(`how many waves of the orange lamp's ${ASKED_NM} nm light pass each second`, ASKED_NM)
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const askedNm = Math.round((3e8 / (ASKED_HZ14 * 1e14)) * 1e9);
    const workedNm = Math.round((3e8 / (WORKED_HZ14 * 1e14)) * 1e9);
    const screen = waveScreen('s', 'Blue-green lamp', { x: 56, y: 20 }, { rate: true, showNm: false, size: { w: 104, h: 36 } });
    const plate = plaque('plate', 'For this lamp', { x: 56, y: 53 }, [
      `Frequency: $${ASKED_HZ14.toFixed(2)} \\times 10^{14}\\text{ Hz}$`,
      'Speed of light: $c = 3.00 \\times 10^8\\text{ m/s}$',
      'Conversion: $1\\text{ m} = 10^9\\text{ nm}$'
    ], { w: 104, h: 26 });
    return {
      title: 'Frequency to Wavelength',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Reversing the Equation', body: 'On the last stage you divided $c$ by wavelength to find frequency. Turning $c = \\lambda f$ around lets you divide $c$ by frequency to find wavelength: $\\lambda = \\frac{c}{f}$.' }
        ],
        body: 'Turning $c = \\lambda f$ around gives $\\lambda = \\frac{c}{f}$. Convert the result from meters to nanometers by multiplying by $10^9$.',
        worked: wavelengthMath(`the wavelength in nm of a deep red lamp with frequency $${WORKED_HZ14.toFixed(2)} \\times 10^{14}\\text{ Hz}$`, WORKED_HZ14)
      },
      prompt: 'What is the wavelength of the blue-green lamp\'s light in nanometers?',
      entry: { id: 'ans', label: 'Wavelength', unit: 'nm' },
      widget,
      table: opticsTable({
        bounds: { w: 112, h: 72 },
        layout: 'as-drawn',
        pieces: [seatedLamp('cyan', 'Blue-green lamp', screen, askedNm)],
        fixtures: [screen.fixture, plate],
        zones: { slots: screen.slots }
      }),
      hints: [
        'The screen shows the blue-green lamp\'s wave and frequency, while the plate lists $c$ and the meter-to-nanometer conversion.',
        'Compare this frequency with the deep red lamp\'s frequency in the briefing to judge whether its wavelength is shorter or longer.',
        'Follow the worked case under the briefing, using this lamp\'s frequency in place of the deep red lamp\'s.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the wavelength in nanometers.' };
        if (Math.abs(v - askedNm) / askedNm < 0.03) return { ok: true };
        if (v < 1) return { ok: false, msg: 'That value is smaller than $1\\text{ nm}$, which is in meters rather than nanometers.' };
        if (v >= workedNm - 20) return { ok: false, msg: `This lamp has a higher frequency than the deep red lamp, whose wavelength is $${workedNm}\\text{ nm}$.` };
        return { ok: false, msg: `A wavelength of $${v}\\text{ nm}$ times $${ASKED_HZ14.toFixed(2)} \\times 10^{14}\\text{ Hz}$ does not give $3.00 \\times 10^8\\text{ m/s}$.` };
      },
      reward: {
        log: 'Speed of light divided by frequency gives wavelength.',
        title: 'Frequency to Wavelength',
        body: `The blue-green lamp's wavelength is $${askedNm}\\text{ nm}$, shorter than the deep red lamp's $${workedNm}\\text{ nm}$ because its frequency is higher.`,
        math: wavelengthMath(`the wavelength in nm of the blue-green lamp with frequency $${ASKED_HZ14.toFixed(2)} \\times 10^{14}\\text{ Hz}$`, ASKED_HZ14),
        last: true
      }
    };
  })()
];

/** Reference note printed on the plate (`table/notes.js` places each block clear of everything else on the table). */
const NOTES = {};
applyNotes(STAGES, NOTES);

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Light is a wave with a wavelength and a frequency. All light travels at $3.00 \\times 10^8$ meters per second, so a shorter wavelength always means a higher frequency.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'A radio mast, a lamp and an X-ray tube can now be compared on one scale, the electromagnetic spectrum. The rest of this world is measured on that scale.'
    },
    {
      heading: 'Next',
      body: 'Next: why a bright red lamp cannot remove an electron from a metal when faint violet light can.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by
   direct actions, by drag and by two taps. Lamps are put in holders and on the rail, dials are set, a pulse is fired.
   Nothing here says what a screen reads.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const colour = (fixture, value) => ({ setDial: { fixture, dial: 'colour', value } });
const typed = (id, value) => ({ type: { entry: id, value: String(value) } });
const answer = (fixture, value) => ({ setDial: { fixture, dial: 'n', value } });
/** Both lamps timed over the gap between two marks. */
const timeBoth = (m) => [put('d1', 'slot:rail.m0'), put('d2', `slot:rail.m${m}`), put('red', 'slot:rail.lamp'), { run: 'rail' }, put('violet', 'slot:rail.lamp'), { run: 'rail' }];

/** The bench state that solves each stage, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [put('lamp', 'slot:l.lamp'), colour('l', 6)],
  [{ predict: 'same' }],
  [...timeBoth(3), answer('first', FIRST.indexOf('Neither is faster') + 1)],
  [put('radio', 'rail:0'), put('micro', 'rail:1'), put('red', 'rail:2'), put('violet', 'rail:3'), put('xray', 'rail:4')],
  [typed('ans', '4.8')],
  [typed('ans', '480')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [put('lamp', 'slot:l.lamp'), colour('l', 2)],
  [],
  [...timeBoth(2), answer('first', FIRST.indexOf('Violet is faster') + 1)],
  [put('violet', 'rail:0')],
  [typed('ans', '6.9')],
  [typed('ans', '750')]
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
export { planTrace, fmtLength, rulerRead, bandRead, pulseRead, pickedUpBy, detectorsOn, seated, SOURCES, BY_FREQUENCY, QUEST_KEY, FIRST, ASKED_NM, WORKED_NM, ASKED_HZ14, WORKED_HZ14, timings };
