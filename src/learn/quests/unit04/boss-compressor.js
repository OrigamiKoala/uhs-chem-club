/**
 * boss-compressor.js — Learn world 4 elite: THE COMPRESSOR.
 *
 *   1  the intake   set a piston AND a heater so the pressure reads six times the plaque (benches 1–2, hidden meter)
 *   2  the blend    open tanks until nitrogen is 75 kPa of a 125 kPa total               (bench 4: partial pressures)
 *   3  the tanks    the mass of helium in a sealed tank in atm, L, and °C                (bench 3: ideal gas law + molar mass)
 *   4  the cold box warm cramped NH₃ from 300 K to 2000 K to explain the crossover       (bench 6: real-gas crossover)
 *   5  the seals    set a reference chamber to leak at SEAL B's pace (effusion recapped) (bench 5: effusion)
 *
 * Clearing it files the Case File clue `clue_bellows_warm`. The boss pays no XP: the main story never does.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { applyNotes } from '../../table/notes.js';
import {
  gasTable, rig, tank, pinhole, commonTank, commonRead, partialOf, plaqueFixture, cylRead, tankRead, tankMoles, pinholeRead, pressureIdeal, sig, toKelvin, GASES
} from '../../table/kits/gas.js';
import { widget, put, dial, cardIn, choiceColumn, typed } from './_shared.js';
import { session } from '../../../session.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = ['unit04/q1-knocks', 'unit04/q2-laws', 'unit04/q3-ideal', 'unit04/q4-mixtures', 'unit04/q5-speed', 'unit04/q6-real'];

const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The compressor, as every phase's foe: one body, watching the table. It reads no probe, it only observes. */
const COMPRESSOR_FOE = [{ id: 'compressor', label: 'The Compressor' }];

const RIG = 'rig';
const PIN = 'pin';
const CT = 'ct';
const VALVES = `${CT}.valves`;
const T0 = 300;

/** Phase 1: the intake's cylinder (starts at 20 L and 27 °C), and the factor the pressure must climb. Only one pair makes six. */
const INTAKE_VOLUMES = [5, 10, 20, 40];
const INTAKE_START = 3;
const INTAKE_TEMPS = [27, 77, 127, 177, 327];
export const INTAKE_FACTOR = 6;
/** Phase 2: four tanks of 100 L at 300 K. Nitrogen must contribute 75 kPa of a 125 kPa total pressure. */
export const BLEND = [['a', 'N2', 1.8], ['b', 'N2', 1.2], ['c', 'He', 2.0], ['d', 'Ar', 1.0]];
export const BLEND_V = 100;
export const BLEND_WANT = { N2: 75, total: 125, tol: 1 };
/** Phase 3: the mass of gas in a tank from its plate (atmospheres, liters, degrees C). */
export const WEIGH = { gas: 'He', P: 2.0, V: 10, TC: 27 };
export const R_ATM = 0.0821;
export const WEIGH_CARDS = [['a', '3.2 g', 3.2], ['b', '36 g', 36], ['c', '0.81 g', 0.81], ['d', '6.5 g', 6.5]];
/** Phase 4: ammonia in a small volume, and the heater's settings (kelvin): crosses from below ideal to above it. */
export const COLD_V = 0.5;
export const COLD_TEMPS = [300, 600, 900, 1200, 2000];
export const COLD_CARDS = [
  ['hot_vol', 'Fast particles outrun attractions, so particle volume dominates'],
  ['hot_attr', 'Heating makes attractions between particles stronger'],
  ['hot_size', 'Heating makes each ammonia molecule expand larger']
];
/** Phase 5: the unmarked seal's gas, and the gases the reference can be set to. */
export const SEAL = 'Xe';
export const SEAL_GASES = ['Ne', 'Ar', 'Kr', 'Xe'];

/** The grams of gas in phase 3's tank: moles from the gas law in atmospheres and kelvin, times the molar mass. */
export function weighGrams(w = WEIGH) {
  return ((w.P * w.V) / (R_ATM * (w.TC + 273.15))) * GASES[w.gas].M;
}

const cyl = (id, label, gas, extra = {}) => ({ id, label, gas, n: 1, T: T0, V: 20, hold: 'dial', ...extra });

/** The reward card of each phase: the idea just worked out, confirmed. */
const STAGE_REWARDS = [
  {
    reward: {
      log: 'Intake pressure set.',
      title: 'Combined Gas Law',
      body: 'Volume and kelvin factors multiply: a quarter of the volume gives $4\\times$ pressure, and $450\\text{ K}$ over $300\\text{ K}$ gives $1.5\\times$, totaling $6\\times$.',
      math: {
        find: 'why $5\\text{ L}$ and $177\\,^\\circ\\text{C}$ give $6\\times$ the starting pressure',
        key: [['V_1, V_2', '$20\\text{ L} \\to 5\\text{ L}$'], ['T_1, T_2', '$27\\,^\\circ\\text{C} \\to 177\\,^\\circ\\text{C}$']],
        steps: [
          { tex: 'T_1 = 27 + 273 = \\hl{300\\,\\text{K}}, \\quad T_2 = 177 + 273 = \\hl{450\\,\\text{K}}', say: 'Convert both Celsius readings to kelvin.' },
          { tex: '\\frac{P_2}{P_1} = \\hl{\\frac{20\\,\\cancel{\\text{L}}}{5\\,\\cancel{\\text{L}}}} \\times \\hl{\\frac{450\\,\\cancel{\\text{K}}}{300\\,\\cancel{\\text{K}}}}', say: 'Multiply the volume factor and the kelvin temperature factor.' },
          { tex: '\\frac{P_2}{P_1} = \\hl{4 \\times 1.5} = \\hl{6}', say: 'Together the two changes multiply pressure by $6$.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'Blend pressures set.',
      title: 'Partial Pressures',
      body: 'Each gas adds pressure according to its moles. Nitrogen\'s $3.0\\text{ mol}$ out of $5.0\\text{ mol}$ gives a mole fraction of $0.60$, or $75\\text{ kPa}$ of the $125\\text{ kPa}$ total.',
      math: {
        find: 'nitrogen\'s partial pressure in Tanks A, B, and C',
        key: [['n_{\\ce{N2}}', 'Tanks A + B'], ['n_{\\text{total}}', 'Tanks A + B + C']],
        steps: [
          { tex: 'n_{\\ce{N2}} = 1.8 + 1.2 = \\hl{3.0\\,\\text{mol}}', say: 'Add the moles from the two nitrogen tanks.' },
          { tex: 'n_{\\text{total}} = 3.0 + 2.0 = \\hl{5.0\\,\\text{mol}}', say: 'Add the $2.0\\text{ mol}$ of helium in Tank C.' },
          { tex: 'P_{\\ce{N2}} = \\hl{\\frac{3.0}{5.0}} \\times 125\\,\\text{kPa} = \\hl{75\\,\\text{kPa}}', say: 'Multiply nitrogen\'s mole fraction ($0.60$) by the total pressure.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'Tank mass calculated.',
      title: 'Mass From the Gas Law',
      body: 'Using $300\\text{ K}$ (not $27\\,^\\circ\\text{C}$), $n = \\frac{2.0 \\times 10}{0.0821 \\times 300} = 0.81\\text{ mol}$. Multiplying by $4.0\\text{ g/mol}$ gives about $3.2\\text{ g}$.',
      math: {
        find: 'the mass of helium in the sealed tank',
        key: [['P, V', '$2.00\\text{ atm}$, $10.0\\text{ L}$'], ['M', 'helium, $4.0\\text{ g/mol}$']],
        steps: [
          { tex: 'T = 27 + 273 = \\hl{300\\,\\text{K}}', say: 'Convert Celsius to kelvin first.' },
          { tex: 'n = \\frac{\\hl{2.00\\,\\cancel{\\text{atm}} \\times 10.0\\,\\cancel{\\text{L}}}}{\\hl{0.0821\\,\\frac{\\cancel{\\text{L}}\\cdot\\cancel{\\text{atm}}}{\\text{mol}\\cdot\\cancel{\\text{K}}} \\times 300\\,\\cancel{\\text{K}}}} = \\hl{0.81\\,\\text{mol}}', say: 'Solve $PV = nRT$ for moles using $R$ in atmospheres.' },
          { tex: 'm = \\hl{0.81\\,\\cancel{\\text{mol}} \\times 4.0\\,\\frac{\\text{g}}{\\cancel{\\text{mol}}}} = \\hl{3.2\\,\\text{g}}', say: 'Multiply moles by helium\'s molar mass to get grams.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'Crossover explained.',
      title: 'Real Gas Crossover',
      body: 'Cold ammonia reads below the ideal gas law because slow particles feel strong attractions. At $2000\\text{ K}$ they move too fast for attractions to matter, so particle volume dominates above the law.'
    }
  },
  {
    reward: {
      log: 'Seal leak identified.',
      title: 'Effusion Match',
      body: 'Gases that effuse at the same rate have the same molar mass. The $8.07\\text{ s}$ half-empty time matches xenon.',
      last: true
    }
  }
];

/* ------------------------------------------------------------------
   THE FIVE PHASES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const r = rig(RIG, { x: 38, y: 32 }, {
      cyls: [cyl('a', 'INTAKE', 'N2')], volumes: INTAKE_VOLUMES, volumeStart: INTAKE_START, temps: INTAKE_TEMPS, tempList: 'C', tempStart: 1, vmax: 40, w: 72, h: 56,
      show: { gauge: false, amount: false }
    });
    const began = sig(pressureIdeal(1, toKelvin(INTAKE_TEMPS[0], 'C'), INTAKE_VOLUMES[INTAKE_START - 1]), 3);
    return {
      id: 'phase1',
      title: 'Phase 1 · The Intake',
      briefing: {
        speaker: SPEAKER,
        body: 'Use the gas laws to balance the Compressor\'s five stages. Here the pressure meter is hidden, so use how volume and kelvin temperature each multiply the pressure to set the dials.'
      },
      prompt: `Which Piston and Heater settings make the pressure six times the starting ${began} kPa?`,
      widget,
      table: gasTable({ fixtures: [r, plaqueFixture('began', 'The pressure began at', { x: 95, y: 42 }, [`${began} kPa`], { w: 36 })] }, { w: 116, h: 64 }),
      foes: COMPRESSOR_FOE,
      encounter: {
        species: 'the compressor',
        act: 'Set Intake',
        intent: 'The compressor cycles at a steady stroke over its intake.'
      },
      hints: [
        'The cylinder starts at 20 L and 27 °C (300 K).',
        'Find how much shrinking the volume multiplies pressure, and how much raising kelvin temperature multiplies it.',
        'When volume shrinks and kelvin temperature rises, their two pressure factors multiply to 6.'
      ],
      check(state) {
        const t = state.table;
        const start = pressureIdeal(1, toKelvin(INTAKE_TEMPS[0], 'C'), INTAKE_VOLUMES[INTAKE_START - 1]);
        const k = cylRead(t, RIG, 0).P / start;
        if (Math.abs(k - 1) < 1e-6) return { ok: false, notYet: true, msg: 'The dials haven\'t changed.' };
        if (Math.abs(k / INTAKE_FACTOR - 1) < 0.01) return { ok: true };
        return { ok: false, msg: k < INTAKE_FACTOR ? `With these settings the pressure is ${k.toFixed(1)} times the starting ${began} kPa, less than six times.` : `With these settings the pressure is ${k.toFixed(1)} times the starting ${began} kPa, more than six times.` };
      },
      ...STAGE_REWARDS[0]
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const ct = commonTank(CT, { x: 38, y: 32 }, { V: BLEND_V, T: T0, of: VALVES, show: { partials: true, share: true, volume: false, temperature: false }, words: 3, w: 72, tankH: 46 });
    const at = [[84, 34], [102, 34], [84, 52], [102, 52]];
    return {
      id: 'phase2',
      title: 'Phase 2 · The Blend',
      briefing: {
        speaker: SPEAKER,
        body: 'In Bench 4, each gas added pressure in proportion to its moles. Open the right mix of tanks (here $\\ce{Ar}$ is argon) so nitrogen\'s partial pressure and the total pressure both hit their targets.'
      },
      prompt: 'Open tanks into the common tank until nitrogen\'s partial pressure is $75\\text{ kPa}$ and total pressure is $125\\text{ kPa}$.',
      widget,
      table: gasTable({
        pieces: BLEND.map(([id, gas, n], i) => tank(id, `TANK ${id.toUpperCase()}`, { x: at[i][0], y: at[i][1] }, { gas, n, V: BLEND_V, T: T0, showAmount: true, noGauge: true, plate: false })),
        fixtures: [ct.fixture],
        zones: { trays: [ct.tray] }
      }, { w: 116, h: 64 }),
      foes: COMPRESSOR_FOE,
      encounter: {
        species: 'the compressor',
        act: 'Open Tanks',
        intent: 'The compressor keeps its blending tanks shut.'
      },
      hints: [
        'Drag tanks into the glass common tank to add them, or drag them back out.',
        'Watch both nitrogen\'s partial pressure and the total pressure after each tank.',
        'Every tank raises the total pressure, while only nitrogen tanks raise nitrogen\'s partial pressure.'
      ],
      check(state) {
        const t = state.table;
        const rd = commonRead(t, CT);
        if (!rd.tanks.length) return { ok: false, notYet: true, msg: 'Open a tank into the common tank first.' };
        const n2 = partialOf(rd, 'N2');
        const w = BLEND_WANT;
        if (Math.abs(n2 - w.N2) <= w.tol && Math.abs(rd.P - w.total) <= w.tol) return { ok: true };
        if (Math.abs(n2 - w.N2) > w.tol) return { ok: false, msg: n2 < w.N2 ? 'Nitrogen\'s partial pressure is below the target.' : 'Nitrogen\'s partial pressure is above the target.' };
        return { ok: false, msg: rd.P < w.total ? 'The total pressure is below the target.' : 'The total pressure is above the target.' };
      },
      ...STAGE_REWARDS[1]
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const w = WEIGH;
    const nW = (w.P * 101.325 * w.V) / (8.314462618 * (w.TC + 273.15));
    const tankRig = rig('tank', { x: 40, y: 26 }, {
      cyls: [{ id: 'a', label: 'Sealed tank', gas: w.gas, n: nW, hold: 'V', V: w.V, T: w.TC + 273.15, sealed: true }],
      vmax: 20, w: 76, h: 42, units: 'atm',
      title: `Sealed tank · helium (${GASES[w.gas].M.toFixed(1)} g/mol)`,
      show: { amount: false, temperature: true, gauge: true, volume: true }
    });
    return {
      id: 'phase3',
      title: 'Phase 3 · The Tanks',
      briefing: {
        speaker: SPEAKER,
        body: 'Remember $R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$ and $\\text{K} = {}^\\circ\\text{C} + 273$. Use $n = \\frac{PV}{RT}$ to find moles of helium, then multiply by its molar mass ($4.0\\text{ g/mol}$) for grams.'
      },
      prompt: 'What is the mass of helium gas in the sealed tank?',
      entry: { id: 'ans', label: 'Mass of gas', unit: 'g' },
      widget,
      table: gasTable({
        fixtures: [tankRig]
      }, { w: 104, h: 60 }),
      foes: COMPRESSOR_FOE,
      encounter: {
        species: 'the compressor',
        act: 'Find Mass',
        intent: 'The compressor seals the tank and locks its dial.'
      },
      hints: [
        'Read the pressure (2.00 atm), volume (10 L), and temperature (27 °C = 300 K) on the tank.',
        'Use $n = \\frac{PV}{RT}$ with $R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$ to find the moles of helium.',
        'Multiply the moles by helium\'s molar mass (4.0 g/mol) to get grams.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the value in g.' };
        const want = weighGrams();
        if (Math.abs(v - want) / want < 0.04) return { ok: true };
        const moles = (WEIGH.P * WEIGH.V) / (R_ATM * (WEIGH.TC + 273.15));
        if (Math.abs(v - moles) / moles < 0.1) {
          return { ok: false, msg: `${v} is the value in mol, not g.` };
        }
        const celsiusSlip = moles * ((WEIGH.TC + 273.15) / WEIGH.TC) * GASES[WEIGH.gas].M;
        if (Math.abs(v - celsiusSlip) / celsiusSlip < 0.15) {
          return { ok: false, msg: 'That value is about eleven times too large; check the temperature unit used with R.' };
        }
        return { ok: false, msg: v > want ? 'The tank holds less gas than that.' : 'The tank holds more gas than that.' };
      },
      ...STAGE_REWARDS[2]
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const r = rig(RIG, { x: 42, y: 41 }, {
      cyls: [cyl('a', 'CYLINDER', 'NH3', { V: COLD_V, hold: 'V', vdw: true })], temps: COLD_TEMPS, tempList: 'K', tempStart: 1, vmax: 24.6, w: 78, h: 60, trueSize: true, attractions: true,
      title: `Cylinder  ${GASES.NH3.sym}, ${COLD_V} L`, show: { temperature: false, amount: false, volume: false, ideal: true }
    });
    const ch = choiceColumn(COLD_CARDS, { x: 104, slotId: 'answer', slotLabel: 'Why NH₃ crosses ideal', cardY0: 31, pitch: 13.5, slotY: 70 });
    return {
      id: 'phase4',
      title: 'Phase 4 · The Cold Box',
      choice: { slot: 'answer', options: ['hot_vol', 'hot_attr', 'hot_size'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Warm this cramped $0.5\\text{ L}$ cylinder of ammonia ($\\ce{NH3}$) from $300\\text{ K}$ to $2000\\text{ K}$ and watch how the measured pressure crosses the ideal-law value.'
      },
      prompt: 'Why does cramped $\\ce{NH3}$ switch from reading below the ideal gas law at $300\\text{ K}$ to above it at $2000\\text{ K}$?',
      widget,
      table: gasTable({
        pieces: ch.pieces,
        fixtures: [r],
        zones: { slots: [ch.slot] }
      }, { w: 126, h: 82 }),
      foes: COMPRESSOR_FOE,
      encounter: {
        species: 'the compressor',
        act: 'Warm Cylinder',
        intent: 'The compressor compresses a cold cylinder of ammonia.'
      },
      hints: [
        'Compare the measured pressure and ideal gas law at 300 K, then warm the gas to 2000 K.',
        'Watch the dashed attraction lines and notice how the particles still take up real space inside the cramped cylinder.',
        'Ask which real-gas effect fades when particles move much faster while the other stays present.'
      ],
      check(state) {
        const t = state.table;
        const seen = t.fixtures[RIG].props.seen?.temp || [1];
        if (seen.length < 2) return { ok: false, notYet: true, msg: 'Turn the Heater dial to compare 300 K with a warmer setting.' };
        const card = cardIn(t, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'hot_vol') return { ok: true };
        return { ok: false, msg: 'Compare the dashed lines and the PRESSURE vs IDEAL LAW readings at 300 K and at 2000 K.' };
      },
      ...STAGE_REWARDS[3]
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const p = pinhole(PIN, { x: 42, y: 32 }, {
      chambers: [{ id: 'a', label: 'REFERENCE', pick: 'ref' }, { id: 'b', gas: SEAL, label: 'SEAL B', sealed: true }],
      picks: { ref: { gases: SEAL_GASES, label: 'Gas', start: 1 } }, times: [0, 1, 2, 3, 4, 5, 6, 7, 8], timeStart: 1, showHalf: true, record: false, w: 80, chamberH: 16
    });
    return {
      id: 'phase5',
      title: 'Phase 5 · The Seals',
      briefing: {
        speaker: SPEAKER,
        body: 'Gas escaping through a tiny pinhole into empty space is called effusion. Lighter particles escape sooner, so matching half-empty time identifies SEAL B\'s gas.',
        parts: [
          { title: SPEAKER, body: 'Gas escaping through a tiny pinhole into empty space is called effusion. At the same temperature, lighter particles move faster and escape sooner, while heavier ones take longer to half-empty (here $\\ce{Ne}$ neon, $\\ce{Ar}$ argon, $\\ce{Kr}$ krypton, $\\ce{Xe}$ xenon).' },
          { title: SPEAKER, body: 'Switch the reference gas on the Gas dial until its half-empty time matches SEAL B ($8.07\\text{ s}$), showing both gases have the same molar mass.' }
        ]
      },
      prompt: 'Which reference gas matches SEAL B\'s half-empty time ($8.07\\text{ s}$)?',
      widget,
      table: gasTable({ fixtures: [p] }, { w: 108, h: 64 }),
      foes: COMPRESSOR_FOE,
      encounter: {
        species: 'the compressor',
        act: 'Name Gas',
        intent: 'A pinhole hisses in the compressor\'s flank, and nothing says what is leaving it.'
      },
      hints: [
        'Turn the Gas dial and compare REFERENCE\'s half-empty time with SEAL B (8.07 s).',
        'Heavier gases effuse more slowly and take longer to half-empty.',
        'Two gases with the same half-empty time have the same molar mass.'
      ],
      check(state) {
        const t = state.table;
        const r = pinholeRead(t, PIN);
        const ref = r.chambers[0];
        const seal = r.chambers[1];
        if (Math.round(t.fixtures[PIN].dials.ref.value) === 1) return { ok: false, notYet: true, msg: 'Turn the Gas dial to test different gases.' };
        if (ref.gas === seal.gas) return { ok: true };
        return { ok: false, msg: ref.half < seal.half ? `The reference (${ref.half.toFixed(2)} s) empties faster than SEAL B (${seal.half.toFixed(2)} s).` : `The reference (${ref.half.toFixed(2)} s) empties slower than SEAL B (${seal.half.toFixed(2)} s).` };
      },
      ...STAGE_REWARDS[4]
    };
  })()
];

/** Reference constant printed on the plate (`table/notes.js` places each block clear of everything else on the table). */
const NOTES = {
  3: ['$R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$.']
};
applyNotes(STAGES, NOTES);

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  clueAwarded: 'clue_bellows_warm',
  sections: [
    {
      heading: 'What You Found',
      body: 'The compressor sits cold in its housing. Inside its vault is a sealed cylinder whose pressure stayed steady for twelve days while the outside air dropped fifty degrees, breaking Gay-Lussac\'s law for an unheated gas.'
    },
    {
      heading: 'Next',
      body: 'You log the cylinder in the Case File. Something inside it produced heat for twelve days straight.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [dial(RIG, 'volume', 1), dial(RIG, 'temp', 4)],
  [put('a', `tray:${VALVES}`), put('b', `tray:${VALVES}`), put('c', `tray:${VALVES}`)],
  [typed('ans', '3.2')],
  [dial(RIG, 'temp', 5), put('hot_vol', 'slot:answer')],
  [dial(PIN, 'time', 4), dial(PIN, 'ref', 4)]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [dial(RIG, 'volume', 1), dial(RIG, 'temp', 3)],
  [put('a', `tray:${VALVES}`), put('b', `tray:${VALVES}`), put('d', `tray:${VALVES}`)],
  [typed('ans', '36')],
  [dial(RIG, 'temp', 5), put('hot_attr', 'slot:answer')],
  [dial(PIN, 'ref', 3)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const bossCtx = {
    ...ctx,
    reportComplete() {
      ctx.reportComplete();
      session.recordClue?.(DEBRIEF.clueAwarded);
    }
  };
  const runner = createRunner(container, bossCtx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the planners. */
export { pressureIdeal, tankRead, tankMoles, pinholeRead };

markFights(STAGES);
