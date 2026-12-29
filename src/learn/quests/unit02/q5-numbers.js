/**
 * q5-numbers.js — Lanternfall, bench five: QUANTUM NUMBERS.
 *
 * **BEYOND THE EXAM.** The AP exam does not assess quantum-number assignment, and the stage-one card says so. The bench is one
 * face of the records tent's board: a rack of milled boxes in ladder rows and an ADDRESS STRIP, cells the player sets (shell,
 * subshell, orbital), and the box the address names lights on the rack, or nothing lights and the board says no orbital has that
 * address. So an address is FOUND (set it, see where the light goes) and WRITTEN (set the cells until the lit box is the ringed one)
 * and never read off a label.
 *
 * The fifth of Lanternfall's TABLETOPS (plan `bench-tabletop.md`, phase T4b), on the address and filling kit (`table/kits/shells.js`),
 * reworked on 2026-10-23 around ONE CLICK. Arrows are dealt into boxes by hand, as the Lewis slate deals pairs; an electron token carries
 * its own address and stands in the orbital that address names, or the rack refuses it with the rule shown (a refusal with a reason,
 * never a gatekeeper for a correct answer). At `3D On` a box is a real well and an arrow a real rod standing in it (`shells.js` `piece3d`).
 *
 * THE CLICK. A player who has met the shells believes a box is a room, and a room takes as many as will fit: electrons can pile
 * into the lowest place. So the guess (one, two or any number) is asked with no rack on the table, and then the rack takes two and
 * refuses a third.
 *
 * THE ORDER IS THE WHOLE DESIGN:
 *
 *   1  set the shell, subshell and orbital cells until the lit box is the ringed one   -> the three numbers of an address
 *   2  PREDICT: how many electrons one orbital box takes (no rack)                      -> a guess before the evidence
 *   3  TEST: pack one box and set the marker to what it took                            -> spin
 *   4  six electrons placed on the rack, the one it refuses put in the tray             -> the Pauli exclusion principle
 *   5  fill every box of the third shell, then set the marker to the count              -> 2n squared
 *
 * Cut on 2026-10-23 (problems doc T6, T7): the distance a shell's cloud reaches (stage 1 again), the subshell types a shell offers
 * and the electron put in the box an address names (both are stage 1 with more cells), nitrogen's four-number address (stage 1 plus
 * stage 3) and the sets that cannot exist (a rule of the ranges, practised in the Drill Deck).
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  shellsTable, shelf, hand, electronToken, addressStrip, marker,
  readOf, rackOf, addressOfFinder, finderLight, placedTokens, addressOfToken, sameAddress, findRoom, validAddress, shellCapacity, reachPm,
  boxPieceId, arrowsOf
} from '../../table/kits/shells.js';

export const meta = { stageCount: 5 };

export const VOCABULARY = [
  { term: /\bpauli\b/i, introducedAt: 2 },
  { term: /\bspins?\b/i, introducedAt: 2 },
  { term: /\bmagnetic\b/i, introducedAt: 1 },
  { term: /\bangular momentum\b/i, introducedAt: 1 },
  { term: /\bprincipal\b/i, introducedAt: 1 }
];

export const BUILDS_ON = ['unit02/q4-cloud'];

const SPEAKER = 'Vess';

const QUEST_KEY = 'unit02/q5-numbers';
const GUESS_LABEL = { one: 'One', two: 'Two', any: 'Any number' };

/** Every piece on this bench says what it does on its face (Up, Down, Lift Out), so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const tray = (id, label, at, size, cell = size?.w ?? 40, cellH = size?.h ?? 14) => ({ id, label, at, size, cell, cellH });
const inTray = (t, id) => (t.pieces[id].zone || '').startsWith('tray:');

const ROWS_N3 = ['1s', '2s', '2p', '3s', '3p', '3d'];

/** The six candidates stage four lists, as the address each carries: A and C share all four numbers. */
export const CANDIDATES = {
  a: { n: 2, l: 1, ml: 0, ms: 0.5 },
  b: { n: 2, l: 1, ml: 0, ms: -0.5 },
  c: { n: 2, l: 1, ml: 0, ms: 0.5 },
  d: { n: 2, l: 1, ml: 1, ms: 0.5 },
  e: { n: 2, l: 0, ml: 0, ms: 0.5 },
  f: { n: 1, l: 0, ml: 0, ms: -0.5 }
};

/** The box stage one rings: the right-hand box of the 2p row. */
const TARGET = { row: '2p', idx: 2 };

/** Sorting stage 4 (Shell 2) and stage 5 (Shell 3) electron sets. */
const SORT_SHELL2 = {
  a: { n: 1, l: 0, ml: 0, ms: 0.5 },
  b: { n: 2, l: 0, ml: 0, ms: -0.5 },
  c: { n: 2, l: 1, ml: -1, ms: 0.5 },
  d: { n: 2, l: 1, ml: 1, ms: -0.5 }
};
const SORT_SHELL3 = {
  a: { n: 3, l: 0, ml: 0, ms: 0.5 },
  b: { n: 3, l: 1, ml: 0, ms: -0.5 },
  c: { n: 3, l: 2, ml: -2, ms: 0.5 },
  d: { n: 3, l: 2, ml: 0, ms: 0.5 },
  e: { n: 3, l: 2, ml: 2, ms: -0.5 }
};
const strictTokensOf = (sets, at) => Object.entries(sets).map(([k, a], i) => {
  const tok = electronToken(`s${k}`, k.toUpperCase(), at(i), a);
  tok.props.strictBox = true;
  return tok;
});

/** Candidate tokens in two clean columns of three. */
const tokensOf = (sets, at) => Object.entries(sets).map(([k, a], i) => electronToken(`t${k}`, k.toUpperCase(), at(i), a));
const TWO_COLUMNS = i => ({ x: i < 3 ? 83 : 118, y: 12 + (i % 3) * 14.5 });

/** Hands for a stage: Up, Down and Lift Out in a row. */
const hands = (x, y, pitch = 16) => [hand('up', 'up', { x, y }), hand('down', 'down', { x: x + pitch, y }), hand('lift', 'lift', { x: x + 2 * pitch, y })];

/* ------------------------------------------------------------------
   THE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const rack = shelf('rack', ['1s', '2s', '2p'], { x: 33, y: 34 }, { target: TARGET, finder: 'addr', readout: false, labels: true, show: { ml: true } });
    const strip = addressStrip('addr', { x: 96, y: 34 }, { fields: ['n', 'l', 'ml'], show: ['n', 'l', 'ml'], start: { n: 1, l: 0, ml: 0 } });
    return {
      title: 'An Orbital\'s Address',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'From Shapes to Addresses', see: 'orbital-boxes', body: 'Bench 4 mapped $s$, $p$, and $d$ orbitals in space. Three quantum numbers address each orbital box (one square slot): $n$ for its shell (main energy level), and $\\ell$ for its subshell shape ($0 = s$, $1 = p$, $2 = d$).' },
          { title: 'Direction Across a Subshell', body: 'The third number, $m_\\ell$, runs from $-\\ell$ to $+\\ell$ to tell apart orbitals pointing different ways. That gives one $s$ box, three $p$ boxes, and five $d$ boxes.' }
        ],
        body: 'Three quantum numbers address each orbital box: $n$ is its shell, $\\ell$ is its shape ($0 = s$, $1 = p$, $2 = d$), and $m_\\ell$ ($-\\ell$ to $+\\ell$) picks the direction.'
      },
      prompt: 'What are the three quantum numbers of the orbital marked TARGET?',
      widget,
      table: shellsTable({ bounds: { w: 128, h: 68 }, layout: 'as-drawn', pieces: rack.boxes, fixtures: [rack.fixture, strip] }),
      hints: [
        'Turn the $n$, $\\ell$ and $m_\\ell$ dials and watch which orbital lights.',
        'Notice which dial moves the light to another row, and which moves it along a row.',
        'Change one dial at a time and see what kind of step the light takes toward the target.'
      ],
      check(state) {
        const a = addressOfFinder(state.table, 'addr');
        const room = findRoom(a);
        if (!room.exists) return { ok: false, msg: 'No orbital has these three numbers: $\\ell$ is never larger than $n - 1$, and $m_\\ell$ lies between $-\\ell$ and $+\\ell$.' };
        if (room.row === TARGET.row && room.idx === TARGET.idx) return { ok: true };
        return { ok: false, msg: `These numbers light an orbital in the ${room.row} row, and it is not the one marked TARGET.` };
      },
      reward: {
        log: 'Three quantum numbers name one orbital.',
        title: 'Three Quantum Numbers',
        body: 'The target is $n = 2$, $\\ell = 1$, $m_\\ell = +1$, one of the three $2p$ orbitals. Their names are principal ($n$), angular momentum ($\\ell$), and magnetic ($m_\\ell$).',
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const rack = shelf('rack', ['1s', '2s', '2p'], { x: 34, y: 36 }, { show: {} });
    return {
      title: 'The Pauli Principle',
      briefing: {
        speaker: SPEAKER,
        parts: [
          { title: 'Electron Spin', body: 'Three quantum numbers name an orbital box, and a fourth number names the electron inside it. Every electron has a two-way magnetic property called spin: $m_s = +\\frac{1}{2}$ ($\\uparrow$) or $-\\frac{1}{2}$ ($\\downarrow$).' },
          { title: 'Pauli Exclusion Principle', body: 'By the Pauli exclusion principle, no two electrons in an atom can share all four quantum numbers. Because only two spins exist, each orbital holds at most two opposite-spin electrons.' }
        ],
        body: 'Each electron has a spin ($m_s = +\\frac{1}{2}$ or $-\\frac{1}{2}$). By the Pauli exclusion principle, no two electrons in an atom share all four quantum numbers.'
      },
      prompt: 'Place every allowed electron in its orbital and move the one that cannot fit into Refused.',
      widget,
      table: shellsTable({
        bounds: { w: 136, h: 74 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...tokensOf(CANDIDATES, TWO_COLUMNS)],
        fixtures: [rack.fixture],
        zones: { trays: [tray('no', 'Refused', { x: 100, y: 60 }, { w: 60, h: 14 })] }
      }),
      hints: [
        'Drag each electron card onto the diagram; once placed, it turns into an arrow and label inside its orbital.',
        'Compare the four numbers on a refused card with those of the electrons already placed.',
        'Two electrons share an orbital only when their spins point opposite ways ($+\\frac{1}{2}$ and $-\\frac{1}{2}$).'
      ],
      check(state) {
        const t = state.table;
        const ids = Object.keys(CANDIDATES).map(k => `t${k}`);
        const placed = ids.filter(id => t.pieces[id].props.placed && !inTray(t, id));
        const away = ids.filter(id => inTray(t, id));
        if (placed.length === 0 && away.length === 0) return { ok: false, notYet: true, msg: 'Place the electron cards on the diagram.' };
        if (away.length !== 1) return { ok: false, notYet: true, msg: 'Put exactly one electron, the one the diagram will not take, in the Refused tray.' };
        const out = addressOfToken(t.pieces[away[0]]);
        if (placed.length === ids.length - 1 && placed.some(id => sameAddress(addressOfToken(t.pieces[id]), out))) return { ok: true };
        return { ok: false, msg: 'The electron in Refused has a free place on the diagram, or another card is still waiting to be placed.' };
      },
      reward: {
        log: 'Two electrons cannot share the same address.',
        title: 'The Pauli Exclusion Principle',
        body: 'A and C have the same four quantum numbers (including spin), so the atom holds only one of them. No two electrons in an atom share all four: this is the Pauli exclusion principle.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const rack = shelf('rack', ['3s', '3p', '3d'], { x: 40, y: 36 }, { show: {} });
    const count = marker('count', 'Electrons in the third shell', { x: 104, y: 50 }, { min: 0, max: 32, step: 2, value: 0, size: { w: 46, h: 24 } });
    return {
      title: 'Shell Capacity',
      briefing: {
        speaker: SPEAKER,
        body: 'Shell 3 has one $3s$, three $3p$, and five $3d$ orbitals. Because each orbital holds up to two opposite-spin electrons, counting the orbitals sets the whole shell\'s capacity.'
      },
      prompt: 'How many electrons can the third shell hold?',
      widget,
      table: shellsTable({ bounds: { w: 130, h: 72 }, layout: 'as-drawn', pieces: [...rack.boxes, ...hands(88, 22, 15)], fixtures: [rack.fixture, count] }),
      hints: [
        'The diagram shows every orbital of the third shell, and "Add $\\uparrow$" and "Add $\\downarrow$" fill them if you want to count.',
        'Count the orbitals across the $3s$, $3p$ and $3d$ rows.',
        'Each orbital holds up to 2 electrons (one $\\uparrow$ and one $\\downarrow$).'
      ],
      check(state) {
        const t = state.table;
        const boxes = Object.values(t.pieces).filter(p => p.kind === 'box');
        const marked = t.fixtures.count.dials.n.value;
        if (marked === 0) return { ok: false, notYet: true, msg: 'Set the number dial to your answer.' };
        if (marked === shellCapacity(3)) return { ok: true };
        return { ok: false, msg: `The third shell has ${boxes.length} orbitals on the diagram, and ${marked} is not two electrons for each.` };
      },
      reward: {
        log: 'Nine orbitals, two electrons each.',
        title: 'Shell Capacity',
        body: 'Nine orbitals holding two electrons each gives 18. In general, shell $n$ has $n^2$ orbitals and holds up to $2n^2$ electrons (2, 8, then 18).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const rack = shelf('rack', ['1s', '2s', '2p'], { x: 34, y: 33 }, { show: {} });
    const ids = Object.keys(SORT_SHELL2).map(k => `s${k}`);
    return {
      title: 'Sort Into Shell 1 and 2',
      briefing: {
        speaker: SPEAKER,
        body: 'Practice translating all four quantum numbers $(n, \\ell, m_\\ell, m_s)$ into orbital boxes. Remember $\\ell$ runs from $0$ up to $n - 1$, so shell 1 has only $1s$ while shell 2 has $2s$ and $2p$.'
      },
      prompt: 'Place every electron card into the exact orbital box matching its quantum numbers.',
      widget,
      table: shellsTable({
        bounds: { w: 112, h: 66 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...strictTokensOf(SORT_SHELL2, i => ({ x: 90, y: 12 + i * 14 }))],
        fixtures: [rack.fixture]
      }),
      hints: [
        'Use $n$ for the shell ($1$ or $2$), $\\ell$ for the subshell ($0 = s$, $1 = p$), and $m_\\ell$ ($-1, 0, +1$) for the box across the row.',
        'Check all three orbital numbers ($n, \\ell, m_\\ell$) before dropping each card into its box.',
        'A box accepts a card only when its shell, shape, and direction match all three numbers on the card.'
      ],
      check(state) {
        const t = state.table;
        const placed = ids.filter(id => t.pieces[id].props.placed);
        if (placed.length === 0) return { ok: false, notYet: true, msg: 'Drag each electron card onto its matching orbital box.' };
        if (placed.length < ids.length) return { ok: false, msg: `${ids.length - placed.length} electron card${ids.length - placed.length === 1 ? ' is' : 's are'} still waiting to be placed.` };
        return { ok: true };
      },
      reward: {
        log: 'All four electrons sorted into shells 1 and 2.',
        title: 'Reading Quantum Addresses',
        body: 'Each $(n, \\ell, m_\\ell, m_s)$ address maps directly to one specific orbital box and spin direction.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const rack = shelf('rack', ['3s', '3p', '3d'], { x: 60, y: 27 }, { show: {} });
    const ids = Object.keys(SORT_SHELL3).map(k => `s${k}`);
    const at5 = i => (i < 3 ? { x: 22 + i * 38, y: 60 } : { x: 41 + (i - 3) * 38, y: 74 });
    return {
      title: 'Sort Into Shell 3',
      briefing: {
        speaker: SPEAKER,
        body: 'Extend the same addressing system to shell 3, which includes the five $3d$ orbitals ($\\ell = 2$, with $m_\\ell$ running from $-2$ to $+2$) alongside $3s$ and $3p$.'
      },
      prompt: 'Sort all five electrons into their exact $3s$, $3p$, and $3d$ orbital boxes.',
      widget,
      table: shellsTable({
        bounds: { w: 120, h: 82 },
        layout: 'as-drawn',
        pieces: [...rack.boxes, ...strictTokensOf(SORT_SHELL3, at5)],
        fixtures: [rack.fixture]
      }),
      hints: [
        'In shell 3, $\\ell = 0$ is $3s$ (1 box), $\\ell = 1$ is $3p$ (3 boxes: $m_\\ell = -1, 0, +1$), and $\\ell = 2$ is $3d$ (5 boxes: $m_\\ell = -2$ to $+2$).',
        'Check $m_\\ell$ from left ($-\\ell$) to right ($+\\ell$) along the row.',
        'Drop each card directly onto the orbital box its $n$, $\\ell$, and $m_\\ell$ name.'
      ],
      check(state) {
        const t = state.table;
        const placed = ids.filter(id => t.pieces[id].props.placed);
        if (placed.length === 0) return { ok: false, notYet: true, msg: 'Drag each electron card onto its matching $3s$, $3p$, or $3d$ orbital box.' };
        if (placed.length < ids.length) return { ok: false, msg: `${ids.length - placed.length} electron card${ids.length - placed.length === 1 ? ' is' : 's are'} still waiting to be placed.` };
        return { ok: true };
      },
      reward: {
        log: 'All five shell-3 electrons sorted by quantum numbers.',
        title: 'Quantum Addresses Mastered',
        body: 'You can now place any electron directly into its $s$, $p$, or $d$ orbital from its four quantum numbers.',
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
      body: 'Three quantum numbers pick out an orbital: $n$ for the shell, $\\ell$ for the shape and $m_\\ell$ for the direction. A fourth, the spin, picks out the electron. An orbital holds two electrons of opposite spin, and no two electrons in an atom share all four numbers.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Counting orbitals gives the number of electrons each shell can hold: 2, 8, 18. Those numbers set the lengths of the rows of the periodic table.'
    },
    {
      heading: 'Next',
      body: 'Next: the order in which electrons fill the orbitals of an atom.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by direct
   actions, by drag and by two taps. Cells are set, arrows and electrons dropped on boxes, cards put in trays. Nothing here says
   which box an address names or whether a room has it.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const onBox = (piece, row, idx) => put(piece, `piece:${boxPieceId('rack', row, idx)}`);
/** Each candidate dropped on the box its address names, in order. */
const dropAll = () => Object.entries(CANDIDATES).map(([k, a]) => { const r = findRoom(a); return onBox(`t${k}`, r.row, r.idx); });

const dropSet = (sets, prefix) => Object.entries(sets).map(([k, a]) => { const r = findRoom(a); return onBox(`${prefix}${k}`, r.row, r.idx); });

export const SOLUTIONS = [
  [dial('addr', 'n', 2), dial('addr', 'l', 1), dial('addr', 'ml', 1)],
  [...dropAll(), put('tc', 'tray:no')],
  [dial('count', 'n', 18)],
  dropSet(SORT_SHELL2, 's'),
  dropSet(SORT_SHELL3, 's')
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [dial('addr', 'n', 2), dial('addr', 'l', 1), dial('addr', 'ml', -1)],
  [...dropAll(), put('td', 'tray:no')],
  [dial('count', 'n', 10)],
  [onBox('sa', '1s', 0)],
  [onBox('sa', '3s', 0)]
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

/** Held to the board's own arithmetic by the verifier. */
export const CHECKS = { CANDIDATES, TARGET, sameAddress, findRoom, validAddress, shellCapacity, reachPm, finderLight, placedTokens, QUEST_KEY };
