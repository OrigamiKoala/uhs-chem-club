/**
 * boss-warden.js — Learn world 3 elite: THE BASALT WARDEN.
 *
 * The world's last guard, made of everything Ligar measured. Five phases, each on the TABLETOP of a bench the player has worked (plan
 * `bench-tabletop.md`, phase T3c), each a NEW CASE of an idea that bench taught (a different salt, a different molecule), with the
 * warden standing in the table's corner, watching it. One decision a phase, and no two phases ask the same kind of thing:
 *
 *   1  the hotplate        three salts, and which needs the most heat           (bench 3 · bonds kit)
 *   2  the pair slate      hydrogen cyanide, every lamp lit (a triple bond)     (bench 4 · atom kit)
 *   3  the domain hub      ammonia's hub, and the angle between its hydrogens   (bench 6 · domain kit)
 *   4  the charged plates  which of three molecules swings round                (bench 7 · domain kit)
 *   5  the magnet          which of three gases it draws in                     (bench 9 · orbital kit)
 *
 * (2026-10-23 rollout: sulfur tetrafluoride and xenon tetrafluoride, which asked for an expanded octet and a six-arm hub that the
 * benches no longer teach, were replaced by hydrogen cyanide and ammonia; boron trifluoride replaces sulfur tetrafluoride at the
 * plates, where the same idea, a symmetrical molecule with polar bonds, is a new case.)
 *
 * The fight keeps every rule a bench stage keeps. A phase prompt states the objective and never the route. A hint rung is one
 * sentence and never the answer. Nothing blocks a correct commit. A miss costs one point of Integrity and three knock the table back,
 * with every reading and hint still kept. The foe is the warden itself, in the corner pad of each table (`table/layout.js`
 * `FOE_PAD`): it only observes, and a boss phase never declares a field stage (the walk is suspended while the warden stands).
 *
 * Clearing it files the Case File clue `clue_ligar_scorch` and plays the quest's one story animation. The boss pays no XP: the main
 * story never does.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { LATTICES, byLatticeEnergy } from '../../engine/bonddata.js';
import { allLit } from '../../engine/lewis.js';
import { planDomains, planDipole, bondAngles, angleBetween } from '../../engine/vsepr.js';
import { DIATOMICS } from '../../engine/mo.js';
import { bondsTable, saltPiece, hotplate, piecesIn } from '../../table/kits/bonds.js';
import { atomTable, slateParts, slateLayout, slateOf } from '../../table/kits/atoms.js';
import {
  domainTable, hubSet, armPiece, balloonPiece, protractorPiece, marker, markerValue, hubRead, molCard, molRead, plates, arrowsTool
} from '../../table/kits/domain.js';
import { moTable, magnet, moCard } from '../../table/kits/mo.js';
import { session } from '../../../session.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit03/q3-distance', 'unit03/q4-dots', 'unit03/q6-shape', 'unit03/q7-polarity', 'unit03/q9-orbitals'
];

const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The warden, as every phase's foe: one body, watching the table. It reads no probe, it only observes. */
const WARDEN_FOE = [{ id: 'warden', label: 'The Basalt Warden' }];

/* ------------------------------------------------------------------
   THE TABLES
   Each phase keeps the top-right corner clear for the foe (`FOE_PAD`).
   ------------------------------------------------------------------ */

const into = (id, zone, kind = 'slot') => ({ place: { piece: id, to: `${kind}:${zone}` } });

/** The three plating blocks, as the salts of Ligar's third bench. */
const PLATING = [['a', 'NaCl', 'NaCl'], ['b', 'MgO', 'MgO'], ['c', 'KCl', 'KCl']];

/** Phase 2's table: the tray's tiles above and the hydrogen cyanide slate below (top-right clear for FOE_PAD). */
function ventTable() {
  const part = slateParts('a', 'HCN', slateLayout('HCN', 58, 41, 46));
  const tile = (kind, label, [x, y]) => ({ id: kind, kind, label, at: { x, y } });
  return atomTable({
    bounds: { w: 108, h: 64 },
    layout: 'as-drawn',
    opts: { words: 'shells', slate: true },
    pieces: [tile('pairs', 'Pair', [14, 10]), tile('lift', 'Lift Out', [34, 10]), ...part.pieces],
    fixtures: [part.fixture]
  });
}

/** Phase 3's table: the nitrogen hub left, view joystick + angle dial + domains tray stacked cleanly on the right (top-right clear for FOE_PAD). */
const HUB_AT = { x: 36, y: 37 };
function hubTable() {
  const hs = hubSet('hub', 'N', HUB_AT, { label: 'Nitrogen', size: { w: 66, h: 66 }, turner: { x: 83, y: 12 }, turnerSize: { w: 22, h: 16 } });
  const at0 = { x: 0, y: 0 };
  const inTray = [
    ...[1, 2, 3].map(i => armPiece(`h${i}`, 'H', at0, 1, 'H')),
    balloonPiece('l1', at0),
    protractorPiece('pr', at0)
  ].map(p => ({ ...p, zone: 'tray:bin' }));
  return domainTable({
    bounds: { w: 128, h: 78 },
    layout: 'as-drawn',
    pieces: [hs.piece, ...inTray],
    zones: { trays: [{ id: 'bin', label: 'Electron domains', at: { x: 97, y: 58 }, size: { w: 48, h: 27 }, cell: 13 }] },
    fixtures: [hs.fixture, hs.turner, marker('mark', { x: 97, y: 31 }, { label: 'Angle', size: { w: 48, h: 14 } })]
  });
}

const FIELD_AT = { x: 38, y: 24 };

/** Phase 5's gases: three sealed canisters, the magnet that tests the one in its slot, and the place the gas it draws in goes. */
const GASES = [['n2', 'N₂', 'N2'], ['o2', 'O₂', 'O2'], ['f2', 'F₂', 'F2']];

/* ------------------------------------------------------------------
   THE FIVE PHASES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 'phase1',
    title: 'Phase 1 · The Plating',
    briefing: {
      speaker: SPEAKER,
      body: 'The Basalt Warden has five phases, each based on a bench you have already worked. Each salt card represents an ionic solid.'
    },
    prompt: 'Which of these three ionic solids has the highest melting point?',
    widget: { type: 'table', label: 'The bench' },
    table: bondsTable({
      bounds: { w: 120, h: 72 },
      layout: 'as-drawn',
      pieces: PLATING.map(([id, label, lat], i) => saltPiece(id, label, lat, { x: 18 + i * 28, y: 14 })),
      zones: { slots: [{ id: 'most', label: 'Melts highest', at: { x: 104, y: 48 }, size: { w: 26, h: 22 } }] },
      fixtures: [hotplate('hp', { x: 46, y: 48 }, { w: 86, h: 40, max: 3000, step: 25 })]
    }),
    foes: WARDEN_FOE,
    encounter: {
      species: 'basalt warden',
      act: 'Name Plate',
      intent: 'A basalt warden stands over three blocks of its own plating.'
    },
    hints: [
      'Each card prints its ion charges and center-to-center distance; you can also test them on the hotplate.',
      'Compare the charges on the three cards first, then the distances.',
      'The more strongly ions attract each other, the higher the temperature needed to melt the solid.'
    ],
    check(state) {
      const t = state.table;
      const held = piecesIn(t, 'slot:most', 'salt')[0];
      if (!held) return { ok: false, notYet: true, msg: 'Put a card in the slot.' };
      const hot = byLatticeEnergy(PLATING.map(p => p[2]))[0];
      if (held.props.lattice === hot) return { ok: true };
      return { ok: false, msg: 'Another of the three salts stays solid at the temperature where this one melts.' };
    },
    reward: {
      title: 'Lattice Energy',
      body: 'Magnesium oxide: its ions carry 2+ and 2− and sit close together, so they attract most strongly. It has the highest lattice energy and the highest melting point.',
      log: 'The most tightly held salt found.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 'phase2',
    title: 'Phase 2 · The Vent',
    briefing: {
      speaker: SPEAKER,
      body: 'The Warden vents hydrogen cyanide ($\\ce{HCN}$), with 10 valence electrons. Arrange them so every atom has a full outer shell.'
    },
    prompt: 'How are the 10 valence electrons of hydrogen cyanide (HCN) arranged?',
    widget: { type: 'table', label: 'The bench' },
    table: ventTable(),
    foes: WARDEN_FOE,
    encounter: {
      species: 'basalt warden',
      act: 'Seal Vent',
      intent: 'The warden vents a thin stream and its seams stand shut.'
    },
    hints: [
      'Drag the Pair piece onto a gap between two atoms to share a pair, or onto an atom to add a lone pair.',
      'With one bond in each gap, compare carbon\'s and nitrogen\'s electron counts with 8.',
      'A shared pair counts toward both atoms, so sharing extra pairs helps atoms reach octets when electrons are limited.'
    ],
    check(state) {
      const sl = slateOf(state.table, 'a');
      if (sl.used === 0) return { ok: false, notYet: true, msg: 'Place the electrons on the structure.' };
      if (allLit(sl.read)) return { ok: true };
      if (sl.left > 0) return { ok: false, msg: 'Electrons are still left to place, and an atom\'s light is still off.' };
      return { ok: false, msg: 'Every electron is placed, but an atom\'s light is still off: recount the electrons around that atom.' };
    },
    reward: {
      title: 'Triple Bond',
      body: 'One pair bonds hydrogen to carbon, three pairs bond carbon to nitrogen, and the last is a lone pair on nitrogen. Carbon and nitrogen each have an octet.',
      log: 'HCN drawn with a triple bond.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 'phase3',
    title: 'Phase 3 · The Joints',
    briefing: {
      speaker: SPEAKER,
      body: 'Build ammonia ($\\ce{NH3}$) around nitrogen, then drag the Protractor across two N–H bonds to measure the H–N–H angle.'
    },
    prompt: 'What is the H–N–H bond angle in ammonia, $\\ce{NH3}$?',
    widget: { type: 'table', label: 'The bench' },
    table: hubTable(),
    foes: WARDEN_FOE,
    encounter: {
      species: 'basalt warden',
      act: 'Read Angle',
      intent: 'The warden stands with its columns held square.'
    },
    hints: [
      'Build ammonia on the nitrogen atom from the tray, then place the protractor across two hydrogen atoms.',
      'Compare the pieces in the tray with the electron domains nitrogen has in ammonia.',
      'A lone pair counts as a domain too, and it repels bonds more strongly than bonds repel each other.'
    ],
    check(state) {
      const t = state.table;
      const r = hubRead(t, 'hub');
      const v = markerValue(t, 'mark');
      if (!v) return { ok: false, notYet: true, msg: 'Set the dial to an angle.' };
      const hs = r.arms.map((a, i) => [a, i]).filter(([a]) => a.kind === 'arm');
      if (r.lone < 1 || hs.length < 3) return { ok: false, msg: 'This model does not have all of the electron domains nitrogen has in ammonia.' };
      const real = angleBetween(r.plan, hs[0][1], hs[1][1]);
      if (Math.abs(v - real) <= 1.2) return { ok: true };
      return { ok: false, msg: `The model's angle is not ${v}°: place the protractor across two hydrogen atoms and read it again.` };
    },
    reward: {
      title: 'Ammonia\'s Angle',
      body: '$107^\\circ$: nitrogen has four electron domains, and the lone pair repels the three bonds more strongly, narrowing the angle below $109.5^\\circ$.',
      log: '$\\ce{NH3}$ built as a pyramid.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 'phase4',
    title: 'Phase 4 · The Coolant',
    briefing: {
      speaker: SPEAKER,
      body: 'Drag Dipole Arrows onto each molecule card to draw its bond dipoles (the dipole across each polar bond), then test each card between the charged plates.'
    },
    prompt: 'Which of these three molecules are polar?',
    widget: { type: 'table', label: 'The bench' },
    table: domainTable({
      bounds: { w: 124, h: 74 },
      layout: 'as-drawn',
      pieces: [
        molCard('a', 'CO2', { x: 14, y: 61 }, { field: true }),
        molCard('b', 'BF3', { x: 40, y: 61 }, { field: true }),
        molCard('c', 'NH3', { x: 66, y: 61 }, { field: true }),
        arrowsTool('ar', { x: 86, y: 13 })
      ],
      zones: { trays: [{ id: 'turns', label: 'Polar', at: { x: 101, y: 49 }, size: { w: 42, h: 34 }, cell: 20 }] },
      fixtures: [plates('pl', FIELD_AT, { size: { w: 70, h: 42 } })]
    }),
    foes: WARDEN_FOE,
    encounter: {
      species: 'basalt warden',
      act: 'Pick Turners',
      intent: 'The warden stands between the plates, with a coolant line to each molecule.'
    },
    hints: [
      'Drag a molecule between the plates and press "Switch Field"; the dipole arrows show each bond\'s dipole.',
      'Compare the directions of the bond dipole arrows in each molecule\'s shape.',
      'A molecule is polar only if its bond dipoles do not cancel, which depends on its shape.'
    ],
    check(state) {
      const t = state.table;
      const ids = ['a', 'b', 'c'];
      const got = ids.filter(id => t.pieces[id].zone === 'tray:turns');
      if (!got.length) return { ok: false, notYet: true, msg: 'Put the polar molecules into the tray.' };
      const want = ids.filter(id => molRead(t.pieces[id]).polar);
      if (got.some(id => !want.includes(id))) return { ok: false, msg: 'The tray holds a molecule that does not turn when the field is on.' };
      if (want.some(id => !got.includes(id))) return { ok: false, msg: 'A molecule that turns when the field is on is missing from the tray.' };
      return { ok: true };
    },
    reward: {
      title: 'Polar and Nonpolar',
      body: 'Only ammonia. Its three bond dipoles point toward one side of the pyramid, while the symmetric dipoles of linear $\\ce{CO2}$ and flat, triangular $\\ce{BF3}$ cancel out.',
      log: 'One polar molecule and two nonpolar ones found.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 'phase5',
    title: 'Phase 5 · The Core',
    briefing: {
      speaker: SPEAKER,
      body: 'A paramagnetic gas has unpaired electrons and is attracted to a magnet. Test each gas card beside the magnet.'
    },
    prompt: 'Which of these three gases is paramagnetic?',
    widget: { type: 'table', label: 'The bench' },
    table: moTable({
      bounds: { w: 114, h: 68 },
      layout: 'as-drawn',
      pieces: GASES.map(([id, label, mol], i) => moCard(id, label, { x: 17 + i * 25, y: 56 }, { mol })),
      zones: {
        slots: [
          { id: 'test', label: 'Gas to test', at: { x: 20, y: 22 }, size: { w: 28, h: 20 } },
          { id: 'drawn', label: 'Paramagnetic', at: { x: 94, y: 44 }, size: { w: 32, h: 22 } }
        ]
      },
      fixtures: [magnet('magnet', { x: 56, y: 22 }, { slot: 'test', size: { w: 36, h: 36 }, label: 'Magnet' })]
    }),
    foes: WARDEN_FOE,
    encounter: {
      species: 'basalt warden',
      act: 'Pick Gas',
      intent: 'The warden stands over three gas lines, none of them marked.'
    },
    hints: [
      'Drag a gas card into the "Gas to test" slot and press "Test Sample".',
      'Compare how the magnet reacts to each of the three gases.',
      'A paramagnetic substance has unpaired electrons and is attracted to a magnet.'
    ],
    check(state) {
      const t = state.table;
      const held = piecesIn(t, 'slot:drawn', 'mocard')[0];
      if (!held) return { ok: false, notYet: true, msg: 'Put a gas card in the "Paramagnetic" slot.' };
      if (DIATOMICS[held.props.mol].unpaired > 0) return { ok: true };
      return { ok: false, msg: 'The magnet does not attract that gas: test it in the slot beside the magnet.' };
    },
    reward: {
      title: 'Paramagnetic Oxygen',
      body: 'Oxygen. Its last two electrons sit unpaired in two equal-energy antibonding orbitals, so a magnet attracts it.',
      log: 'The magnetic gas found.'
    }
  }
];

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by
   direct actions, by drag and by two taps. A block or a gas is put in a place, a tray piece is dropped on a joint or an
   atom, an arm on the hub, a molecule in a tray, a marker is a dial. Nothing here says which block is held hardest or where
   an arm settles.
   ------------------------------------------------------------------ */

const deal = (target, n = 1, tool = 'pairs') => Array.from({ length: n }, () => ({ join: [tool, target] }));
const on = (...ids) => ids.map(id => ({ join: [id, 'hub'] }));
const read = (a, b) => [{ join: ['pr', a] }, { join: ['pr', b] }];
const set = value => ({ setDial: { fixture: 'mark', dial: 'value', value } });
const field = { run: 'pl' };
const free = (id, x, y) => ({ place: { piece: id, to: `free:${x},${y}` } });
const between = id => free(id, 38, 24);
const test = (id) => [into(id, 'test'), { run: 'magnet' }];

/** The bench state that solves each phase, in order. Checked by verify:learn and verify:table. */
export const SOLUTIONS = [
  [into('b', 'most')],
  [...deal('aj01'), ...deal('aj12', 3), ...deal('a2')],
  [...on('h1', 'h2', 'h3', 'l1'), ...read('h1', 'h2'), set(107)],
  [between('a'), field, free('a', 14, 61), between('b'), free('b', 40, 61), between('c'), into('c', 'turns', 'tray')],
  [...test('n2'), ...test('o2'), ...test('f2'), into('o2', 'drawn')]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [into('a', 'most')],
  [...deal('aj01'), ...deal('aj12')],
  [...on('h1', 'h2', 'h3', 'l1'), ...read('h1', 'h2'), set(120)],
  [into('a', 'turns', 'tray'), into('b', 'turns', 'tray')],
  [into('n2', 'drawn')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  clueAwarded: 'clue_ligar_scorch',
  sections: [
    {
      heading: 'Summary',
      body: 'The Basalt Warden is down. Testing its crystals, molecules, and gases confirmed how ionic, covalent, and molecular orbital bonding hold different materials together.'
    },
    {
      heading: 'Bonding Review',
      body: 'Each phase tested a core bonding idea: lattice energy, Lewis structures, VSEPR shape, molecular polarity, and molecular orbitals.'
    },
    {
      heading: 'Next',
      body: 'The glass-smooth rock sample is logged in your Case File.'
    }
  ]
};

/* ==================================================================
   THE GAME
   ================================================================== */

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
export { planDomains, planDipole, bondAngles, LATTICES };

markFights(STAGES);
