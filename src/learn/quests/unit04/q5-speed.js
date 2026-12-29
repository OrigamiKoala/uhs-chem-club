/**
 * q5-speed.js — Bellows, bench five: EFFUSION AND DIFFUSION.
 *
 *   1  PREDICT: which of two chambers empties first
 *   2  TEST: rank four chambers by how soon each runs out                        -> Effusion
 *   3  set a reference chamber to empty at the sample's pace                     -> Matching by effusion rate
 *   4  PREDICT: where two gases let in at the two ends of a tube meet
 *   5  TEST: the race down the tube                                              -> Diffusion
 *   6  when molar mass is 4× larger, how does half-empty time change             -> Graham's law (deriving √M)
 *   7  the molar mass of an unknown gas (O₂, 32 g/mol, worked case first)        -> Using Graham's law
 *   8  four speed snapshots at 300 K ordered from lightest to heaviest particles -> Mass and speed
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { gasTable, rig, tank, pinhole, tube, chip, halfTime, tubeRead, pinholeRead, histCard, speedBins, GASES, front } from '../../table/kits/gas.js';
import { widget, put, dial, cardIn, choiceColumn, predictStage, youPredicted, typed } from './_shared.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\beffusion\b/i, introducedAt: 2 },
  { term: /\bdiffusion\b/i, introducedAt: 5 },
  { term: /\bgraham.?s law\b/i, introducedAt: 6 }
];

/** Pressure, kelvin, the speed screen and the gas laws are plain words here. */
export const BUILDS_ON = ['unit04/q1-knocks', 'unit04/q3-ideal'];

export const KEY_LEAK = 'unit04/q5-speed#leak';
export const KEY_TUBE = 'unit04/q5-speed#tube';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const PIN = 'pin';
const T0 = 300;
/** The seconds a stopwatch can be set to. */
const TIMES = [0, 1, 2, 3, 4, 5, 6];
/** The chambers of stage 2, in the order they stand on the bench (the lightest is not first), and their gases. */
export const CHAMBERS = [['a', 'N2'], ['b', 'H2'], ['c', 'CO2'], ['d', 'He']];
/** The reference chamber's gases and the sample's gas in stage 3. */
export const REFERENCE_GASES = ['Ne', 'Ar', 'Kr', 'Xe'];
export const SAMPLE = 'Kr';
/** Stage 7: the reference gases on its dial and the unknown (O₂, distinct from CH₄ in Stage 6 and not on the dial). */
export const MASS_GASES = ['He', 'Ne', 'Ar', 'Kr'];
export const UNKNOWN = 'O2';
/** The tube: its length in centimeters and the stopwatch's seconds. */
export const TUBE_CM = 100;
const TUBE_TIMES = [0, 15, 30, 45, 60, 75];

export const LEAK_GUESSES = [['he', 'The helium chamber'], ['n2', 'The nitrogen chamber'], ['same', 'They empty at the same time']];
export const TUBE_GUESSES = [['nh3', 'Near the ammonia end'], ['mid', 'Halfway'], ['hcl', 'Near the hydrogen chloride end']];
export const GRAHAM_CARDS = [
  ['4', '4× as long'],
  ['2', '2× as long'],
  ['0.5', 'Half as long']
];

/** Where the ring has formed, as the card that says so: more than a twentieth of the tube from the middle is "nearer an end". */
export function ringCard(ringFromLeft, length = TUBE_CM) {
  return Math.abs(ringFromLeft - length / 2) < length * 0.05 ? 'mid' : ringFromLeft < length / 2 ? 'nh3' : 'hcl';
}

/** Stage 8: four gases at one temperature, shuffled; the snapshots share one height scale so the heavy gas's tall narrow curve is not clipped. */
export const SNAP_T = 300;
export const SNAP_GASES = [['a', 'N2'], ['b', 'Xe'], ['c', 'He'], ['d', 'CO2']];
export const SNAP_REF = Math.max(...SNAP_GASES.map(([, g]) => Math.max(...speedBins(g, SNAP_T, 24, 2400))));

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: KEY_LEAK,
      title: 'Which Gas Leaks First?',
      prompt: 'Predict: Between a helium chamber and a nitrogen chamber that each have a tiny pinhole, which one runs out of gas first?',
      items: LEAK_GUESSES,
      props: [
        tank('prop-he', 'He', { x: 0, y: 0 }, { gas: 'He', n: 1, V: 10, T: T0, noGauge: true, fixed: true }),
        tank('prop-n2', 'N₂', { x: 0, y: 0 }, { gas: 'N2', n: 1, V: 10, T: T0, noGauge: true, fixed: true })
      ],
      hints: [
        'Think about which gas\'s particles move faster at the same temperature: helium (4 g/mol) or nitrogen (28 g/mol).',
        'Faster particles cross the chamber more often, so they reach the tiny hole more frequently.',
        'Ask whether lighter or heavier particles move faster when both gases have the same average kinetic energy.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, you will test four pinhole chambers to see which gas escapes fastest.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'Bench 1 showed that at one temperature, lighter gas particles move faster than heavier ones. Now predict which gas escapes through a tiny pinhole first.',
      parts: [
        { title: 'Vess', body: 'Bench 1 showed that at the same temperature, all gases share the same average kinetic energy, so lighter particles move faster than heavier ones.' },
        { title: 'Vess', body: 'Now imagine poking a tiny pinhole in two chambers at $300\\text{ K}$: one holds helium ($4\\text{ g/mol}$) and the other holds nitrogen ($28\\text{ g/mol}$).' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const p = pinhole(PIN, { x: 58, y: 22 }, {
      chambers: CHAMBERS.map(([id, gas]) => ({ id, gas, label: `CHAMBER ${id.toUpperCase()}` })), times: TIMES, timeStart: 1, w: 108, chamberH: 14, record: false
    });
    return {
      title: 'Pinholes and Escape Speed',
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction on four chambers at $300\\text{ K}$, each opening through a tiny pinhole into a vacuum (empty space with no air outside).',
        parts: [
          { title: 'Vess', body: 'Test your prediction on four chambers at $300\\text{ K}$ holding hydrogen ($\\ce{H2}$), helium ($\\ce{He}$), nitrogen ($\\ce{N2}$), and carbon dioxide ($\\ce{CO2}$). Each has a tiny pinhole opening into a vacuum (empty space with no air outside).' }
        ]
      },
      get prompt() {
        return youPredicted(KEY_LEAK, LEAK_GUESSES, 'Order the four chambers from the one that empties first (left) to last (right).', 'Order the four chambers from the one that empties first (left) to last (right).');
      },
      widget,
      table: gasTable({
        pieces: CHAMBERS.map(([id, gas]) => chip(id, `CHAMBER ${id.toUpperCase()} (${GASES[gas].sym})`, { x: 0, y: 0 })),
        fixtures: [p],
        zones: { rail: { id: 'rail', at: { x: 58, y: 56 }, size: { w: 104, h: 14 }, first: 'Empties first', last: 'Empties last', items: CHAMBERS.map(([id]) => id), start: CHAMBERS.map(([id]) => id) } }
      }, { w: 116, h: 68 }),
      hints: [
        'Turn the Stopwatch dial to watch how much gas remains in each chamber over time.',
        'Compare the percentage remaining in each chamber at 2 s or 4 s.',
        'The chamber with the lowest percentage left is escaping fastest.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all four chambers on the strip.' };
        const gasOf = id => CHAMBERS.find(c => c[0] === id)[1];
        const want = CHAMBERS.map(c => c[0]).sort((x, y) => halfTime(gasOf(x), T0) - halfTime(gasOf(y), T0));
        if (order.join() === want.join()) return { ok: true };
        for (let i = 0; i < order.length - 1; i++) {
          if (halfTime(gasOf(order[i]), T0) > halfTime(gasOf(order[i + 1]), T0)) {
            return { ok: false, msg: `${t.pieces[order[i]].label} empties slower than ${t.pieces[order[i + 1]].label}: swap them.` };
          }
        }
        return { ok: false, msg: 'Two adjacent chambers on the strip are in the wrong order.' };
      },
      get reward() {
        return {
          log: 'The lightest gas emptied fastest.',
          title: 'Effusion',
          body: 'Gas escaping through a tiny hole into a vacuum is called effusion. Lighter particles move faster at the same temperature, so they effuse faster.',
          model: { type: 'bellows-scene', scene: 'leak-race' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const p = pinhole(PIN, { x: 49, y: 28 }, {
      chambers: [{ id: 'a', label: 'REFERENCE', pick: 'ref' }, { id: 'b', gas: SAMPLE, label: 'GAS LEAK', sealed: true }],
      picks: { ref: { gases: REFERENCE_GASES, label: 'Gas', start: 1 } }, times: TIMES, timeStart: 1, showHalf: true, record: false, w: 92, chamberH: 16
    });
    return {
      title: 'Identifying an Unknown Gas',
      briefing: {
        speaker: 'Vess',
        body: 'Because effusion speed depends on molar mass, you can identify an unknown leak by matching its half-empty time to a known reference gas.',
        parts: [
          { title: 'Vess', body: 'Gas escaping through a tiny pinhole into a vacuum is called effusion. Because effusion speed depends on molar mass, matching half-empty time (how long it takes half the gas to escape) against known gases ($\\ce{Ne}$ neon, $\\ce{Ar}$ argon, $\\ce{Kr}$ krypton, $\\ce{Xe}$ xenon) identifies an unknown leak.' }
        ]
      },
      prompt: 'Which reference gas effuses at the same rate as the unknown gas leak?',
      widget,
      table: gasTable({ fixtures: [p] }, { w: 98, h: 60 }),
      hints: [
        'Turn the Gas dial and compare REFERENCE\'s half-empty time with GAS LEAK (6.45 s).',
        'Heavier gases take longer to half-empty, while lighter gases empty faster.',
        'Match the reference gas whose half-empty time equals the gas leak\'s time.'
      ],
      check(state) {
        const t = state.table;
        const r = pinholeRead(t, PIN);
        const ref = r.chambers[0];
        const leak = r.chambers[1];
        if (Math.round(t.fixtures[PIN].dials.ref.value) === 1) return { ok: false, notYet: true, msg: 'Turn the Gas dial to test different gases.' };
        if (ref.gas === leak.gas) return { ok: true };
        return { ok: false, msg: ref.half < leak.half ? `The reference (${ref.half.toFixed(2)} s) empties faster than the gas leak (${leak.half.toFixed(2)} s).` : `The reference (${ref.half.toFixed(2)} s) empties slower than the gas leak (${leak.half.toFixed(2)} s).` };
      },
      reward: {
        log: 'Effusion rate matched to reference gas.',
        title: 'Matching by Effusion Rate',
        body: 'The gas leak effused at the same pace as krypton ($6.45\\text{ s}$), showing it has krypton\'s molar mass ($84\\text{ g/mol}$).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    ...predictStage({
      key: KEY_TUBE,
      title: 'Gas Meeting Point',
      prompt: 'Predict: When ammonia ($\\ce{NH3}$, $17\\text{ g/mol}$) and hydrogen chloride ($\\ce{HCl}$, $36.5\\text{ g/mol}$) enter opposite ends of a tube, where do they meet?',
      items: TUBE_GUESSES,
      props: [
        tank('prop-nh3', 'NH₃', { x: 0, y: 0 }, { gas: 'NH3', n: 1, V: 10, T: T0, noGauge: true, fixed: true }),
        tank('prop-hcl', 'HCl', { x: 0, y: 0 }, { gas: 'HCl', n: 1, V: 10, T: T0, noGauge: true, fixed: true })
      ],
      hints: [
        'Compare the molar masses of $\\ce{NH3}$ (17 g/mol) and $\\ce{HCl}$ (36.5 g/mol) to see which particles move faster.',
        'Both gases start at the same time, so the faster gas travels farther along the tube.',
        'If one gas travels more than halfway down the tube, think about which end their meeting point is closer to.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, you will watch both gases travel down a tube until they meet.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'Unlike effusion into a vacuum, a tube full of air makes gas particles bounce and zig-zag as they spread. When $\\ce{NH3}$ and $\\ce{HCl}$ meet, they form a white ring of $\\ce{NH4Cl}$.',
      parts: [
        { title: 'Vess', body: 'In Stages 2 and 3, gas escaped through a pinhole into empty space. Now the tube is filled with air, so particles keep colliding with air molecules and zig-zagging as they spread.' },
        { title: 'Vess', body: 'When ammonia ($\\ce{NH3}$, $17\\text{ g/mol}$) and hydrogen chloride ($\\ce{HCl}$, $36.5\\text{ g/mol}$) meet inside the tube, they react to form a white solid ring of ammonium chloride ($\\ce{NH4Cl}$).' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const tb = tube('tube', { x: 39, y: 32 }, { ends: ['NH3', 'HCl'], times: TUBE_TIMES, timeStart: 1, length: TUBE_CM, w: 74, lens: true });
    const ch = choiceColumn(TUBE_GUESSES, { x: 96, slotId: 'show', slotLabel: 'Where the ring formed' });
    return {
      title: 'Racing Down a Tube',
      choice: { slot: 'show', options: ['nh3', 'mid', 'hcl'] },
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction by advancing the stopwatch until the two gas fronts meet and the white ring appears.',
        parts: [
          { title: 'Vess', body: 'Test your prediction by advancing the stopwatch until the two gas fronts meet and the white ring appears.' }
        ]
      },
      get prompt() {
        return youPredicted(KEY_TUBE, TUBE_GUESSES, 'Where does the white ring form when ammonia and hydrogen chloride meet in the tube?', 'Where does the white ring form when ammonia and hydrogen chloride meet in the tube?');
      },
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [tb],
        zones: { slots: [ch.slot] }
      }, { w: 116, h: 64 }),
      hints: [
        'Turn the Stopwatch dial to 60 s or 75 s to see where the white ring forms.',
        'Compare the ring\'s position with the 50 cm midpoint of the 100 cm tube.',
        'Check which end ($\\ce{NH3}$ at 0 cm or $\\ce{HCl}$ at 100 cm) the ring is closer to.'
      ],
      check(state) {
        const t = state.table;
        if (!tubeRead(t, 'tube').met) return { ok: false, notYet: true, msg: 'Advance the Stopwatch dial until the two gases meet and form the white ring.' };
        const card = cardIn(t, 'show');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const ring = Math.round(tubeRead(t, 'tube').ringFromLeft);
        const want = ringCard(ring);
        if (card.id === want) return { ok: true };
        return { ok: false, msg: `The white ring formed at ${ring} cm along the ${TUBE_CM} cm tube (ammonia starts at 0 cm, hydrogen chloride at 100 cm).` };
      },
      get reward() {
        return {
          log: 'The reaction ring formed closer to the heavier gas.',
          title: 'Diffusion',
          body: 'One gas spreading through another is diffusion. Lighter ammonia moves faster, so the ring forms closer to the heavier $\\ce{HCl}$ end (at $59\\text{ cm}$).'
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const p = pinhole(PIN, { x: 39, y: 31 }, {
      chambers: [{ id: 'a', gas: 'He', label: 'HELIUM (4 g/mol)', sealed: true }, { id: 'b', label: 'COMPARE GAS', pick: 'ref' }],
      picks: { ref: { gases: ['He', 'CH4', 'Ar', 'Kr'], label: 'Gas', start: 1, withMass: true } }, times: TIMES, timeStart: 1, showHalf: true, record: false, w: 74, chamberH: 15
    });
    const ch = choiceColumn(GRAHAM_CARDS, { x: 96, slotId: 'answer', slotLabel: 'Effect on half-empty time' });
    return {
      title: 'Mass and Escape Time',
      choice: { slot: 'answer', options: ['2', '4', '0.5'] },
      briefing: {
        speaker: 'Vess',
        body: 'At one temperature every gas shares the same average kinetic energy, which depends on mass times speed squared ($m v^2$). Compare helium ($4\\text{ g/mol}$) with heavier gases on the dial.',
        parts: [
          { title: 'Vess', see: 'speed-sqrt', body: 'At one temperature, every gas shares the same average kinetic energy, which depends on mass times speed squared ($m v^2$). So making particles heavier slows them down less than you might guess.' },
          { title: 'Vess', body: 'Test helium ($4\\text{ g/mol}$) against methane ($\\ce{CH4}$, $16\\text{ g/mol}$) and heavier gases on the Gas dial, and compare their half-empty times.' }
        ]
      },
      prompt: 'When molar mass is $4$ times larger (from $4\\text{ g/mol}$ to $16\\text{ g/mol}$), by what factor does the half-empty time multiply?',
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [p],
        zones: { slots: [ch.slot] }
      }, { w: 116, h: 64 }),
      hints: [
        'Turn the Gas dial to Methane, 16 g/mol (4 times helium\'s 4 g/mol).',
        'Compare methane\'s half-empty time (2.82 s) with helium\'s (1.41 s).',
        'Divide methane\'s half-empty time by helium\'s to find the factor.'
      ],
      check(state) {
        const t = state.table;
        if (Math.round(t.fixtures[PIN].dials.ref.value) === 1) return { ok: false, notYet: true, msg: 'Turn the Gas dial to compare helium (4 g/mol) with methane (16 g/mol).' };
        const card = cardIn(t, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === '2') return { ok: true };
        return { ok: false, msg: 'Compare the half-empty times of 16 g/mol (2.82 s) and 4 g/mol (1.41 s) on the pinhole chambers.' };
      },
      reward: {
        log: 'Four times the molar mass doubled the half-empty time.',
        title: 'Graham\'s Law',
        body: 'Half-empty time scales with the square root of molar mass (Graham\'s law): $4$ times the molar mass gives $\\sqrt{4} = 2$ times the half-empty time.',
        math: {
          find: 'why $4\\times$ the molar mass only doubles the half-empty time',
          key: [['M_1, M_2', 'molar masses'], ['v_1, v_2', 'particle speeds'], ['t_1, t_2', 'half-empty times']],
          steps: [
            { tex: 'M_1 v_1^2 = M_2 v_2^2', say: 'At the same temperature, both gases share the same average kinetic energy.' },
            { tex: '\\frac{v_1^2}{v_2^2} = \\hl{\\frac{M_2}{M_1}} = \\hl{\\frac{16}{4}} = 4', say: 'Four times the molar mass makes speed squared one-fourth as large.' },
            { tex: '\\frac{t_2}{t_1} = \\frac{v_1}{v_2} = \\hl{\\sqrt{\\frac{M_2}{M_1}}} = \\hl{\\sqrt{4}} = \\hl{2}', say: 'Taking the square root gives half the speed, so escaping takes twice as long.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const p = pinhole(PIN, { x: 49, y: 28 }, {
      chambers: [{ id: 'a', label: 'REFERENCE', pick: 'ref' }, { id: 'b', gas: UNKNOWN, label: 'UNKNOWN', sealed: true }],
      picks: { ref: { gases: MASS_GASES, label: 'Gas', start: 1, withMass: true } }, times: TIMES, timeStart: 1, showHalf: true, record: false, w: 92, chamberH: 16
    });
    return {
      title: 'Using Graham\'s Law',
      briefing: {
        speaker: 'Vess',
        body: 'Squaring Graham\'s law gives $M_2 = M_1 \\left(\\frac{t_2}{t_1}\\right)^2$. Step through an example below, then find this unknown gas\'s molar mass.',
        parts: [
          { title: 'Vess', body: 'Stage 6 showed Graham\'s law: $\\frac{t_2}{t_1} = \\sqrt{\\frac{M_2}{M_1}}$, where $t_1, M_1$ are the reference gas\'s time and molar mass, and $t_2, M_2$ are the unknown\'s. Squaring both sides gives $M_2 = M_1 \\left(\\frac{t_2}{t_1}\\right)^2$.' },
          { title: 'Vess', body: 'You can also switch the Gas dial to compare the unknown\'s half-empty time between two reference gases and check your answer. Step through an example below.' }
        ],
        worked: {
          find: 'the molar mass of an unknown gas ($3.73\\text{ s}$) compared with helium ($4.0\\text{ g/mol}$, $1.41\\text{ s}$)',
          key: [['t_1, M_1', 'helium: $1.41\\text{ s}$, $4.0\\text{ g/mol}$'], ['t_2', 'unknown: $3.73\\text{ s}$']],
          steps: [
            { tex: '\\frac{t_2}{t_1} = \\frac{3.73\\,\\cancel{\\text{s}}}{1.41\\,\\cancel{\\text{s}}} = \\hl{2.65}', say: 'Find how many times longer the unknown takes to half-empty.' },
            { tex: '\\left(\\frac{t_2}{t_1}\\right)^2 = \\hl{2.65^2} = \\hl{7.0}', say: 'Square the time ratio because time scales with $\\sqrt{M}$.' },
            { tex: 'M_2 = \\hl{4.0\\,\\text{g/mol} \\times 7.0} = \\hl{28\\,\\text{g/mol}}', say: 'Multiply helium\'s molar mass by $7.0$ to find $28\\text{ g/mol}$ ($\\ce{N2}$).' }
          ]
        }
      },
      prompt: 'What is the molar mass of the unknown gas?',
      entry: { id: 'ans', label: 'Molar mass', unit: 'g/mol' },
      widget,
      table: gasTable({
        fixtures: [p]
      }, { w: 98, h: 60 }),
      hints: [
        'Compare the unknown\'s half-empty time (3.98 s) with helium\'s (1.41 s, 4 g/mol).',
        'Find the ratio of the unknown\'s half-empty time to helium\'s, and check that it sits between neon (20 g/mol, 3.16 s) and argon (40 g/mol, 4.45 s).',
        'Square the time ratio and multiply by helium\'s molar mass (4 g/mol) to find the unknown\'s molar mass.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the value in g/mol.' };
        const want = GASES[UNKNOWN].M;
        if (Math.abs(v - want) / want < 0.03) return { ok: true };
        const forgetSquare = GASES.He.M * (halfTime(UNKNOWN, T0) / halfTime('He', T0));
        if (Math.abs(v - forgetSquare) / forgetSquare < 0.08) {
          return { ok: false, msg: 'That value is too low; check whether the time ratio was multiplied directly instead of squared.' };
        }
        return { ok: false, msg: v > want ? 'The unknown gas has a lower value than that.' : 'The unknown gas has a higher value than that.' };
      },
      reward: {
        log: 'Time grew as the square root of molar mass.',
        title: 'Unknown Molar Mass',
        body: 'The unknown took $2.82\\times$ longer than helium, so it is $2.82^2 \\approx 8$ times heavier: $4.0 \\times 8 = 32\\text{ g/mol}$ (oxygen, $\\ce{O2}$).',
        math: {
          find: 'the molar mass of the unknown gas ($3.98\\text{ s}$)',
          key: [['t_1, M_1', 'helium: $1.41\\text{ s}$, $4.0\\text{ g/mol}$'], ['t_2', 'unknown: $3.98\\text{ s}$']],
          steps: [
            { tex: '\\frac{t_2}{t_1} = \\frac{3.98\\,\\cancel{\\text{s}}}{1.41\\,\\cancel{\\text{s}}} = \\hl{2.82}', say: 'Divide the unknown\'s half-empty time by helium\'s.' },
            { tex: '\\left(\\frac{t_2}{t_1}\\right)^2 = \\hl{2.82^2} = \\hl{8.0}', say: 'Square the time ratio to find the molar mass ratio.' },
            { tex: 'M_2 = \\hl{4.0\\,\\text{g/mol} \\times 8.0} = \\hl{32\\,\\text{g/mol}}', say: 'Multiply by helium\'s molar mass: $32\\text{ g/mol}$ is oxygen ($\\ce{O2}$).' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const snap = (id, label, gas) => histCard(id, label, { x: 0, y: 0 }, gas, SNAP_T, SNAP_REF);
    const speedRig = rig('speedRig', { x: 59, y: 21 }, {
      cyls: [{ id: 'a', label: 'Reference', gas: 'He', n: 1, hold: 'V', V: 20, T: SNAP_T }],
      gases: ['He', 'N2', 'CO2', 'Xe'], gasStart: 1, gasWithMass: true,
      vmax: 20, w: 108, h: 36, speedScreen: true, screenRef: SNAP_REF,
      show: { gauge: false, volume: false, temperature: false, amount: false, kelvin: true },
      title: `Reference at ${SNAP_T} K`
    });
    return {
      title: 'Speed Distribution and Mass',
      briefing: {
        speaker: 'Vess',
        body: 'In Bench 1, heating spread one gas\'s speed curve wider to the right. Now keep temperature fixed at $300\\text{ K}$ and change only the gas\'s molar mass.',
        parts: [
          { title: 'Vess', body: 'In Bench 1, heating spread a gas\'s speed curve wider to the right. Now temperature stays fixed at $300\\text{ K}$ and only the gas\'s molar mass changes.' },
          { title: 'Vess', body: 'Use the reference cylinder\'s Gas dial to compare light and heavy gases, then order the four snapshots from lightest to heaviest.' }
        ]
      },
      prompt: `Order the four speed snapshots from lightest particles (left) to heaviest (right), all at $${SNAP_T}\\text{ K}$.`,
      widget,
      table: gasTable({
        pieces: SNAP_GASES.map(([id, gas]) => snap(id, `SNAPSHOT ${id.toUpperCase()}`, gas)),
        fixtures: [speedRig],
        zones: { rail: { id: 'rail', at: { x: 59, y: 55 }, size: { w: 104, h: 20 }, first: 'Lightest', last: 'Heaviest', items: ['a', 'b', 'c', 'd'], start: ['a', 'b', 'c', 'd'] } }
      }, { w: 118, h: 68 }),
      hints: [
        'Turn the Gas dial on the reference cylinder from Helium (4 g/mol) to Xenon (131 g/mol) and watch the speed curve.',
        'Lighter particles move faster at 300 K, so their speed curve spreads wider to the right.',
        'Heavier particles move slower, so their curve sits taller and narrower on the left.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all four snapshots on the strip.' };
        const mass = id => GASES[t.pieces[id].props.gas].M;
        const want = ['a', 'b', 'c', 'd'].sort((x, y) => mass(x) - mass(y));
        if (order.join() === want.join()) return { ok: true };
        for (let i = 0; i < order.length - 1; i++) {
          if (mass(order[i]) > mass(order[i + 1])) {
            return { ok: false, msg: `${t.pieces[order[i]].label} and ${t.pieces[order[i + 1]].label} are in the wrong order on the strip.` };
          }
        }
        return { ok: false, msg: 'Two adjacent snapshots on the strip are in the wrong order.' };
      },
      reward: {
        log: 'At one temperature the heavier gas is slower.',
        title: 'Mass and Speed',
        body: 'At one temperature every gas has the same average kinetic energy, so heavier particles move slower. Their curve sits taller and narrower at low speeds, while a light gas spreads wider toward high speeds.',
        last: true
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'Summary',
      body: 'At the same temperature, lighter gas particles move faster than heavier ones. Because they move faster, they effuse through pinholes into a vacuum and diffuse through other gases more quickly (Graham\'s law).'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('he', 'slot:predict')],
  [dial(PIN, 'time', 3), put('b', 'rail:0'), put('d', 'rail:1'), put('a', 'rail:2'), put('c', 'rail:3')],
  [dial(PIN, 'time', 2), dial(PIN, 'ref', 3)],
  [put('hcl', 'slot:predict')],
  [dial('tube', 'time', 6), { run: 'tube' }, put('hcl', 'slot:show')],
  [dial(PIN, 'ref', 2), put('2', 'slot:answer')],
  [dial(PIN, 'ref', 2), typed('ans', '32')],
  [put('c', 'rail:0'), put('a', 'rail:1'), put('d', 'rail:2'), put('b', 'rail:3')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial(PIN, 'time', 3), put('a', 'rail:0'), put('b', 'rail:1'), put('c', 'rail:2'), put('d', 'rail:3')],
  [dial(PIN, 'ref', 2)],
  [],
  [dial('tube', 'time', 6), { run: 'tube' }, put('mid', 'slot:show')],
  [dial(PIN, 'ref', 2), put('4', 'slot:answer')],
  [dial(PIN, 'ref', 2), typed('ans', '11.3')],
  [put('b', 'rail:0'), put('d', 'rail:1'), put('a', 'rail:2'), put('c', 'rail:3')]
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
export { halfTime, tubeRead, pinholeRead, GASES, front };
