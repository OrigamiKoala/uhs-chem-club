/**
 * boss-eater.js — Learn world 2 Boss Encounter: The Lantern-Eater.
 *
 * An auroral entity feeding on the lamps of the Lanternfall ice field. Five phases, each on the TABLETOP of a bench the player
 * has worked (plan `bench-tabletop.md`, phase T4d), with a fresh specimen on the table and the eater standing in the table's
 * corner, watching it:
 *
 *   1  the energy ladder    which drop makes the eater lamp's 486 nm line        (bench 3 · optics kit)
 *   2  the photocell        which lamp frees cesium's electrons slowest          (bench 2 · optics kit)
 *   3  the box rack         how many electrons of oxygen stand alone             (bench 6 · address and filling kit)
 *   4  the chamber          the atom whose peaks match a sealed core             (bench 7 · spectrum kit)
 *   5  the cuvettes         the strength of a sealed copper solution             (bench 9 · cuvette kit)
 *
 * The fight keeps every rule a bench stage keeps. A phase prompt states the objective and never the route. A hint rung is one
 * sentence and never the answer. Nothing blocks a correct commit. A miss costs one point of Integrity and three knock the table
 * back, with every reading and hint still kept. The foe is the eater itself, in the corner pad of each table (`table/layout.js`
 * `FOE_PAD`): it only observes, and a boss phase never declares a field stage (the walk is suspended while the eater stands).
 *
 * Awards Case File clue: clue_lantern_lens. The boss pays no XP: the main story never does.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { planPhotocell, planAbsorb } from '../../engine/lightdata.js';
import {
  opticsTable, energyLadder, linesStrip, photocell, metalPlate, lamp, ladderRead
} from '../../table/kits/optics.js';
import {
  shellsTable, shelf, hand, magnet, marker as shellsMarker, rackFor, boxPieceId, rackPull, readOf, MEASURED
} from '../../table/kits/shells.js';
import { pesTable, specimen, chamber, buildFixture, buildRead } from '../../table/kits/pes.js';
import {
  cuvetteTable, cuvette, dropper, rinser, spectro, plaqueFixture, markerFixture, markerRead
} from '../../table/kits/cuvette.js';
import { session } from '../../../session.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit02/q1-wave', 'unit02/q2-photon', 'unit02/q3-lines',
  'unit02/q6-filling', 'unit02/q7-pes', 'unit02/q9-absorb'
];

const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The eater, as every phase's foe: one body, watching the table. It reads no probe, it only observes. */
const EATER_FOE = [{ id: 'eater', label: 'The Lantern-Eater' }];

const widget = { type: 'table', label: 'The bench' };

/* ------------------------------------------------------------------
   THE TABLES
   Each phase keeps the top-right corner clear for the foe (`FOE_PAD`: x from 126.5, y to 23.5 on a 150 x 64 table).
   ------------------------------------------------------------------ */

/** Phase 1: the ladder at the left and the strip its drops write on, between it and the foe's corner. */
const LADDER_LINE = 486;

/** Phase 2: the lamps' wavelengths, and the plate they shine on. */
const LAMPS = [['a', 'Lamp A', 540], ['b', 'Lamp B', 450], ['c', 'Lamp C', 350]];
const CELL_BRIGHT = 5;
const speedOf = nm => planPhotocell('Cs', nm, CELL_BRIGHT).speed;

/** Phase 4: the sealed core is neon's. */
const CORE = 'Ne';
const CH = { x: 57, y: 41 };
const CHAMBER = 'ch';

/** Phase 5: the standards are filled by the player; the sealed solution is a fixed concentration (mol/L). */
export const SEALED_CONC = 0.007;
const SP = 'sp';
const BEAM = `slot:${SP}.cuv`;
const REC = { at: { x: 100, y: 17 }, size: { w: 42, h: 28 }, xLabel: 'Concentration', xUnit: 'mmol/L', yLabel: 'Absorbance', yUnit: '' };

/* ------------------------------------------------------------------
   THE FIVE PHASES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const lad = energyLadder('lad', 'Hydrogen', { x: 30, y: 36 }, { size: { w: 56, h: 66 } });
    return {
      id: 'phase1',
      title: 'Phase 1 · The Eater\'s Lamp',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'The Lantern-Eater', body: 'The Lantern-Eater feeds on the tower\'s light. Each phase tests an idea from an earlier bench on a fresh sample.' },
          { title: 'How Boss Trials Work', body: 'Three missed trials reset the phase, while keeping every reading and open hint.' }
        ],
        body: 'Each phase tests a previous bench on a fresh sample. Three missed trials reset the phase, while keeping every reading and open hint.'
      },
      prompt: 'Which drop between energy levels gives the 486 nm line?',
      widget,
      table: opticsTable({
        bounds: { w: 128, h: 72 },
        layout: 'as-drawn',
        pieces: [lad.electron],
        fixtures: [lad.fixture, linesStrip('made', 'Lines made', { x: 94, y: 48 }, 'lad', { size: { w: 62, h: 38 }, list: false })],
        zones: { slots: lad.slots }
      }),
      foes: EATER_FOE,
      encounter: {
        species: 'the lantern-eater',
        act: 'Trace Line',
        intent: 'The eater absorbs the lamp\'s emission, one spectral line at a time.',
        hit: 'The eater loses the line it was feeding on and scatters into cold aurora.'
      },
      hints: [
        'Drag the electron up to a higher rung, then drop it onto a lower rung to record the emitted line.',
        'Compare the wavelength of the line each drop gives out with the 486 nm line.',
        'Compare how the wavelength changes with the size of the drop.'
      ],
      check(state) {
        const l = ladderRead(state.table, 'lad').last;
        if (!l) return { ok: false, notYet: true, msg: 'Move the electron to another rung.' };
        if (l.up || l.nm == null) return { ok: false, msg: 'That move gave out no light.' };
        if (Math.abs(l.nm - LADDER_LINE) < 1) return { ok: true };
        return { ok: false, msg: 'The last line made is not the eater lamp\'s line.' };
      },
      reward: {
        title: 'One Line, One Drop',
        body: 'Every line in a spectrum is one drop between two energy levels, and the bigger the drop, the shorter the wavelength of the light. The same drop always makes the same line.',
        log: 'The 486 nm line is one particular drop between two levels.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const cell = photocell('cell', 'Photocell', { x: 52, y: 24 }, { lamp: true, brightness: CELL_BRIGHT, size: { w: 100, h: 44 } });
    const holder = cell.slots[0];
    return {
      id: 'phase2',
      title: 'Phase 2 · The Cesium Shell',
      prompt: 'Which lamp removes electrons from the cesium plate with the least kinetic energy?',
      widget,
      table: opticsTable({
        bounds: { w: 132, h: 74 },
        layout: 'as-drawn',
        pieces: [
          metalPlate('cs', 'Cesium', holder.at, 'Cs', { fixed: true, zone: `slot:${holder.id}` }),
          ...LAMPS.map(([id, label, nm], i) => lamp(id, label, { x: 22 + i * 30, y: 60 }, nm))
        ],
        fixtures: [cell.fixture],
        zones: { slots: [...cell.slots, { id: 'slowest', label: 'Least kinetic energy', at: { x: 116, y: 44 }, size: { w: 26, h: 16 } }] }
      }),
      foes: EATER_FOE,
      encounter: {
        species: 'the lantern-eater',
        act: 'Match Light',
        intent: 'The eater\'s shell holds onto its electrons and releases them only to the right light.',
        hit: 'The shell gives way and the eater\'s emission fades into the ice.'
      },
      hints: [
        'Place each lamp in the photocell slot to compare the electron speeds it produces.',
        'Compare the speed readings across the three lamps rather than the electron count.',
        'Compare how close each lamp\'s energy is to the threshold that just frees an electron.'
      ],
      check(state) {
        const t = state.table;
        const held = Object.values(t.pieces).find(p => p.kind === 'lamp' && p.zone === 'slot:slowest');
        if (!held) return { ok: false, notYet: true, msg: 'Put a lamp in the marked place.' };
        const lowest = LAMPS.map(l => l[2]).filter(nm => planPhotocell('Cs', nm, CELL_BRIGHT).freed).sort((p, q) => speedOf(p) - speedOf(q))[0];
        if (held.props.nm === lowest) return { ok: true };
        return { ok: false, msg: 'Another lamp removes electrons with less kinetic energy than that one.' };
      },
      reward: {
        title: 'Spare Energy Becomes Speed',
        body: 'A photon pays the plate\'s work function to remove an electron, and whatever energy is left over becomes the electron\'s kinetic energy. Light just above the threshold removes slow electrons.',
        log: 'Photons close to the threshold remove the slowest electrons.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const rack = shelf('rack', ['1s', '2s', '2p'], { x: 34, y: 35 }, { pre: rackFor(4), locked: true });
    return {
      id: 'phase3',
      title: 'Phase 3 · The Unpaired Electrons',
      prompt: 'How many electrons in oxygen (8 electrons) sit unpaired (alone in an orbital)?',
      widget,
      table: shellsTable({
        bounds: { w: 126, h: 70 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, hand('up', 'up', { x: 78, y: 34 }), hand('down', 'down', { x: 94, y: 34 }), hand('lift', 'lift', { x: 110, y: 34 })],
        fixtures: [
          rack.fixture,
          shellsMarker('alone', 'Unpaired', { x: 94, y: 56 }, { min: 0, max: 8, step: 1, value: 0, size: { w: 48, h: 18 }, title: 'Oxygen' })
        ]
      }),
      foes: EATER_FOE,
      encounter: {
        species: 'the lantern-eater',
        act: 'Count Spins',
        intent: 'The eater hides behind oxygen\'s outer shell.',
        hit: 'The shell opens and the eater is left bare in the dark.'
      },
      hints: [
        'Place oxygen\'s remaining four electrons in the $2p$ orbitals using "Add $\\uparrow$" and "Add $\\downarrow$".',
        'Apply Hund\'s rule when filling equal-energy orbitals before pairing any electrons.',
        'Count the electrons that sit alone in their orbital.'
      ],
      check(state) {
        const rack = readOf(state.table, 'rack');
        if (rack.total < 8) return { ok: false, notYet: true, msg: 'Place all eight of oxygen\'s electrons in the orbitals first.' };
        if (!rack.ruleHolds) return { ok: false, msg: 'Two electrons share a $2p$ orbital while another stands empty, or single $2p$ electrons have opposite spins.' };
        const v = state.table.fixtures.alone.dials.n.value;
        if (!v) return { ok: false, notYet: true, msg: 'Set the Unpaired dial to the number you found.' };
        if (v === MEASURED.O) return { ok: true };
        return { ok: false, msg: 'The Unpaired dial does not match the number of lone electrons on the $2p$ diagram.' };
      },
      reward: {
        title: 'Unpaired Electrons in $2p$',
        body: 'In $2p$, three electrons sit singly with parallel spins before the fourth pairs up, leaving two unpaired electrons.',
        log: 'Oxygen has two unpaired electrons in $2p$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const ch = chamber(CHAMBER, CH, ['x'], { model: 'build', axisLabel: 'BINDING ENERGY, MJ/mol', h: 66 });
    return {
      id: 'phase4',
      title: 'Phase 4 · The Sealed Core',
      prompt: 'Which neutral atom gives the sealed core\'s spectrum?',
      widget,
      table: pesTable({
        bounds: { w: 150, h: 82 },
        layout: 'as-drawn',
        pieces: [specimen('x', 'SEALED CORE', CORE, { x: 0, y: 0 }, { zone: `slot:${CHAMBER}.spec` })],
        fixtures: [ch.fixture, buildFixture('build', { x: 131, y: 52 }, { max: 13, label: 'Build an atom', size: { w: 32, h: 48 } })],
        zones: { slots: ch.slots }
      }),
      foes: EATER_FOE,
      encounter: {
        species: 'the lantern-eater',
        act: 'Read Peaks',
        intent: 'The eater keeps its core sealed so nobody can say what it is made of.',
        hit: 'The core is named, and the eater has nothing left to hide behind.'
      },
      hints: [
        'Press "Fire Light" on the sealed core, then adjust the Protons and Electrons dials to overlay an atom.',
        'Compare the outlines the build makes with the peaks on the strip, and what the heights add up to.',
        'Use the heights of the peaks to count the electrons in each subshell, then build the neutral atom.'
      ],
      check(state) {
        const b = buildRead(state.table, 'build');
        if (!b.protons && !b.electrons) return { ok: false, notYet: true, msg: 'Build an atom with the dials.' };
        if (b.whole && b.sym === CORE) return { ok: true };
        if (!b.whole) return { ok: false, msg: 'The build has a different number of protons and electrons.' };
        return { ok: false, msg: 'The outlines of that atom do not cover the sealed core\'s peaks.' };
      },
      reward: {
        title: 'Peaks Add Up to the Atom',
        body: 'The heights of all the peaks sum to the total number of electrons, which equals the atomic number in a neutral atom. A photoelectron spectrum therefore identifies the element.',
        log: 'The peak heights summed to one atomic number.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const sp = spectro(SP, { x: 39, y: 21 }, { xAxis: 'conc', word: 'ABSORBANCE', label: 'Spectrometer' });
    return {
      id: 'phase5',
      title: 'Phase 5 · The Absorbing Cell',
      prompt: 'What is the concentration of the sealed copper solution, in mmol/L?',
      widget,
      table: cuvetteTable({
        bounds: { w: 146, h: 84 },
        layout: 'as-drawn',
        pieces: [
          cuvette('s1', 'STANDARD 1', { x: 14, y: 69 }, { drops: 0 }), cuvette('s2', 'STANDARD 2', { x: 36, y: 69 }, { drops: 0 }), cuvette('s3', 'STANDARD 3', { x: 58, y: 69 }, { drops: 0 }),
          cuvette('sealed', 'SEALED SAMPLE', { x: 80, y: 69 }, { conc: SEALED_CONC, sealed: true }),
          dropper('drop', { x: 103, y: 69 }), rinser('empty', { x: 124, y: 69 })
        ],
        fixtures: [
          sp.fixture,
          plaqueFixture('drop-note', 'One drop = 2 mmol/L', { x: 100, y: 37 }, [], { w: 42 }),
          markerFixture('conc', 'Sealed sample (mmol/L)', { x: 114, y: 52 }, { max: 12, step: 0.5, w: 44 })
        ],
        zones: { slots: sp.slots },
        tools: ['straightedge']
      }, { recorder: REC }),
      foes: EATER_FOE,
      encounter: {
        species: 'the lantern-eater',
        act: 'Read Absorbance',
        intent: 'The eater absorbs the light that passes through the cell.',
        hit: 'The absorbance is measured, and the eater has no shadow left to hide in.'
      },
      hints: [
        'Fill the three standards with the dropper, record each in the spectrometer, and lay the straightedge across them.',
        'Place the straightedge across the standards\' points and find where the sealed sample\'s reading falls along the line.',
        'Use the line of standards to find the concentration (in mmol/L) whose reading matches the sealed sample.'
      ],
      check(state) {
        const v = markerRead(state.table, 'conc');
        if (v === 0) return { ok: false, notYet: true, msg: 'Set the concentration you read off the line.' };
        if (v === SEALED_CONC * 1000) return { ok: true };
        return { ok: false, msg: 'The concentration dial is not where the sealed sample\'s reading meets the line through the standards.' };
      },
      reward: {
        title: 'Absorbance Measures Concentration',
        body: 'Standards of known concentration make a line of absorbance against concentration, and an unknown solution is read back off that line. Higher concentration gives greater absorbance.',
        log: 'The sealed solution\'s absorbance sat on the standards\' line.'
      }
    };
  })()
];

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by direct
   actions, by drag and by two taps. An electron is dragged from rung to rung, lamps are tried in their slot and one put in a
   place, arrows are dealt on boxes, the light is fired and dials are turned, cuvettes are filled and recorded. Nothing here
   says which rung, lamp or element it is.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const rung = n => put('lad.e', `slot:lad.r${n}`);
const tryLamp = id => put(id, 'slot:cell.lamp');
const on = (piece, row, idx) => put(piece, `piece:${boxPieceId('rack', row, idx)}`);
const drops = (id, n) => Array.from({ length: n }, () => ({ join: ['drop', id] }));
const read = id => [put(id, BEAM), { run: SP }];

/** The bench state that solves each phase, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [rung(4), rung(2)],
  [tryLamp('a'), tryLamp('b'), tryLamp('c'), put('a', 'slot:slowest')],
  [on('up', '2p', 0), on('up', '2p', 1), on('up', '2p', 2), on('down', '2p', 0), dial('alone', 'n', 2)],
  [{ run: CHAMBER }, dial('build', 'protons', 10), dial('build', 'electrons', 10)],
  [
    ...drops('s1', 2), ...drops('s2', 3), ...drops('s3', 4), ...read('s1'), ...read('s2'), ...read('s3'),
    { lay: { kind: 'straightedge', through: [0, 2] } }, ...read('sealed'), dial('conc', 'value', 7)
  ]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [rung(3), rung(2)],
  [tryLamp('b'), put('b', 'slot:slowest')],
  [on('up', '2p', 0), on('up', '2p', 1), on('up', '2p', 2), on('down', '2p', 0), dial('alone', 'n', 4)],
  [{ run: CHAMBER }, dial('build', 'protons', 9), dial('build', 'electrons', 9)],
  [
    ...drops('s1', 2), ...drops('s2', 3), ...drops('s3', 4), ...read('s1'), ...read('s2'), ...read('s3'),
    { lay: { kind: 'straightedge', through: [0, 2] } }, ...read('sealed'), dial('conc', 'value', 6)
  ]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export const DEBRIEF = {
  speaker: 'Vess',
  clueAwarded: 'clue_lantern_lens',
  sections: [
    {
      heading: 'What You Found',
      body: 'The Lantern-Eater has collapsed into shimmering ice. Among its remnants lies a precision lens ground from fluorite, proof that high-energy optics were deliberately deployed here.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Every phase tested something you worked out at a bench: one line from one drop, the spare energy of a photon, lone electrons in a magnet, the peaks of a spectrum, and the absorbance of a solution.'
    },
    {
      heading: 'Next',
      body: 'The lens is catalogued in your Case File. Across the fog, the crystal lattices of Ligar rise, held together by the very electron pairs you have mapped.'
    }
  ]
};

/* ------------------------------------------------------------------
   MOUNT
   ------------------------------------------------------------------ */

export function mount(container, ctx) {
  // Clearing the last phase files the clue. The boss pays no XP, so this is not a rail.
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
export { planPhotocell, planAbsorb, rackPull, readOf, MEASURED, LAMPS, CELL_BRIGHT, LADDER_LINE, CORE };

markFights(STAGES);
